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

  /** Without Rocket Boots. The levels are in data/upgrades.ts. */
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
  /** Distance from Pip's chest at which things are picked up. */
  pickupRadius: 1.5,
} as const;

export const CAMERA = {
  fov: 58,
  sprintFov: 64,
  /** Upright phones see at least this much from left to right, in degrees. */
  minWidthFov: 40,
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
  /** A finger has far less room than a mouse. */
  radiansPerTouchPixel: 0.0065,

  /** While talking, the view moves in and to the side so both speakers are visible. */
  talkDistance: 4.3,
  talkPitch: 0.16,
  talkAngle: 0.75,
  talkRate: 4,
} as const;

export const RENDER = {
  /** Corners snap to a picture this high, whatever the real resolution is. */
  snapHeight: 360,
  /** Sharper screens than this are drawn at this many pixels per CSS pixel, to keep the graphics card calm. */
  maxPixelRatio: 1.5,
} as const;
