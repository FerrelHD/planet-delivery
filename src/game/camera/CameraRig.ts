import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import { CAMERA } from '../config/tuning';
import { carryTangent, damping, fitFov, tangent, turnUp } from '../math';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { PlanetSurface } from '../planet/PlanetSurface';

const TERRAIN_SAMPLES = 14;
/** Radians per second. Only a change of gravity is fast enough to hit this. */
const MAX_ROLL = 4.5;

/**
 * Third-person orbit camera. `heading` is a direction lying on the surface that travels with
 * the player, so there is no world axis for the view to spin around at the poles.
 */
export class CameraRig {
  readonly heading = new Vector3(0, 0, 1);
  readonly up = new Vector3(0, 1, 0);
  pitch: number = CAMERA.startPitch;
  distance: number = CAMERA.distance;

  private partner: Vector3 | null = null;
  /** 0 while playing, 1 during a conversation. */
  private talking = 0;
  private readonly partnerPoint = new Vector3();
  private readonly aim = new Vector3();
  private readonly eyeTarget = new Vector3();

  private readonly target = new Vector3();
  private readonly lastPlayerUp = new Vector3(0, 1, 0);
  private readonly viewUp = new Vector3(0, 1, 0);
  private readonly offset = new Vector3();
  private readonly back = new Vector3();
  private readonly probe = new Vector3();

  constructor(
    private readonly bodies: readonly PlanetSurface[],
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

  /** Frames Pip together with someone. Pass null to go back to following. */
  converse(partner: Vector3 | null): void {
    this.partner = partner;
    if (partner) this.partnerPoint.copy(partner);
  }

  update(dt: number, feet: Vector3, realUp: Vector3, speedRatio: number, camera: PerspectiveCamera): void {
    const playerUp = turnUp(this.viewUp.copy(this.lastPlayerUp), realUp, MAX_ROLL * dt, this.heading);
    carryTangent(this.heading, this.lastPlayerUp, playerUp);
    this.lastPlayerUp.copy(playerUp);
    this.up.lerp(playerUp, damping(CAMERA.upRate, dt)).normalize();
    this.follow(dt, feet, playerUp);
    this.turnToPartner(dt, feet, playerUp);
    const pitch = MathUtils.lerp(this.pitch, CAMERA.talkPitch, this.talking);
    this.eyeTarget
      .copy(this.partnerPoint)
      .addScaledVector(playerUp, CAMERA.targetHeight)
      .sub(this.target)
      .multiplyScalar(this.talking * 0.5)
      .add(this.target);

    this.back
      .copy(this.heading)
      .multiplyScalar(-Math.cos(pitch))
      .addScaledVector(playerUp, Math.sin(pitch))
      .normalize();
    const free = Math.max(CAMERA.minDistance, this.freeDistance());
    this.distance += (free - this.distance) * damping(free < this.distance ? CAMERA.pullInRate : CAMERA.easeOutRate, dt);

    camera.position.copy(this.eyeTarget).addScaledVector(this.back, this.distance);
    this.liftAboveGround(camera.position);
    camera.up.copy(this.up);
    camera.lookAt(this.eyeTarget);

    const fov = fitFov(MathUtils.lerp(CAMERA.fov, CAMERA.sprintFov, speedRatio), CAMERA.minWidthFov, camera.aspect);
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

  private turnToPartner(dt: number, feet: Vector3, up: Vector3): void {
    this.talking += ((this.partner ? 1 : 0) - this.talking) * damping(CAMERA.talkRate, dt);
    if (!this.partner) return;
    tangent(this.aim.copy(this.partner).sub(feet), up);
    // Look past Pip's nearer shoulder, whichever side the camera is already on.
    const side = this.offset.crossVectors(this.aim, this.heading).dot(up) >= 0 ? 1 : -1;
    this.aim.applyAxisAngle(up, side * CAMERA.talkAngle);
    tangent(this.heading.lerp(this.aim, damping(CAMERA.talkRate, dt)), up);
  }

  private freeDistance(): number {
    const wanted = MathUtils.lerp(CAMERA.distance, CAMERA.talkDistance, this.talking);
    const max = this.physics.cameraClearance(this.eyeTarget, this.back, wanted);
    for (let i = 1; i <= TERRAIN_SAMPLES; i++) {
      const d = (max * i) / TERRAIN_SAMPLES;
      const height = this.heightAboveGround(this.probe.copy(this.eyeTarget).addScaledVector(this.back, d));
      // The last bit of overlap is handled by lifting, which looks smoother than pulling in.
      if (height < -CAMERA.clearance) return (max * (i - 1)) / TERRAIN_SAMPLES;
    }
    return max;
  }

  private heightAboveGround(point: Vector3): number {
    let height = Infinity;
    for (const body of this.bodies) height = Math.min(height, body.altitude(point));
    return height;
  }

  private liftAboveGround(point: Vector3): void {
    for (const body of this.bodies) {
      const missing = CAMERA.clearance - body.altitude(point);
      if (missing > 0) point.addScaledVector(this.offset.copy(point).sub(body.centre).normalize(), missing);
    }
  }
}
