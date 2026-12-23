/** Collision shapes for every prop, in the prop's own space: +Y is up, +Z is the front. */

type Vec3 = [number, number, number];

export type ColliderSpec = {
  /** Large props push the camera in. Thin ones, like fences, are ignored so the view stays calm. */
  blocksCamera?: boolean;
} & (
  | { shape: 'box'; half: Vec3; at: Vec3 }
  | { shape: 'cylinder'; radius: number; halfHeight: number; at: Vec3 }
  | { shape: 'ball'; radius: number; at: Vec3 }
  | { shape: 'hull'; points: Vec3[] }
);

export type PropKind =
  | 'tree'
  | 'pine'
  | 'elder'
  | 'rock'
  | 'house'
  | 'station'
  | 'rocket'
  | 'mailbox'
  | 'fence'
  | 'crate'
  | 'signpost'
  | 'tuft'
  | 'flower'
  // Dusty
  | 'cactus' | 'mesa' | 'pillar' | 'ruin' | 'buggy' | 'lamp' | 'depot' | 'flag' | 'drytuft' | 'bone'
  // Glacia
  | 'snowpine' | 'spikes' | 'igloo' | 'arch' | 'desk' | 'drift'
  // Vortex
  | 'spire' | 'frond' | 'glowcap' | 'tent' | 'tower' | 'antennaBase' | 'lookout'
  // Eclipse
  | 'deadtree' | 'monolith' | 'shard' | 'crystalBase' | 'wall' | 'pipe';

/** Triangular prism, used for pitched roofs. The ridge runs along X. */
function roof(halfWidth: number, halfDepth: number, eaves: number, ridge: number): ColliderSpec {
  const points: Vec3[] = [];
  for (const x of [-halfWidth, halfWidth]) {
    points.push([x, eaves, -halfDepth], [x, eaves, halfDepth], [x, ridge, 0]);
  }
  return { shape: 'hull', points, blocksCamera: true };
}

export const PROP_COLLIDERS: Record<PropKind, ColliderSpec[]> = {
  tree: [{ shape: 'cylinder', radius: 0.24, halfHeight: 1.2, at: [0, 0.9, 0] }],
  pine: [{ shape: 'cylinder', radius: 0.22, halfHeight: 1.6, at: [0, 1.3, 0] }],
  elder: [{ shape: 'cylinder', radius: 1.05, halfHeight: 3, at: [0, 2.4, 0], blocksCamera: true }],
  rock: [{ shape: 'ball', radius: 0.78, at: [0, 0.12, 0], blocksCamera: true }],
  house: [
    { shape: 'box', half: [1.7, 1.3, 1.4], at: [0, 1, 0], blocksCamera: true },
    roof(2, 1.75, 2.2, 3.5),
  ],
  station: [
    { shape: 'box', half: [3.4, 0.35, 2.6], at: [0, -0.1, 0] },
    { shape: 'box', half: [2.2, 1.3, 0.9], at: [0, 1.4, -1.4], blocksCamera: true },
    { shape: 'box', half: [2.7, 0.12, 1.6], at: [0, 2.8, -0.9], blocksCamera: true },
    { shape: 'box', half: [1.5, 0.45, 0.12], at: [0, 3.45, 0.5], blocksCamera: true },
  ],
  rocket: [
    { shape: 'cylinder', radius: 0.95, halfHeight: 1.7, at: [0, 1.9, 0], blocksCamera: true },
    { shape: 'cylinder', radius: 1.9, halfHeight: 0.2, at: [0, 0, 0] },
  ],
  mailbox: [{ shape: 'box', half: [0.24, 0.8, 0.32], at: [0, 0.6, 0] }],
  fence: [{ shape: 'box', half: [1, 0.55, 0.07], at: [0, 0.35, 0] }],
  crate: [{ shape: 'box', half: [0.5, 0.5, 0.5], at: [0, 0.45, 0], blocksCamera: true }],
  signpost: [{ shape: 'cylinder', radius: 0.12, halfHeight: 1, at: [0, 0.8, 0] }],
  tuft: [],
  flower: [],

  cactus: [{ shape: 'cylinder', radius: 0.34, halfHeight: 1.2, at: [0, 0.9, 0] }],
  // Columns: the flat top is at y = 0 and the rest hangs below it, so `lift` is the height of the top.
  mesa: [{ shape: 'cylinder', radius: 2.9, halfHeight: 4, at: [0, -4, 0], blocksCamera: true }],
  pillar: [{ shape: 'cylinder', radius: 1.2, halfHeight: 3.5, at: [0, -3.5, 0] }],
  ruin: [
    { shape: 'box', half: [1.8, 1.2, 0.2], at: [0, 0.9, -1.3], blocksCamera: true },
    { shape: 'box', half: [0.2, 0.9, 1.2], at: [-1.6, 0.6, 0], blocksCamera: true },
    { shape: 'box', half: [0.2, 0.5, 0.6], at: [1.6, 0.3, -0.7] },
  ],
  buggy: [{ shape: 'box', half: [0.8, 0.5, 1.4], at: [0, 0.5, 0] }],
  lamp: [{ shape: 'cylinder', radius: 0.14, halfHeight: 1.3, at: [0, 1, 0] }],
  depot: [{ shape: 'box', half: [2.5, 1.5, 1.5], at: [0, 0.9, -0.6], blocksCamera: true }],
  flag: [{ shape: 'cylinder', radius: 0.1, halfHeight: 1.6, at: [0, 1.6, 0] }],
  drytuft: [],
  bone: [],

  snowpine: [{ shape: 'cylinder', radius: 0.24, halfHeight: 1.6, at: [0, 1.3, 0] }],
  spikes: [{ shape: 'cylinder', radius: 0.62, halfHeight: 1, at: [0, 0.6, 0] }],
  igloo: [{ shape: 'ball', radius: 1.9, at: [0, 0, 0], blocksCamera: true }],
  arch: [
    { shape: 'box', half: [0.55, 2.2, 0.55], at: [-2.2, 1.7, 0] },
    { shape: 'box', half: [0.55, 2.2, 0.55], at: [2.2, 1.7, 0] },
    { shape: 'box', half: [2.7, 0.45, 0.55], at: [0, 4.3, 0] },
  ],
  desk: [{ shape: 'box', half: [0.75, 0.5, 0.42], at: [0, 0.35, 0] }],
  drift: [],

  spire: [{ shape: 'cylinder', radius: 0.32, halfHeight: 1.6, at: [0, 1.2, 0] }],
  frond: [],
  glowcap: [],
  tent: [{ shape: 'cylinder', radius: 1.55, halfHeight: 1.3, at: [0, 0.9, 0], blocksCamera: true }],
  tower: [{ shape: 'cylinder', radius: 0.95, halfHeight: 4.5, at: [0, 4, 0], blocksCamera: true }],
  antennaBase: [{ shape: 'cylinder', radius: 0.5, halfHeight: 0.8, at: [0, 0.5, 0] }],
  lookout: [{ shape: 'box', half: [0.4, 0.5, 0.35], at: [-0.7, 0.3, 0] }],

  deadtree: [{ shape: 'cylinder', radius: 0.26, halfHeight: 1.3, at: [0, 1, 0] }],
  monolith: [{ shape: 'box', half: [0.5, 1.5, 0.28], at: [0, 1.1, 0], blocksCamera: true }],
  shard: [],
  crystalBase: [{ shape: 'cylinder', radius: 0.6, halfHeight: 1, at: [0, 0.8, 0] }],
  // Higher than a jump with the best boots, even from the top of a lamp.
  wall: [{ shape: 'box', half: [1.4, 3.6, 0.35], at: [0, 3, 0], blocksCamera: true }],
  pipe: [{ shape: 'box', half: [0.5, 0.7, 0.5], at: [0, 0.5, 0] }],
};

export const GATE_COLLIDER: ColliderSpec[] = [{ shape: 'box', half: [1.3, 3.6, 0.2], at: [0, 3, 0], blocksCamera: true }];
