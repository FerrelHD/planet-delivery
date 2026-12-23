import type { BufferGeometry } from 'three';
import type { MissionId } from '../../data/ids';
import { ModelBuilder } from '../rendering/ModelBuilder';

const CREAM = '#efe3bf';
const ORANGE = '#ee7a2b';
const CARDBOARD = '#c08a4c';
const IRON = '#565d61';

const model = () => new ModelBuilder();

/** What sits on Pip's backpack during each mission. The origin is the bottom centre. */
export const CARGO_MODELS: Record<MissionId, () => BufferGeometry> = {
  V1: () =>
    model()
      .box([0.46, 0.34, 0.36], CARDBOARD, { at: [0, 0.17, 0], tile: 'parcel' })
      .box([0.3, 0.16, 0.02], CREAM, { at: [0, 0.18, -0.185] })
      .box([0.05, 0.08, 0.02], ORANGE, { at: [0, 0.2, -0.195] })
      .box([0.05, 0.025, 0.02], ORANGE, { at: [0, 0.135, -0.195] })
      .build(),
  V2: () =>
    model()
      .box([0.42, 0.07, 0.3], CREAM, { at: [0, 0.035, 0] })
      .box([0.42, 0.07, 0.3], '#d8c99f', { at: [0.02, 0.11, 0.01], rotate: [0, 0.15, 0] })
      .box([0.42, 0.07, 0.3], CREAM, { at: [-0.01, 0.185, 0], rotate: [0, -0.1, 0] })
      .box([0.08, 0.24, 0.32], ORANGE, { at: [0, 0.11, 0] })
      .build(),
  V3: () =>
    model()
      .cylinder(0.19, 0.19, 0.34, 8, '#e6bb48', { at: [0, 0.18, 0] })
      .cylinder(0.2, 0.2, 0.07, 8, '#7a5836', { at: [0, 0.38, 0] })
      .box([0.2, 0.14, 0.02], CREAM, { at: [0, 0.18, -0.19] })
      .build(),

  D1: () =>
    model()
      .box([0.42, 0.26, 0.32], '#bfe3e8', { at: [0, 0.13, 0] })
      .cone(0.12, 0.3, 7, '#d9a860', { at: [0, 0.38, 0], rotate: [Math.PI, 0, 0] })
      .ball(0.15, 1, '#f3c6d4', { at: [0, 0.58, 0] })
      .ball(0.11, 1, '#fff4dc', { at: [0, 0.74, 0] })
      .build(),
  D2: () =>
    model()
      .cylinder(0.15, 0.15, 0.06, 8, '#e6c04f', { at: [0, 0.5, 0], rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.07, 0.07, 0.07, 8, '#5a4a2a', { at: [0, 0.5, 0], rotate: [Math.PI / 2, 0, 0] })
      .box([0.07, 0.4, 0.06], '#e6c04f', { at: [0, 0.2, 0] })
      .box([0.14, 0.06, 0.06], '#e6c04f', { at: [0.09, 0.05, 0] })
      .box([0.1, 0.06, 0.06], '#e6c04f', { at: [0.07, 0.15, 0] })
      .build(),
  D3: () =>
    model()
      .box([0.34, 0.12, 0.3], IRON, { at: [0, 0.06, 0] })
      .box([0.2, 0.16, 0.2], IRON, { at: [0, 0.18, 0] })
      .box([0.58, 0.16, 0.28], '#70787c', { at: [0, 0.33, 0] })
      .cone(0.13, 0.3, 5, '#70787c', { at: [0.42, 0.34, 0], rotate: [0, 0, -Math.PI / 2] })
      .build(),

  G1: () =>
    model()
      .cylinder(0.2, 0.24, 0.12, 9, '#7a5836', { at: [0, 0.06, 0] })
      .ball(0.21, 2, '#cdeef2', { at: [0, 0.28, 0] })
      .cylinder(0.14, 0.14, 0.05, 8, '#ecc582', { at: [0, 0.13, 0] })
      .build(),
  G2: () =>
    model()
      .box([0.46, 0.34, 0.34], '#a8e0ee', { at: [0, 0.17, 0] })
      .box([0.36, 0.06, 0.36], CREAM, { at: [0, 0.2, 0] })
      .box([0.07, 0.35, 0.36], ORANGE, { at: [0, 0.17, 0] })
      .build(),
  G3: () =>
    model()
      .box([0.4, 0.28, 0.03], CREAM, { at: [0, 0.18, 0], rotate: [-0.15, 0, 0] })
      .cylinder(0.08, 0.08, 0.02, 9, '#e6bb48', { at: [0, 0.2, -0.03], rotate: [Math.PI / 2 - 0.15, 0, 0] })
      .build(),

  X1: () =>
    model()
      .box([0.4, 0.24, 0.32], '#c9b0d8', { at: [0, 0.12, 0], tile: 'planks' })
      .ball(0.1, 1, '#7fc46a', { at: [0.1, 0.27, 0.04], stretch: [1, 0.8, 1.3] })
      .ball(0.1, 1, '#e08ac0', { at: [-0.1, 0.27, 0.02], stretch: [1.3, 0.8, 1] })
      .ball(0.1, 1, '#e6bb48', { at: [0.01, 0.3, -0.07], stretch: [1.2, 0.8, 1] })
      .build(),
  X2: () =>
    model()
      .box([0.46, 0.3, 0.1], '#3b3462', { at: [0, 0.18, 0] })
      .cylinder(0.08, 0.08, 0.03, 8, CREAM, { at: [0.11, 0.19, -0.055], rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.08, 0.08, 0.03, 8, CREAM, { at: [-0.11, 0.19, -0.055], rotate: [Math.PI / 2, 0, 0] })
      .box([0.34, 0.05, 0.02], ORANGE, { at: [0, 0.07, -0.055] })
      .build(),
  X3: () =>
    model()
      .box([0.62, 0.34, 0.38], '#7a5836', { at: [0, 0.17, 0], tile: 'planks' })
      .cylinder(0.19, 0.19, 0.62, 8, '#8f6a42', { at: [0, 0.34, 0], rotate: [0, 0, Math.PI / 2], tile: 'planks' })
      .box([0.07, 0.4, 0.42], '#e6c04f', { at: [0.18, 0.2, 0] })
      .box([0.07, 0.4, 0.42], '#e6c04f', { at: [-0.18, 0.2, 0] })
      .build(),

  E1: () =>
    model()
      .cylinder(0.16, 0.2, 0.08, 7, '#5b5680', { at: [0, 0.04, 0] })
      .cone(0.13, 0.42, 5, '#bff6ee', { at: [0, 0.28, 0] })
      .cone(0.08, 0.24, 5, '#7ff0e0', { at: [0.1, 0.18, 0], rotate: [0, 0, -0.4] })
      .build(),
  E2: gear,
  E3: () =>
    model()
      .box([0.46, 0.3, 0.04], CREAM, { at: [0, 0.17, 0], rotate: [-0.1, 0, 0] })
      .box([0.1, 0.1, 0.03], '#b8372e', { at: [0, 0.17, -0.03], rotate: [-0.1, 0, Math.PI / 4] })
      .build(),
};

/** One of The Sorter's cogs. Also drawn on the ground and in its sockets. */
export function gear(): BufferGeometry {
  const builder = model()
    .cylinder(0.24, 0.24, 0.16, 10, '#e6c04f', { at: [0, 0.32, 0], rotate: [Math.PI / 2, 0, 0] })
    .cylinder(0.1, 0.1, 0.2, 8, '#48436a', { at: [0, 0.32, 0], rotate: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    builder.box([0.11, 0.12, 0.14], '#c99f34', {
      at: [Math.sin(angle) * 0.27, 0.32 + Math.cos(angle) * 0.27, 0], rotate: [0, 0, -angle],
    });
  }
  return builder.build();
}
