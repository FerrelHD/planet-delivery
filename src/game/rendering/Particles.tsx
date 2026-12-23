import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
import { kindOf } from '../../data/treasures';
import { events, type Footing } from '../events';
import { randomDirection } from '../math';

const COUNT = 260;
const GRAVITY = 7;
const PARTY = ['#ff8a35', '#f3e8c6', '#e6bb48', '#7fb0ae'];
const GOLD = ['#f2b93b', '#f7edcf'];
const DUST = ['#c9aa72', '#eadfb8'];

/** What Pip kicks up while running. */
const KICKED_UP: Record<Footing, string[]> = {
  grass: ['#8aa457', '#a9854f'],
  sand: ['#e8b877', '#cf9553'],
  snow: ['#ffffff', '#d5e8ee'],
  ice: ['#d8f1f6', '#a9d3df'],
  stone: ['#a08a9c', '#7d6f8a'],
  wood: ['#d9c795', '#b98d55'],
};
const MAX_LANDING_DUST = 14;

interface Scrap {
  position: Vector3;
  velocity: Vector3;
  spin: Vector3;
  life: number;
  size: number;
}

interface BurstOptions {
  /** Straight up, where it differs from the direction away from the planet's centre. */
  up?: Vector3;
  /** Metres above the point. */
  lift?: number;
  size?: number;
}

/** Paper scraps, crumbs and dust. One fixed pool, reused forever. */
export function Particles() {
  const pool = useMemo(() => {
    const mesh = new InstancedMesh(new BoxGeometry(0.13, 0.13, 0.02), new MeshBasicMaterial(), COUNT);
    mesh.frustumCulled = false;
    mesh.count = COUNT;
    const scraps: Scrap[] = Array.from({ length: COUNT }, () => ({
      position: new Vector3(), velocity: new Vector3(), spin: new Vector3(), life: 0, size: 1,
    }));
    const color = new Color();
    for (let i = 0; i < COUNT; i++) {
      mesh.setMatrixAt(i, new Matrix4().makeScale(0, 0, 0));
      mesh.setColorAt(i, color.set(PARTY[0]));
    }
    let next = 0;
    const burst = (at: Vector3, count: number, speed: number, colors: string[], options: BurstOptions = {}) => {
      const { up = at.clone().normalize(), lift = 0.9, size = 1 } = options;
      for (let i = 0; i < count; i++) {
        const scrap = scraps[next];
        scrap.position.copy(at).addScaledVector(up, lift);
        scrap.velocity.copy(randomDirection(Math.random)).multiplyScalar(speed * (0.3 + Math.random() * 0.5));
        scrap.velocity.addScaledVector(up, speed * (0.6 + Math.random() * 0.6));
        scrap.spin.set(Math.random() * 9, Math.random() * 9, Math.random() * 9);
        scrap.life = 0.9 + Math.random() * 0.8;
        scrap.size = size * (0.7 + Math.random() * 0.7);
        mesh.setColorAt(next, color.set(colors[i % colors.length]));
        next = (next + 1) % COUNT;
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    return { mesh, scraps, burst };
  }, []);

  useEffect(() => {
    const { burst, mesh } = pool;
    const dust = ({ position, up, footing }: { position: Vector3; up: Vector3; footing: Footing }, count: number, speed: number) =>
      burst(position, count, speed, KICKED_UP[footing], { up, lift: 0.08, size: 0.8 });
    const stop = [
      events.on('pip:step', (print) => print.sprinting && dust(print, 2, 1.1)),
      events.on('pip:jump', (print) => dust(print, 5, 1.4)),
      events.on('pip:land', (print) => dust(print, Math.min(MAX_LANDING_DUST, Math.round(print.speed)), 2)),
      events.on('package:delivered', ({ position, last }) => burst(position, last ? 70 : 26, last ? 5.5 : 4, PARTY)),
      events.on('package:picked', ({ position }) => burst(position, 10, 2.5, DUST)),
      events.on('puzzle:used', ({ position, right }) => burst(position, right ? 22 : 10, right ? 3.5 : 2, right ? ['#7ff0e0', '#f3e8c6'] : ['#565d61'])),
      events.on('gate:opened', ({ position }) => burst(position, 60, 5, ['#7ff0e0', '#8b86a6'])),
      events.on('treasure:found', ({ id, position }) => (kindOf(id) === 'coin' ? burst(position, 5, 2.2, GOLD) : burst(position, 34, 4.5, PARTY))),
      events.on('critter:caught', ({ position }) => burst(position, 14, 3, ['#e6bb48', '#f3e8c6'])),
    ];
    return () => {
      stop.forEach((off) => off());
      mesh.geometry.dispose();
      (mesh.material as MeshBasicMaterial).dispose();
      mesh.dispose();
    };
  }, [pool]);

  const scratch = useMemo(() => ({ matrix: new Matrix4(), turn: new Quaternion(), axis: new Vector3(), scale: new Vector3() }), []);
  useFrame((_, frameTime) => {
    const dt = Math.min(frameTime, 0.05);
    let changed = false;
    pool.scraps.forEach((scrap, i) => {
      if (scrap.life <= 0) return;
      changed = true;
      scrap.life -= dt;
      scrap.velocity.addScaledVector(scrap.position, (-GRAVITY * dt) / scrap.position.length()).multiplyScalar(1 - 0.9 * dt);
      scrap.position.addScaledVector(scrap.velocity, dt);
      scratch.turn.setFromAxisAngle(scratch.axis.copy(scrap.spin).normalize(), scrap.life * scrap.spin.length());
      scratch.scale.setScalar(scrap.size * Math.max(0, Math.min(1, scrap.life * 3)));
      pool.mesh.setMatrixAt(i, scratch.matrix.compose(scrap.position, scratch.turn, scratch.scale));
    });
    if (changed) pool.mesh.instanceMatrix.needsUpdate = true;
  });

  return <primitive object={pool.mesh} />;
}
