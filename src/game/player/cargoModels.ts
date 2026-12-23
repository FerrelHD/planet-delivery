import type { BufferGeometry } from 'three';
import type { MissionId } from '../../data/ids';
import { ModelBuilder } from '../rendering/ModelBuilder';

const CREAM = '#efe3bf';
const ORANGE = '#ee7a2b';
const CARDBOARD = '#c08a4c';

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
};
