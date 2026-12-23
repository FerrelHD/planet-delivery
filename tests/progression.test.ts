import { Quaternion, Vector3 } from 'three';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PlanetId } from '../src/data/ids';
import { MISSION_LIST } from '../src/data/missions';
import { PLANETS } from '../src/data/planets';
import { ALL_TREASURES, kindOf, LETTERS, STAMPS, TREASURE_KINDS, TREASURES, treasuresOn, type TreasureId } from '../src/data/treasures';
import { MAX_UPGRADE, NO_UPGRADES, UPGRADE_PRICES, UPGRADES, type UpgradeLevels } from '../src/data/upgrades';
import { PLAYER, STEP } from '../src/game/config/tuning';
import type { GameManager } from '../src/game/GameManager';
import { tangent } from '../src/game/math';
import { levelFor, MAX_LEVEL } from '../src/game/progression/XPSystem';
import { useGameStore } from '../src/store/gameStore';
import { useMissionStore } from '../src/store/missionStore';
import { coinsForStars, newProgress, usePlayerStore } from '../src/store/playerStore';
import { Bot, clearance, intent, loadPlanet, run } from './helpers';

const upgrade = (levels: Partial<UpgradeLevels>) => usePlayerStore.setState({ upgrades: { ...NO_UPGRADES, ...levels } });
const reset = () => {
  usePlayerStore.setState(newProgress());
  useMissionStore.setState({ active: null, result: null });
};

describe('the economy', () => {
  it('has enough coins for every upgrade without perfect play', () => {
    const missions = MISSION_LIST.reduce((sum, { reward }) => sum + coinsForStars(reward.coins, 3), 0);
    const treasures = [...ALL_TREASURES].reduce((sum, id) => sum + TREASURES[kindOf(id as TreasureId)].coins, 0);
    const prices = UPGRADES.length * UPGRADE_PRICES.reduce((sum, price) => sum + price, 0);
    expect([missions, treasures, prices]).toEqual([2475, 800, 2880]);
  });

  it('can reach the highest level', () => {
    const xp = MISSION_LIST.reduce((sum, { reward }) => sum + reward.xp, 0);
    const finds = [...ALL_TREASURES].reduce((sum, id) => sum + TREASURES[kindOf(id as TreasureId)].xp, 0);
    expect(levelFor(xp + finds).level).toBe(MAX_LEVEL);
  });

  it('sells upgrades one level at a time, and never on credit', () => {
    usePlayerStore.setState({ ...newProgress(), coins: 330 });
    const { buyUpgrade } = usePlayerStore.getState();
    expect([buyUpgrade('boots'), buyUpgrade('boots'), buyUpgrade('boots')]).toEqual([true, true, false]);
    expect(usePlayerStore.getState()).toMatchObject({ coins: 10, upgrades: { boots: 2 } });
    usePlayerStore.setState({ coins: 5000 });
    expect([buyUpgrade('boots'), buyUpgrade('boots')]).toEqual([true, false]);
    expect(usePlayerStore.getState()).toMatchObject({ coins: 4600, upgrades: { boots: MAX_UPGRADE } });
  });

  it('pays for a treasure only once', () => {
    reset();
    usePlayerStore.getState().find('dusty-token-1');
    usePlayerStore.getState().find('dusty-token-1');
    expect(usePlayerStore.getState()).toMatchObject({ coins: 60, totalXp: 20, found: ['dusty-token-1'] });
  });

  it('has words for every letter and stamp', () => {
    for (const { id } of PLANETS) {
      for (const letter of treasuresOn(id, 'letter')) expect(LETTERS[letter], letter).toBeDefined();
      for (const stamp of treasuresOn(id, 'stamp')) expect(STAMPS[stamp], stamp).toBeDefined();
    }
  });
});

describe('upgrades change how Pip moves', () => {
  let game: GameManager;
  beforeAll(async () => {
    game = await loadPlanet('verdant', false);
    useGameStore.setState({ phase: 'playing' });
  });
  afterAll(() => game.dispose());
  beforeEach(() => {
    reset();
    game.player.respawn();
  });

  const jumpHeight = () => {
    let best = 0;
    run(game, 1.6, (i) => intent({ jumpPressed: i === 0, jumpHeld: true }), () => (best = Math.max(best, clearance(game))));
    return best;
  };
  const topSpeed = (sprint: boolean) => {
    run(game, 1.5, () => intent({ y: 1, sprint }));
    return game.player.speed;
  };

  it('Rocket Boots', () => {
    for (let level = 0; level <= MAX_UPGRADE; level++) {
      upgrade({ boots: level });
      game.player.respawn();
      expect(jumpHeight()).toBeCloseTo(UPGRADES[0].values[level], 0.5);
    }
  });

  it('Speed Module', () => {
    expect(topSpeed(false)).toBeCloseTo(PLAYER.walkSpeed, 1);
    upgrade({ speed: 3 });
    expect(topSpeed(false)).toBeCloseTo(PLAYER.walkSpeed * 1.25, 1);
    expect(topSpeed(true)).toBeCloseTo(PLAYER.sprintSpeed * 1.25, 1);
  });

  it('Magnet Backpack', () => {
    const coin = game.collectibles.treasures[0];
    const standAt = (metres: number) => {
      const side = tangent(new Vector3(0.2, 1, 0.4), coin.up).multiplyScalar(metres);
      game.player.spawn(coin.position.clone().add(side).normalize(), side);
    };
    standAt(4);
    run(game, 1, () => intent());
    expect(coin.taken).toBe(false);
    upgrade({ magnet: 2 });
    run(game, 1.5, () => intent());
    expect(coin.taken).toBe(true);
    expect(usePlayerStore.getState().found).toContain('verdant-coin-1');
  });
});

describe('the Gravity Stabilizer', () => {
  it('gives back control inside a bubble', async () => {
    reset();
    const game = await loadPlanet('vortex', false);
    const speedAfter = (stabilizer: number) => {
      upgrade({ stabilizer });
      const { dir } = game.world.zones![0];
      game.player.spawn(dir, tangent(new Vector3(0, 1, 0), dir));
      run(game, 0.2, () => intent({ y: 1, sprint: true }));
      return game.player.speed;
    };
    const [none, best] = [speedAfter(0), speedAfter(3)];
    expect(best).toBeGreaterThan(none * 2);
    game.dispose();
  });
});

describe.each(PLANETS.map(({ id }) => id))('treasures on %s', (planet) => {
  let game: GameManager;
  beforeAll(async () => {
    reset();
    game = await loadPlanet(planet);
    useGameStore.setState({ phase: 'playing' });
  });
  afterAll(() => game.dispose());
  afterEach(reset);

  it('are all there, once each', () => {
    const ids = game.collectibles.treasures.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual(TREASURE_KINDS.flatMap((kind) => treasuresOn(planet, kind)).sort());
  });

  /** These are on top of something. The climbs themselves are played in the mission tests and below. */
  const CLIMB: Partial<Record<string, string[]>> = {
    verdant: ['verdant-coin-12', 'verdant-coin-13', 'verdant-stamp-2'],
    dusty: ['dusty-coin-17', 'dusty-coin-18', 'dusty-stamp-1'],
    glacia: ['glacia-coin-14', 'glacia-coin-15', 'glacia-coin-16', 'glacia-coin-17', 'glacia-stamp-2'],
  };

  it('can be picked up without upgrades', () => {
    const missed: string[] = [];
    for (const [i, treasure] of game.collectibles.treasures.entries()) {
      const { on = 0 } = game.world.treasures[i];
      if (on || treasure.taken || CLIMB[planet]?.includes(treasure.id)) continue;
      const goal = treasure.position.clone();
      for (let side = 0; side < 8 && !treasure.taken; side++) {
        const away = tangent(new Vector3(0.3, 1, 0.2), treasure.up).applyAxisAngle(treasure.up, (side * Math.PI) / 4);
        game.player.spawn(goal.clone().addScaledVector(away, 5).normalize(), away.negate());
        let pressed = 0;
        for (let t = 0; t < 7 / STEP && !treasure.taken; t++) {
          const { player } = game;
          const flat = goal.clone().sub(player.position);
          flat.addScaledVector(player.up, -flat.dot(player.up));
          if (flat.length() > 0.3) tangent(game.camera.heading.copy(flat), player.up);
          // Only as high as needed: a coin at knee height takes no jump.
          const jump = player.grounded && flat.length() < 2.5 && t - pressed > 40;
          if (jump) pressed = t;
          game.update(STEP + 1e-9, intent({ y: flat.length() > 0.3 ? 1 : 0, jumpPressed: jump, jumpHeld: true }));
        }
      }
      if (!treasure.taken) missed.push(treasure.id);
    }
    expect(missed).toEqual([]);
  });
});

describe('treasures that take a climb', () => {
  let game: GameManager;
  let bot: Bot;
  const visit = async (planet: PlanetId) => {
    reset();
    game = await loadPlanet(planet);
    useGameStore.setState({ phase: 'playing' });
    bot = new Bot(game);
  };
  afterEach(() => {
    game.dispose();
    reset();
  });
  const found = (id: string) => () => usePlayerStore.getState().found.includes(id as TreasureId);
  const near = (point: () => Vector3, metres: number) => () => point().distanceTo(game.player.position) < metres;
  /** Strolls over to a treasure on the same roof or rock. */
  const fetch = (...ids: string[]) => {
    for (const id of ids) {
      const treasure = game.collectibles.treasures.find((entry) => entry.id === id)!;
      const goal = treasure.position.clone();
      bot.walkTo(() => goal, found(id), { sprint: false, seconds: 12 });
    }
  };
  const top = (kind: string, index: number, height = 0) => {
    const prop = game.world.props.filter((entry) => entry.kind === kind)[index];
    const point = game.surface.pointAt(prop.dir, (prop.lift ?? 0) + height * prop.scale, new Vector3());
    return () => point;
  };
  const platform = (index: number) => {
    const point = new Vector3();
    return () => {
      game.platforms.poseAt(index, game.time, point, new Quaternion());
      return point;
    };
  };

  it('the station roof and the roof of the beekeeper', async () => {
    await visit('verdant');
    const big = top('crate', 1, 0.95);
    bot.walkTo(big, near(big, 3.4));
    bot.hopOnto(big, 0.7, { sprint: false });
    const roof = game.surface.pointAt(game.world.treasures[12].dir, 2.92, new Vector3());
    bot.walkTo(() => roof, found('verdant-coin-13'), { jump: true, seconds: 12 });
    fetch('verdant-coin-12');

    const crate = top('crate', 4, 0.95);
    bot.walkTo(crate, near(crate, 3.4));
    bot.hopOnto(crate, 0.7, { sprint: false });
    const ridge = top('house', 1, 3.5);
    bot.hopOnto(ridge, 1.9, { sprint: false });
    expect(found('verdant-stamp-2')()).toBe(true);
  });

  it('the finish tower', async () => {
    await visit('dusty');
    bot.walkTo(top('pillar', 0), near(top('pillar', 0), 3));
    bot.hopOnto(top('pillar', 0), 1.1, { sprint: false });
    bot.hopOnto(top('pillar', 1), 1.1, { sprint: false });
    bot.hopOnto(platform(0), 1.1, { ready: near(platform(0), 4.3), sprint: false });
    bot.hopOnto(platform(1), 1.1, { ready: near(platform(1), 4.2), sprint: false });
    bot.hopOnto(top('mesa', 0), 2.8, { ready: near(top('mesa', 0), 5), sprint: false });
    fetch('dusty-coin-17', 'dusty-coin-18', 'dusty-stamp-1');
  });

  it('the summit', async () => {
    await visit('glacia');
    bot.walkTo(top('pillar', 0), near(top('pillar', 0), 3));
    bot.hopOnto(top('pillar', 0), 1.1, { sprint: false });
    bot.hopOnto(top('pillar', 1), 1.1, { sprint: false });
    bot.hopOnto(platform(0), 1.2, { ready: near(platform(0), 4.3), sprint: false });
    bot.hopOnto(top('pillar', 2), 1.1, { ready: near(top('pillar', 2), 5) });
    bot.hopOnto(top('mesa', 0), 2.8);
    fetch('glacia-coin-14', 'glacia-coin-15', 'glacia-coin-16', 'glacia-coin-17');
  });

  it('the stamp over the ice arch needs an upgrade, and the first magnet is enough', async () => {
    await visit('glacia');
    const { position } = game.collectibles.treasures.find(({ id }) => id === 'glacia-stamp-2')!;
    const goal = position.clone();
    const tryIt = () => {
      const side = tangent(new Vector3(0.3, 1, 0.2), goal.clone().normalize());
      game.player.spawn(goal.clone().addScaledVector(side, 1).normalize(), side);
      for (let i = 0; i < 90; i++) game.update(STEP + 1e-9, intent({ jumpPressed: i === 0, jumpHeld: true }));
      return found('glacia-stamp-2')();
    };
    expect(tryIt()).toBe(false);
    upgrade({ magnet: 1 });
    expect(tryIt()).toBe(true);
  });

  it('both floating rocks', async () => {
    await visit('vortex');
    const { dir } = game.world.islets![0];
    const flip = (body: number, from: Vector3) => {
      bot.walkTo(() => from, near(() => from, 1.2), { sprint: false });
      for (let i = 0; i < 90 && game.player.body !== game.bodies[body]; i++) {
        game.update(STEP + 1e-9, intent({ jumpPressed: i % 45 === 0, jumpHeld: true }));
      }
      expect(game.player.body).toBe(game.bodies[body]);
      bot.wait(3, () => game.player.grounded);
    };
    const onRocks = game.collectibles.treasures.filter((_, i) => game.world.treasures[i].on);
    const ids = (body: number) => onRocks.filter((treasure) => game.world.treasures[game.collectibles.treasures.indexOf(treasure)].on === body).map(({ id }) => id);
    expect(onRocks).toHaveLength(7);
    flip(1, game.surface.pointAt(dir, 0, new Vector3()));
    fetch(...ids(1));
    flip(2, game.bodies[1].pointAt(dir, 0, new Vector3()));
    fetch(...ids(2));
  });
});
