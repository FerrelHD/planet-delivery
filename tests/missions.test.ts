import { Vector3 } from 'three';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MISSIONS } from '../src/data/missions';
import { kindOf, TREASURES } from '../src/data/treasures';
import { PLAYER, STEP } from '../src/game/config/tuning';
import type { GameManager } from '../src/game/GameManager';
import { missionStatus } from '../src/game/missions/MissionManager';
import { Parcel } from '../src/game/missions/Parcel';
import { useDialogueStore } from '../src/store/dialogueStore';
import { useGameStore } from '../src/store/gameStore';
import { useMissionStore } from '../src/store/missionStore';
import { newProgress, usePlayerStore } from '../src/store/playerStore';
import { active, Bot, finishTalking, intent, loadVerdant, phase, prompt } from './helpers';

let game: GameManager;
beforeAll(async () => {
  game = await loadVerdant();
});
beforeEach(() => {
  usePlayerStore.setState(newProgress());
  useGameStore.setState({ phase: 'playing' });
  useMissionStore.setState({ result: null });
  game.missions.cancel();
  game.player.respawn();
});

const walkTo: Bot['walkTo'] = (...args) => new Bot(game).walkTo(...args);
const goAndPress: Bot['goAndPress'] = (...args) => new Bot(game).goAndPress(...args);
const acceptFrom: Bot['accept'] = (npc) => new Bot(game).accept(npc);
const result = () => new Bot(game).result();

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

    // Whatever was picked up along the way is paid on top.
    const { coins, totalXp, stars: earned, found } = usePlayerStore.getState();
    const finds = found.map((id) => TREASURES[kindOf(id)]);
    expect(earned).toEqual({ V1: 3, V2: 3, V3: 3 });
    expect(coins - finds.reduce((sum, find) => sum + find.coins, 0)).toBe(225);
    expect(totalXp - finds.reduce((sum, find) => sum + find.xp, 0)).toBe(300);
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
    expect(game.targets).toEqual([game.places.position('bram')]);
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
