import { Quaternion, Vector3 } from 'three';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { MissionId, PlaceId, PlanetId } from '../src/data/ids';
import { MISSION_LIST, MISSIONS } from '../src/data/missions';
import { PLANETS } from '../src/data/planets';
import { STEP } from '../src/game/config/tuning';
import type { GameManager } from '../src/game/GameManager';
import { createRng, randomDirection, tangent } from '../src/game/math';
import { isUnlocked, missionsOn, nextGoal } from '../src/game/progression/PlanetUnlocks';
import { SCENES } from '../src/data/story';
import { treasureId } from '../src/data/treasures';
import { useGameStore } from '../src/store/gameStore';
import { useMissionStore } from '../src/store/missionStore';
import { usePlayerStore } from '../src/store/playerStore';
import { useStoryStore } from '../src/store/storyStore';
import { active, Bot, clearance, finishTalking, intent, loadPlanet, phase, prompt } from './helpers';

/** Main missions of every planet before this one, each with a single star. */
function starsBefore(planet: PlanetId) {
  const stars: Partial<Record<MissionId, number>> = {};
  for (const { id } of PLANETS.slice(0, PLANETS.findIndex((entry) => entry.id === planet))) {
    for (const mission of missionsOn(id)) if (mission.main) stars[mission.id] = 1;
  }
  return stars;
}

let game: GameManager;
let bot: Bot;

function onPlanet(planet: PlanetId) {
  beforeAll(async () => {
    usePlayerStore.setState({ coins: 0, totalXp: 0, stars: starsBefore(planet), story: [], found: [] });
    useMissionStore.setState({ active: null, result: null });
    game = await loadPlanet(planet);
    bot = new Bot(game);
    useGameStore.setState({ phase: 'playing' });
  });
  afterAll(() => game.dispose());
}

const top = (kind: 'pillar' | 'mesa', index = 0) => {
  const prop = game.world.props.filter((entry) => entry.kind === kind)[index];
  const point = game.surface.pointAt(prop.dir, prop.lift ?? 0, new Vector3());
  return () => point;
};
const platform = (index: number) => {
  const point = new Vector3();
  const rotation = new Quaternion();
  return () => {
    game.platforms.poseAt(index, game.time, point, rotation);
    return point;
  };
};

const near = (point: () => Vector3, metres: number) => () => point().distanceTo(game.player.position) < metres;
const spot = (id: PlaceId) => () => game.places.position(id);

/** Walks under or over another rock and jumps until its gravity takes over. */
function flipTo(body: number, from: () => Vector3): void {
  bot.walkTo(from, near(from, 1.2), { sprint: false });
  bot.wait(0.4);
  for (let i = 0; i < 90 && game.player.body !== game.bodies[body]; i++) {
    game.update(STEP + 1e-9, intent({ jumpPressed: i === 0, jumpHeld: true }));
  }
  expect(game.player.body, 'gravity flipped').toBe(game.bodies[body]);
  bot.wait(3, () => game.player.grounded);
  expect(game.player.grounded).toBe(true);
}

describe('Dusty', () => {
  onPlanet('dusty');

  it('D1: the ice cream arrives before it melts', () => {
    bot.accept('nana');
    bot.goAndPress('nana-cooler', 'Pick up ice cream');
    bot.walkTo(spot('carl'), () => active()!.bonusDone);
    bot.goAndPress('rusty', 'Deliver ice cream');
    finish('D1', 3);
  });

  it('D2: the depot stays off the map until Pip is close', () => {
    bot.accept('rusty');
    bot.goAndPress('rusty-hook', 'Pick up old key');
    game.update(STEP + 1e-9, intent());
    expect(game.nearestTarget).toBeNull();
    bot.goAndPress('old-depot', 'Unlock the depot');
    expect(finish('D2').opened).toBe('glacia');
  });

  it('D3: an anvil goes up the finish tower without any upgrade', () => {
    bot.accept('carl');
    bot.goAndPress('carl-crate', 'Pick up anvil');
    expect(game.player.jumpScale).toBeLessThan(1);
    const [first, second] = [top('pillar', 0), top('pillar', 1)];
    bot.walkTo(first, near(first, 3));
    bot.hopOnto(first, 1.1, { sprint: false });
    bot.hopOnto(second, 1.1, { sprint: false });
    bot.hopOnto(platform(0), 1.1, { ready: near(platform(0), 4.3), sprint: false });
    bot.hopOnto(platform(1), 1.1, { ready: near(platform(1), 4.2), sprint: false });
    bot.hopOnto(top('mesa'), 2.8, { ready: near(top('mesa'), 5), sprint: false });
    bot.goAndPress('finish-tower', 'Put down the anvil');
    finish('D3');
  });
});

describe('Glacia', () => {
  onPlanet('glacia');

  it('G1: the globe crosses the lake', () => {
    bot.accept('brrt');
    bot.goAndPress('brrt-table', 'Pick up snow globe');
    bot.walkTo(spot('lake-centre'), () => active()!.bonusDone);
    bot.goAndPress('ollie', 'Deliver snow globe');
    finish('G1', 3);
  });

  it('G2: all four bundles can be reached', () => {
    bot.accept('brrt');
    const lone = top('pillar', 3);
    for (let caught = 1; caught <= 4; caught++) {
      bot.walkTo(() => game.nearestTarget ?? lone(), () => active()!.carried >= caught || active()!.step === 1, { jump: true });
    }
    bot.goAndPress('brrt', 'Deliver frozen letters');
    expect(finish('G2').opened).toBe('vortex');
  });

  it('G3: the peak can be climbed in time', () => {
    bot.accept('ollie');
    bot.goAndPress('ollie-box', 'Pick up postcard');
    const [first, second, last] = [top('pillar', 0), top('pillar', 1), top('pillar', 2)];
    bot.walkTo(first, near(first, 3));
    bot.hopOnto(first, 1.1, { sprint: false });
    bot.hopOnto(second, 1.1, { sprint: false });
    bot.hopOnto(platform(0), 1.2, { ready: near(platform(0), 4.3), sprint: false });
    bot.hopOnto(last, 1.1, { ready: near(last, 5) });
    bot.hopOnto(top('mesa'), 2.8);
    bot.goAndPress('summit-mailbox', 'Post the card');
    finish('G3');
  });

  it('G3: too late means the card is back in the box', () => {
    game.missions.accept('G3');
    game.player.respawn();
    bot.goAndPress('ollie-box', 'Pick up postcard');
    bot.wait(MISSIONS.G3.limit!.seconds + 1, () => phase() === 'dialogue');
    expect(phase()).toBe('dialogue');
    expect(active()).toMatchObject({ id: 'G3', step: 0, status: 'accepted', seconds: 0 });
    game.missions.cancel();
    useGameStore.setState({ phase: 'playing' });
  });
});

describe('Vortex', () => {
  onPlanet('vortex');
  /** The ground right under Zob's rock, and the points of the rock facing the ground and the sky. */
  const under = () => game.surface.pointAt(game.world.islets![0].dir, 0, new Vector3());
  const facingGround = () => game.bodies[1].pointAt(game.world.islets![0].dir.clone().negate(), 0, new Vector3());
  const facingSky = () => game.bodies[1].pointAt(game.world.islets![0].dir, 0, new Vector3());

  it('X1: a bean goes to someone on the ceiling', () => {
    bot.accept('zib');
    bot.goAndPress('zib-crate', 'Pick up jumping beans');
    flipTo(1, under);
    bot.goAndPress('zob', 'Give Zob a bean');
    talk();
    flipTo(0, facingGround);
    bot.goAndPress('orbit', 'Give Madame Orbit a bean');
    talk();
    bot.goAndPress('far-mailbox', 'Post a bean');
    expect(finish('X1').bonus.done).toBe(true);
  });

  it('X2: the antennas can be turned to the tower', () => {
    bot.accept('orbit');
    for (const dial of ['antenna-1', 'antenna-2', 'antenna-3'] as const) {
      while (!game.puzzle.isAligned(dial)) {
        bot.goAndPress(dial, 'Turn the antenna');
        game.update(STEP + 1e-9, intent());
      }
    }
    bot.goAndPress('receiver', 'Pick up tape');
    bot.goAndPress('orbit', 'Deliver tape');
    expect(finish('X2').opened).toBe('eclipse');
  });

  it('X3: the trunk reaches the second rock with heavy jumps', () => {
    bot.accept('orbit');
    bot.goAndPress('orbit-trunk', 'Pick up heavy trunk');
    flipTo(1, under);
    flipTo(2, facingSky);
    bot.goAndPress('secret-rock', 'Put down the trunk');
    finish('X3');
  });
});

describe('Eclipse', () => {
  onPlanet('eclipse');
  const gate = (metres: number) => {
    const { dir, facing } = game.world.gate!;
    const point = dir.clone().multiplyScalar(game.world.radius).addScaledVector(tangent(facing.clone(), dir), metres);
    return game.surface.pointAt(point.normalize(), 0, new Vector3());
  };

  it('keeps The Sorter behind the gate until the crystals shine', () => {
    bot.walkTo(() => gate(1.5), near(() => gate(1.5), 1));
    expect(() => bot.walkTo(spot('sorter'), () => prompt() === 'Talk to The Sorter', { seconds: 25 })).toThrow();
  });

  it('E1: crystals light up from small to tall, and a mistake resets them', () => {
    bot.accept('umbra');
    bot.goAndPress('crystal-1', 'Light the crystal');
    bot.goAndPress('crystal-4', 'Light the crystal');
    expect(game.puzzle.lit.size).toBe(0);
    for (const id of ['crystal-1', 'crystal-2', 'crystal-3', 'crystal-4'] as const) bot.goAndPress(id, 'Light the crystal');
    bot.goAndPress('umbra', 'Deliver crystal light');
    expect(finish('E1').bonus.done).toBe(false);
    game.update(STEP + 1e-9, intent());
    expect(game.gateOpen).toBe(true);
  });

  it('E2: three heavy parts go back into the machine', () => {
    enter();
    bot.accept('sorter');
    leave();
    for (let found = 1; found <= 3; found++) {
      bot.walkTo(() => game.nearestTarget ?? gate(3), () => active()!.carried >= found || active()!.step === 1);
    }
    expect(game.player.jumpScale).toBeLessThan(1);
    enter();
    for (const id of ['socket-1', 'socket-2', 'socket-3'] as const) bot.goAndPress(id, 'Fit a part');
    finish('E2');
  });

  it('E3: the letter arrives', () => {
    leave();
    bot.accept('umbra');
    bot.goAndPress('letter-desk', 'Pick up letter');
    bot.goAndPress('echo', 'Ask Echo to sign');
    talk();
    enter();
    bot.goAndPress('sorter', 'Deliver letter');
    finishTalking();
    expect(bot.result('ending').id).toBe('E3');
    expect(MISSION_LIST.filter((mission) => mission.main).every(({ id }) => usePlayerStore.getState().stars[id])).toBe(true);
  });

  it('tells the ending once, then the credits, then lets Pip carry on', () => {
    for (let page = 1; page < SCENES.ending.pages.length; page++) useStoryStore.getState().next();
    expect(phase()).toBe('ending');
    useStoryStore.getState().next();
    expect(phase()).toBe('credits');
    useGameStore.getState().goBack();
    expect(phase()).toBe('playing');
    usePlayerStore.setState({ found: [] });
    expect(nextGoal('eclipse', usePlayerStore.getState())).toBeNull();
    bot.goAndPress('sorter', 'Talk to The Sorter');
    talk();
    expect(phase()).toBe('playing');
    // The Sorter may have offered an old delivery again.
    game.missions.cancel();
  });

  it('gives The Sorter its letters only when all fifteen are found', () => {
    const letters = PLANETS.flatMap(({ id }) => [1, 2, 3].map((n) => treasureId(id, 'letter', n)));
    usePlayerStore.setState({ found: letters.slice(1) });
    expect(nextGoal('eclipse', usePlayerStore.getState())).toBeNull();
    usePlayerStore.setState({ found: letters });
    expect(nextGoal('eclipse', usePlayerStore.getState())?.place).toBe('sorter');
    expect(nextGoal('verdant', usePlayerStore.getState())?.place).toBe('rocket');
    bot.goAndPress('sorter', 'Talk to The Sorter');
    talk();
    expect(phase()).toBe('letters');
    useStoryStore.getState().finish();
    expect(phase()).toBe('playing');
    expect(nextGoal('eclipse', usePlayerStore.getState())).toBeNull();
  });

  const enter = () => {
    bot.walkTo(() => gate(3), near(() => gate(3), 1.2));
    bot.walkTo(() => gate(-2), near(() => gate(-2), 1));
  };
  const leave = () => {
    bot.walkTo(() => gate(-2), near(() => gate(-2), 1.2));
    bot.walkTo(() => gate(3), near(() => gate(3), 1));
  };
});

function talk(): void {
  expect(phase()).toBe('dialogue');
  finishTalking();
}

/** Ends the talk at the door if there is one, and checks what was paid. */
function finish(id: MissionId, stars?: number) {
  finishTalking();
  const result = bot.result();
  expect(result.id).toBe(id);
  if (stars) expect(result.stars, JSON.stringify(result)).toBe(stars);
  return result;
}

describe('the story order', () => {
  it('opens planets one after the other, only with both main deliveries', () => {
    const stars: Partial<Record<MissionId, number>> = {};
    const open = () => PLANETS.filter(({ id }) => isUnlocked(id, stars)).map(({ id }) => id);
    expect(open()).toEqual(['verdant']);
    stars.V1 = 3;
    stars.V3 = 3;
    expect(open()).toEqual(['verdant']);
    stars.V2 = 1;
    expect(open()).toEqual(['verdant', 'dusty']);
    expect(nextGoal('verdant', { stars, story: [], found: [] })?.place).toBe('rocket');
    // Later missions alone never skip a planet.
    stars.G1 = stars.G2 = 1;
    expect(open()).toEqual(['verdant', 'dusty']);
    stars.D1 = stars.D2 = 1;
    expect(open()).toEqual(['verdant', 'dusty', 'glacia', 'vortex']);
  });

  it('has 15 missions, 3 on each planet, and flying away cancels the one in progress', async () => {
    expect(MISSION_LIST).toHaveLength(15);
    for (const { id } of PLANETS) expect(missionsOn(id)).toHaveLength(3);
    const verdant = await loadPlanet('verdant');
    verdant.missions.accept('V1');
    useGameStore.getState().travel('dusty');
    expect(active()).toBeNull();
    expect(useGameStore.getState()).toMatchObject({ planet: 'dusty', phase: 'travelling' });
    verdant.dispose();
  });
});

describe.each(PLANETS.map(({ id }) => id))('random running and jumping on %s', (planet) => {
  beforeEach(async () => {
    usePlayerStore.setState({ stars: {} });
    game = await loadPlanet(planet);
    useGameStore.setState({ phase: 'playing' });
  });

  it('lets Pip board the rocket from the landing site', () => {
    new Bot(game).goAndPress('rocket', 'Board the rocket', { seconds: 20 });
    expect(phase()).toBe('planets');
  });

  it('never sinks into the ground, falls off, or gets stuck', () => {
    const rng = createRng(9);
    const heading = new Vector3();
    let resting = 0;
    let stuck = 0;
    const last = game.player.position.clone();
    for (let i = 0; i < 150 / STEP; i++) {
      if (i % 80 === 0) heading.copy(randomDirection(rng));
      tangent(game.camera.heading.copy(heading), game.player.up);
      const jump = i % 47 < 14;
      game.update(STEP + 1e-9, intent({ y: 1, sprint: i % 400 < 260, jumpPressed: i % 47 === 0, jumpHeld: jump }));
      expect(clearance(game)).toBeGreaterThan(-1e-3);
      expect(clearance(game)).toBeLessThan(30);
      if (i % 240 === 239) {
        stuck = game.player.position.distanceTo(last) < 0.4 ? stuck + 1 : 0;
        expect(stuck, `stuck near ${last.toArray()}`).toBeLessThan(4);
        last.copy(game.player.position);
      }
      resting += Number(game.player.grounded);
    }
    expect(resting).toBeGreaterThan(1000);
  });
});
