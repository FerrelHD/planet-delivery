import { Color, Vector3 } from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import { createRng, dirFromLatLon, randomDirection, smoothstep, tangent, type Rng } from '../../math';
import type { Place } from '../../npc/Places';
import type { PropKind } from '../../props/colliders';
import { angleToArc, flattenAreas, Site, type FlatArea, type PropInstance, type WorldDefinition } from '../types';

const RADIUS = 24;

const GRASS = new Color('#6d9a45');
const GRASS_LIGHT = new Color('#93b356');
const OLIVE = new Color('#6f7440');
const SOIL = new Color('#7d5c39');
const PATH = new Color('#c9aa72');

/** Rolling hills, one village in three parts, and an old tree on a hill at the far side. */
export function createVerdant(): WorldDefinition {
  const rng = createRng(1107);
  const noise = new SimplexNoise({ random: rng });

  const stationDir = dirFromLatLon(24, 0);
  const momoDir = dirFromLatLon(8, 74);
  const tildaDir = dirFromLatLon(-22, -96);
  const elderDir = dirFromLatLon(-46, 158);
  const northDir = dirFromLatLon(82, 180);

  const station = new Site(stationDir, momoDir, RADIUS);
  const momo = new Site(momoDir, stationDir, RADIUS);
  const tilda = new Site(tildaDir, stationDir, RADIUS);
  const elder = new Site(elderDir, momoDir, RADIUS);
  const north = new Site(northDir, stationDir, RADIUS);

  const flats: FlatArea[] = [
    { dir: stationDir, inner: 6.5, outer: 11.5, height: 0.4 },
    { dir: momoDir, inner: 4.5, outer: 9.5, height: 0.9 },
    { dir: tildaDir, inner: 4.5, outer: 9.5, height: 0.2 },
    { dir: northDir, inner: 2.5, outer: 8, height: 0 },
  ];

  const paths: [Vector3, Vector3][] = [
    [station.at(0, 4), momo.at(0, 3)],
    [station.at(0, 4), tilda.at(0, 3)],
    [station.at(0, 4), north.dir],
    [momo.at(0, 3), elder.at(0, 4)],
    [tilda.at(0, 3), elder.at(0, 4)],
  ];
  const pathDistance = (dir: Vector3) =>
    RADIUS * Math.min(...paths.map(([from, to]) => angleToArc(dir, from, to)));

  const height = (dir: Vector3) => {
    let h = noise.noise3d(dir.x * 1.7, dir.y * 1.7, dir.z * 1.7) * 1.35;
    h += noise.noise3d(dir.x * 4 + 9, dir.y * 4, dir.z * 4) * 0.3;
    h += 3.2 * (1 - smoothstep(1.5, 14, dir.angleTo(elderDir) * RADIUS));
    h = flattenAreas(dir, h, flats, RADIUS);
    return h - 0.1 * (1 - smoothstep(0.6, 1.8, pathDistance(dir)));
  };

  const paint = (dir: Vector3, steepness: number, out: Color) => {
    const patch = noise.noise3d(dir.x * 5, dir.y * 5 + 20, dir.z * 5);
    out.copy(GRASS).lerp(patch > 0 ? GRASS_LIGHT : OLIVE, Math.min(1, Math.abs(patch) * 1.2));
    out.lerp(SOIL, smoothstep(0.1, 0.24, steepness));
    const edge = noise.noise3d(dir.x * 16, dir.y * 16, dir.z * 16) * 0.35;
    return out.lerp(PATH, 1 - smoothstep(0.7, 1.35, pathDistance(dir) + edge));
  };

  const props: PropInstance[] = [];
  const place = (kind: PropKind, dir: Vector3, facing: Vector3, scale = 1, tint?: Color) =>
    props.push({ kind, dir, facing, scale, tint });

  // Delivery station: the depot, Pip's rocket, and a stack of crates to climb.
  place('station', station.at(0, -2.2), station.forward);
  place('rocket', station.at(-6, 1.2), station.heading(40));
  place('mailbox', station.at(3.9, 1.6), station.forward);
  place('signpost', station.at(1.9, 4.6), station.forward);
  place('crate', station.at(4.9, -2.4), station.heading(8));
  place('crate', station.at(6, -2.2), station.heading(-14), 1.7);
  place('crate', station.at(4.7, -3.8), station.heading(30), 0.8);

  place('house', momo.at(0, -1.2), momo.forward);
  place('mailbox', momo.at(1.8, 2.4), momo.forward);
  fenceRow(momo, [[-4, 3], [-4, 1], [-4, -1], [-4, -3]], 90);
  fenceRow(momo, [[-3, -4], [-1, -4], [1, -4], [3, -4]], 0);

  place('house', tilda.at(0, -1.2), tilda.forward);
  place('mailbox', tilda.at(-1.8, 2.4), tilda.forward);
  place('crate', tilda.at(3.1, -0.6), tilda.heading(20));
  fenceRow(tilda, [[4.4, 3], [4.4, 1], [4.4, -1], [4.4, -3]], 90);

  place('elder', elder.at(0, 0), elder.forward);
  place('rock', elder.at(2.8, 1.4), elder.forward, 0.8);
  place('signpost', north.at(0.9, 0.4), north.forward);
  place('mailbox', north.at(-0.9, 0.2), north.forward);

  function fenceRow(site: Site, spots: [number, number][], turn: number) {
    for (const [x, z] of spots) place('fence', site.at(x, z), site.heading(turn));
  }

  const places: Place[] = [
    { id: 'bram', dir: station.at(1.1, 0.4), facing: station.forward, reach: 2.3, lift: 0.27 },
    { id: 'station-counter', dir: station.at(-0.9, -2.1), facing: station.forward, reach: 2.4, lift: 0.27 },
    { id: 'momo', dir: momo.at(-1.9, 2.3), facing: momo.heading(15), reach: 2.3 },
    { id: 'momo-mailbox', dir: momo.at(1.8, 2.4), facing: momo.forward, reach: 2.1 },
    { id: 'tilda', dir: tilda.at(1.7, 2.2), facing: tilda.heading(-15), reach: 2.3 },
    { id: 'tilda-mailbox', dir: tilda.at(-1.8, 2.4), facing: tilda.forward, reach: 2.1 },
    { id: 'north-mailbox', dir: north.at(-0.9, 0.2), facing: north.forward, reach: 2.1 },
    { id: 'old-tree', dir: elder.at(0, 1.6), facing: elder.forward, reach: 0 },
  ];

  const critters = [
    { dir: tilda.at(6.5, 4), height: 1 },
    { dir: dirFromLatLon(-58, -40), height: 1.3 },
    { dir: elder.at(-3.2, 2.5), height: 1.1 },
    { dir: dirFromLatLon(-12, 118), height: 0.9 },
    // The one that likes heights: out of reach without a jump.
    { dir: dirFromLatLon(-8, -40), height: 2.9 },
  ];

  // Everything below is scattered, keeping clear of sites, paths and other solid props.
  const isClear = (dir: Vector3, gap: number) =>
    flats.every((area) => dir.angleTo(area.dir) * RADIUS > area.inner + gap) &&
    pathDistance(dir) > 1.2 + gap &&
    critters.every((critter) => dir.angleTo(critter.dir) * RADIUS > gap + 1.6) &&
    props.every((prop) => dir.angleTo(prop.dir) * RADIUS > gap * 2);

  scatter('tree', 44, 1.1, rng, 0.8, 1.35);
  scatter('pine', 30, 1, rng, 0.8, 1.3);
  scatter('rock', 15, 1.2, rng, 0.6, 1.5);
  scatterGroundCover('tuft', 300, rng, 0.8, 1.6);
  scatterGroundCover('flower', 130, rng, 0.8, 1.3);

  function scatter(kind: PropKind, count: number, gap: number, random: Rng, min: number, max: number) {
    for (let placed = 0, tries = 0; placed < count && tries < count * 60; tries++) {
      const dir = randomDirection(random);
      if (!isClear(dir, gap)) continue;
      place(kind, dir, randomFacing(dir, random), min + (max - min) * random(), randomTint(random, 0.16));
      placed++;
    }
  }

  /** Grass and flowers have no collision, so they only avoid paths and buildings. */
  function scatterGroundCover(kind: PropKind, count: number, random: Rng, min: number, max: number) {
    for (let placed = 0, tries = 0; placed < count && tries < count * 20; tries++) {
      const dir = randomDirection(random);
      if (pathDistance(dir) < 1.4 || dir.angleTo(stationDir) * RADIUS < 7) continue;
      place(kind, dir, randomFacing(dir, random), min + (max - min) * random(), randomTint(random, 0.2));
      placed++;
    }
  }

  return {
    id: 'verdant',
    name: 'Verdant',
    radius: RADIUS,
    segments: 28,
    gravity: 20,
    sky: { zenith: '#3f6b7d', horizon: '#dfd9ae', fogNear: 16, fogFar: 62 },
    height,
    paint,
    props,
    places,
    critters,
    spawn: { dir: station.at(-0.6, 5.6), facing: station.heading(172) },
  };
}

function randomFacing(dir: Vector3, rng: Rng): Vector3 {
  return tangent(randomDirection(rng), dir);
}

function randomTint(rng: Rng, amount: number): Color {
  const shade = 1 - amount * rng();
  return new Color(shade * (1 + (rng() - 0.5) * amount), shade, shade * (1 - rng() * amount));
}
