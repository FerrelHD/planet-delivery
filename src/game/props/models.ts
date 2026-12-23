import { BufferGeometry, Float32BufferAttribute } from 'three';
import { ModelBuilder } from '../rendering/ModelBuilder';
import type { PropKind } from './colliders';

const CREAM = '#eadfb8';
const ORANGE = '#e8762c';
const BROWN = '#7a5836';
const DARK_BROWN = '#54391f';
const LEAF = '#5f8a3c';
const PINE = '#47683a';
const NAVY = '#26323f';
const STEEL = '#8d9690';

/** Gabled roof with overhang. The ridge runs along X. */
function gable(halfWidth: number, halfDepth: number, eaves: number, ridge: number): BufferGeometry {
  const w = halfWidth;
  const d = halfDepth;
  const quads = [
    [[-w, eaves, d], [w, eaves, d], [w, ridge, 0], [-w, ridge, 0]],
    [[w, eaves, -d], [-w, eaves, -d], [-w, ridge, 0], [w, ridge, 0]],
    [[-w, eaves, -d], [w, eaves, -d], [w, eaves, d], [-w, eaves, d]],
  ];
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const position: number[] = [];
  const uv: number[] = [];
  for (const quad of quads) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      position.push(...quad[i]);
      uv.push(...corners[i]);
    }
  }
  position.push(w, eaves, d, w, eaves, -d, w, ridge, 0, -w, eaves, -d, -w, eaves, d, -w, ridge, 0);
  uv.push(0, 0, 1, 0, 0.5, 1, 0, 0, 1, 0, 0.5, 1);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(new Float32Array(position.length), 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return geometry;
}

const model = () => new ModelBuilder();

/** The mail rocket without its landing pad, for when it flies. */
export const rocketBody = () =>
  model()
    .cylinder(0.45, 0.62, 0.5, 8, NAVY, { at: [0, 0.75, 0] })
    .cylinder(0.92, 0.7, 1.4, 8, CREAM, { at: [0, 1.65, 0] })
    .cylinder(0.7, 0.92, 0.9, 8, CREAM, { at: [0, 2.8, 0] })
    .cylinder(0.94, 0.94, 0.22, 8, ORANGE, { at: [0, 2.3, 0] })
    .cone(0.7, 1.1, 8, ORANGE, { at: [0, 3.8, 0] })
    .ball(0.12, 0, CREAM, { at: [0, 4.4, 0] })
    .cylinder(0.36, 0.36, 0.14, 8, BROWN, { at: [0, 2.75, 0.76], rotate: [Math.PI / 2 - 0.2, 0, 0] })
    .cylinder(0.26, 0.26, 0.18, 8, '#7fb0ae', { at: [0, 2.75, 0.77], rotate: [Math.PI / 2 - 0.2, 0, 0] })
    .box([0.12, 1.3, 0.8], ORANGE, { at: [0, 0.85, -0.95], rotate: [0.3, 0, 0] })
    .box([0.8, 1.3, 0.12], ORANGE, { at: [0.95, 0.85, 0], rotate: [0, 0, 0.3] })
    .box([0.8, 1.3, 0.12], ORANGE, { at: [-0.95, 0.85, 0], rotate: [0, 0, -0.3] });

/** Every prop stands on y = 0 and reaches a little below it, to stay rooted on slopes. */
export const PROP_MODELS: Record<PropKind, () => BufferGeometry> = {
  tree: () =>
    model()
      .cylinder(0.14, 0.24, 2, 5, BROWN, { at: [0, 0.7, 0], tile: 'bark' })
      .ball(1.05, 1, LEAF, { at: [0, 2.3, 0], stretch: [1, 0.85, 1], tile: 'leaves' })
      .ball(0.7, 0, '#76a046', { at: [0.45, 2.95, 0.2], tile: 'leaves' })
      .build(1.2),

  pine: () =>
    model()
      .cylinder(0.13, 0.2, 1.6, 5, DARK_BROWN, { at: [0, 0.5, 0], tile: 'bark' })
      .cone(1.05, 1.5, 6, PINE, { at: [0, 1.6, 0], tile: 'leaves' })
      .cone(0.82, 1.3, 6, '#527541', { at: [0, 2.4, 0], rotate: [0, 0.5, 0], tile: 'leaves' })
      .cone(0.55, 1.1, 6, '#5f8349', { at: [0, 3.15, 0], tile: 'leaves' })
      .build(1.5),

  elder: () =>
    model()
      .cylinder(0.75, 1.25, 5.8, 8, BROWN, { at: [0, 2.4, 0], tile: 'bark' })
      .cylinder(0.2, 0.42, 2.8, 5, BROWN, { at: [1.3, 4.7, 0.2], rotate: [0, 0, -0.85], tile: 'bark' })
      .cylinder(0.18, 0.4, 2.6, 5, BROWN, { at: [-1.2, 4.9, -0.3], rotate: [0.2, 0, 0.8], tile: 'bark' })
      .cone(0.5, 2, 5, BROWN, { at: [1.25, 0.35, 0.5], rotate: [-0.2, 0, 0.5], tile: 'bark' })
      .cone(0.5, 2, 5, BROWN, { at: [-1.2, 0.35, 0.6], rotate: [-0.25, 0, -0.5], tile: 'bark' })
      .cone(0.5, 2, 5, BROWN, { at: [0, 0.35, -1.3], rotate: [0.5, 0, 0], tile: 'bark' })
      .ball(2.5, 1, LEAF, { at: [0, 6.7, 0], stretch: [1, 0.75, 1], tile: 'leaves' })
      .ball(1.6, 1, '#76a046', { at: [2.4, 5.9, 0.3], stretch: [1, 0.8, 1], tile: 'leaves' })
      .ball(1.5, 1, '#527a37', { at: [-2.2, 6, -0.4], stretch: [1, 0.8, 1], tile: 'leaves' })
      .box([0.62, 1, 0.12], NAVY, { at: [0, 0.75, 1.13], rotate: [-0.09, 0, 0] })
      .box([0.8, 0.14, 0.24], CREAM, { at: [0, 1.32, 1.1], rotate: [-0.09, 0, 0] })
      .build(1.6),

  rock: () =>
    model()
      .ball(0.85, 0, '#8f8f7c', { at: [0, 0.12, 0], stretch: [1.05, 0.85, 0.95], rotate: [0.3, 0.6, 0.2], tile: 'stone' })
      .ball(0.4, 0, '#7f806d', { at: [0.7, 0, 0.35], rotate: [0.8, 0.1, 0], tile: 'stone' })
      .build(0.8),

  house: () =>
    model()
      .box([3.4, 2.6, 2.8], CREAM, { at: [0, 1, 0] })
      .box([3.5, 0.5, 2.9], '#9b8a68', { at: [0, 0, 0], tile: 'stone' })
      .add(gable(1.72, 1.42, 2.25, 3.4), CREAM)
      .add(gable(2, 1.75, 2.2, 3.5), '#b05a34', { tile: 'shingles' })
      .box([0.5, 1.2, 0.5], '#9b8a68', { at: [-1, 3.3, -0.5], tile: 'stone' })
      .box([0.86, 1.6, 0.1], BROWN, { at: [0.75, 0.95, 1.42], tile: 'planks' })
      .box([1, 0.1, 0.14], DARK_BROWN, { at: [0.75, 1.8, 1.42] })
      .box([0.1, 0.1, 0.08], ORANGE, { at: [1.05, 0.95, 1.5] })
      .box([0.9, 0.8, 0.08], DARK_BROWN, { at: [-0.75, 1.3, 1.4] })
      .box([0.72, 0.62, 0.1], '#7fb0ae', { at: [-0.75, 1.3, 1.41] })
      .box([0.08, 0.62, 0.12], DARK_BROWN, { at: [-0.75, 1.3, 1.42] })
      .box([1, 0.22, 0.26], BROWN, { at: [-0.75, 0.82, 1.52], tile: 'planks' })
      .ball(0.13, 0, ORANGE, { at: [-1, 1, 1.55] })
      .ball(0.13, 0, '#e6c04f', { at: [-0.72, 1.02, 1.55] })
      .ball(0.13, 0, ORANGE, { at: [-0.45, 0.99, 1.55] })
      .build(0.9),

  station: () =>
    model()
      .box([6.8, 0.7, 5.2], '#9b8a68', { at: [0, -0.1, 0], tile: 'planks' })
      .box([4.4, 2.6, 1.8], CREAM, { at: [0, 1.4, -1.4], tile: 'planks' })
      .box([5.4, 0.24, 3.2], ORANGE, { at: [0, 2.8, -0.9], tile: 'stripes' })
      .box([0.16, 2.5, 0.16], BROWN, { at: [-2.5, 1.5, 0.5] })
      .box([0.16, 2.5, 0.16], BROWN, { at: [2.5, 1.5, 0.5] })
      .box([2.3, 1, 0.1], NAVY, { at: [-0.6, 1.75, -0.5] })
      .box([2.6, 0.14, 0.5], BROWN, { at: [-0.6, 1.2, -0.35], tile: 'planks' })
      .box([0.9, 1.7, 0.1], BROWN, { at: [1.5, 1.1, -0.48], tile: 'planks' })
      .box([3, 0.85, 0.16], NAVY, { at: [0, 3.45, 0.5] })
      .box([0.95, 0.6, 0.1], '#c08a4c', { at: [-0.9, 3.45, 0.6], tile: 'parcel' })
      .box([1.4, 0.14, 0.1], CREAM, { at: [0.55, 3.6, 0.6] })
      .box([1, 0.14, 0.1], ORANGE, { at: [0.35, 3.32, 0.6] })
      .cylinder(0.05, 0.08, 1.5, 5, STEEL, { at: [1.9, 3.6, -1.6] })
      .cone(0.65, 0.4, 8, STEEL, { at: [1.9, 4.4, -1.45], rotate: [-2.1, 0, 0] })
      .box([0.8, 0.6, 0.6], '#c08a4c', { at: [-2.4, 0.55, -0.2], rotate: [0, 0.3, 0], tile: 'parcel' })
      .box([0.5, 0.45, 0.5], '#b37a3e', { at: [-2.35, 1.07, -0.2], rotate: [0, -0.2, 0], tile: 'parcel' })
      .build(0.5),

  rocket: () =>
    rocketBody()
      .cylinder(1.8, 1.95, 0.4, 10, '#9b8a68', { at: [0, 0, 0], tile: 'stone' })
      .cylinder(1.2, 1.2, 0.04, 10, ORANGE, { at: [0, 0.21, 0] })
      .build(0.6),

  mailbox: () =>
    model()
      .box([0.13, 1.3, 0.13], BROWN, { at: [0, 0.4, 0], tile: 'bark' })
      .box([0.4, 0.38, 0.62], ORANGE, { at: [0, 1.14, 0] })
      .cylinder(0.2, 0.2, 0.62, 6, ORANGE, { at: [0, 1.32, 0], rotate: [Math.PI / 2, 0, 0] })
      .box([0.26, 0.05, 0.04], DARK_BROWN, { at: [0, 1.24, 0.31] })
      .box([0.04, 0.32, 0.05], CREAM, { at: [0.23, 1.44, -0.05] })
      .box([0.04, 0.12, 0.17], CREAM, { at: [0.23, 1.54, 0.04] })
      .build(0.7),

  fence: () =>
    model()
      .box([0.14, 1.2, 0.14], BROWN, { at: [-0.9, 0.35, 0], tile: 'bark' })
      .box([0.14, 1.2, 0.14], BROWN, { at: [0.9, 0.35, 0], tile: 'bark' })
      .box([2, 0.14, 0.07], '#97724a', { at: [0, 0.7, 0.02], rotate: [0, 0, 0.03], tile: 'planks' })
      .box([2, 0.14, 0.07], '#97724a', { at: [0, 0.34, 0.02], rotate: [0, 0, -0.02], tile: 'planks' })
      .build(0.6),

  crate: () =>
    model()
      .box([1, 1, 1], '#b37a3e', { at: [0, 0.45, 0], tile: 'parcel' })
      .box([1.04, 0.1, 1.04], DARK_BROWN, { at: [0, 0.92, 0] })
      .box([1.04, 0.1, 1.04], DARK_BROWN, { at: [0, 0.04, 0] })
      .build(0.5),

  signpost: () =>
    model()
      .box([0.12, 2, 0.12], BROWN, { at: [0, 0.8, 0], tile: 'bark' })
      .box([0.95, 0.26, 0.07], CREAM, { at: [0.25, 1.6, 0.08], rotate: [0, 0.15, 0.04], tile: 'planks' })
      .box([0.85, 0.24, 0.07], ORANGE, { at: [-0.25, 1.26, 0.08], rotate: [0, -0.2, -0.05], tile: 'planks' })
      .build(0.6),

  tuft: () =>
    model()
      .cone(0.07, 0.42, 3, '#7ea64c', { at: [0, 0.14, 0], rotate: [0.12, 0, 0.1] })
      .cone(0.07, 0.34, 3, '#6b9140', { at: [0.11, 0.1, 0.05], rotate: [0, 0.4, -0.4] })
      .cone(0.07, 0.32, 3, '#8db25a', { at: [-0.1, 0.1, 0.03], rotate: [0.2, 0.9, 0.4] })
      .build(0.25),

  flower: () =>
    model()
      .box([0.035, 0.4, 0.035], '#6b9140', { at: [0, 0.12, 0] })
      .cylinder(0.13, 0.07, 0.07, 5, CREAM, { at: [0, 0.34, 0] })
      .ball(0.055, 0, ORANGE, { at: [0, 0.39, 0] })
      .build(0.15),

  cactus: () =>
    model()
      .cylinder(0.3, 0.34, 2.1, 7, '#5f8a4e', { at: [0, 0.95, 0], tile: 'bark' })
      .ball(0.3, 1, '#6c9a58', { at: [0, 2, 0], stretch: [1, 0.7, 1] })
      .cylinder(0.15, 0.15, 0.5, 6, '#5f8a4e', { at: [0.45, 0.95, 0], rotate: [0, 0, Math.PI / 2] })
      .cylinder(0.16, 0.16, 0.75, 6, '#6c9a58', { at: [0.66, 1.3, 0], tile: 'bark' })
      .cylinder(0.14, 0.14, 0.44, 6, '#5f8a4e', { at: [-0.42, 1.25, 0], rotate: [0, 0, Math.PI / 2] })
      .cylinder(0.14, 0.14, 0.55, 6, '#6c9a58', { at: [-0.6, 1.5, 0], tile: 'bark' })
      .ball(0.12, 0, '#e0607a', { at: [0.08, 2.24, 0] })
      .build(0.8),

  mesa: () =>
    model()
      .cylinder(2.9, 2.9, 0.5, 11, '#f6ead0', { at: [0, -0.25, 0], tile: 'stone' })
      .cylinder(2.7, 2.8, 1.2, 11, '#d8c4a4', { at: [0, -1.1, 0], tile: 'stone' })
      .cylinder(2.88, 3, 0.5, 11, '#efdfc0', { at: [0, -1.95, 0], tile: 'stone' })
      .cylinder(2.8, 3.1, 5.8, 11, '#c9b392', { at: [0, -5.1, 0], tile: 'stone' })
      .build(),

  pillar: () =>
    model()
      .cylinder(1.2, 1.2, 0.35, 8, '#f6ead0', { at: [0, -0.175, 0], tile: 'stone' })
      .cylinder(1.05, 1.1, 0.8, 8, '#d8c4a4', { at: [0, -0.75, 0], tile: 'stone' })
      .cylinder(1.18, 1.3, 5.8, 8, '#e4d2b2', { at: [0, -4.05, 0], tile: 'stone' })
      .build(),

  ruin: () =>
    model()
      .box([3.6, 2.4, 0.4], '#d9b27c', { at: [0, 0.9, -1.3], tile: 'stone' })
      .box([1, 0.5, 0.4], '#c79c66', { at: [-1.2, 2.3, -1.3], tile: 'stone' })
      .box([0.4, 1.8, 2.4], '#d0a873', { at: [-1.6, 0.6, 0], tile: 'stone' })
      .box([0.4, 1, 1.2], '#c79c66', { at: [1.6, 0.3, -0.7], tile: 'stone' })
      .box([0.9, 0.8, 0.44], DARK_BROWN, { at: [0.5, 1.3, -1.3] })
      .box([1.8, 0.12, 0.3], BROWN, { at: [0.3, 0.12, 0.6], rotate: [0, 0.5, 0.05], tile: 'planks' })
      .build(0.8),

  buggy: () =>
    model()
      .box([1.1, 0.3, 2.3], ORANGE, { at: [0, 0.55, 0] })
      .box([0.9, 0.3, 0.7], CREAM, { at: [0, 0.8, 0.75] })
      .box([0.8, 0.5, 0.2], DARK_BROWN, { at: [0, 0.95, -0.5], rotate: [-0.2, 0, 0] })
      .cylinder(0.42, 0.42, 0.3, 9, NAVY, { at: [0.72, 0.4, 0.8], rotate: [0, 0, Math.PI / 2] })
      .cylinder(0.42, 0.42, 0.3, 9, NAVY, { at: [-0.72, 0.4, 0.8], rotate: [0, 0, Math.PI / 2] })
      .cylinder(0.5, 0.5, 0.36, 9, NAVY, { at: [0.74, 0.46, -0.85], rotate: [0, 0, Math.PI / 2] })
      .cylinder(0.5, 0.5, 0.36, 9, NAVY, { at: [-0.74, 0.46, -0.85], rotate: [0, 0, Math.PI / 2] })
      .box([0.06, 1.5, 0.06], STEEL, { at: [0.45, 1.3, -1] })
      .box([0.03, 0.3, 0.5], '#e6c04f', { at: [0.45, 1.9, -1.26] })
      .build(0.4),

  lamp: () =>
    model()
      .cylinder(0.07, 0.1, 2.5, 5, '#5a4a3a', { at: [0, 1, 0] })
      .box([0.5, 0.07, 0.07], '#5a4a3a', { at: [0.18, 2.22, 0] })
      .box([0.24, 0.3, 0.24], '#ffd27a', { at: [0.4, 2.02, 0] })
      .cone(0.24, 0.16, 4, '#5a4a3a', { at: [0.4, 2.26, 0], rotate: [0, Math.PI / 4, 0] })
      .build(),

  depot: () =>
    model()
      .box([5, 3, 3], '#b98a5c', { at: [0, 0.9, -0.6], tile: 'stone' })
      .box([5.3, 0.3, 3.3], '#8a5f3c', { at: [0, 2.45, -0.6], tile: 'planks' })
      .box([2, 2.1, 0.16], '#b8372e', { at: [0, 0.95, 0.94], tile: 'planks' })
      .box([2.3, 0.2, 0.3], DARK_BROWN, { at: [0, 2.08, 0.98] })
      .box([0.16, 0.3, 0.12], '#e6c04f', { at: [0.72, 0.95, 1.06] })
      .cylinder(0.42, 0.42, 0.14, 12, CREAM, { at: [-1.7, 1.7, 0.95], rotate: [Math.PI / 2, 0, 0] })
      .box([0.05, 0.26, 0.04], NAVY, { at: [-1.77, 1.62, 1.04], rotate: [0, 0, -0.7] })
      .box([0.05, 0.32, 0.04], NAVY, { at: [-1.62, 1.6, 1.04], rotate: [0, 0, 1.2] })
      .ball(1.5, 0, '#dba562', { at: [2.6, -0.3, 0.5], stretch: [1.2, 0.8, 1.1] })
      .ball(1.4, 0, '#dba562', { at: [-2.8, -0.4, 0.3], stretch: [1.1, 0.8, 1.2] })
      .build(0.6),

  flag: () =>
    model()
      .cylinder(0.05, 0.07, 3.2, 5, BROWN, { at: [0, 1.6, 0] })
      .box([1.1, 0.65, 0.04], ORANGE, { at: [0.6, 2.8, 0] })
      .box([0.36, 0.32, 0.05], CREAM, { at: [0.25, 2.96, 0] })
      .box([0.36, 0.32, 0.05], CREAM, { at: [0.62, 2.64, 0] })
      .build(),

  drytuft: () =>
    model()
      .cone(0.06, 0.4, 3, '#c49a4e', { at: [0, 0.14, 0], rotate: [0.12, 0, 0.1] })
      .cone(0.06, 0.34, 3, '#a87c3c', { at: [0.11, 0.1, 0.05], rotate: [0, 0.4, -0.5] })
      .cone(0.06, 0.32, 3, '#d8b060', { at: [-0.1, 0.1, 0.03], rotate: [0.2, 0.9, 0.5] })
      .build(0.25),

  bone: () =>
    model()
      .cylinder(0.05, 0.05, 0.55, 5, '#f2e6cc', { at: [0, 0.06, 0], rotate: [0, 0.3, Math.PI / 2 - 0.1] })
      .ball(0.09, 0, '#f2e6cc', { at: [0.27, 0.08, 0.06] })
      .ball(0.09, 0, '#f2e6cc', { at: [-0.27, 0.05, -0.06] })
      .build(),

  snowpine: () =>
    model()
      .cylinder(0.13, 0.2, 1.6, 5, DARK_BROWN, { at: [0, 0.5, 0], tile: 'bark' })
      .cone(1.05, 1.4, 6, '#4b7480', { at: [0, 1.6, 0], tile: 'leaves' })
      .cone(0.86, 0.7, 6, '#eef6f6', { at: [0, 2.04, 0] })
      .cone(0.8, 1.2, 6, '#578491', { at: [0, 2.45, 0], rotate: [0, 0.5, 0], tile: 'leaves' })
      .cone(0.62, 0.6, 6, '#eef6f6', { at: [0, 2.85, 0], rotate: [0, 0.5, 0] })
      .cone(0.5, 1, 6, '#f6fbfb', { at: [0, 3.35, 0] })
      .build(1.2),

  spikes: () =>
    model()
      .cone(0.42, 2.4, 5, '#a8e0ee', { at: [0, 0.9, 0], rotate: [0.05, 0, 0.06] })
      .cone(0.3, 1.6, 5, '#c8eff6', { at: [0.42, 0.55, 0.1], rotate: [0.1, 0.4, -0.35] })
      .cone(0.28, 1.4, 5, '#8fd0e4', { at: [-0.38, 0.5, 0.18], rotate: [0.25, 0, 0.4] })
      .cone(0.24, 1, 5, '#c8eff6', { at: [0.05, 0.35, -0.42], rotate: [-0.45, 0, 0] })
      .build(0.9),

  igloo: () =>
    model()
      .ball(1.95, 2, '#e8f3f5', { at: [0, 0, 0], tile: 'shingles' })
      .cylinder(0.85, 0.85, 1.3, 9, '#cfe4ea', { at: [0, 0.25, 1.75], rotate: [Math.PI / 2, 0, 0], tile: 'shingles' })
      .cylinder(0.62, 0.62, 0.1, 9, '#31485a', { at: [0, 0.25, 2.42], rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.12, 0.14, 0.8, 6, STEEL, { at: [0.8, 1.9, -0.3] })
      .build(0.7),

  arch: () =>
    model()
      .cylinder(0.6, 0.85, 4.4, 6, '#a8e0ee', { at: [-2.2, 1.7, 0], rotate: [0, 0, -0.06], tile: 'stone' })
      .cylinder(0.6, 0.85, 4.4, 6, '#9bd6e8', { at: [2.2, 1.7, 0], rotate: [0, 0, 0.06], tile: 'stone' })
      .box([5.2, 0.9, 1.1], '#c8eff6', { at: [0, 4.3, 0], tile: 'stone' })
      .box([3.2, 0.4, 0.9], '#eef8fa', { at: [0, 4.9, 0] })
      .cone(0.14, 0.7, 4, '#c8eff6', { at: [0.9, 3.5, 0.1], rotate: [Math.PI, 0, 0] })
      .cone(0.12, 0.5, 4, '#c8eff6', { at: [-0.8, 3.6, -0.1], rotate: [Math.PI, 0, 0] })
      .build(0.8),

  desk: () =>
    model()
      .box([1.5, 0.12, 0.85], BROWN, { at: [0, 0.82, 0], tile: 'planks' })
      .box([0.12, 0.85, 0.7], DARK_BROWN, { at: [0.62, 0.36, 0] })
      .box([0.12, 0.85, 0.7], DARK_BROWN, { at: [-0.62, 0.36, 0] })
      .box([0.4, 0.04, 0.3], CREAM, { at: [-0.3, 0.9, 0.1], rotate: [0, 0.3, 0] })
      .cylinder(0.09, 0.07, 0.18, 6, ORANGE, { at: [0.45, 0.97, -0.15] })
      .build(0.4),

  drift: () =>
    model()
      .ball(0.6, 1, '#f4fafa', { at: [0, -0.06, 0], stretch: [1.4, 0.35, 1] })
      .ball(0.4, 1, '#e2eff2', { at: [0.6, -0.06, 0.2], stretch: [1.2, 0.35, 1] })
      .build(),

  spire: () =>
    model()
      .cylinder(0.22, 0.34, 1.3, 5, '#5d4680', { at: [0, 0.5, 0], rotate: [0, 0, 0.12], tile: 'bark' })
      .cylinder(0.16, 0.24, 1.2, 5, '#6d5494', { at: [-0.02, 1.6, 0], rotate: [0.1, 0.4, -0.16], tile: 'bark' })
      .ball(0.55, 1, '#c2639c', { at: [0.1, 2.6, 0.1], stretch: [1, 0.7, 1], tile: 'leaves' })
      .ball(0.3, 0, '#d98abc', { at: [0.5, 2.2, 0.2], tile: 'leaves' })
      .ball(0.24, 0, '#a9508a', { at: [-0.42, 2.1, -0.1], tile: 'leaves' })
      .build(1),

  frond: () =>
    model()
      .cone(0.06, 0.6, 3, '#c2639c', { at: [0, 0.22, 0], rotate: [0.1, 0, 0.12] })
      .cone(0.06, 0.45, 3, '#9a5cb0', { at: [0.13, 0.15, 0.05], rotate: [0, 0.4, -0.5] })
      .cone(0.06, 0.45, 3, '#e08ac0', { at: [-0.12, 0.15, 0.03], rotate: [0.2, 0.9, 0.5] })
      .build(0.3),

  glowcap: () =>
    model()
      .cylinder(0.05, 0.07, 0.36, 5, '#cbb8e0', { at: [0, 0.12, 0] })
      .cone(0.22, 0.2, 7, '#7ff0e0', { at: [0, 0.36, 0] })
      .build(),

  tent: () =>
    model()
      .cylinder(1.45, 1.6, 1.5, 9, '#8a3f78', { at: [0, 0.6, 0], tile: 'stripes' })
      .cone(1.85, 1.5, 9, '#d06ba0', { at: [0, 2.05, 0], tile: 'stripes' })
      .ball(0.2, 0, '#e6c04f', { at: [0, 2.9, 0] })
      .box([0.8, 1.3, 0.1], '#2b1c40', { at: [0, 0.6, 1.5] })
      .box([0.24, 1.4, 0.14], '#e6c04f', { at: [0.5, 0.65, 1.5], rotate: [0, 0, 0.12] })
      .box([0.24, 1.4, 0.14], '#e6c04f', { at: [-0.5, 0.65, 1.5], rotate: [0, 0, -0.12] })
      .build(0.6),

  tower: () =>
    model()
      .cylinder(0.75, 1.05, 3.4, 6, '#6b5a94', { at: [0, 1.3, 0], tile: 'stone' })
      .cylinder(0.45, 0.75, 3.2, 6, '#7f6cab', { at: [0, 4.6, 0], tile: 'stone' })
      .cylinder(0.95, 0.95, 0.24, 8, '#43365e', { at: [0, 6.3, 0] })
      .cylinder(0.05, 0.08, 2.2, 5, STEEL, { at: [0, 7.4, 0] })
      .ball(0.28, 1, '#7ff0e0', { at: [0, 8.5, 0] })
      .box([0.9, 0.7, 0.3], NAVY, { at: [0, 0.95, 0.92] })
      .box([0.5, 0.3, 0.1], '#7ff0e0', { at: [0, 1.05, 1.06] })
      .build(0.8),

  antennaBase: () =>
    model()
      .cylinder(0.42, 0.55, 0.5, 7, '#43365e', { at: [0, 0.15, 0], tile: 'stone' })
      .cylinder(0.12, 0.16, 1, 6, STEEL, { at: [0, 0.85, 0] })
      .cylinder(0.04, 0.05, 1.1, 5, STEEL, { at: [0, 1.85, 0] })
      .build(0.3),

  lookout: () =>
    model()
      .box([0.6, 0.1, 0.55], BROWN, { at: [-0.7, 0.45, 0], tile: 'planks' })
      .box([0.6, 0.7, 0.1], BROWN, { at: [-0.7, 0.8, -0.25], tile: 'planks' })
      .box([0.5, 0.5, 0.45], DARK_BROWN, { at: [-0.7, 0.16, 0] })
      .cylinder(0.04, 0.05, 1, 5, STEEL, { at: [0.6, 0.45, 0.2] })
      .cylinder(0.1, 0.16, 0.9, 7, '#e6c04f', { at: [0.6, 1.05, 0.25], rotate: [0.9, 0, 0] })
      .build(0.3),

  deadtree: () =>
    model()
      .cylinder(0.1, 0.24, 2.4, 5, '#3a3454', { at: [0, 0.95, 0], rotate: [0.04, 0, 0.05], tile: 'bark' })
      .cylinder(0.04, 0.09, 1.2, 4, '#3a3454', { at: [0.38, 1.9, 0], rotate: [0, 0, -0.8] })
      .cylinder(0.04, 0.08, 1, 4, '#4a4368', { at: [-0.34, 1.6, 0.1], rotate: [0.2, 0, 0.9] })
      .cylinder(0.03, 0.06, 0.8, 4, '#4a4368', { at: [0, 2.4, -0.2], rotate: [-0.5, 0, 0.1] })
      .build(0.8),

  monolith: () =>
    model()
      .box([1, 3, 0.56], '#5b5680', { at: [0, 1.1, 0], rotate: [0.03, 0, 0.04], tile: 'stone' })
      .box([0.5, 0.08, 0.6], '#62d6d2', { at: [0, 1.9, 0.02], rotate: [0.03, 0, 0.04] })
      .box([0.08, 0.6, 0.6], '#62d6d2', { at: [0, 1.5, 0.02], rotate: [0.03, 0, 0.04] })
      .build(0.7),

  shard: () =>
    model()
      .cone(0.1, 0.55, 4, '#62d6d2', { at: [0, 0.18, 0], rotate: [0.1, 0, 0.12] })
      .cone(0.07, 0.36, 4, '#8fe8dc', { at: [0.12, 0.1, 0.04], rotate: [0, 0.4, -0.45] })
      .cone(0.07, 0.3, 4, '#4a9cc0', { at: [-0.1, 0.09, 0.02], rotate: [0.3, 0, 0.5] })
      .build(),

  crystalBase: () =>
    model()
      .cylinder(0.62, 0.8, 0.5, 7, '#5b5680', { at: [0, 0.1, 0], tile: 'stone' })
      .build(0.3),

  wall: () =>
    model()
      .box([2.8, 6, 0.6], '#544f78', { at: [0, 2.4, 0], tile: 'shingles' })
      .box([2.9, 0.4, 0.8], '#6b658f', { at: [0, 5.3, 0], tile: 'stone' })
      .box([0.5, 6.2, 0.86], '#48436a', { at: [1.38, 2.5, 0], tile: 'stone' })
      .build(1.4),

  pipe: () =>
    model()
      .cylinder(0.5, 0.6, 1.1, 8, '#6b658f', { at: [0, 0.35, 0], tile: 'stone' })
      .cylinder(0.62, 0.62, 0.16, 8, '#e6c04f', { at: [0, 0.95, 0] })
      .cylinder(0.34, 0.34, 0.06, 8, '#1c1930', { at: [0, 1.05, 0] })
      .build(0.4),
};
