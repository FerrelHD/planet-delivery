import { Vector3 } from 'three';
import type { MissionId, NpcId, PlaceId } from '../../data/ids';
import { MISSION_LIST, MISSIONS, type MissionDefinition, type MissionStep } from '../../data/missions';
import { NPCS } from '../../data/npcs';
import { PRELUDES } from '../../data/story';
import { useDialogueStore } from '../../store/dialogueStore';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore, type ActiveMission } from '../../store/missionStore';
import { usePlayerStore } from '../../store/playerStore';
import { PLAYER } from '../config/tuning';
import { events } from '../events';
import type { PlayerController } from '../player/PlayerController';
import { levelFor } from '../progression/XPSystem';
import type { Places } from '../npc/Places';
import type { Critters } from './Critters';
import { isUnlocked, pendingScene } from '../progression/PlanetUnlocks';
import { PLANETS } from '../../data/planets';
import { Parcel, PARCEL } from './Parcel';
import type { Puzzle } from './Puzzle';

export type MissionStatus = 'locked' | 'available' | 'accepted' | 'inProgress' | 'completed';

export function missionStatus(id: MissionId, active: ActiveMission | null, stars: Partial<Record<MissionId, number>>): MissionStatus {
  if (active?.id === id) return active.status;
  if (stars[id]) return 'completed';
  return MISSIONS[id].requires.every((needed) => stars[needed]) ? 'available' : 'locked';
}

interface Running {
  definition: MissionDefinition;
  step: number;
  stopsLeft: PlaceId[];
  carried: number;
  parcel: Parcel | null;
  /** The clock starts with the first thing Pip does, not when the job is accepted. */
  started: boolean;
  seconds: number;
  mistakes: number;
  /** Seconds spent looking for an address nobody knows. */
  searched: number;
  found: boolean;
  bonusDone: boolean;
}

const VISIT_DISTANCE = 4.5;
/** A hidden address shows up on the arrow from this close, or after searching this long. */
const FIND_DISTANCE = 11;
const SEARCH_SECONDS = 45;

/** Runs deliveries: what can be done where, what happens to the parcel, and what it pays. */
export class MissionManager {
  private running: Running | null = null;
  private readonly chatterIndex: Partial<Record<NpcId, number>> = {};
  private readonly point = new Vector3();
  private readonly chest = new Vector3();

  constructor(
    private readonly player: PlayerController,
    private readonly places: Places,
    private readonly critters: Critters,
    private readonly puzzle: Puzzle,
  ) {
    this.publish();
  }

  get parcel(): Parcel | null {
    return this.running?.parcel ?? null;
  }

  get collecting(): boolean {
    return this.step?.kind === 'collect';
  }

  private get step(): MissionStep | null {
    return this.running ? this.running.definition.steps[this.running.step] : null;
  }

  /** True when the current delivery needs something at this place. */
  needs(place: PlaceId): boolean {
    return (this.step?.kind === 'pickup' && this.step.at === place) || this.isStop(place) || this.isPuzzlePiece(place);
  }

  /** Label for the E prompt at a place, or null when there is nothing to do there. */
  promptFor(place: PlaceId): string | null {
    const { running, step } = this;
    if (running && step?.kind === 'pickup' && step.at === place) return `Pick up ${running.definition.package.name.toLowerCase()}`;
    if (running && this.isStop(place)) {
      return this.stopAt(place)?.prompt ?? (place.endsWith('mailbox') ? 'Post a letter' : `Deliver ${running.definition.package.name.toLowerCase()}`);
    }
    if (this.isPuzzlePiece(place)) return step?.kind === 'align' ? 'Turn the antenna' : 'Light the crystal';
    if (place === 'rocket') return 'Board the rocket';
    return place in NPCS ? `Talk to ${NPCS[place as NpcId].name}` : null;
  }

  interact(place: PlaceId): void {
    const { running, step } = this;
    if (running && step?.kind === 'pickup' && step.at === place) return this.pickUp(running);
    if (running && this.isStop(place)) return this.arrive(running, place);
    if (running && this.isPuzzlePiece(place)) return this.usePuzzle(running, place);
    if (place === 'rocket') return useGameStore.getState().setPhase('planets');
    if (place in NPCS) this.talk(place as NpcId);
  }

  accept(id: MissionId): void {
    const definition = MISSIONS[id];
    this.running = {
      definition, step: 0, stopsLeft: [], carried: 0, parcel: null,
      started: false, seconds: 0, mistakes: 0, searched: 0, found: false, bonusDone: false,
    };
    this.applyWeight();
    this.enterStep(this.running);
    events.emit('mission:accepted', { mission: id });
    this.publish();
  }

  cancel(): void {
    this.running = null;
    this.applyWeight();
    this.publish();
  }

  /** One simulation step. `landingSpeed` is 0 unless Pip landed during this step. */
  update(dt: number, time: number, landingSpeed: number): void {
    const { running } = this;
    if (!running) return;
    const before = this.visibleState(running);

    if (running.started) running.seconds += dt;
    const { limit } = running.definition;
    if (limit && running.seconds > limit.seconds) {
      events.emit('mission:failed', { mission: running.definition.id });
      this.accept(running.definition.id);
      return useDialogueStore.getState().open({ lines: limit.lines });
    }
    const { parcel } = running;
    if (parcel) {
      if (parcel.land(landingSpeed)) events.emit('package:damaged', { condition: parcel.condition });
      if (parcel.update(dt)) this.player.hop();
    }
    if (this.collecting) this.catchNearby(running, time);
    this.checkVisitBonus(running);
    this.search(running, dt);

    if (this.running === running && this.visibleState(running) !== before) this.publish();
  }

  /** Every spot the current objective points at. */
  targets(time: number, out: Vector3[]): Vector3[] {
    out.length = 0;
    const { running, step } = this;
    if (!running || !step) return out;
    if (step.kind === 'pickup') out.push(this.places.position(step.at));
    if (step.kind === 'deliver' && !this.searching) for (const stop of running.stopsLeft) out.push(this.places.position(stop));
    if (step.kind === 'align') for (const dial of step.dials) if (!this.puzzle.isAligned(dial)) out.push(this.places.position(dial));
    if (step.kind === 'light') for (const id of step.order) if (!this.puzzle.lit.has(id)) out.push(this.places.position(id));
    if (step.kind === 'collect') {
      this.critters.caught.forEach((caught, i) => {
        if (!caught) out.push(this.critters.positionAt(i, time, new Vector3()));
      });
    }
    return out;
  }

  /** True while the destination is unknown. */
  get searching(): boolean {
    return this.step?.kind === 'deliver' && this.step.hidden === true && !this.running!.found;
  }

  private search(running: Running, dt: number): void {
    if (!this.searching) return;
    running.searched += dt;
    running.found = running.searched > SEARCH_SECONDS
      || running.stopsLeft.some((stop) => this.places.position(stop).distanceTo(this.player.position) < FIND_DISTANCE);
  }

  private isPuzzlePiece(place: PlaceId): boolean {
    const { step } = this;
    if (step?.kind === 'align') return step.dials.includes(place) && !this.puzzle.isAligned(place);
    return step?.kind === 'light' && step.order.includes(place) && !this.puzzle.lit.has(place);
  }

  private usePuzzle(running: Running, place: PlaceId): void {
    const { step } = this;
    const position = this.places.position(place).clone();
    running.started = true;
    let solved = false;
    if (step?.kind === 'align') {
      this.puzzle.turn(place);
      events.emit('puzzle:used', { position, right: this.puzzle.isAligned(place) });
      solved = step.dials.every((dial) => this.puzzle.isAligned(dial));
    } else if (step?.kind === 'light') {
      const right = this.puzzle.light(place, step.order);
      if (!right) running.mistakes++;
      events.emit('puzzle:used', { position, right });
      solved = this.puzzle.lit.size === step.order.length;
      if (solved) {
        running.carried = running.definition.package.count;
        running.parcel = new Parcel(running.definition.package.trait);
        if (running.definition.bonus.kind === 'flawless' && running.mistakes === 0) this.earnBonus(running);
      }
    }
    if (solved) {
      running.step++;
      this.enterStep(running);
    }
    this.publish();
  }

  private stopAt(place: PlaceId) {
    return this.step?.kind === 'deliver' ? this.step.stops.find((stop) => stop.at === place) : undefined;
  }

  private isStop(place: PlaceId): boolean {
    return this.step?.kind === 'deliver' && this.running!.stopsLeft.includes(place);
  }

  private enterStep(running: Running): void {
    const step = running.definition.steps[running.step];
    running.stopsLeft = step.kind === 'deliver' ? step.stops.map((stop) => stop.at) : [];
    if (step.kind === 'collect') this.critters.release();
    if (step.kind === 'align') this.puzzle.scramble();
    if (step.kind === 'light') this.puzzle.lit.clear();
  }

  private pickUp(running: Running): void {
    running.started = true;
    running.carried = running.definition.package.count;
    running.parcel = new Parcel(running.definition.package.trait);
    this.applyWeight();
    running.step++;
    this.enterStep(running);
    events.emit('package:picked', { position: this.player.position });
    this.publish();
  }

  private catchNearby(running: Running, time: number): void {
    this.chest.copy(this.player.position).addScaledVector(this.player.up, PLAYER.height / 2);
    this.critters.caught.forEach((caught, i) => {
      if (caught || this.critters.positionAt(i, time, this.point).distanceTo(this.chest) > PLAYER.pickupRadius) return;
      this.critters.caught[i] = true;
      running.carried++;
      running.started = true;
      running.parcel ??= new Parcel(running.definition.package.trait);
      this.applyWeight();
      if (!this.player.grounded && running.definition.bonus.kind === 'midairCatch') this.earnBonus(running);
      events.emit('critter:caught', { position: this.point.clone() });
    });
    const step = running.definition.steps[running.step];
    if (step.kind === 'collect' && running.carried >= step.count) {
      running.step++;
      this.enterStep(running);
    }
  }

  private checkVisitBonus(running: Running): void {
    const { bonus } = running.definition;
    if (bonus.kind !== 'visit' || running.bonusDone || running.carried === 0) return;
    if (this.places.position(bonus.place).distanceTo(this.player.position) < VISIT_DISTANCE) this.earnBonus(running);
  }

  private earnBonus(running: Running): void {
    if (running.bonusDone) return;
    running.bonusDone = true;
    events.emit('bonus:done', { mission: running.definition.id });
  }

  private arrive(running: Running, place: PlaceId): void {
    const step = running.definition.steps[running.step];
    if (step.kind !== 'deliver') return;
    const { bonus } = running.definition;
    if (bonus.kind === 'firstStop' && bonus.place === place && running.stopsLeft.length === step.stops.length) this.earnBonus(running);

    const lines = this.stopAt(place)?.lines;
    if (lines) useDialogueStore.getState().open({ lines, onDone: () => this.handOver(running, place) });
    else this.handOver(running, place);
  }

  private handOver(running: Running, place: PlaceId): void {
    const lastStep = running.step === running.definition.steps.length - 1;
    running.stopsLeft = running.stopsLeft.filter((stop) => stop !== place);
    const last = lastStep && running.stopsLeft.length === 0;
    events.emit('package:delivered', { position: this.places.position(place).clone(), last });
    if (last) return this.complete(running);
    running.carried = Math.max(1, running.carried - 1);
    if (running.stopsLeft.length === 0) {
      running.step++;
      this.enterStep(running);
    }
    this.publish();
  }

  private complete(running: Running): void {
    const { definition, parcel, seconds, bonusDone } = running;
    const hasCondition = definition.package.trait.kind === 'fragile' || definition.package.trait.kind === 'melting';
    const care = hasCondition
      ? { text: 'Keep the parcel in good shape', done: (parcel?.condition ?? 0) >= PARCEL.goodCondition }
      : { text: `Finish within ${definition.parSeconds} seconds`, done: seconds <= definition.parSeconds };
    const stars = 1 + Number(care.done) + Number(bonusDone);

    const starsBefore = usePlayerStore.getState().stars;
    const levelBefore = levelFor(usePlayerStore.getState().totalXp).level;
    const earned = usePlayerStore.getState().finishMission(definition.id, stars, definition.reward);
    const level = levelFor(usePlayerStore.getState().totalXp).level;
    const starsNow = usePlayerStore.getState().stars;
    const opened = PLANETS.find(({ id }) => isUnlocked(id, starsNow) && !isUnlocked(id, starsBefore));

    this.running = null;
    this.applyWeight();
    this.publish();
    useMissionStore.setState({
      result: {
        id: definition.id,
        stars,
        ...earned,
        care,
        bonus: { text: definition.bonus.text, done: bonusDone },
        levelUp: level > levelBefore ? level : null,
        opened: opened?.id ?? null,
      },
    });
    useGameStore.getState().setPhase('results');
  }

  private talk(npc: NpcId): void {
    events.emit('npc:talk', { npc });
    const { open } = useDialogueStore.getState();
    const say = (text: string) => open({ lines: [{ who: npc, text }] });

    if (this.running) {
      return say(this.running.definition.giver === npc ? this.running.definition.reminder : this.nextChatter(npc));
    }
    const scene = npc === 'sorter' && pendingScene(usePlayerStore.getState());
    if (scene) return open({ lines: PRELUDES[scene], onDone: () => useGameStore.getState().setPhase(scene) });
    const { stars } = usePlayerStore.getState();
    const mine = MISSION_LIST.filter((mission) => mission.giver === npc);
    const next =
      mine.find((mission) => missionStatus(mission.id, null, stars) === 'available') ??
      mine.find((mission) => (stars[mission.id] ?? 3) < 3);
    // Repeats are offered only every other time, so there is still room for small talk.
    const repeat = next && stars[next.id];
    if (!next || (repeat && (this.chatterIndex[npc] ?? 0) % 2 === 1)) return say(this.nextChatter(npc));
    if (repeat) this.chatterIndex[npc] = (this.chatterIndex[npc] ?? 0) + 1;
    open({
      lines: repeat
        ? [{ who: npc, text: `Want another go at "${next.title}"? You have ${stars[next.id]} of 3 stars. I only pay for new ones.` }]
        : next.offer,
      onAccept: () => this.accept(next.id),
    });
  }

  private nextChatter(npc: NpcId): string {
    const { stars } = usePlayerStore.getState();
    // Newest lines first, so a finished mission is noticed right away.
    const lines = NPCS[npc].chatter.filter((line) => !line.after || stars[line.after]).reverse();
    const index = this.chatterIndex[npc] ?? 0;
    this.chatterIndex[npc] = index + 1;
    return lines[Math.floor(index) % lines.length].text;
  }

  private applyWeight(): void {
    this.player.jumpScale = this.parcel?.jump ?? 1;
    this.player.sprintScale = this.parcel?.sprint ?? 1;
  }

  /** Changes only when the interface would look different. */
  private visibleState(running: Running): string {
    return [
      running.step, running.carried, running.stopsLeft.length, running.bonusDone, running.found,
      Math.floor(running.seconds), Math.ceil((running.parcel?.condition ?? 1) * 30),
    ].join();
  }

  private solvedPieces(): number {
    const { step } = this;
    if (step?.kind === 'align') return step.dials.filter((dial) => this.puzzle.isAligned(dial)).length;
    return step?.kind === 'light' ? this.puzzle.lit.size : 0;
  }

  private publish(): void {
    const { running } = this;
    useMissionStore.setState({
      active: running && {
        id: running.definition.id,
        status: running.carried > 0 ? 'inProgress' : 'accepted',
        step: running.step,
        stopsLeft: [...running.stopsLeft],
        carried: running.carried,
        condition: running.parcel?.condition ?? 1,
        seconds: Math.floor(running.seconds),
        bonusDone: running.bonusDone,
        solved: this.solvedPieces(),
      },
    });
  }
}

/** Leaves the results screen, with a radio message when the mission has one. */
export function closeResults(): void {
  const { result } = useMissionStore.getState();
  useMissionStore.setState({ result: null });
  const outro = result && MISSIONS[result.id].outro;
  const finale = result?.id === 'E3' && pendingScene(usePlayerStore.getState()) === 'ending';
  const onDone = finale ? () => useGameStore.getState().setPhase('ending') : undefined;
  if (outro) useDialogueStore.getState().open({ lines: outro, onDone });
  else useGameStore.getState().setPhase('playing');
}
