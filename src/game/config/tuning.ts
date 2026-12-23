/** Every number that shapes how the game feels. Distances in metres, times in seconds. */

export const STEP = 1 / 60;
/** After a long stall, drop time instead of simulating a burst of steps. */
export const MAX_STEPS_PER_FRAME = 5;

export const PLAYER = {
  height: 1.3,
  radius: 0.34,

  walkSpeed: 5,
  sprintSpeed: 8,
  groundAcceleration: 38,
  groundDeceleration: 30,
  airAcceleration: 15,
  airDrag: 3,
  turnRate: 13,

  jumpHeight: 2,
  /** Falling faster than rising keeps jumps from feeling floaty. */
  fallGravityScale: 1.35,
  /** Extra gravity when Space is released early, for short hops. */
  shortHopGravityScale: 2.3,
  maxFallSpeed: 26,

  /** Jumping still works this long after walking off an edge. */
  coyoteTime: 0.11,
  /** A jump pressed this long before landing still counts. */
  jumpBuffer: 0.13,
  /** Keeps feet on the ground when running over the top of a hill. */
  groundSnap: 0.35,
  ledgeSlipSpeed: 2,
} as const;

export const CAMERA = {
  fov: 58,
  sprintFov: 64,
  distance: 6.4,
  minDistance: 1.1,
  targetHeight: 1.25,
  startPitch: 0.34,
  minPitch: -0.2,
  maxPitch: 1.25,
  followRate: 16,
  /** Slower than followRate so small bumps and jumps do not shake the view. */
  verticalFollowRate: 8,
  upRate: 12,
  /** Moving in is quick, so nothing blocks Pip. Moving out is slow, so it does not pop. */
  pullInRate: 30,
  easeOutRate: 3.5,
  clearance: 0.3,
  radiansPerPixel: 0.0024,
} as const;

export const RENDER = {
  /** Internal vertical resolution. The picture is enlarged without smoothing. */
  height: 360,
} as const;
