import { Vector3 } from 'three';
import { PLAYER } from '../config/tuning';
import { carryTangent, damping, flatten, moveTowards, tangent } from '../math';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { PlanetGravity } from '../planet/PlanetGravity';
import type { GroundSample, PlanetSurface } from '../planet/PlanetSurface';

export interface MoveIntent {
  /** -1 left, 1 right. */
  x: number;
  /** -1 back, 1 forward. */
  y: number;
  sprint: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
}

/** Pip's movement. Pure simulation: it knows nothing about rendering, React or the keyboard. */
export class PlayerController {
  /** Position of the feet. */
  readonly position = new Vector3();
  readonly previousPosition = new Vector3();
  readonly velocity = new Vector3();
  readonly up = new Vector3(0, 1, 0);
  readonly facing = new Vector3(0, 0, 1);
  grounded = true;
  /** Landing speed if Pip touched down during the last step, otherwise 0. */
  landingImpact = 0;
  /** Set by whatever Pip carries. */
  jumpScale = 1;
  sprintScale = 1;

  private coyote = 0;
  private buffer = 0;
  private jumping = false;
  private onProp = false;

  private readonly spawnPosition = new Vector3();
  private readonly spawnFacing = new Vector3();
  private readonly ground: GroundSample = { radius: 0, normal: new Vector3() };
  private readonly forward = new Vector3();
  private readonly right = new Vector3();
  private readonly wish = new Vector3();
  private readonly along = new Vector3();
  private readonly delta = new Vector3();
  private readonly moved = new Vector3();
  private readonly oldUp = new Vector3();
  private readonly ledge = new Vector3();

  constructor(
    private readonly surface: PlanetSurface,
    private readonly gravity: PlanetGravity,
    private readonly physics: PhysicsWorld,
  ) {}

  /** Tangential speed, for animation. */
  get speed(): number {
    return this.along.copy(this.velocity).addScaledVector(this.up, -this.velocity.dot(this.up)).length();
  }

  get climbRate(): number {
    return this.velocity.dot(this.up);
  }

  spawn(dir: Vector3, facing: Vector3): void {
    this.spawnPosition.copy(dir).multiplyScalar(this.surface.radiusAt(dir));
    this.spawnFacing.copy(facing);
    this.respawn();
  }

  respawn(): void {
    this.position.copy(this.spawnPosition);
    this.previousPosition.copy(this.position);
    this.velocity.set(0, 0, 0);
    this.gravity.upAt(this.position, this.up);
    tangent(this.facing.copy(this.spawnFacing), this.up);
    this.grounded = true;
    this.onProp = false;
    this.jumping = false;
    this.coyote = this.buffer = this.landingImpact = 0;
  }

  /** An involuntary little jump, caused by a parcel with opinions. */
  hop(): void {
    if (!this.grounded) return;
    this.velocity.addScaledVector(this.up, Math.sqrt(2 * this.gravity.strength * PLAYER.jumpHeight * 0.5));
    this.grounded = false;
    this.coyote = 0;
  }

  /** `heading` is the direction the camera looks along the surface. */
  step(dt: number, intent: MoveIntent, heading: Vector3): void {
    const { up, velocity, wish, along, ground } = this;
    this.previousPosition.copy(this.position);
    this.landingImpact = 0;

    // Turn the stick direction into a direction on the surface.
    tangent(this.forward.copy(heading), up);
    this.right.crossVectors(this.forward, up);
    wish.set(0, 0, 0).addScaledVector(this.right, intent.x).addScaledVector(this.forward, intent.y);
    const pushing = wish.lengthSq() > 0.001;
    if (wish.lengthSq() > 1) wish.normalize();
    wish.multiplyScalar(intent.sprint ? PLAYER.sprintSpeed * this.sprintScale : PLAYER.walkSpeed);

    // Left alone on the very edge of something, Pip slips off instead of hovering beside it.
    if (!pushing && this.onProp) wish.copy(this.ledge).multiplyScalar(PLAYER.ledgeSlipSpeed);

    let climb = velocity.dot(up);
    along.copy(velocity).addScaledVector(up, -climb);
    const rate = this.grounded
      ? pushing ? PLAYER.groundAcceleration : PLAYER.groundDeceleration
      : pushing ? PLAYER.airAcceleration : PLAYER.airDrag;
    moveTowards(along, wish, rate * dt);

    if (pushing) this.turnTowards(wish, dt);

    this.coyote = this.grounded ? PLAYER.coyoteTime : this.coyote - dt;
    this.buffer = intent.jumpPressed ? PLAYER.jumpBuffer : this.buffer - dt;
    if (this.buffer > 0 && this.coyote > 0) {
      climb = Math.sqrt(2 * this.gravity.strength * PLAYER.jumpHeight * this.jumpScale);
      this.jumping = true;
      this.grounded = false;
      this.buffer = this.coyote = 0;
    }

    let pull = this.gravity.strength;
    if (climb < 0) pull *= PLAYER.fallGravityScale;
    else if (this.jumping && !intent.jumpHeld) pull *= PLAYER.shortHopGravityScale;
    climb = Math.max(climb - pull * dt, -PLAYER.maxFallSpeed);

    this.delta.copy(along).addScaledVector(up, climb).multiplyScalar(dt);
    const standingOnProp = this.physics.moveCharacter(this.position, up, this.delta, this.moved);
    if (standingOnProp) this.physics.ledgeDirection(this.position, up, this.ledge);
    this.position.add(this.moved);
    climb = this.keepOnlyRealSpeed(climb, dt);

    // The surface curves away under the step just taken, so up has changed.
    this.oldUp.copy(up);
    this.gravity.upAt(this.position, up);
    carryTangent(this.facing, this.oldUp, up);
    flatten(along, up);

    const wasGrounded = this.grounded;
    const fallSpeed = -climb;
    this.surface.sample(this.oldUp.copy(this.position).normalize(), ground);
    const gap = this.position.length() - ground.radius;
    const reach = wasGrounded && !this.onProp ? PLAYER.groundSnap : 0;

    this.grounded = false;
    this.onProp = false;
    if (climb <= 0 && standingOnProp && gap > 0) {
      this.grounded = this.onProp = true;
      climb = 0;
    } else if (gap <= 0 || (climb <= 0 && gap <= reach)) {
      this.position.setLength(ground.radius);
      if (climb <= 0) {
        this.grounded = true;
        climb = 0;
      }
    }

    if (this.grounded) {
      this.jumping = false;
      if (!wasGrounded) this.landingImpact = fallSpeed;
    }

    velocity.copy(along).addScaledVector(up, climb);

    const distance = this.position.length();
    if (!(distance > this.surface.baseRadius * 0.5 && distance < this.surface.baseRadius * 4)) this.respawn();
  }

  /** Walls and ceilings take speed away, so Pip does not keep pushing into them. */
  private keepOnlyRealSpeed(climb: number, dt: number): number {
    const movedUp = this.moved.dot(this.up);
    if (climb > 0 && movedUp < climb * dt * 0.5) climb = 0;
    this.moved.addScaledVector(this.up, -movedUp).divideScalar(dt);
    if (this.moved.lengthSq() < this.along.lengthSq() * 0.98) this.along.copy(this.moved);
    return climb;
  }

  private turnTowards(direction: Vector3, dt: number): void {
    this.delta.copy(direction).normalize();
    // Exactly opposite directions have no middle point, so lean to one side first.
    if (this.delta.dot(this.facing) < -0.98) this.facing.addScaledVector(this.right, 0.2);
    tangent(this.facing.lerp(this.delta, damping(PLAYER.turnRate, dt)), this.up);
  }
}
