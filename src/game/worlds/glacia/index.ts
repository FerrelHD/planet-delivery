import { Color, Vector3 } from 'three';
import { smoothstep } from '../../math';
import type { WorldDefinition } from '../types';
import { at, WorldLayout } from '../WorldLayout';

const RADIUS = 28;
const LAKE_RADIUS = 11;

const SNOW = new Color('#e6f1f2');
const SNOW_SHADE = new Color('#bfd8e2');
const ICE = new Color('#7fc4d8');
const ICE_DEEP = new Color('#4a94b8');
const CLIFF = new Color('#6d93ad');
const TRACK = new Color('#cbbfa8');
const ICE_STONE = new Color('#a4c6ff');

/** Frozen hills around a big lake, glassy patches in between, and a peak that has to be climbed. */
export function createGlacia(): WorldDefinition {
  const world = new WorldLayout(RADIUS, 777);
  const [landingDir, brrtDir, lakeDir, ollieDir] = [at(22, 0), at(8, 56), at(-6, 98), at(-20, 140)];

  const landing = world.site(landingDir, brrtDir, { inner: 7, outer: 12, height: 0.3 });
  const brrt = world.site(brrtDir, landingDir, { inner: 5, outer: 9, height: 0.4 });
  const lake = world.site(lakeDir, ollieDir, { inner: LAKE_RADIUS, outer: LAKE_RADIUS + 4.5, height: -0.6 });
  const ollie = world.site(ollieDir, lakeDir, { inner: 4.5, outer: 9.5, height: 0.1 });
  const arch = world.site(at(-52, 172), ollieDir, { inner: 3.5, outer: 8, height: 0.2 });
  const peak = world.site(at(-58, -112), arch.dir, { inner: 12, outer: 17, height: 0.5 });

  world.paths.push(
    [landing.at(0, 4), brrt.at(0, 3)],
    [ollie.at(2.5, -2.5), arch.dir],
    [arch.dir, peak.at(8, 8)],
  );

  /** Above 0 the ground is bare ice. */
  const ice = (dir: Vector3) => {
    const patch = Math.min(world.noise(dir, 2.4, 11) - 0.22, world.pathDistance(dir) * 0.2 - 0.35,
      ...world.flats.map((area) => (world.metres(dir, area.dir) - area.inner) * 0.2));
    return Math.max(patch, (LAKE_RADIUS + 0.8 - world.metres(dir, lakeDir)) * 0.2);
  };

  const height = (dir: Vector3) =>
    world.flatten(dir, world.noise(dir, 1.6, 2) * 1.7 + world.noise(dir, 4.2, 30) * 0.3);

  const paint = (dir: Vector3, steepness: number, out: Color) => {
    out.copy(SNOW).lerp(SNOW_SHADE, smoothstep(-0.1, 0.6, world.noise(dir, 4)));
    out.lerp(CLIFF, smoothstep(0.1, 0.24, steepness));
    out.lerp(TRACK, 0.7 * (1 - smoothstep(0.7, 1.4, world.pathDistance(dir) + world.noise(dir, 16) * 0.35)));
    const crack = Math.abs(world.noise(dir, 7, 60)) < 0.05 ? 0 : 0.75;
    return out.lerp(crack ? ICE : ICE_DEEP, smoothstep(-0.02, 0.05, ice(dir)));
  };

  world.place('station', landing.at(0, -2.4), landing.forward, { tint: new Color('#c4dce6') });
  world.rocket(landing, -6, 1.2, 40);
  world.place('signpost', landing.at(2, 4.8), landing.forward);

  world.place('igloo', brrt.at(-0.8, -1.6), brrt.forward);
  world.place('desk', brrt.at(2.7, 1), brrt.heading(-10));
  world.spot('brrt', brrt.at(0.7, 1.7), brrt.forward);
  world.spot('brrt-table', brrt.at(2.7, 1), brrt.forward, 1.9);

  world.spot('lake-centre', lake.dir, lake.forward, 0);
  for (const degrees of [15, 62, 118, 160, 205, 250, 298, 340]) {
    const a = (degrees * Math.PI) / 180;
    world.place('spikes', lake.at(Math.sin(a) * 11.6, Math.cos(a) * 11.6), lake.heading(degrees), { scale: 0.8 + (degrees % 7) * 0.08 });
  }

  world.place('snowpine', ollie.at(-3, -2), ollie.forward);
  world.place('snowpine', ollie.at(3.6, 0.6), ollie.heading(70), { scale: 1.2 });
  world.place('crate', ollie.at(-2.2, 1), ollie.heading(20), { tint: ICE_STONE });
  world.spot('ollie', ollie.at(0, 0.4), ollie.forward);
  world.spot('ollie-box', ollie.at(-2.2, 1), ollie.forward, 1.9);

  world.place('arch', arch.dir, arch.forward);
  world.spot('ice-arch', arch.dir, arch.forward, 0);

  // The peak: two steps, a drifting floe, one last pillar, and a long jump.
  world.place('mesa', peak.at(0, -4), peak.forward, { lift: 5.8, tint: ICE_STONE });
  world.place('mailbox', peak.at(0, -4.6), peak.forward, { lift: 5.8 });
  world.place('pillar', peak.at(8, 5), peak.forward, { lift: 1.4, tint: ICE_STONE });
  world.place('pillar', peak.at(8, 1.8), peak.heading(30), { lift: 2.7, tint: ICE_STONE });
  world.place('pillar', peak.at(3.6, -7.6), peak.heading(60), { lift: 4.8, tint: ICE_STONE });
  world.spot('summit-mailbox', peak.at(0, -4.6), peak.forward, 2.1, { lift: 5.8 });
  const platforms = [
    { style: 'ice' as const, from: { dir: peak.at(8, -1.5), height: 3.5 }, to: { dir: peak.at(7.2, -7.2), height: 4.1 }, half: [1.35, 0.2, 1.35] as [number, number, number], seconds: 7 },
  ];

  const loneDir = at(52, 82);
  world.place('pillar', loneDir, landing.forward, { lift: 1.5, tint: ICE_STONE });
  world.critters.push(
    { dir: loneDir, height: 2.3 },
    { dir: arch.dir, height: 2.8 },
    { dir: at(30, -62), height: 0.8 },
    { dir: at(-74, 20), height: 0.8 },
  );

  world.coins(landing.at(1, 7), brrt.at(0, 5.5), 3);
  world.coins(lake.at(-7, -6), lake.at(-3, 6), 3);
  world.coins(lake.at(3, -6), lake.at(7, 6), 3);
  world.coins(ollie.at(3, -7), arch.at(0, 5), 3);
  world.treasure('coin', peak.at(8, 5), 2.2);
  world.treasure('coin', peak.at(8, 1.8), 3.5);
  world.treasure('coin', peak.at(3.6, -7.6), 5.6);
  world.coins(peak.at(-1.4, -3), peak.at(1.4, -3), 2, 6.6);
  world.coinRing(world.site(at(62, -40), landingDir), 2, 3);
  world.treasure('letter', brrt.at(-0.8, -4.4));
  world.treasure('letter', ollie.at(-3.4, -4));
  world.treasure('letter', peak.at(0, -8.2));
  world.treasure('stamp', lake.dir, 1);
  // Too high for a plain jump. A magnet or better boots will do.
  world.treasure('stamp', arch.dir, 5.25);
  const secret = world.site(at(-8, -62), landingDir);
  world.circle('spikes', secret, 3.2, 6);
  world.treasure('token', secret.dir, 1);

  world.scatter('snowpine', 46, 1.1, [0.8, 1.4], { where: (dir) => ice(dir) < -0.05 });
  world.scatter('spikes', 26, 1.1, [0.7, 1.5]);
  world.scatter('rock', 16, 1.2, [0.7, 1.6], { tint: '#b8d4e4' });
  world.cover('drift', 90, [0.7, 1.6], { where: (dir) => ice(dir) < -0.1 });

  return {
    id: 'glacia',
    name: 'Glacia',
    radius: RADIUS,
    segments: 30,
    gravity: 20,
    sky: {
      zenith: '#4a86ad', horizon: '#dcedf0', fogNear: 14, fogFar: 56, stars: 0.4, clouds: '#ffffff',
      sun: { color: '#f2f8ff', strength: 1.8 },
      ambient: { above: '#eaf6ff', below: '#7fa8c4', strength: 1.7 },
    },
    weather: { color: '#ffffff', count: 260, size: 0.08, fall: 1.4, drift: 0.7 },
    height,
    paint,
    footing: 'snow',
    slipperyFooting: 'ice',
    grip: (dir) => 0.85 - 0.76 * smoothstep(-0.02, 0.05, ice(dir)),
    platforms,
    props: world.props,
    places: world.places,
    critters: world.critters,
    treasures: world.treasures,
    critterStyle: 'bundle',
    spawn: { dir: landing.at(-3.2, 4.6), facing: landing.heading(20) },
  };
}
