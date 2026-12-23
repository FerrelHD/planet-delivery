import { Quaternion, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { GameManager, placeProp } from '../src/game/GameManager';
import { createRng, randomDirection, tangent } from '../src/game/math';
import { PROP_COLLIDERS, type PropKind } from '../src/game/props/colliders';
import type { PropInstance } from '../src/game/worlds/types';
import { clearance, intent, loadVerdant, run } from './helpers';

let game: GameManager;
beforeAll(async () => {
  game = await loadVerdant();
});

const position = new Vector3();
const rotation = new Quaternion();

/** How deep a point is inside a prop's box and cylinder shapes. Zero when outside. */
function depthInside(prop: PropInstance, point: Vector3): number {
  placeProp(prop, game.surface, position, rotation);
  const local = point.clone().sub(position).applyQuaternion(rotation.clone().invert()).divideScalar(prop.scale);
  let deepest = 0;
  for (const spec of PROP_COLLIDERS[prop.kind]) {
    if (spec.shape === 'hull' || spec.shape === 'ball') continue;
    const [x, y, z] = [local.x - spec.at[0], local.y - spec.at[1], local.z - spec.at[2]];
    const depth = spec.shape === 'box'
      ? Math.min(spec.half[0] - Math.abs(x), spec.half[1] - Math.abs(y), spec.half[2] - Math.abs(z))
      : Math.min(spec.radius - Math.hypot(x, z), spec.halfHeight - Math.abs(y));
    deepest = Math.max(deepest, depth);
  }
  return deepest * prop.scale;
}

function walkInto(kind: PropKind, seconds: number, jump = false) {
  const prop = game.world.props.find((p) => p.kind === kind)!;
  const front = tangent(prop.facing.clone(), prop.dir);
  const from = prop.dir.clone().multiplyScalar(game.world.radius).addScaledVector(front, 6).normalize();
  game.player.spawn(from, front.clone().negate());
  game.camera.reset(game.player.position, game.player.up, game.player.facing);
  run(game, seconds, (i) => intent({ y: 1, sprint: true, jumpPressed: jump && i % 50 === 0, jumpHeld: jump }));
  return prop;
}

describe('collision with props', () => {
  it('stops at a house wall', () => {
    const prop = walkInto('house', 3);
    placeProp(prop, game.surface, position, rotation);
    const local = game.player.position.clone().sub(position).applyQuaternion(rotation.clone().invert());
    expect(local.z).toBeGreaterThan(1.4);
  });

  it('can stand on the station platform', () => {
    walkInto('station', 1.2);
    run(game, 0.5, () => intent());
    expect(game.player.grounded).toBe(true);
    expect(clearance(game)).toBeGreaterThan(0.1);
  });

  it('walks up onto the station without jumping, and never rests with its feet over the edge', () => {
    for (let stopAfter = 0.4; stopAfter < 1.4; stopAfter += 0.05) {
      walkInto('station', stopAfter);
      run(game, 1.5, () => intent());
      const { position: feet, up } = game.player;
      const height = clearance(game);
      const below = game.physics.propBelow(feet.clone().addScaledVector(up, 0.5), up.clone().negate(), 5);
      const support = Math.min(height, below === null ? Infinity : below - 0.5);
      expect(support, `stopped after ${stopAfter.toFixed(2)} s`).toBeLessThan(0.08);
    }
  });

  it('never ends up inside anything during ten minutes of random running and jumping', () => {
    const rng = createRng(99);
    const solid = game.world.props.filter((prop) => PROP_COLLIDERS[prop.kind].length > 0);
    let airborne = 0;
    for (let round = 0; round < 40; round++) {
      let start = randomDirection(rng);
      while (solid.some((prop) => prop.dir.angleTo(start) * game.world.radius < 3.5)) start = randomDirection(rng);
      game.player.spawn(start, tangent(randomDirection(rng), start));
      game.camera.reset(game.player.position, game.player.up, game.player.facing);
      let move = intent({ y: 1 });
      run(
        game,
        15,
        (i) => {
          if (i % 45 === 0) {
            move = intent({ x: Math.round(rng() * 2 - 1), y: Math.round(rng() * 2 - 0.6), sprint: rng() > 0.4 });
            game.camera.orbit((rng() - 0.5) * 2, (rng() - 0.5) * 0.4);
          }
          return { ...move, jumpPressed: i % 70 === 0, jumpHeld: rng() > 0.3 };
        },
        (i, camera) => {
          expect(clearance(game)).toBeGreaterThan(-1e-4);
          airborne = game.player.grounded ? 0 : airborne + 1;
          expect(airborne, 'stuck in the air').toBeLessThan(240);
          if (i % 6 !== 0) return;
          const eye = camera.position;
          expect(eye.length() - game.surface.radiusAt(eye.clone().normalize())).toBeGreaterThan(0.1);
          const chest = game.player.position.clone().addScaledVector(game.player.up, 0.65);
          for (const prop of solid) {
            if (prop.dir.angleTo(game.player.up) * game.world.radius > 7) continue;
            expect(depthInside(prop, chest), `inside a ${prop.kind}`).toBeLessThan(0.05);
          }
        },
      );
    }
  });
});
