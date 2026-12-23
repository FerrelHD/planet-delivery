import { Color, Vector3 } from 'three';
import { smoothstep } from '../../math';
import { Site, type WorldDefinition } from '../types';
import { at, WorldLayout } from '../WorldLayout';

const RADIUS = 22;

const MOSS = new Color('#7d5a8e');
const MOSS_LIGHT = new Color('#a87fb4');
const MAGENTA = new Color('#b0508a');
const ROCK = new Color('#43365e');
const PATH = new Color('#d3b8d6');

const GAP = 3.2;
const ZOB_RADIUS = 3.6;
const SECRET_RADIUS = 2.7;

/** Purple steps in the land, bubbles of weak gravity, and two rocks that pull whoever comes close. */
export function createVortex(): WorldDefinition {
  const world = new WorldLayout(RADIUS, 303);
  const [landingDir, zibDir, orbitDir, towerDir] = [at(14, 0), at(26, 66), at(-28, 122), at(-44, -170)];

  const landing = world.site(landingDir, zibDir, { inner: 6.5, outer: 11, height: 0.3 });
  const zib = world.site(zibDir, landingDir, { inner: 6, outer: 10, height: 0 });
  const orbit = world.site(orbitDir, zibDir, { inner: 4.5, outer: 8.5, height: 0.5 });
  const tower = world.site(towerDir, orbitDir, { inner: 3.5, outer: 8, height: 1.2 });
  const mailbox = world.site(at(-24, -84), landingDir, { inner: 2.5, outer: 6.5, height: 0.4 });

  world.paths.push(
    [landing.at(0, 4), zib.at(0, 4)],
    [zib.at(0, 4), orbit.at(0, 3)],
    [orbit.at(0, 3), tower.at(0, 2)],
    [landing.at(0, 4), mailbox.dir],
  );

  /** Land in broad steps with soft edges. */
  const height = (dir: Vector3) => {
    const level = (world.noise(dir, 1.35, 7) + 1) * 1.5;
    const step = Math.floor(level) + smoothstep(0.1, 1, level % 1);
    return world.flatten(dir, step * 0.95 - 1.4 + world.noise(dir, 5) * 0.1);
  };

  const paint = (dir: Vector3, steepness: number, out: Color) => {
    out.copy(MOSS).lerp(MOSS_LIGHT, smoothstep(-0.2, 0.7, world.noise(dir, 4)));
    out.lerp(MAGENTA, 0.8 * smoothstep(0.35, 0.6, world.noise(dir, 3, 50)));
    out.lerp(ROCK, smoothstep(0.06, 0.2, steepness));
    return out.lerp(PATH, 1 - smoothstep(0.6, 1.3, world.pathDistance(dir) + world.noise(dir, 16) * 0.35));
  };

  world.rocket(landing, -5, 0, 40);
  world.place('signpost', landing.at(2, 4.6), landing.forward);
  world.place('crate', landing.at(4, -1), landing.heading(20), { tint: new Color('#c9b0d8') });

  world.place('crate', zib.at(3, -1.4), zib.heading(10), { tint: new Color('#c9b0d8') });
  world.spot('zib', zib.at(0, -1), zib.forward);
  world.spot('zib-crate', zib.at(3, -1.4), zib.forward, 1.9);

  // Directions on a floating rock are counted from its own middle. Minus zibDir is the side facing Zib.
  const below = new Site(zibDir.clone().negate(), landingDir, ZOB_RADIUS);
  world.spot('zob', below.at(0, -1), below.forward, 2.3, { on: 1 });
  const above = new Site(zibDir.clone(), landingDir, SECRET_RADIUS);
  world.place('lookout', above.at(0, 0), above.forward, { on: 2 });
  world.spot('secret-rock', above.at(0, 0.8), above.forward, 2.4, { on: 2 });
  for (const [x, z] of [[2.6, 1], [-2.4, -1.6], [0.6, 2.9]]) {
    const dir = new Site(at(-20, 170), landingDir, ZOB_RADIUS).at(x, z);
    world.place('glowcap', dir, below.forward, { on: 1, scale: 1.2 });
  }

  world.place('tent', orbit.at(0, -1.8), orbit.forward);
  world.place('crate', orbit.at(3, 0.4), orbit.heading(-14), { scale: 1.15, tint: new Color('#e0a8c0') });
  world.spot('orbit', orbit.at(0, 1.2), orbit.forward);
  world.spot('orbit-trunk', orbit.at(3, 0.4), orbit.forward, 2);

  world.place('tower', tower.at(0, -0.8), tower.forward);
  world.spot('receiver', tower.at(0, 0.9), tower.forward, 2.2);
  (['antenna-1', 'antenna-2', 'antenna-3'] as const).forEach((id, i) => {
    const dir = [at(-4, 168), at(-68, 110), at(-8, -128)][i];
    const spot = world.site(dir, towerDir, { inner: 2, outer: 7.5, height: 0.5 });
    world.place('antennaBase', spot.dir, spot.forward);
    world.spot(id, spot.dir, spot.forward, 2);
  });

  world.place('mailbox', mailbox.dir, mailbox.forward);
  world.spot('far-mailbox', mailbox.dir, mailbox.forward, 2.1);

  // Each bubble of weak gravity holds a column of coins. One long jump gets them all.
  const bubbles = [at(-4, 34), at(-58, 60), at(48, -110)];
  for (const dir of bubbles) for (const height of [1.2, 2.6, 4, 5.4]) world.treasure('coin', dir, height);
  world.coinRing(new Site(at(26, 66).cross(new Vector3(0, 1, 0)).normalize(), zibDir, ZOB_RADIUS), 1.6, 3, 0.8, 1);
  world.coinRing(above, 2, 2, 0.8, 2);
  world.coins(landing.at(1, 7), landing.at(1, 11), 3);
  world.treasure('letter', zibDir.clone(), 0.9, 1);
  world.treasure('letter', orbit.at(0, -4.4));
  world.treasure('letter', tower.at(0, -3));
  world.treasure('stamp', zibDir.clone().applyAxisAngle(landing.forward, 1.6), 0.9, 2);
  world.treasure('stamp', at(-74, 118));
  // Above the highest coin of the strongest bubble.
  world.treasure('token', bubbles[2], 7);

  world.scatter('spire', 40, 1.1, [0.7, 1.4]);
  world.scatter('rock', 20, 1.2, [0.7, 1.7], { tint: '#9a86c0' });
  world.cover('frond', 220, [0.7, 1.5]);
  world.cover('glowcap', 60, [0.6, 1.3]);

  const bumpy = (dir: Vector3) => world.noise(dir, 2.2, 80) * 0.16;
  return {
    id: 'vortex',
    name: 'Vortex',
    radius: RADIUS,
    segments: 28,
    gravity: 20,
    sky: {
      zenith: '#241a45', horizon: '#c98bb8', fogNear: 18, fogFar: 64, stars: 1, clouds: null,
      sun: { color: '#ffd9f0', strength: 1.8 },
      ambient: { above: '#ecd2ff', below: '#5a4478', strength: 1.7 },
    },
    weather: { color: '#ffc4ec', count: 120, size: 0.07, fall: -0.7, drift: 0.4 },
    height,
    paint,
    footing: 'stone',
    islets: [
      { dir: zibDir, gap: GAP, radius: ZOB_RADIUS, height: bumpy },
      { dir: zibDir, gap: GAP * 2 + ZOB_RADIUS * 2, radius: SECRET_RADIUS, height: bumpy },
    ],
    zones: [
      { dir: at(-4, 34), altitude: 1.5, radius: 5.5, pull: 0.3, control: 0.3 },
      { dir: at(-58, 60), altitude: 1.5, radius: 5, pull: 0.3, control: 0.3 },
      { dir: at(48, -110), altitude: 1.5, radius: 6, pull: 0.25, control: 0.3 },
    ],
    props: world.props,
    places: world.places,
    critters: world.critters,
    treasures: world.treasures,
    spawn: { dir: landing.at(-2.4, 4), facing: landing.heading(20) },
  };
}
