import { PerspectiveCamera, Vector3 } from 'three';
import { expect } from 'vitest';
import type { NpcId, PlaceId, PlanetId } from '../src/data/ids';
import { NPCS } from '../src/data/npcs';
import { STEP } from '../src/game/config/tuning';
import { GameManager } from '../src/game/GameManager';
import { tangent } from '../src/game/math';
import { closeResults } from '../src/game/missions/MissionManager';
import type { MoveIntent } from '../src/game/player/PlayerController';
import { WORLDS } from '../src/game/worlds';
import { useDialogueStore } from '../src/store/dialogueStore';
import { useGameStore, type Phase } from '../src/store/gameStore';
import { useMissionStore } from '../src/store/missionStore';

export const loadPlanet = async (planet: PlanetId, withProps = true) => {
  const world = await WORLDS[planet]();
  useGameStore.setState({ planet });
  return GameManager.load(withProps ? world : { ...world, props: [] });
};
export const loadVerdant = (withProps = true) => loadPlanet('verdant', withProps);

export const intent = (changes: Partial<MoveIntent> = {}): MoveIntent => ({
  x: 0, y: 0, sprint: false, jumpPressed: false, jumpHeld: false, ...changes,
});

/** Runs the same update order as the real game loop. */
export function run(
  game: GameManager,
  seconds: number,
  input: (step: number) => MoveIntent,
  check?: (step: number, camera: PerspectiveCamera) => void,
): void {
  const camera = new PerspectiveCamera(58, 16 / 9, 0.1, 400);
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    // Slightly more than one step, so rounding never skips a tick.
    game.update(STEP + 1e-9, input(i));
    game.updateCamera(STEP, camera);
    check?.(i, camera);
  }
}

/** Height of the feet above the visible ground of the planet. */
export function clearance(game: GameManager): number {
  const { position } = game.player;
  return position.length() - game.surface.radiusAt(position.clone().normalize());
}

export const phase = () => useGameStore.getState().phase;
export const prompt = () => useGameStore.getState().prompt;
export const active = () => useMissionStore.getState().active;

export function finishTalking(): void {
  for (let i = 0; i < 20 && phase() === 'dialogue'; i++) useDialogueStore.getState().advance();
}

interface WalkOptions {
  sprint?: boolean;
  /** Hop near the goal. */
  jump?: boolean;
  /** Give up after this many seconds. */
  seconds?: number;
}

/** A simulated player that only uses the same inputs a person has. */
export class Bot {
  constructor(readonly game: GameManager) {}

  /** One tick of walking towards a point. */
  private tick(goal: Vector3, sprint: boolean, jump: 'none' | 'press' | 'hold', turn = 0, push = 1): void {
    const { player, camera } = this.game;
    tangent(camera.heading.copy(goal).sub(player.position), player.up);
    if (turn) camera.heading.applyAxisAngle(player.up, turn);
    this.game.update(STEP + 1e-9, intent({ y: push, sprint, jumpPressed: jump === 'press', jumpHeld: jump !== 'none' }));
  }

  /** Walks there, steering around whatever is in the way. Returns the seconds it took. */
  walkTo(goal: () => Vector3, reached: () => boolean, { sprint = true, jump = false, seconds = 120 }: WalkOptions = {}): number {
    const { player } = this.game;
    let detour = 0;
    let side = 1;
    const last = player.position.clone();
    for (let i = 0; i < seconds / STEP; i++) {
      if (i > 0 && reached()) return i * STEP;
      if (i % 30 === 29) {
        if (player.position.distanceTo(last) < 1) {
          detour = 50;
          side = -side;
        }
        last.copy(player.position);
      }
      const close = goal().distanceTo(player.position) < 3.2;
      const jumping = jump && close && i % 40 < 20;
      this.tick(goal(), sprint, !jumping ? 'none' : i % 40 === 0 ? 'press' : 'hold', detour-- > 0 ? side * 1.3 : 0);
    }
    throw new Error(`Could not reach the goal at ${this.at(goal())}, stuck near ${this.at(player.position)}, prompt ${prompt()}`);
  }

  goAndPress(place: PlaceId, label: string, options?: WalkOptions): void {
    const { places, missions, player } = this.game;
    // Neighbouring places can show the same words, so it also has to be this place that is in reach.
    const here = () => prompt() === label && places.nearest(player.position, (id) => missions.promptFor(id) === label) === place;
    this.walkTo(() => places.position(place), here, options);
    this.game.interact();
  }

  accept(npc: NpcId): void {
    this.goAndPress(npc, `Talk to ${NPCS[npc].name}`);
    expect(phase()).toBe('dialogue');
    finishTalking();
  }

  /** Reads the results card, closes it and listens to the radio. After the last delivery the ending follows. */
  result(next: Phase = 'playing') {
    expect(phase()).toBe('results');
    const value = useMissionStore.getState().result!;
    closeResults();
    finishTalking();
    expect(phase()).toBe(next);
    return value;
  }

  wait(seconds: number, until: () => boolean = () => false): void {
    for (let t = 0; t < seconds && !until(); t += STEP) this.game.update(STEP + 1e-9, intent());
  }

  /**
   * Jumps onto something flat whose top is at `top()` and waits there until Pip stands still.
   * `ready` tells when a moving target is close enough.
   */
  hopOnto(top: () => Vector3, radius: number, { ready = () => true, sprint = true }: { ready?: () => boolean; sprint?: boolean } = {}): void {
    const { player } = this.game;
    const flat = (point: Vector3) => {
      const offset = point.clone().sub(player.position);
      return offset.addScaledVector(player.up, -offset.dot(player.up)).length();
    };
    const above = () => player.position.clone().sub(top()).dot(player.up);
    this.wait(20, ready);
    if (!ready()) throw new Error(`Never came close enough to ${this.at(top())}: ${above().toFixed(2)} m above, ${flat(top()).toFixed(2)} m beside`);
    const steer = (jump: 'none' | 'press' | 'hold') => {
      // Like a person would: lean back in time to stop in the middle.
      const aim = top().clone().addScaledVector(player.velocity, -0.28);
      this.tick(aim, sprint && flat(top()) > radius, jump, 0, flat(aim) > 0.3 ? 1 : 0);
    };
    for (let i = 0; i < 100 && !(i > 5 && player.grounded); i++) steer(i === 0 ? 'press' : 'hold');
    for (let i = 0; i < 30; i++) steer('none');
    if (Math.abs(above()) > 0.35 || flat(top()) > radius + 0.45) {
      throw new Error(`Missed the jump to ${this.at(top())}: ${above().toFixed(2)} m above, ${flat(top()).toFixed(2)} m beside`);
    }
  }

  private at(point: Vector3): string {
    return point.toArray().map((n) => n.toFixed(1)).join(' ');
  }
}
