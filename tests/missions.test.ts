import { Vector3 } from 'three';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PlaceId } from '../src/data/ids';
import { MISSIONS } from '../src/data/missions';
import { PLAYER, STEP } from '../src/game/config/tuning';
import type { GameManager } from '../src/game/GameManager';
import { tangent } from '../src/game/math';
import { closeResults, missionStatus } from '../src/game/missions/MissionManager';
import { Parcel } from '../src/game/missions/Parcel';
import { useDialogueStore } from '../src/store/dialogueStore';
import { useGameStore } from '../src/store/gameStore';
import { useMissionStore } from '../src/store/missionStore';
import { usePlayerStore } from '../src/store/playerStore';
import { intent, loadVerdant } from './helpers';

let game: GameManager;
beforeAll(async () => {
  game = await loadVerdant();
});
beforeEach(() => {
  usePlayerStore.setState({ coins: 0, totalXp: 0, stars: {} });
  useGameStore.setState({ phase: 'playing' });
  useMissionStore.setState({ result: null });
  game.missions.cancel();
  game.player.respawn();
});

const phase = () => useGameStore.getState().phase;
const prompt = () => useGameStore.getState().prompt;
const active = () => useMissionStore.getState().active;

function finishTalking() {
  for (let i = 0; i < 20 && phase() === 'dialogue'; i++) useDialogueStore.getState().advance();
}

/** Walks there like a player would, steering around whatever is in the way. Returns the seconds it took. */
function walkTo(goal: () => Vector3, reached: () => boolean, options: { sprint?: boolean; jump?: boolean } = {}): number {
  const { player } = game;
  let detour = 0;
  let detourSide = 1;
  const last = player.position.clone();
  for (let i = 0; i < 120 / STEP; i++) {
    if (i > 0 && reached()) return i * STEP;
    tangent(game.camera.heading.copy(goal()).sub(player.position), player.up);
    if (i % 30 === 29) {
      if (player.position.distanceTo(last) < 1) {
        detour = 50;
        detourSide = -detourSide;
      }
      last.copy(player.position);
    }
    if (detour-- > 0) game.camera.heading.applyAxisAngle(player.up, detourSide * 1.3);
    const close = goal().angleTo(player.position) * game.world.radius < 2.5;
    const jump = Boolean(options.jump) && close && i % 40 < 20;
    game.update(STEP + 1e-9, intent({ y: 1, sprint: options.sprint ?? true, jumpPressed: jump && i % 40 === 0, jumpHeld: jump }));
  }
  throw new Error(`Could not reach the goal, stuck near ${player.position.toArray().map((n) => n.toFixed(1))}`);
}

function goAndPress(place: PlaceId, label: string) {
  walkTo(() => game.places.position(place), () => prompt() === label);
  game.interact();
}

function acceptFrom(npc: 'bram' | 'tilda') {
  goAndPress(npc, `Talk to ${npc === 'bram' ? 'Bram' : 'Tilda'}`);
  expect(phase()).toBe('dialogue');
  finishTalking();
}

function result() {
  expect(phase()).toBe('results');
  const value = useMissionStore.getState().result!;
  closeResults();
  finishTalking();
  expect(phase()).toBe('playing');
  return value;
}

describe('Verdant deliveries, played on foot', () => {
  it('finishes all three missions from first hello to payment', () => {
    const { stars } = usePlayerStore.getState();
    expect(missionStatus('V1', null, stars)).toBe('available');
    expect(missionStatus('V2', null, stars)).toBe('locked');

    acceptFrom('bram');
    expect(active()).toMatchObject({ id: 'V1', status: 'accepted' });
    goAndPress('station-counter', 'Pick up fragile box');
    expect(active()).toMatchObject({ status: 'inProgress', carried: 1 });
    walkTo(() => game.places.position('old-tree'), () => active()!.bonusDone);
    goAndPress('momo', 'Deliver fragile box');
    finishTalking();
    expect(result()).toMatchObject({ id: 'V1', stars: 3, coins: 75, xp: 100, levelUp: 2 });

    acceptFrom('bram');
    expect(active()!.id).toBe('V2');
    goAndPress('station-counter', 'Pick up letters');
    goAndPress('north-mailbox', 'Post a letter');
    expect(active()).toMatchObject({ bonusDone: true, carried: 2 });
    goAndPress('momo-mailbox', 'Post a letter');
    goAndPress('tilda-mailbox', 'Post a letter');
    expect(result()).toMatchObject({ id: 'V2', stars: 3 });

    acceptFrom('tilda');
    expect(active()!.id).toBe('V3');
    for (let caught = 1; caught <= 5; caught++) {
      walkTo(() => game.nearestTarget ?? game.places.position('old-tree'), () => active()!.carried >= caught || active()!.step === 1, { jump: true });
    }
    expect(active()).toMatchObject({ step: 1, carried: 5, bonusDone: true });
    goAndPress('tilda', 'Deliver jar of bees');
    finishTalking();
    expect(result()).toMatchObject({ id: 'V3', stars: 3 });

    expect(usePlayerStore.getState()).toMatchObject({ coins: 225, totalXp: 300, stars: { V1: 3, V2: 3, V3: 3 } });
  });

  it('does nothing just because Pip arrived: E is always needed', () => {
    game.missions.accept('V1');
    goAndPress('station-counter', 'Pick up fragile box');
    walkTo(() => game.places.position('momo'), () => prompt() === 'Deliver fragile box');
    for (let i = 0; i < 180; i++) game.update(STEP + 1e-9, intent());
    expect(active()).toMatchObject({ id: 'V1', status: 'inProgress' });
    expect(phase()).toBe('playing');
  });

  it('puts the parcel before small talk when both are in reach', () => {
    game.missions.accept('V1');
    walkTo(() => game.places.position('bram'), () => game.places.position('bram').distanceTo(game.player.position) < 1.2
      || prompt() === 'Pick up fragile box');
    walkTo(() => game.places.position('station-counter'), () => prompt() === 'Pick up fragile box');
    const { position } = game.player;
    expect(game.places.position('station-counter').distanceTo(position)).toBeLessThan(2.4);
    expect(game.places.nearest(position, (id) => id === 'bram')).toBe('bram');
  });

  it('can be declined, cancelled and started again', () => {
    goAndPress('bram', 'Talk to Bram');
    useDialogueStore.getState().decline();
    expect(active()).toBeNull();
    acceptFrom('bram');
    game.missions.cancel();
    expect(active()).toBeNull();
    game.update(STEP + 1e-9, intent());
    expect(game.nearestTarget).toBeNull();
    acceptFrom('bram');
    expect(active()!.id).toBe('V1');
  });

  it('pays only for new stars when repeated', () => {
    const { finishMission } = usePlayerStore.getState();
    expect(finishMission('V1', 1, MISSIONS.V1.reward)).toEqual({ coins: 50, xp: 100 });
    expect(finishMission('V1', 3, MISSIONS.V1.reward)).toEqual({ coins: 25, xp: 0 });
    expect(finishMission('V1', 2, MISSIONS.V1.reward)).toEqual({ coins: 0, xp: 0 });
    expect(usePlayerStore.getState().stars.V1).toBe(3);
  });

  it('leaves the highest bee out of reach without a jump, and every other bee catchable on foot', () => {
    const point = new Vector3();
    const chest = PLAYER.height / 2;
    const reachable = game.critters.spots.map((spot, i) => {
      for (let t = 0; t < 12; t += 0.05) {
        game.critters.positionAt(i, t, point);
        const dir = point.clone().normalize();
        if (point.length() - game.surface.radiusAt(dir) - chest < PLAYER.pickupRadius) return true;
      }
      return spot.height < 0;
    });
    expect(reachable).toEqual([true, true, true, true, false]);
  });
});

describe('parcel traits', () => {
  const jump = (held: boolean) => {
    let worst = 0;
    for (let i = 0; i < 90; i++) {
      game.update(STEP + 1e-9, intent({ jumpPressed: i === 0, jumpHeld: held }));
      worst = Math.max(worst, game.player.landingImpact);
    }
    return worst;
  };

  it('fragile: a full jump hurts, a short hop does not', () => {
    const soft = jump(false);
    const hard = jump(true);
    const parcel = new Parcel({ kind: 'fragile' });
    expect(soft).toBeGreaterThan(0);
    expect(parcel.land(soft)).toBe(false);
    expect(parcel.land(hard)).toBe(true);
    expect(parcel.condition).toBeCloseTo(2 / 3);
    parcel.land(hard);
    parcel.land(hard);
    expect(parcel.condition).toBe(0);
    expect(parcel.land(hard)).toBe(false);
  });

  it('melting: loses condition over its lifetime', () => {
    const parcel = new Parcel({ kind: 'melting', seconds: 10 });
    for (let i = 0; i < 300; i++) parcel.update(STEP);
    expect(parcel.condition).toBeCloseTo(0.5);
  });

  it('heavy: lowers jumps and sprints but not walking', () => {
    const parcel = new Parcel({ kind: 'heavy' });
    game.player.jumpScale = parcel.jump;
    game.player.sprintScale = parcel.sprint;
    const base = game.player.position.length();
    let peak = 0;
    for (let i = 0; i < 60; i++) {
      game.update(STEP + 1e-9, intent({ jumpPressed: i === 0, jumpHeld: true }));
      peak = Math.max(peak, game.player.position.length() - base);
    }
    game.player.jumpScale = game.player.sprintScale = 1;
    expect(peak).toBeGreaterThan(PLAYER.jumpHeight * 0.55);
    expect(peak).toBeLessThan(PLAYER.jumpHeight * 0.72);
  });

  it('alive: warns, then hops every 6 to 10 seconds', () => {
    const parcel = new Parcel({ kind: 'alive' });
    let since = 0;
    let warned = 0;
    let hops = 0;
    for (let i = 0; i < 60 / STEP; i++) {
      since += STEP;
      if (parcel.wriggling) warned += STEP;
      if (!parcel.update(STEP)) continue;
      expect(since).toBeGreaterThan(5.9);
      expect(since).toBeLessThan(10.1);
      expect(warned).toBeCloseTo(0.7, 1);
      since = warned = 0;
      hops++;
    }
    expect(hops).toBeGreaterThanOrEqual(5);

    game.update(STEP + 1e-9, intent());
    game.player.hop();
    game.update(STEP + 1e-9, intent());
    expect(game.player.grounded).toBe(false);
  });
});
