import { MathUtils } from 'three';
import { PLAYER } from '../config/tuning';
import { damping } from '../math';
import type { PipRig } from './pipModel';

export interface MotionState {
  speed: number;
  grounded: boolean;
  climbRate: number;
}

const CELEBRATION = 1.6;
const REACH = 0.45;

/** Distance covered by one full left-right step cycle, in metres. */
const STRIDE = 1.7;

/** Poses Pip from how they are moving. All angles are local, so it works anywhere on a planet. */
export class PlayerAnimation {
  private time = 0;
  private stride = 0;
  private moving = 0;
  private airborne = 0;
  /** A damped spring: below 0 squashes Pip, above 0 stretches them. */
  private squash = 0;
  private squashVelocity = 0;
  private wasGrounded = true;
  private nextBlink = 2;
  private celebrating = 0;
  private reaching = 0;

  constructor(private readonly rig: PipRig) {}

  /** Two happy jumps with a spin. */
  celebrate(): void {
    this.celebrating = CELEBRATION;
  }

  /** One arm forward: a handshake, a grab, or a letter through a slot. */
  reach(): void {
    this.reaching = REACH;
  }

  /** `landing` is the landing speed, or 0 when Pip did not land since the last frame. */
  update(dt: number, motion: MotionState, landing: number, wriggling: boolean): void {
    const { rig } = this;
    this.time += dt;

    const running = MathUtils.clamp(motion.speed / PLAYER.sprintSpeed, 0, 1);
    this.moving += (Math.min(1, motion.speed / 2) - this.moving) * damping(14, dt);
    this.airborne += ((motion.grounded ? 0 : 1) - this.airborne) * damping(16, dt);
    this.stride += (motion.speed * dt * Math.PI * 2) / STRIDE;

    if (this.wasGrounded && !motion.grounded && motion.climbRate > 2) this.squashVelocity += 5;
    if (landing > 0) this.squashVelocity -= Math.min(landing, 14) * 0.62;
    this.wasGrounded = motion.grounded;
    this.squashVelocity += (-240 * this.squash - 20 * this.squashVelocity) * dt;
    this.squash = MathUtils.clamp(this.squash + this.squashVelocity * dt, -0.4, 0.3);

    const walk = this.moving * (1 - this.airborne);
    const swing = Math.sin(this.stride) * walk * (0.65 + running * 0.45);
    const rising = MathUtils.clamp(motion.climbRate / 6, -1, 1);
    const breath = Math.sin(this.time * 2.4) * (1 - this.moving);

    rig.legLeft.rotation.x = swing - this.airborne * (0.35 + rising * 0.35);
    rig.legRight.rotation.x = -swing + this.airborne * (0.25 + rising * 0.45);

    // Arms swing against the legs, and fly up when falling.
    const lift = this.airborne * (0.5 - rising * 0.9);
    rig.armLeft.rotation.set(-swing * 0.9 - this.airborne * 0.3, 0, 0.18 + breath * 0.04 + lift);
    rig.armRight.rotation.set(swing * 0.9 - this.airborne * 0.3, 0, -0.18 - breath * 0.04 - lift);

    const bounce = Math.abs(Math.cos(this.stride)) * walk * (0.03 + running * 0.05);
    rig.root.scale.set(1 - this.squash * 0.5, 1 + this.squash, 1 - this.squash * 0.5);
    rig.body.position.y = 0.3 + bounce + breath * 0.008;
    rig.body.rotation.set(walk * running * 0.26 - this.airborne * rising * 0.1, 0, Math.sin(this.stride) * walk * 0.05);
    rig.head.rotation.set(-rig.body.rotation.x * 0.6, 0, -rig.body.rotation.z);
    rig.pack.position.y = 0.2 + Math.abs(Math.sin(this.stride - 0.5)) * walk * 0.05 - this.squash * 0.25;
    rig.antenna.rotation.set(-walk * running * 0.5 - this.squash * 1.6, 0, Math.sin(this.stride) * walk * 0.25 + breath * 0.06);

    this.reaching = Math.max(0, this.reaching - dt);
    if (this.reaching > 0) rig.armRight.rotation.x -= Math.sin((this.reaching / REACH) * Math.PI) * 1.7;

    rig.cargo.rotation.z = wriggling ? Math.sin(this.time * 38) * 0.22 : 0;

    this.celebrating = Math.max(0, this.celebrating - dt);
    if (this.celebrating > 0) {
      const progress = 1 - this.celebrating / CELEBRATION;
      const wave = Math.sin(this.time * 16) * 0.25;
      rig.body.position.y += Math.abs(Math.sin(progress * Math.PI * 2)) * 0.45;
      rig.legLeft.position.y = rig.legRight.position.y = rig.body.position.y + 0.02;
      rig.body.rotation.y = progress * progress * (3 - 2 * progress) * Math.PI * 2;
      rig.armLeft.rotation.z = 2.7 + wave;
      rig.armRight.rotation.z = -2.7 - wave;
    } else {
      rig.legLeft.position.y = rig.legRight.position.y = 0.32;
    }

    if (this.time > this.nextBlink + 0.12) this.nextBlink = this.time + 1.8 + Math.random() * 3;
    rig.eyes.scale.y = this.time > this.nextBlink ? 0.12 : 1;
  }
}
