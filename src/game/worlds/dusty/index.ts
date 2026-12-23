import { Color, Vector3 } from 'three';
import { smoothstep } from '../../math';
import type { WorldDefinition } from '../types';
import { at, WorldLayout } from '../WorldLayout';

const RADIUS = 32;

const SAND = new Color('#dba562');
const SAND_LIGHT = new Color('#ecc582');
const LOOSE = new Color('#b5703a');
const CLAY = new Color('#8f4f30');
const ROAD = new Color('#f0d9a4');
const STONE = new Color('#d9935c');

/** Dunes with patches of loose dark sand, a race track, and a depot down in a hollow. */
export function createDusty(): WorldDefinition {
  const world = new WorldLayout(RADIUS, 4440);
  const [landingDir, nanaDir, carlDir, rustyDir, depotDir] = [at(12, 0), at(34, 48), at(-8, 78), at(-38, 152), at(-46, -112)];

  const landing = world.site(landingDir, nanaDir, { inner: 7, outer: 13, height: 0.3 });
  const nana = world.site(nanaDir, landingDir, { inner: 5, outer: 10, height: 0.8 });
  const carl = world.site(carlDir, nanaDir, { inner: 3.5, outer: 8, height: 0.5 });
  const rusty = world.site(rustyDir, carlDir, { inner: 5, outer: 10, height: 0.4 });
  const tower = world.site(at(66, 100), nanaDir, { inner: 11.5, outer: 16, height: 0.2 });
  const depot = world.site(depotDir, rustyDir, { inner: 4, outer: 14, height: -2.2 });

  world.paths.push(
    [landing.at(0, 4), nana.at(0, 4)],
    [nana.at(0, 4), carl.at(0, 2.5)],
    [carl.at(0, 2.5), rusty.at(0, 3)],
    [nana.at(3, 1), tower.at(7, 7)],
  );

  /** Above 0 the sand is loose, and boots slide on it. */
  const loose = (dir: Vector3) =>
    Math.min(world.noise(dir, 2.6, 40) - 0.05, world.pathDistance(dir) * 0.2 - 0.35,
      ...world.flats.map((area) => (world.metres(dir, area.dir) - area.inner) * 0.2));

  const height = (dir: Vector3) => {
    const ridge = 1 - Math.abs(world.noise(dir, 1.6, 5));
    const h = ridge * ridge * 1.9 - 0.8 + world.noise(dir, 5, 3) * 0.15;
    return world.flatten(dir, h) - 0.12 * (1 - smoothstep(0.8, 2.2, world.pathDistance(dir)));
  };

  const paint = (dir: Vector3, steepness: number, out: Color) => {
    out.copy(SAND).lerp(SAND_LIGHT, smoothstep(-0.2, 0.6, world.noise(dir, 4)));
    out.lerp(LOOSE, 0.85 * smoothstep(-0.02, 0.06, loose(dir)));
    out.lerp(CLAY, smoothstep(0.12, 0.26, steepness));
    return out.lerp(ROAD, 1 - smoothstep(0.9, 1.6, world.pathDistance(dir) + world.noise(dir, 16) * 0.35));
  };

  world.place('station', landing.at(0, -2.4), landing.forward, { tint: new Color('#e8c8a0') });
  world.rocket(landing, -6, 1.2, 40);
  world.place('signpost', landing.at(2, 4.8), landing.forward);
  world.place('crate', landing.at(5, -1.6), landing.heading(20));

  world.place('house', nana.at(-0.6, -1.6), nana.forward, { tint: new Color('#f2cf9c') });
  world.place('buggy', nana.at(-3.6, 2), nana.heading(50));
  world.place('crate', nana.at(2.6, 0.8), nana.heading(-8), { tint: new Color('#bfe3e8') });
  world.spot('nana', nana.at(0.9, 1.9), nana.forward);
  world.spot('nana-cooler', nana.at(2.6, 0.8), nana.forward, 1.9);

  world.place('cactus', carl.at(-2.8, -1.5), carl.forward, { scale: 1.2 });
  world.place('cactus', carl.at(2.6, -2.2), carl.heading(50));
  world.place('crate', carl.at(2.2, 0.6), carl.heading(12));
  world.spot('carl', carl.at(0, 0), carl.forward);
  world.spot('carl-crate', carl.at(2.2, 0.6), carl.forward, 1.9);

  world.place('ruin', rusty.at(-1.8, -2.4), rusty.forward);
  world.place('signpost', rusty.at(2.6, 0.4), rusty.heading(-20));
  world.spot('rusty', rusty.at(0.2, 0.6), rusty.forward);
  world.spot('rusty-hook', rusty.at(2.6, 0.4), rusty.forward, 1.9);

  // Lamp posts from Rusty to the lost depot, further apart than is helpful.
  for (const t of [0.16, 0.34, 0.52, 0.7, 0.84]) {
    const dir = rustyDir.clone().lerp(depotDir, t).normalize();
    // A step beside the straight line, so none of them blocks the door.
    const beside = dir.clone().addScaledVector(new Vector3().crossVectors(rustyDir, depotDir).normalize(), 0.09).normalize();
    world.place('lamp', beside, depot.forward, { scale: 1.1 });
  }
  world.place('depot', depot.at(0, -1.2), depot.forward);
  world.spot('old-depot', depot.at(0, 1.1), depot.forward, 2.2);
  for (const [x, z, scale] of [[-4.6, 1, 1.9], [4.8, -0.6, 2.1], [-3.4, -4, 1.7], [3.4, -4.6, 1.8], [-5.4, 4.4, 1.3]]) {
    world.place('rock', depot.at(x, z), depot.heading(x * 40), { scale, tint: STONE });
  }

  // Finish tower: two stone steps, two platforms, and a flat top.
  world.place('mesa', tower.at(0, -3), tower.forward, { lift: 3.9, tint: STONE });
  world.place('flag', tower.at(0, -4.4), tower.forward, { lift: 3.9 });
  world.place('pillar', tower.at(7, 4), tower.forward, { lift: 1, tint: STONE });
  world.place('pillar', tower.at(7, 1), tower.heading(40), { lift: 1.9, tint: STONE });
  world.spot('finish-tower', tower.at(0, -3), tower.forward, 2.1, { lift: 3.9 });
  const platforms = [
    { style: 'plank' as const, from: { dir: tower.at(7, -2.1), height: 2.4 }, to: { dir: tower.at(7, -7), height: 2.7 }, half: [1.25, 0.15, 1.25] as [number, number, number], seconds: 9 },
    { style: 'plank' as const, from: { dir: tower.at(0.4, -7.5), height: 3.4 }, to: { dir: tower.at(4.3, -7.4), height: 3.1 }, half: [1.25, 0.15, 1.25] as [number, number, number], seconds: 9 },
  ];

  world.coins(landing.at(1, 8), nana.at(1, 6), 5);
  world.coins(rusty.at(-1, 9), depot.at(1, 9), 5);
  world.coins(nana.at(8, 3), tower.at(8, 8), 4);
  world.treasure('coin', tower.at(7, 4), 1.8);
  world.treasure('coin', tower.at(7, 1), 2.7);
  world.coins(tower.at(-1.4, -2.4), tower.at(1.4, -2.4), 2, 4.7);
  world.treasure('coin', nana.at(-3.6, 2), 1.9);
  world.treasure('coin', landing.at(0, -5.4));
  world.treasure('letter', depot.at(0, -4.6));
  world.treasure('letter', rusty.at(-1.8, -2.2));
  world.treasure('letter', at(-72, 40));
  world.treasure('stamp', tower.at(0, -5.2), 4.8);
  const lonely = at(4, -58);
  world.place('pillar', lonely, landing.forward, { lift: 1.8, tint: STONE });
  world.treasure('stamp', lonely, 2.7);
  // Cacti do not stand in circles, whatever Carl says.
  const secret = world.site(at(18, 172), rustyDir);
  world.circle('cactus', secret, 3, 7);
  world.treasure('token', secret.dir, 1);

  world.scatter('cactus', 34, 1.2, [0.7, 1.4]);
  world.scatter('rock', 34, 1.3, [0.7, 2.2], { tint: '#e0935a' });
  world.scatter('ruin', 4, 2.6, [0.8, 1]);
  world.scatter('pillar', 7, 2, [0.8, 1.3], { tint: '#d9935c' });
  world.cover('drytuft', 240, [0.8, 1.7]);
  world.cover('bone', 40, [0.7, 1.4]);
  // Scattered pillars are weathered stumps of different heights.
  world.props.forEach((prop, i) => {
    if (prop.kind === 'pillar' && prop.lift === undefined) prop.lift = 0.9 + ((i * 7) % 5) * 0.45;
  });

  return {
    id: 'dusty',
    name: 'Dusty',
    radius: RADIUS,
    segments: 32,
    gravity: 20,
    sky: {
      zenith: '#c26a3c', horizon: '#f4cf92', fogNear: 18, fogFar: 66, stars: 0.1, clouds: null,
      sun: { color: '#ffe0a8', strength: 2.5 },
      ambient: { above: '#ffe2b4', below: '#a86a3c', strength: 1.5 },
    },
    weather: { color: '#f7dfae', count: 160, size: 0.07, fall: 0.2, drift: 5 },
    height,
    paint,
    footing: 'stone',
    slipperyFooting: 'sand',
    grip: (dir) => 1 - 0.76 * smoothstep(-0.02, 0.06, loose(dir)),
    platforms,
    props: world.props,
    places: world.places,
    critters: world.critters,
    treasures: world.treasures,
    spawn: { dir: landing.at(-3.2, 4.6), facing: landing.heading(20) },
  };
}
