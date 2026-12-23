import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import { CAMERA } from '../config/tuning';
import { carryTangent, damping, tangent } from '../math';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { PlanetSurface } from '../planet/PlanetSurface';

const TERRAIN_SAMPLES = 14;

/**
 * Third-person orbit camera. `heading` is a direction lying on the surface that travels with
 * the player, so there is no world axis for the view to spin around at the poles.
 */
export class CameraRig {
  readonly heading = new Vector3(0, 0, 1);
  readonly up = new Vector3(0, 1, 0);
  pitch: number = CAMERA.startPitch;
  distance: number = CAMERA.distance;

  private readonly target = new Vector3();
  private readonly lastPlayerUp = new Vector3(0, 1, 0);
  private readonly offset = new Vector3();
  private readonly back = new Vector3();
  private readonly probe = new Vector3();

  constructor(
    private readonly surface: PlanetSurface,
    private readonly physics: PhysicsWorld,
  ) {}

  /** Jumps straight to the player with no smoothing. */
  reset(feet: Vector3, up: Vector3, facing: Vector3): void {
    this.up.copy(up);
    this.lastPlayerUp.copy(up);
    tangent(this.heading.copy(facing), up);
    this.pitch = CAMERA.startPitch;
    this.distance = CAMERA.distance;
    this.target.copy(feet).addScaledVector(up, CAMERA.targetHeight);
  }

  orbit(yaw: number, pitch: number): void {
    this.heading.applyAxisAngle(this.lastPlayerUp, yaw);
    this.pitch = MathUtils.clamp(this.pitch + pitch, CAMERA.minPitch, CAMERA.maxPitch);
  }

  update(dt: number, feet: Vector3, playerUp: Vector3, speedRatio: number, camera: PerspectiveCamera): void {
    carryTangent(this.heading, this.lastPlayerUp, playerUp);
    this.lastPlayerUp.copy(playerUp);
    this.up.lerp(playerUp, damping(CAMERA.upRate, dt)).normalize();
    this.follow(dt, feet, playerUp);

    this.back
      .copy(this.heading)
      .multiplyScalar(-Math.cos(this.pitch))
      .addScaledVector(playerUp, Math.sin(this.pitch))
      .normalize();
    const free = Math.max(CAMERA.minDistance, this.freeDistance());
    this.distance += (free - this.distance) * damping(free < this.distance ? CAMERA.pullInRate : CAMERA.easeOutRate, dt);

    camera.position.copy(this.target).addScaledVector(this.back, this.distance);
    this.liftAboveGround(camera.position);
    camera.up.copy(this.up);
    camera.lookAt(this.target);

    const fov = MathUtils.lerp(CAMERA.fov, CAMERA.sprintFov, speedRatio);
    camera.fov += (fov - camera.fov) * damping(5, dt);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** Follows sideways motion tightly and vertical motion softly. */
  private follow(dt: number, feet: Vector3, up: Vector3): void {
    this.offset.copy(this.target).sub(feet).addScaledVector(up, -CAMERA.targetHeight);
    const vertical = this.offset.dot(up);
    this.offset.addScaledVector(up, -vertical).multiplyScalar(1 - damping(CAMERA.followRate, dt));
    this.offset.addScaledVector(up, vertical * (1 - damping(CAMERA.verticalFollowRate, dt)));
    this.target.copy(feet).addScaledVector(up, CAMERA.targetHeight).add(this.offset);
  }

  private freeDistance(): number {
    const max = this.physics.cameraClearance(this.target, this.back, CAMERA.distance);
    for (let i = 1; i <= TERRAIN_SAMPLES; i++) {
      const d = (max * i) / TERRAIN_SAMPLES;
      const height = this.heightAboveGround(this.probe.copy(this.target).addScaledVector(this.back, d));
      // The last bit of overlap is handled by lifting, which looks smoother than pulling in.
      if (height < -CAMERA.clearance) return (max * (i - 1)) / TERRAIN_SAMPLES;
    }
    return max;
  }

  private heightAboveGround(point: Vector3): number {
    const length = point.length();
    return length - this.surface.radiusAt(this.offset.copy(point).divideScalar(length));
  }

  private liftAboveGround(point: Vector3): void {
    const height = this.heightAboveGround(point);
    if (height < CAMERA.clearance) point.setLength(point.length() + CAMERA.clearance - height);
  }
}
