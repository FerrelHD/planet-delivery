import { Color, Vector3 } from 'three';
import { smoothstep } from '../../math';
import type { WorldDefinition } from '../types';
import { at, WorldLayout } from '../WorldLayout';

const RADIUS = 30;
const RING = 8;
const WALL_PIECES = 20;

const GROUND = new Color('#454064');
const GROUND_LIGHT = new Color('#5f5a86');
const SLATE = new Color('#2c2946');
const GLOW = new Color('#3f8f9c');
const PATH = new Color('#8b86a6');

/** Dark hills with glowing veins, a crystal garden, and a ring wall around the machine in the middle of it all. */
export function createEclipse(): WorldDefinition {
  const world = new WorldLayout(RADIUS, 991);
  const [landingDir, gardenDir, sorterDir, echoDir] = [at(10, 0), at(38, 62), at(-16, 112), at(-52, 38)];

  const landing = world.site(landingDir, gardenDir, { inner: 6.5, outer: 11, height: 0.3 });
  const garden = world.site(gardenDir, landingDir, { inner: 6.5, outer: 11, height: 0.6 });
  const sorter = world.site(sorterDir, landingDir, { inner: 12, outer: 17, height: 0.4 });
  const echo = world.site(echoDir, sorterDir, { inner: 3.5, outer: 8, height: 0.5 });

  world.paths.push(
    [landing.at(0, 4), garden.at(0, 6)],
    [landing.at(0, 4), sorter.at(0, 9)],
    [garden.at(0, 6), sorter.at(0, 11)],
    [sorter.at(0, 11), echo.at(0, 2)],
    [sorter.at(0, 9), sorter.at(0, 2)],
  );

  const height = (dir: Vector3) =>
    world.flatten(dir, world.noise(dir, 1.7, 4) * 1.8 + world.noise(dir, 4.5, 21) * 0.35);

  const paint = (dir: Vector3, steepness: number, out: Color) => {
    out.copy(GROUND).lerp(GROUND_LIGHT, smoothstep(-0.2, 0.6, world.noise(dir, 4)));
    out.lerp(SLATE, smoothstep(0.08, 0.22, steepness));
    out.lerp(GLOW, 0.8 * (1 - smoothstep(0.02, 0.08, Math.abs(world.noise(dir, 2.6, 70)))));
    return out.lerp(PATH, 1 - smoothstep(0.7, 1.4, world.pathDistance(dir) + world.noise(dir, 16) * 0.35));
  };

  world.rocket(landing, -5, 0, 40);
  world.place('signpost', landing.at(2, 4.6), landing.forward, { tint: new Color('#b8b0d8') });
  world.place('lamp', landing.at(4.2, 1), landing.forward);

  // From the smallest to the tallest, deliberately not standing in that order.
  const crystals = [['crystal-3', 0], ['crystal-1', 90], ['crystal-4', 180], ['crystal-2', 270]] as const;
  for (const [id, degrees] of crystals) {
    const a = (degrees * Math.PI) / 180;
    const dir = garden.at(Math.sin(a) * 4.4, Math.cos(a) * 4.4);
    world.place('crystalBase', dir, garden.heading(degrees));
    world.spot(id, dir, garden.heading(degrees), 2.2);
  }

  for (let i = 1; i < WALL_PIECES; i++) {
    const a = (i / WALL_PIECES) * Math.PI * 2;
    world.place('wall', sorter.at(Math.sin(a) * RING, Math.cos(a) * RING), sorter.heading((i / WALL_PIECES) * 360));
  }
  world.spot('sorter', sorter.at(0, -1), sorter.forward, 3.4);
  (['socket-1', 'socket-2', 'socket-3'] as const).forEach((id, i) => {
    const [x, z, turn] = [[-4.8, 0.4, 90], [4.8, 0.4, -90], [0, -5.2, 180]][i];
    world.place('pipe', sorter.at(x, z), sorter.heading(turn));
    world.spot(id, sorter.at(x, z), sorter.heading(turn), 2.1);
  });
  world.spot('umbra', sorter.at(2.8, 9.8), sorter.forward);
  world.place('desk', sorter.at(-3, 10), sorter.heading(15), { tint: new Color('#b8b0d8') });
  world.spot('letter-desk', sorter.at(-3, 10), sorter.forward, 2);
  world.place('lamp', sorter.at(-1.9, 9.2), sorter.forward);
  world.place('lamp', sorter.at(1.8, 9.2), sorter.forward);

  world.place('monolith', echo.at(-2, -1.6), echo.heading(20), { scale: 1.3 });
  world.place('monolith', echo.at(2.2, -1.4), echo.heading(-25));
  world.spot('echo', echo.at(0, 0), echo.forward);

  world.critters.push(
    { dir: at(56, -112), height: 0.9 },
    { dir: at(-62, -140), height: 0.9 },
    { dir: at(-4, -98), height: 0.9 },
  );

  world.coins(landing.at(1, 7), garden.at(1, 9), 4);
  world.coinRing(garden, 2, 4);
  for (const degrees of [50, 130, 230, 310]) {
    const a = (degrees * Math.PI) / 180;
    world.treasure('coin', sorter.at(Math.sin(a) * (RING + 2), Math.cos(a) * (RING + 2)));
  }
  world.coins(sorter.at(-3, 4), sorter.at(3, 4), 3);
  world.coins(sorter.at(1.5, 14), echo.at(1, 4), 5);
  world.treasure('letter', sorter.at(0, -7));
  world.treasure('letter', echo.at(0, -3.4));
  world.treasure('letter', at(74, -170));
  world.treasure('stamp', garden.dir, 1);
  world.treasure('stamp', at(-6, -56));
  const secret = world.site(at(-28, -168), echoDir);
  world.circle('monolith', secret, 3.4, 6);
  world.treasure('token', secret.dir, 1);

  world.scatter('deadtree', 34, 1.1, [0.8, 1.5]);
  world.scatter('monolith', 16, 1.4, [0.7, 1.6]);
  world.scatter('rock', 24, 1.2, [0.7, 1.8], { tint: '#7d78a8' });
  world.cover('shard', 130, [0.5, 1.5]);

  return {
    id: 'eclipse',
    name: 'Eclipse',
    radius: RADIUS,
    segments: 30,
    gravity: 20,
    sky: {
      zenith: '#0c0a1c', horizon: '#3b3462', fogNear: 10, fogFar: 46, stars: 1, clouds: null,
      sun: { color: '#a9b4ff', strength: 1.1 },
      ambient: { above: '#9a96d8', below: '#3a3560', strength: 1.5 },
      lantern: '#ffd9a0',
    },
    weather: { color: '#7fe6e0', count: 110, size: 0.06, fall: -0.35, drift: 0.3 },
    height,
    paint,
    footing: 'stone',
    gate: { dir: sorter.at(0, RING), facing: sorter.forward, opensAfter: 'E1' },
    props: world.props,
    places: world.places,
    critters: world.critters,
    treasures: world.treasures,
    critterStyle: 'part',
    spawn: { dir: landing.at(-2.4, 4), facing: landing.heading(20) },
  };
}
