import RAPIER from '@dimforge/rapier3d-compat';
import { Quaternion, Vector3 } from 'three';
import { PLAYER, STEP } from '../config/tuning';
import type { ColliderSpec } from '../props/colliders';

const SOLID = 0x0001;
const CAMERA_BLOCKER = 0x0002;
const CHARACTER = 0x0004;

const groups = (memberOf: number, collidesWith: number) => (memberOf << 16) | collidesWith;

const Y_AXIS = new Vector3(0, 1, 0);
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const SLOPE_LIMIT = (50 * Math.PI) / 180;

let ready: Promise<void> | undefined;
export const initPhysics = () => (ready ??= RAPIER.init());

/**
 * Collision against props. The ground is not in here: PlanetSurface handles it.
 * World gravity is zero because PlanetGravity decides the direction for each body.
 */
export class PhysicsWorld {
  private readonly world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  private disposed = false;
  private readonly character: RAPIER.Collider;
  private readonly controller: RAPIER.KinematicCharacterController;
  private readonly cameraBall = new RAPIER.Ball(0.22);
  private readonly rotation = new Quaternion();
  private readonly centre = new Vector3();
  private readonly down = new Vector3();
  /** Platform number by collider handle. */
  private readonly platforms = new Map<number, number>();

  constructor() {
    this.world.timestep = STEP;
    this.character = this.world.createCollider(
      RAPIER.ColliderDesc.capsule(PLAYER.height / 2 - PLAYER.radius, PLAYER.radius).setCollisionGroups(
        groups(CHARACTER, SOLID),
      ),
    );
    this.controller = this.world.createCharacterController(0.02);
    this.controller.setMaxSlopeClimbAngle(SLOPE_LIMIT);
    this.controller.setMinSlopeSlideAngle(SLOPE_LIMIT);
    this.controller.enableAutostep(0.55, 0.15, false);
    this.controller.enableSnapToGround(0.2);
  }

  /** Returns a function that takes the shapes away again. */
  addStatic(specs: readonly ColliderSpec[], position: Vector3, rotation: Quaternion, scale: number): () => void {
    const local = new Vector3();
    const colliders = specs.map((spec) => {
      local.set(0, 0, 0);
      if (spec.shape !== 'hull') local.fromArray(spec.at);
      local.multiplyScalar(scale).applyQuaternion(rotation).add(position);
      const memberOf = SOLID | (spec.blocksCamera ? CAMERA_BLOCKER : 0);
      return this.world.createCollider(
        describe(spec, scale)
          .setTranslation(local.x, local.y, local.z)
          .setRotation(rotation)
          .setCollisionGroups(groups(memberOf, 0xffff)),
      );
    });
    return () => {
      if (!this.disposed) colliders.forEach((collider) => this.world.removeCollider(collider, false));
    };
  }

  /** Adds a box that moves. Returns the function that moves it. */
  addPlatform(half: readonly [number, number, number], index: number): (centre: Vector3, rotation: Quaternion) => void {
    const collider = this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(...half).setCollisionGroups(groups(SOLID, 0xffff)),
    );
    this.platforms.set(collider.handle, index);
    return (centre, rotation) => {
      collider.setTranslation(centre);
      collider.setRotation(rotation);
    };
  }

  /** The number of the platform right under Pip's feet, or null. */
  platformBelow(feet: Vector3, up: Vector3): number | null {
    if (this.platforms.size === 0) return null;
    const reach = PLAYER.height / 2;
    const ray = new RAPIER.Ray(this.centre.copy(feet).addScaledVector(up, reach), this.down.copy(up).negate());
    const hit = this.world.castRay(ray, reach + 0.25, true, undefined, groups(CHARACTER, SOLID));
    return hit ? (this.platforms.get(hit.collider.handle) ?? null) : null;
  }

  /** Refreshes the spatial index. Call once per fixed step. */
  step(): void {
    this.world.step();
  }

  /**
   * Tries to move the character by `delta` and writes what was really possible to `out`.
   * Returns true when the character ended up standing on a prop.
   */
  moveCharacter(feet: Vector3, up: Vector3, delta: Vector3, out: Vector3): boolean {
    this.centre.copy(feet).addScaledVector(up, PLAYER.height / 2);
    this.character.setTranslation(this.centre);
    this.character.setRotation(this.rotation.setFromUnitVectors(Y_AXIS, up));
    this.controller.setUp(up);
    this.controller.computeColliderMovement(this.character, delta, undefined, groups(CHARACTER, SOLID));
    const moved = this.controller.computedMovement();
    out.set(moved.x, moved.y, moved.z);
    return this.controller.computedGrounded();
  }

  /**
   * After `moveCharacter`: the horizontal way off the edge the character is resting on, or zero.
   * A round body can balance on a corner with its feet over thin air, which looks like floating.
   */
  ledgeDirection(feet: Vector3, up: Vector3, out: Vector3): Vector3 {
    out.set(0, 0, 0);
    this.centre.copy(feet).addScaledVector(up, PLAYER.height / 2);
    this.down.copy(up).negate();
    if (this.propBelow(this.centre, this.down, PLAYER.height / 2 + 0.2) !== null) return out;
    for (let i = 0; i < this.controller.numComputedCollisions(); i++) {
      const normal = this.controller.computedCollision(i)?.normal1;
      if (!normal) continue;
      this.centre.set(normal.x, normal.y, normal.z);
      if (this.centre.dot(up) > -0.2) out.add(this.centre);
    }
    out.addScaledVector(up, -out.dot(up));
    return out.lengthSq() > 1e-6 ? out.normalize() : out;
  }

  /** Distance to the first prop that should block the camera, up to `max`. */
  cameraClearance(from: Vector3, direction: Vector3, max: number): number {
    if (this.disposed) return max;
    const hit = this.world.castShape(
      from, IDENTITY, direction, this.cameraBall, 0, max, true, undefined, groups(CHARACTER, CAMERA_BLOCKER),
    );
    return hit ? hit.time_of_impact : max;
  }

  /** Distance down to the nearest prop, or null. Used to place the blob shadow. */
  propBelow(from: Vector3, down: Vector3, max: number): number | null {
    if (this.disposed) return null;
    const hit = this.world.castRay(new RAPIER.Ray(from, down), max, true, undefined, groups(CHARACTER, SOLID));
    return hit ? hit.timeOfImpact : null;
  }

  /** The renderer may draw one more frame after this, so queries stay safe and simply find nothing. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.world.free();
  }
}

function describe(spec: ColliderSpec, scale: number): RAPIER.ColliderDesc {
  switch (spec.shape) {
    case 'box':
      return RAPIER.ColliderDesc.cuboid(spec.half[0] * scale, spec.half[1] * scale, spec.half[2] * scale);
    case 'cylinder':
      return RAPIER.ColliderDesc.cylinder(spec.halfHeight * scale, spec.radius * scale);
    case 'ball':
      return RAPIER.ColliderDesc.ball(spec.radius * scale);
    case 'hull': {
      const desc = RAPIER.ColliderDesc.convexHull(new Float32Array(spec.points.flat().map((n) => n * scale)));
      if (!desc) throw new Error('Prop hull has no volume');
      return desc;
    }
  }
}
