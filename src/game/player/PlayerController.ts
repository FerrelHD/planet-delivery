import { Vector3 } from 'three';
import { PLAYER } from '../config/tuning';
import { carryTangent, damping, flatten, moveTowards, tangent } from '../math';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { Platforms } from '../physics/Platforms';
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

/** Ground with less grip than this also lets Pip slide downhill. */
const SLIDE_BELOW = 0.6;

/** Pip's movement. Pure simulation: it knows nothing about rendering, React or the keyboard. */
export class PlayerController {
  /** Position of the feet. */
  readonly position = new Vector3();
  readonly previousPosition = new Vector3();
  readonly previousUp = new Vector3(0, 1, 0);
  readonly velocity = new Vector3();
  readonly up = new Vector3(0, 1, 0);
  readonly facing = new Vector3(0, 0, 1);
  grounded = true;
  /** Landing speed if Pip touched down during the last step, otherwise 0. */
  landingImpact = 0;
  /** True during the step in which Pip left the ground by jumping. */
  jumped = false;
  /** Pip stands on something that was built, and not on the ground. */
  onProp = false;
  /** Set by whatever Pip carries. */
  jumpScale = 1;
  sprintScale = 1;
  /** Set by upgrades. */
  jumpHeight: number = PLAYER.jumpHeight;
  pace = 1;
  /** The planet or floating rock that is pulling on Pip. */
  body: PlanetSurface;
  /** Least steering Pip keeps inside a gravity zone. */
  stabilizer = 0;

  private coyote = 0;
  private buffer = 0;
  private jumping = false;
  private platform: number | null = null;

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
  private readonly chest = new Vector3();

  constructor(
    private readonly gravity: PlanetGravity,
    private readonly physics: PhysicsWorld,
    private readonly platforms: Platforms,
    /** 1 is firm ground, 0 is frictionless. */
    private readonly gripAt: (dir: Vector3) => number = () => 1,
  ) {
    this.body = gravity.bodies[0];
  }

  /** Tangential speed, for animation. */
  get speed(): number {
    return this.along.copy(this.velocity).addScaledVector(this.up, -this.velocity.dot(this.up)).length();
  }

  get climbRate(): number {
    return this.velocity.dot(this.up);
  }

  spawn(dir: Vector3, facing: Vector3): void {
    this.gravity.bodies[0].pointAt(dir, 0, this.spawnPosition);
    this.spawnFacing.copy(facing);
    this.respawn();
  }

  respawn(): void {
    this.position.copy(this.spawnPosition);
    this.previousPosition.copy(this.position);
    this.velocity.set(0, 0, 0);
    this.body = this.gravity.bodies[0];
    this.platform = null;
    this.gravity.upAt(this.position, this.up, this.body);
    this.previousUp.copy(this.up);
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
    this.jumped = true;
    this.coyote = 0;
  }

  /** `heading` is the direction the camera looks along the surface. */
  step(dt: number, intent: MoveIntent, heading: Vector3): void {
    const { up, velocity, wish, along, ground } = this;
    this.previousPosition.copy(this.position);
    this.previousUp.copy(up);
    this.landingImpact = 0;
    this.jumped = false;
    if (this.platform !== null) {
      this.platforms.carry(this.platform, this.position);
      this.followGround();
    }
    const zone = this.gravity.zoneAt(this.chest.copy(this.position).addScaledVector(up, PLAYER.height / 2));
    const grip = this.grounded && !this.onProp && this.body === this.gravity.bodies[0] ? this.gripAt(up) : 1;
    const control = grip * (zone ? Math.max(zone.control, this.stabilizer) : 1);

    // Turn the stick direction into a direction on the surface.
    tangent(this.forward.copy(heading), up);
    this.right.crossVectors(this.forward, up);
    wish.set(0, 0, 0).addScaledVector(this.right, intent.x).addScaledVector(this.forward, intent.y);
    const pushing = wish.lengthSq() > 0.001;
    if (wish.lengthSq() > 1) wish.normalize();
    wish.multiplyScalar(this.pace * (intent.sprint ? PLAYER.sprintSpeed * this.sprintScale : PLAYER.walkSpeed));

    // Left alone on the very edge of something, Pip slips off instead of hovering beside it.
    if (!pushing && this.onProp) wish.copy(this.ledge).multiplyScalar(PLAYER.ledgeSlipSpeed);

    let climb = velocity.dot(up);
    along.copy(velocity).addScaledVector(up, -climb);
    const rate = this.grounded
      ? pushing ? PLAYER.groundAcceleration : PLAYER.groundDeceleration
      : pushing ? PLAYER.airAcceleration : PLAYER.airDrag;
    moveTowards(along, wish, rate * control * dt);
    if (grip < SLIDE_BELOW) {
      this.delta.copy(ground.normal);
      along.addScaledVector(flatten(this.delta, up), this.gravity.strength * (SLIDE_BELOW - grip) * dt);
    }

    if (pushing) this.turnTowards(wish, dt);

    this.coyote = this.grounded ? PLAYER.coyoteTime : this.coyote - dt;
    this.buffer = intent.jumpPressed ? PLAYER.jumpBuffer : this.buffer - dt;
    if (this.buffer > 0 && this.coyote > 0) {
      climb = Math.sqrt(2 * this.gravity.strength * this.jumpHeight * this.jumpScale);
      this.jumping = this.jumped = true;
      this.grounded = false;
      this.buffer = this.coyote = 0;
    }

    let pull = this.gravity.strength * (zone?.pull ?? 1);
    if (climb < 0) pull *= PLAYER.fallGravityScale;
    else if (this.jumping && !intent.jumpHeld) pull *= PLAYER.shortHopGravityScale;
    climb = Math.max(climb - pull * dt, -PLAYER.maxFallSpeed);

    this.delta.copy(along).addScaledVector(up, climb).multiplyScalar(dt);
    const standingOnProp = this.physics.moveCharacter(this.position, up, this.delta, this.moved);
    if (standingOnProp) this.physics.ledgeDirection(this.position, up, this.ledge);
    this.position.add(this.moved);
    climb = this.keepOnlyRealSpeed(climb, dt);

    // The surface curves away under the step just taken, so up has changed.
    if (!this.changeBody(climb)) {
      this.followGround();
      flatten(along, up);
    } else {
      climb = velocity.dot(up);
      along.copy(velocity).addScaledVector(up, -climb);
    }

    const wasGrounded = this.grounded;
    const fallSpeed = -climb;
    this.body.sample(up, ground);
    const gap = this.position.distanceTo(this.body.centre) - ground.radius;
    const reach = wasGrounded && !this.onProp ? PLAYER.groundSnap : 0;

    this.grounded = false;
    this.onProp = false;
    if (climb <= 0 && standingOnProp && gap > 0) {
      this.grounded = this.onProp = true;
      climb = 0;
    } else if (gap <= 0 || (climb <= 0 && gap <= reach)) {
      this.position.copy(up).multiplyScalar(ground.radius).add(this.body.centre);
      if (climb <= 0) {
        this.grounded = true;
        climb = 0;
      }
    }

    this.platform = this.onProp ? this.physics.platformBelow(this.position, up) : null;
    if (this.grounded) {
      this.jumping = false;
      if (!wasGrounded) this.landingImpact = fallSpeed;
    }

    velocity.copy(along).addScaledVector(up, climb);

    const distance = this.position.length();
    const { baseRadius } = this.gravity.bodies[0];
    if (!(distance > baseRadius * 0.5 && distance < baseRadius * 4)) this.respawn();
  }

  private followGround(): void {
    this.oldUp.copy(this.up);
    this.gravity.upAt(this.position, this.up, this.body);
    carryTangent(this.facing, this.oldUp, this.up);
  }

  /** Falls towards another body once it is the closer one, turning around the middle of Pip and not the feet. */
  private changeBody(climb: number): boolean {
    const { up, chest, position } = this;
    chest.copy(position).addScaledVector(up, PLAYER.height / 2);
    const next = this.gravity.bodyAt(chest, this.body);
    if (next === this.body) return false;
    this.velocity.copy(this.along).addScaledVector(up, climb);
    this.body = next;
    this.gravity.upAt(chest, up, next);
    position.copy(chest).addScaledVector(up, -PLAYER.height / 2);
    tangent(this.facing, up);
    this.grounded = this.onProp = this.jumping = false;
    this.coyote = 0;
    return true;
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
