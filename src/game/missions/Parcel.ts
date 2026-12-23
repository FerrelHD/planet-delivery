import type { Trait } from '../../data/missions';

export const PARCEL = {
  /** Landing faster than this damages a fragile parcel. A full jump does it, a short hop does not. */
  safeLandingSpeed: 8.6,
  fragileMarks: 3,
  heavyJump: 0.65,
  heavySprint: 0.75,
  hopEvery: [6, 10],
  /** Wriggling warns the player this long before a hop. */
  hopWarning: 0.7,
  /** A parcel in at least this condition still earns its star. */
  goodCondition: 0.6,
} as const;

/** One carried parcel and what its trait does while it travels. */
export class Parcel {
  condition = 1;
  private untilHop: number;

  constructor(
    readonly trait: Trait,
    private readonly random: () => number = Math.random,
  ) {
    this.untilHop = this.nextHop();
  }

  /** Multiplier for jump height. */
  get jump(): number {
    return this.trait.kind === 'heavy' ? PARCEL.heavyJump : 1;
  }

  /** Multiplier for sprint speed. Walking is never slowed down. */
  get sprint(): number {
    return this.trait.kind === 'heavy' ? PARCEL.heavySprint : 1;
  }

  /** True while an alive parcel is about to hop. */
  get wriggling(): boolean {
    return this.trait.kind === 'alive' && this.untilHop < PARCEL.hopWarning;
  }

  /** Returns true when a landing at this speed damaged the parcel. */
  land(speed: number): boolean {
    if (this.trait.kind !== 'fragile' || speed <= PARCEL.safeLandingSpeed || this.condition <= 0) return false;
    this.condition = Math.max(0, this.condition - 1 / PARCEL.fragileMarks);
    if (this.condition < 0.01) this.condition = 0;
    return true;
  }

  /** Returns true at the moment the parcel hops. */
  update(dt: number): boolean {
    if (this.trait.kind === 'melting') this.condition = Math.max(0, this.condition - dt / this.trait.seconds);
    if (this.trait.kind !== 'alive') return false;
    this.untilHop -= dt;
    if (this.untilHop > 0) return false;
    this.untilHop = this.nextHop();
    return true;
  }

  private nextHop(): number {
    const [min, max] = PARCEL.hopEvery;
    return min + (max - min) * this.random();
  }
}
