import { Color, Vector3 } from 'three';
import { smoothstep } from '../../math';
import type { WorldDefinition } from '../types';
import { at, WorldLayout } from '../WorldLayout';

const RADIUS = 24;

const GRASS = new Color('#6d9a45');
const GRASS_LIGHT = new Color('#93b356');
const OLIVE = new Color('#6f7440');
const SOIL = new Color('#7d5c39');
const PATH = new Color('#c9aa72');

/** Rolling hills, one village in three parts, and an old tree on a hill at the far side. */
export function createVerdant(): WorldDefinition {
  const world = new WorldLayout(RADIUS, 1107);
  const [stationDir, momoDir, tildaDir] = [at(24, 0), at(8, 74), at(-22, -96)];

  const station = world.site(stationDir, momoDir, { inner: 6.5, outer: 11.5, height: 0.4 });
  const momo = world.site(momoDir, stationDir, { inner: 4.5, outer: 9.5, height: 0.9 });
  const tilda = world.site(tildaDir, stationDir, { inner: 4.5, outer: 9.5, height: 0.2 });
  const north = world.site(at(82, 180), stationDir, { inner: 2.5, outer: 8, height: 0 });
  const elder = world.site(at(-46, 158), momoDir);

  world.paths.push(
    [station.at(0, 4), momo.at(0, 3)],
    [station.at(0, 4), tilda.at(0, 3)],
    [station.at(0, 4), north.dir],
    [momo.at(0, 3), elder.at(0, 4)],
    [tilda.at(0, 3), elder.at(0, 4)],
  );

  const height = (dir: Vector3) => {
    let h = world.noise(dir, 1.7) * 1.35 + world.noise(dir, 4, 9) * 0.3;
    h += 3.2 * (1 - smoothstep(1.5, 14, world.metres(dir, elder.dir)));
    return world.flatten(dir, h) - 0.1 * (1 - smoothstep(0.6, 1.8, world.pathDistance(dir)));
  };

  const paint = (dir: Vector3, steepness: number, out: Color) => {
    const patch = world.noise(dir, 5, 20);
    out.copy(GRASS).lerp(patch > 0 ? GRASS_LIGHT : OLIVE, Math.min(1, Math.abs(patch) * 1.2));
    out.lerp(SOIL, smoothstep(0.1, 0.24, steepness));
    return out.lerp(PATH, 1 - smoothstep(0.7, 1.35, world.pathDistance(dir) + world.noise(dir, 16) * 0.35));
  };

  // Delivery station: the depot, Pip's rocket, and a stack of crates to climb.
  world.place('station', station.at(0, -2.2), station.forward);
  world.rocket(station, -6, 1.2, 40);
  world.place('mailbox', station.at(3.9, 1.6), station.forward);
  world.place('signpost', station.at(1.9, 4.6), station.forward);
  world.place('crate', station.at(4.9, -2.4), station.heading(8));
  world.place('crate', station.at(6, -2.2), station.heading(-14), { scale: 1.7 });
  world.place('crate', station.at(4.7, -3.8), station.heading(30), { scale: 0.8 });
  world.spot('bram', station.at(1.1, 0.4), station.forward, 2.3, { lift: 0.27 });
  world.spot('station-counter', station.at(-0.9, -2.1), station.forward, 2.4, { lift: 0.27 });

  world.place('house', momo.at(0, -1.2), momo.forward);
  world.place('mailbox', momo.at(1.8, 2.4), momo.forward);
  world.fence(momo, [[-4, 3], [-4, 1], [-4, -1], [-4, -3]], 90);
  world.fence(momo, [[-3, -4], [-1, -4], [1, -4], [3, -4]], 0);
  world.spot('momo', momo.at(-1.9, 2.3), momo.heading(15));
  world.spot('momo-mailbox', momo.at(1.8, 2.4), momo.forward, 2.1);

  world.place('house', tilda.at(0, -1.2), tilda.forward);
  world.place('mailbox', tilda.at(-1.8, 2.4), tilda.forward);
  world.place('crate', tilda.at(3.1, -0.6), tilda.heading(20));
  // Tall enough to get on the roof, for anyone who wonders what is up there.
  world.place('crate', tilda.at(3.2, -2.4), tilda.heading(-6), { scale: 1.7 });
  world.fence(tilda, [[4.4, 3], [4.4, 1], [4.4, -1], [4.4, -3]], 90);
  world.spot('tilda', tilda.at(1.7, 2.2), tilda.heading(-15));
  world.spot('tilda-mailbox', tilda.at(-1.8, 2.4), tilda.forward, 2.1);

  world.place('elder', elder.at(0, 0), elder.forward);
  world.place('rock', elder.at(2.8, 1.4), elder.forward, { scale: 0.8 });
  world.spot('old-tree', elder.at(0, 1.6), elder.forward, 0);
  world.place('signpost', north.at(0.9, 0.4), north.forward);
  world.place('mailbox', north.at(-0.9, 0.2), north.forward);
  world.spot('north-mailbox', north.at(-0.9, 0.2), north.forward, 2.1);

  world.critters.push(
    { dir: tilda.at(6.5, 4), height: 1 },
    { dir: at(-58, -40), height: 1.3 },
    { dir: elder.at(-3.2, 2.5), height: 1.1 },
    { dir: at(-12, 118), height: 0.9 },
    // The one that likes heights: out of reach without a jump.
    { dir: at(-8, -40), height: 2.9 },
  );

  world.coins(station.at(1.5, 6), momo.at(-0.5, 5), 5);
  world.coins(station.at(-3, 8), north.at(0, 3), 4);
  world.treasure('coin', station.at(4.9, -2.4), 1.7);
  world.treasure('coin', station.at(6, -2.2), 2.4);
  world.treasure('coin', station.at(-1.2, -3), 3.8);
  world.treasure('coin', station.at(1.2, -3), 3.8);
  world.coinRing(elder, 3.4, 5);
  world.coins(tilda.at(-1, -4.4), tilda.at(1, -4.4), 2);
  world.treasure('letter', momo.at(0, -3.4));
  world.treasure('letter', north.at(2.4, -2.2));
  world.treasure('letter', at(-14, 176));
  world.treasure('stamp', elder.at(0, -2), 1);
  world.treasure('stamp', tilda.at(0, -1.2), 4.3);
  // South of everything: a ring of pines that did not grow like that by themselves.
  const secret = world.site(at(-80, -20), tildaDir);
  world.circle('pine', secret, 3, 7);
  world.treasure('token', secret.dir, 1);

  world.scatter('tree', 44, 1.1, [0.8, 1.35]);
  world.scatter('pine', 30, 1, [0.8, 1.3]);
  world.scatter('rock', 15, 1.2, [0.6, 1.5]);
  world.cover('tuft', 300, [0.8, 1.6]);
  world.cover('flower', 130, [0.8, 1.3]);

  return {
    id: 'verdant',
    name: 'Verdant',
    radius: RADIUS,
    segments: 28,
    gravity: 20,
    sky: {
      zenith: '#3f6b7d', horizon: '#dfd9ae', fogNear: 16, fogFar: 62, stars: 0.3, clouds: '#f4ecd2',
      sun: { color: '#fff0cf', strength: 2.1 },
      ambient: { above: '#fff4d8', below: '#7b8450', strength: 1.7 },
    },
    height,
    paint,
    footing: 'grass',
    props: world.props,
    places: world.places,
    critters: world.critters,
    treasures: world.treasures,
    spawn: { dir: station.at(-0.6, 5.6), facing: station.heading(172) },
  };
}
