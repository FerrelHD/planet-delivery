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
    model()
      .cylinder(1.8, 1.95, 0.4, 10, '#9b8a68', { at: [0, 0, 0], tile: 'stone' })
      .cylinder(1.2, 1.2, 0.04, 10, ORANGE, { at: [0, 0.21, 0] })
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
      .box([0.8, 1.3, 0.12], ORANGE, { at: [-0.95, 0.85, 0], rotate: [0, 0, -0.3] })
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
};
