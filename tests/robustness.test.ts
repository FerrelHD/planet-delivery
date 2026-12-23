import { Quaternion, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MissionId } from '../src/data/ids';
import { MISSION_LIST } from '../src/data/missions';
import { PLANETS } from '../src/data/planets';
import { STEP } from '../src/game/config/tuning';
import { placeProp, type GameManager } from '../src/game/GameManager';
import { createRng, randomDirection, tangent } from '../src/game/math';
import { PROP_COLLIDERS } from '../src/game/props/colliders';
import { SAVE_KEY, startSaving, takeResumable } from '../src/game/save/SaveManager';
import type { PropInstance } from '../src/game/worlds/types';
import { useGameStore } from '../src/store/gameStore';
import { useMissionStore } from '../src/store/missionStore';
import { newProgress, usePlayerStore } from '../src/store/playerStore';
import { clearance, intent, loadPlanet, phase } from './helpers';

const everyStar = () => Object.fromEntries(MISSION_LIST.map(({ id }) => [id, 1])) as Record<MissionId, number>;

beforeEach(() => {
  usePlayerStore.setState(newProgress());
  useMissionStore.setState({ active: null, result: null });
  useGameStore.setState({ phase: 'playing', planet: 'verdant' });
});

describe('uneven frames', () => {
  /** Sprints for six seconds with a jump every second, on a screen that draws `frame` seconds at a time. */
  const play = async (frame: (n: number) => number) => {
    const game = await loadPlanet('verdant', false);
    let time = 0;
    let nextJump = 0.5;
    let held = 0;
    let highest = 0;
    for (let n = 0; time < 6; n++) {
      const dt = frame(n);
      const jumpPressed = time >= nextJump;
      if (jumpPressed) {
        nextJump += 1;
        held = time + 0.4;
      }
      game.update(dt, intent({ y: 1, sprint: true, jumpPressed, jumpHeld: time < held }));
      time += dt;
      highest = Math.max(highest, clearance(game));
      expect(clearance(game)).toBeGreaterThan(-1e-3);
    }
    const end = game.player.position.clone();
    game.dispose();
    return { end, highest };
  };

  it('play the same at 30, 60, 75 and 144 frames per second, and with hiccups', async () => {
    const usual = await play(() => 1 / 60);
    const rates = [() => 1 / 30, () => 1 / 75, () => 1 / 144, (n: number) => (n % 9 === 0 ? 0.045 : 1 / 70)];
    for (const rate of rates) {
      const { end, highest } = await play(rate);
      expect(end.distanceTo(usual.end)).toBeLessThan(1.5);
      expect(Math.abs(highest - usual.highest)).toBeLessThan(0.25);
    }
  });

  it('do not throw Pip across the planet after a long freeze', async () => {
    const game = await loadPlanet('verdant', false);
    game.update(1 / 60, intent());
    const before = game.player.position.clone();
    game.update(30, intent({ y: 1, sprint: true }));
    expect(game.player.position.distanceTo(before)).toBeLessThan(2);
    game.dispose();
  });
});

describe('closing the page during a delivery', () => {
  let stop = () => {};
  afterEach(() => stop());

  it.each(MISSION_LIST.map((mission) => [mission.id, mission] as const))('%s is offered again at its first step', async (id, mission) => {
    const items = new Map<string, string>();
    const storage = {
      getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
    } as unknown as Storage;
    takeResumable();
    stop = startSaving(() => storage);
    // Only what is needed to get this far, so the save must also pass its own checks.
    const needed = MISSION_LIST.filter((other) => mission.requires.includes(other.id)
      || (other.main && PLANETS.findIndex((p) => p.id === other.planet) < PLANETS.findIndex((p) => p.id === mission.planet)));
    usePlayerStore.setState({ stars: Object.fromEntries(needed.map((other) => [other.id, 1])) });
    const game = await loadPlanet(mission.planet);
    game.missions.accept(id);
    game.dispose();
    stop();

    expect(JSON.parse(items.get(SAVE_KEY)!)).toMatchObject({ planet: mission.planet, delivery: id });
    usePlayerStore.setState(newProgress());
    useMissionStore.setState({ active: null });
    useGameStore.setState({ planet: 'verdant' });
    stop = startSaving(() => storage);
    expect(useGameStore.getState().planet).toBe(mission.planet);
    expect(takeResumable()).toBe(id);
    const again = await loadPlanet(mission.planet);
    again.missions.accept(id);
    expect(useMissionStore.getState().active).toMatchObject({ id, step: 0, carried: 0, status: 'accepted' });
    again.dispose();
  });
});

describe('five minutes of careless play', () => {
  const position = new Vector3();
  const rotation = new Quaternion();

  /** How deep a point is inside the box and cylinder shapes of a prop. */
  function depthInside(game: GameManager, prop: PropInstance, point: Vector3): number {
    placeProp(prop, game.bodies, position, rotation);
    const local = point.clone().sub(position).applyQuaternion(rotation.clone().invert()).divideScalar(prop.scale);
    let deepest = 0;
    for (const spec of PROP_COLLIDERS[prop.kind]) {
      if (spec.shape !== 'box' && spec.shape !== 'cylinder') continue;
      const [x, y, z] = [local.x - spec.at[0], local.y - spec.at[1], local.z - spec.at[2]];
      const depth = spec.shape === 'box'
        ? Math.min(spec.half[0] - Math.abs(x), spec.half[1] - Math.abs(y), spec.half[2] - Math.abs(z))
        : Math.min(spec.radius - Math.hypot(x, z), spec.halfHeight - Math.abs(y));
      deepest = Math.max(deepest, depth);
    }
    return deepest * prop.scale;
  }

  // With every upgrade, because high jumps and high speed reach the odd corners.
  it.each(PLANETS.map(({ id }) => id))('%s: Pip never ends up inside anything', async (planet) => {
    usePlayerStore.setState({ stars: everyStar(), upgrades: { boots: 3, magnet: 3, stabilizer: 3, speed: 3 } });
    const game = await loadPlanet(planet);
    const rng = createRng(planet.length * 31);
    const solid = game.world.props.filter((prop) => PROP_COLLIDERS[prop.kind].length > 0);
    const heading = new Vector3();
    let resting = 0;
    let airborne = 0;
    for (let i = 0; i < 300 / STEP; i++) {
      if (i % 110 === 0) heading.copy(randomDirection(rng));
      if (i % 1500 === 0) {
        // Another part of the planet, at least three metres from anything solid.
        let start = randomDirection(rng);
        while (solid.some((prop) => prop.dir.angleTo(start) * game.world.radius < 3.5)) start = randomDirection(rng);
        game.player.spawn(start, tangent(randomDirection(rng), start));
      }
      tangent(game.camera.heading.copy(heading), game.player.up);
      game.update(STEP + 1e-9, intent({ y: 1, sprint: rng() > 0.2, jumpPressed: i % 137 === 0, jumpHeld: i % 137 < 25 }));
      airborne = game.player.grounded ? 0 : airborne + 1;
      resting += Number(game.player.grounded);
      expect(airborne, `stuck in the air at ${game.player.position.toArray()}`).toBeLessThan(600);
      expect(clearance(game)).toBeGreaterThan(-1e-3);
      if (i % 5) continue;
      const chest = game.player.position.clone().addScaledVector(game.player.up, 0.65);
      for (const prop of solid) {
        placeProp(prop, game.bodies, position, rotation);
        if (position.distanceTo(chest) > 8) continue;
        expect(depthInside(game, prop, chest), `inside a ${prop.kind} at ${chest.toArray()}`).toBeLessThan(0.05);
      }
    }
    expect(resting).toBeGreaterThan(3000);
    expect(phase()).toBe('playing');
    game.dispose();
  });
});

it('loads planets again and again without running out of physics memory', async () => {
  for (let round = 0; round < 12; round++) {
    for (const { id } of PLANETS) {
      const game = await loadPlanet(id);
      game.update(STEP + 1e-9, intent());
      game.dispose();
    }
  }
});
