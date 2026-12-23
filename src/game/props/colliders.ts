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
  | 'flower';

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
};
