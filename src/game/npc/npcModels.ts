import { Group, Mesh, type BufferGeometry } from 'three';
import type { NpcId } from '../../data/ids';
import { ModelBuilder } from '../rendering/ModelBuilder';
import { propMaterial } from '../rendering/materials';

const CREAM = '#efe3bf';
const ORANGE = '#ee7a2b';
const NAVY = '#1f2b38';
const BROWN = '#7a5836';
const YELLOW = '#e6bb48';
const DARK = '#2b2118';
const STEEL = '#8d9690';

/** Models face +Z and stand on y = 0. Head and arm pivot at their own joint. */
interface NpcModel {
  body: ModelBuilder;
  head: ModelBuilder;
  headAt: [number, number, number];
  arm?: ModelBuilder;
  armAt?: [number, number, number];
}

export interface NpcRig {
  root: Group;
  body: Group;
  head: Group;
  arm: Group | null;
  dispose: () => void;
}

const model = () => new ModelBuilder();

const MODELS: Record<NpcId, () => NpcModel> = {
  // A snail with a postal cap. The shell is the biggest thing about him.
  bram: () => ({
    body: model()
      .box([0.5, 0.22, 1.5], '#cdb27a', { at: [0, 0.11, 0] })
      .cone(0.25, 0.6, 4, '#cdb27a', { at: [0, 0.1, -0.95], rotate: [-Math.PI / 2, Math.PI / 4, 0], stretch: [1, 1, 0.45] })
      .cylinder(0.17, 0.24, 0.75, 6, '#cdb27a', { at: [0, 0.45, 0.55], rotate: [0.15, 0, 0] })
      .cylinder(0.62, 0.62, 0.5, 10, '#a35c33', { at: [0, 0.72, -0.25], rotate: [0, 0, Math.PI / 2], tile: 'stripes' })
      .cylinder(0.42, 0.42, 0.62, 9, '#c47a45', { at: [0, 0.76, -0.2], rotate: [0, 0, Math.PI / 2] })
      .cylinder(0.2, 0.2, 0.72, 7, ORANGE, { at: [0, 0.8, -0.15], rotate: [0, 0, Math.PI / 2] }),
    head: model()
      .ball(0.27, 1, '#d8c08a', { at: [0, 0.12, 0.04] })
      .cylinder(0.035, 0.045, 0.3, 5, '#d8c08a', { at: [0.13, 0.42, 0.08], rotate: [0.1, 0, -0.2] })
      .cylinder(0.035, 0.045, 0.3, 5, '#d8c08a', { at: [-0.13, 0.42, 0.08], rotate: [0.1, 0, 0.2] })
      .ball(0.09, 1, CREAM, { at: [0.17, 0.6, 0.1] })
      .ball(0.09, 1, CREAM, { at: [-0.17, 0.6, 0.1] })
      .box([0.06, 0.08, 0.04], NAVY, { at: [0.17, 0.6, 0.18] })
      .box([0.06, 0.08, 0.04], NAVY, { at: [-0.17, 0.6, 0.18] })
      .cylinder(0.2, 0.22, 0.14, 8, NAVY, { at: [0, 0.38, -0.05] })
      .cylinder(0.225, 0.225, 0.05, 8, ORANGE, { at: [0, 0.33, -0.05] })
      .box([0.3, 0.03, 0.16], NAVY, { at: [0, 0.32, 0.18] })
      .box([0.34, 0.09, 0.08], CREAM, { at: [0, 0.05, 0.28] }),
    headAt: [0, 0.8, 0.62],
  }),

  // A round frog in overalls and a straw hat.
  momo: () => ({
    body: model()
      .cylinder(0.3, 0.42, 0.62, 8, '#5b9c86', { at: [0, 0.48, 0] })
      .cylinder(0.4, 0.43, 0.32, 8, BROWN, { at: [0, 0.32, 0] })
      .box([0.34, 0.26, 0.06], BROWN, { at: [0, 0.58, 0.32], rotate: [-0.15, 0, 0] })
      .box([0.3, 0.12, 0.42], '#4a8572', { at: [0.22, 0.06, 0.08] })
      .box([0.3, 0.12, 0.42], '#4a8572', { at: [-0.22, 0.06, 0.08] })
      .cylinder(0.06, 0.06, 0.4, 5, '#5b9c86', { at: [-0.42, 0.52, 0.05], rotate: [0, 0, -0.4] }),
    head: model()
      .ball(0.4, 1, '#68ad95', { at: [0, 0.18, 0], stretch: [1.1, 0.72, 0.95] })
      .ball(0.14, 1, CREAM, { at: [0.22, 0.42, 0.2] })
      .ball(0.14, 1, CREAM, { at: [-0.22, 0.42, 0.2] })
      .box([0.08, 0.1, 0.05], NAVY, { at: [0.23, 0.42, 0.32] })
      .box([0.08, 0.1, 0.05], NAVY, { at: [-0.23, 0.42, 0.32] })
      .box([0.46, 0.035, 0.05], NAVY, { at: [0, 0.1, 0.35] })
      .cylinder(0.56, 0.6, 0.06, 9, YELLOW, { at: [0, 0.5, -0.12], rotate: [-0.2, 0, 0], tile: 'stripes' })
      .cylinder(0.24, 0.3, 0.24, 8, YELLOW, { at: [0, 0.62, -0.15], rotate: [-0.2, 0, 0], tile: 'stripes' })
      .cylinder(0.31, 0.31, 0.06, 8, ORANGE, { at: [0, 0.55, -0.13], rotate: [-0.2, 0, 0] }),
    headAt: [0, 0.78, 0],
    arm: model()
      .cylinder(0.06, 0.06, 0.4, 5, '#5b9c86', { at: [0.05, -0.18, 0], rotate: [0, 0, 0.2] })
      .ball(0.1, 0, '#68ad95', { at: [0.1, -0.4, 0] }),
    armAt: [0.36, 0.7, 0.05],
  }),

  // Tall, in a full beekeeping suit. Nobody has seen her face, only two hopeful eyes.
  tilda: () => ({
    body: model()
      .cylinder(0.24, 0.36, 0.85, 7, CREAM, { at: [0, 0.72, 0] })
      .cylinder(0.33, 0.33, 0.08, 7, BROWN, { at: [0, 0.62, 0] })
      .box([0.2, 0.36, 0.28], BROWN, { at: [0.15, 0.16, 0.03] })
      .box([0.2, 0.36, 0.28], BROWN, { at: [-0.15, 0.16, 0.03] })
      .cylinder(0.08, 0.07, 0.44, 5, CREAM, { at: [-0.35, 0.86, 0.08], rotate: [-0.4, 0, -0.35] })
      .cylinder(0.11, 0.13, 0.26, 6, '#8d9690', { at: [-0.44, 0.62, 0.24] })
      .cone(0.1, 0.18, 6, '#8d9690', { at: [-0.44, 0.83, 0.24] }),
    head: model()
      .cylinder(0.27, 0.3, 0.46, 8, '#3a4550', { at: [0, 0.2, 0], tile: 'stripes' })
      .box([0.08, 0.13, 0.04], YELLOW, { at: [0.1, 0.22, 0.29] })
      .box([0.08, 0.13, 0.04], YELLOW, { at: [-0.1, 0.22, 0.29] })
      .cylinder(0.6, 0.62, 0.05, 9, CREAM, { at: [0, 0.45, 0] })
      .cylinder(0.26, 0.31, 0.22, 8, CREAM, { at: [0, 0.57, 0] })
      .cylinder(0.32, 0.32, 0.06, 8, YELLOW, { at: [0, 0.5, 0] }),
    headAt: [0, 1.14, 0],
    arm: model()
      .cylinder(0.08, 0.07, 0.44, 5, CREAM, { at: [0.06, -0.2, 0], rotate: [0, 0, 0.25] })
      .ball(0.11, 0, BROWN, { at: [0.12, -0.44, 0] }),
    armAt: [0.28, 1.02, 0.02],
  }),

  // Absolutely not a cactus.
  carl: () => ({
    body: model()
      .cylinder(0.3, 0.34, 1.1, 8, '#5f8a4e', { at: [0, 0.52, 0], tile: 'bark' })
      .cylinder(0.13, 0.13, 0.34, 6, '#5f8a4e', { at: [-0.4, 0.72, 0], rotate: [0, 0, Math.PI / 2] })
      .cylinder(0.13, 0.13, 0.42, 6, '#6c9a58', { at: [-0.55, 0.88, 0], tile: 'bark' })
      .box([0.12, 0.34, 0.04], '#b8372e', { at: [0, 0.8, 0.31] })
      .box([0.16, 0.1, 0.06], '#b8372e', { at: [0, 0.98, 0.31] }),
    head: model()
      .cylinder(0.29, 0.3, 0.42, 8, '#6c9a58', { at: [0, 0.2, 0], tile: 'bark' })
      .ball(0.29, 1, '#6c9a58', { at: [0, 0.4, 0], stretch: [1, 0.6, 1] })
      .box([0.07, 0.1, 0.04], NAVY, { at: [0.1, 0.28, 0.29] })
      .box([0.07, 0.1, 0.04], NAVY, { at: [-0.1, 0.28, 0.29] })
      .box([0.34, 0.08, 0.06], DARK, { at: [0, 0.14, 0.3] })
      .cylinder(0.3, 0.3, 0.04, 9, NAVY, { at: [0, 0.58, 0] })
      .cylinder(0.19, 0.2, 0.26, 8, NAVY, { at: [0, 0.72, 0] }),
    headAt: [0, 1.06, 0],
    arm: model()
      .cylinder(0.13, 0.13, 0.34, 6, '#5f8a4e', { at: [0.14, 0, 0], rotate: [0, 0, Math.PI / 2] })
      .cylinder(0.13, 0.13, 0.42, 6, '#6c9a58', { at: [0.3, 0.14, 0], tile: 'bark' }),
    armAt: [0.26, 0.62, 0],
  }),

  // A tortoise in racing goggles. The number on the shell is her age, or her start number.
  nana: () => ({
    body: model()
      .ball(0.62, 1, '#8a6a3c', { at: [0, 0.5, -0.1], stretch: [1, 0.72, 1.1], tile: 'shingles' })
      .cylinder(0.66, 0.68, 0.12, 9, '#c9a25a', { at: [0, 0.38, -0.1] })
      .cylinder(0.2, 0.2, 0.05, 10, CREAM, { at: [0, 0.94, -0.12] })
      .cylinder(0.13, 0.15, 0.34, 6, '#a9b070', { at: [0.38, 0.16, 0.32] })
      .cylinder(0.13, 0.15, 0.34, 6, '#a9b070', { at: [-0.38, 0.16, 0.32] })
      .cylinder(0.13, 0.15, 0.34, 6, '#a9b070', { at: [0.38, 0.16, -0.5] })
      .cylinder(0.13, 0.15, 0.34, 6, '#a9b070', { at: [-0.38, 0.16, -0.5] })
      .cylinder(0.13, 0.17, 0.5, 6, '#a9b070', { at: [0, 0.66, 0.56], rotate: [0.35, 0, 0] })
      .cylinder(0.2, 0.22, 0.12, 7, ORANGE, { at: [0, 0.72, 0.58], rotate: [0.35, 0, 0] })
      .box([0.12, 0.05, 0.42], ORANGE, { at: [0.12, 0.84, 0.32], rotate: [0.3, 0.2, 0] }),
    head: model()
      .ball(0.26, 1, '#b8c07c', { at: [0, 0.12, 0.04], stretch: [1, 0.95, 1.15] })
      .box([0.5, 0.06, 0.4], BROWN, { at: [0, 0.2, 0] })
      .cylinder(0.12, 0.12, 0.08, 8, BROWN, { at: [0.12, 0.2, 0.27], rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.12, 0.12, 0.08, 8, BROWN, { at: [-0.12, 0.2, 0.27], rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.085, 0.085, 0.1, 8, '#bfe3e8', { at: [0.12, 0.2, 0.28], rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.085, 0.085, 0.1, 8, '#bfe3e8', { at: [-0.12, 0.2, 0.28], rotate: [Math.PI / 2, 0, 0] })
      .box([0.2, 0.03, 0.04], DARK, { at: [0, 0.01, 0.31] })
      .ball(0.15, 0, '#ececec', { at: [0, 0.4, -0.08] })
      .ball(0.1, 0, '#ffffff', { at: [0.13, 0.34, -0.08] })
      .ball(0.1, 0, '#ffffff', { at: [-0.13, 0.34, -0.08] }),
    headAt: [0, 0.92, 0.68],
  }),

  // A guard robot, one wheel, a clock on the chest that stopped at 4:44.
  rusty: () => ({
    body: model()
      .cylinder(0.26, 0.26, 0.24, 10, DARK, { at: [0, 0.26, 0], rotate: [0, 0, Math.PI / 2] })
      .box([0.4, 0.2, 0.3], STEEL, { at: [0, 0.46, 0] })
      .box([0.78, 0.72, 0.52], '#a85a34', { at: [0, 0.92, 0], tile: 'stone' })
      .box([0.82, 0.1, 0.56], '#7d4228', { at: [0, 1.24, 0] })
      .cylinder(0.17, 0.17, 0.04, 10, CREAM, { at: [0, 0.95, 0.27], rotate: [Math.PI / 2, 0, 0] })
      .box([0.03, 0.12, 0.02], DARK, { at: [0.03, 0.92, 0.3], rotate: [0, 0, 0.8] })
      .box([0.03, 0.09, 0.02], DARK, { at: [-0.03, 0.94, 0.3], rotate: [0, 0, 1.2] })
      .cylinder(0.07, 0.07, 0.55, 6, STEEL, { at: [-0.5, 0.86, 0.05], rotate: [0, 0, -0.2] })
      .box([0.16, 0.16, 0.16], '#7d4228', { at: [-0.56, 0.55, 0.05] }),
    head: model()
      .cylinder(0.1, 0.1, 0.14, 6, STEEL, { at: [0, 0.05, 0] })
      .box([0.56, 0.36, 0.42], '#bc6a3e', { at: [0, 0.3, 0], tile: 'stone' })
      .box([0.44, 0.14, 0.04], DARK, { at: [0, 0.32, 0.21] })
      .box([0.1, 0.08, 0.04], '#ffd27a', { at: [0.11, 0.32, 0.225] })
      .box([0.1, 0.08, 0.04], '#ffd27a', { at: [-0.11, 0.32, 0.225] })
      .cylinder(0.02, 0.02, 0.3, 4, STEEL, { at: [0.18, 0.6, 0] })
      .ball(0.06, 0, ORANGE, { at: [0.18, 0.77, 0] }),
    headAt: [0, 1.29, 0],
    arm: model()
      .cylinder(0.07, 0.07, 0.5, 6, STEEL, { at: [0.03, -0.22, 0], rotate: [0, 0, 0.12] })
      .box([0.16, 0.16, 0.16], '#7d4228', { at: [0.07, -0.5, 0] }),
    armAt: [0.46, 1.12, 0.05],
  }),

  // A penguin with a doctorate, a scarf and no patience for snow.
  brrt: () => ({
    body: model()
      .cylinder(0.28, 0.4, 0.9, 8, '#2f3f55', { at: [0, 0.55, 0] })
      .ball(0.33, 1, '#f1f4f2', { at: [0, 0.52, 0.16], stretch: [0.85, 1.25, 0.8] })
      .box([0.2, 0.07, 0.34], ORANGE, { at: [0.15, 0.04, 0.12] })
      .box([0.2, 0.07, 0.34], ORANGE, { at: [-0.15, 0.04, 0.12] })
      .cylinder(0.33, 0.35, 0.16, 8, '#b8372e', { at: [0, 0.98, 0], tile: 'stripes' })
      .box([0.16, 0.45, 0.06], '#b8372e', { at: [0.16, 0.76, 0.33], rotate: [-0.1, 0, 0.08], tile: 'stripes' })
      .box([0.08, 0.5, 0.22], '#2f3f55', { at: [-0.38, 0.66, 0.02], rotate: [0, 0, -0.25] }),
    head: model()
      .ball(0.31, 1, '#2f3f55', { at: [0, 0.22, 0] })
      .ball(0.22, 1, '#f1f4f2', { at: [0, 0.18, 0.13], stretch: [1.1, 0.9, 0.8] })
      .cone(0.09, 0.26, 5, ORANGE, { at: [0, 0.13, 0.37], rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.1, 0.1, 0.03, 8, YELLOW, { at: [0.12, 0.26, 0.29], rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.1, 0.1, 0.03, 8, YELLOW, { at: [-0.12, 0.26, 0.29], rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.075, 0.075, 0.04, 8, '#ffffff', { at: [0.12, 0.26, 0.295], rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.075, 0.075, 0.04, 8, '#ffffff', { at: [-0.12, 0.26, 0.295], rotate: [Math.PI / 2, 0, 0] })
      .box([0.04, 0.06, 0.03], NAVY, { at: [0.12, 0.26, 0.315] })
      .box([0.04, 0.06, 0.03], NAVY, { at: [-0.12, 0.26, 0.315] })
      .ball(0.13, 0, '#ececec', { at: [0.1, 0.5, 0] })
      .ball(0.12, 0, '#ffffff', { at: [-0.09, 0.51, -0.03] }),
    headAt: [0, 1.04, 0],
    arm: model().box([0.08, 0.5, 0.22], '#2f3f55', { at: [0.05, -0.22, 0], rotate: [0, 0, 0.2] }),
    armAt: [0.31, 0.9, 0.02],
  }),

  // A snowman already dressed for the beach.
  ollie: () => ({
    body: model()
      .ball(0.52, 1, '#f1f6f8', { at: [0, 0.42, 0], stretch: [1, 0.9, 1] })
      .ball(0.38, 1, '#ffffff', { at: [0, 0.98, 0] })
      .cylinder(0.36, 0.38, 0.12, 8, '#ee7a2b', { at: [0, 0.76, 0], tile: 'stripes' })
      .ball(0.05, 0, DARK, { at: [0, 1.08, 0.36] })
      .ball(0.05, 0, DARK, { at: [0, 0.92, 0.38] })
      .cylinder(0.025, 0.035, 0.6, 4, BROWN, { at: [-0.55, 1.06, 0], rotate: [0, 0, 1.1] }),
    head: model()
      .ball(0.29, 1, '#ffffff', { at: [0, 0.2, 0] })
      .cone(0.06, 0.32, 5, ORANGE, { at: [0, 0.18, 0.4], rotate: [Math.PI / 2, 0, 0] })
      .box([0.2, 0.12, 0.05], DARK, { at: [0.12, 0.29, 0.25] })
      .box([0.2, 0.12, 0.05], DARK, { at: [-0.12, 0.29, 0.25] })
      .box([0.44, 0.04, 0.05], DARK, { at: [0, 0.34, 0.24] })
      .box([0.18, 0.035, 0.04], DARK, { at: [0, 0.06, 0.26] })
      .cylinder(0.46, 0.5, 0.05, 9, YELLOW, { at: [0, 0.44, 0], tile: 'stripes' })
      .cylinder(0.2, 0.26, 0.2, 8, YELLOW, { at: [0, 0.55, 0], tile: 'stripes' }),
    headAt: [0, 1.28, 0],
    arm: model()
      .cylinder(0.025, 0.035, 0.6, 4, BROWN, { at: [0.12, -0.24, 0], rotate: [0, 0, 0.4] })
      .cylinder(0.018, 0.022, 0.18, 4, BROWN, { at: [0.28, -0.46, 0.05], rotate: [0.6, 0, 0.6] }),
    armAt: [0.34, 1.12, 0],
  }),

  zib: () => alienTwin('#5fc4b0', '#3f9c8c', '#e6bb48'),
  zob: () => alienTwin('#e08ac0', '#b8609a', '#7ff0e0'),

  // Turban, star-sprinkled robe, and a crystal ball that only shows repeats.
  orbit: () => ({
    body: model()
      .cone(0.58, 1.3, 8, '#5a2d6e', { at: [0, 0.62, 0], tile: 'stripes' })
      .cylinder(0.24, 0.3, 0.3, 8, '#6d3a86', { at: [0, 0.98, 0] })
      .cylinder(0.31, 0.31, 0.07, 8, YELLOW, { at: [0, 0.84, 0] })
      .cylinder(0.08, 0.1, 0.4, 5, '#6d3a86', { at: [-0.26, 0.92, 0.2], rotate: [-0.9, 0, -0.3] })
      .cylinder(0.12, 0.14, 0.1, 7, YELLOW, { at: [-0.3, 0.86, 0.44] })
      .ball(0.17, 1, '#bff6ee', { at: [-0.3, 1.04, 0.44] }),
    head: model()
      .ball(0.26, 1, '#9fc49a', { at: [0, 0.16, 0] })
      .box([0.09, 0.05, 0.04], NAVY, { at: [0.1, 0.18, 0.24] })
      .box([0.09, 0.05, 0.04], NAVY, { at: [-0.1, 0.18, 0.24] })
      .ball(0.055, 0, '#ffffff', { at: [0, 0.29, 0.23] })
      .box([0.12, 0.035, 0.04], '#8a3f58', { at: [0, 0.05, 0.25] })
      .ball(0.3, 1, '#d06ba0', { at: [0, 0.42, -0.03], stretch: [1.1, 0.7, 1.05], tile: 'stripes' })
      .ball(0.09, 0, YELLOW, { at: [0, 0.42, 0.3] })
      .cylinder(0.06, 0.06, 0.03, 6, YELLOW, { at: [0.27, 0.06, 0.02], rotate: [0, 0, Math.PI / 2] })
      .cylinder(0.06, 0.06, 0.03, 6, YELLOW, { at: [-0.27, 0.06, 0.02], rotate: [0, 0, Math.PI / 2] }),
    headAt: [0, 1.14, 0],
    arm: model()
      .cylinder(0.09, 0.07, 0.4, 5, '#6d3a86', { at: [0.05, -0.18, 0], rotate: [0, 0, 0.25] })
      .ball(0.08, 0, '#9fc49a', { at: [0.1, -0.41, 0] }),
    armAt: [0.24, 1.08, 0.02],
  }),

  // A tall hooded guard with a lantern and a hopeful face.
  umbra: () => ({
    body: model()
      .cone(0.5, 1.9, 7, '#4a4378', { at: [0, 0.93, 0] })
      .cylinder(0.27, 0.36, 0.4, 7, '#5b5392', { at: [0, 1.22, 0] })
      .cylinder(0.32, 0.32, 0.06, 7, '#62d6d2', { at: [0, 1.04, 0] })
      .cylinder(0.035, 0.035, 2.2, 5, '#8b86a6', { at: [-0.5, 1.05, 0.12] })
      .box([0.36, 0.05, 0.05], '#8b86a6', { at: [-0.4, 2.1, 0.12] })
      .box([0.2, 0.28, 0.2], '#ffd9a0', { at: [-0.26, 1.9, 0.12] })
      .cone(0.19, 0.14, 4, '#8b86a6', { at: [-0.26, 2.1, 0.12], rotate: [0, Math.PI / 4, 0] })
      .cylinder(0.07, 0.09, 0.42, 5, '#5b5392', { at: [-0.34, 1.2, 0.08], rotate: [-0.3, 0, -0.9] }),
    head: model()
      .ball(0.32, 1, '#5b5392', { at: [0, 0.2, -0.03], stretch: [1, 1.15, 1] })
      .cone(0.24, 0.5, 6, '#5b5392', { at: [0, 0.55, -0.12], rotate: [-0.45, 0, 0] })
      .ball(0.24, 1, '#1c1930', { at: [0, 0.16, 0.12] })
      .ball(0.065, 1, '#fff2c0', { at: [0.1, 0.2, 0.33] })
      .ball(0.065, 1, '#fff2c0', { at: [-0.1, 0.2, 0.33] })
      .box([0.12, 0.03, 0.03], '#fff2c0', { at: [0, 0.06, 0.34] }),
    headAt: [0, 1.4, 0],
    arm: model()
      .cylinder(0.09, 0.07, 0.5, 5, '#5b5392', { at: [0.05, -0.22, 0], rotate: [0, 0, 0.2] })
      .ball(0.08, 0, '#1c1930', { at: [0.1, -0.5, 0] }),
    armAt: [0.27, 1.34, 0.02],
  }),

  // A bat who hears everything, nearly.
  echo: () => ({
    body: model()
      .ball(0.36, 1, '#8478a8', { at: [0, 0.56, 0], stretch: [1, 1.15, 0.9] })
      .ball(0.26, 1, '#c3b8dc', { at: [0, 0.54, 0.14], stretch: [0.9, 1.1, 0.8] })
      .cylinder(0.05, 0.05, 0.2, 5, DARK, { at: [0.12, 0.1, 0] })
      .cylinder(0.05, 0.05, 0.2, 5, DARK, { at: [-0.12, 0.1, 0] })
      .box([0.16, 0.05, 0.24], DARK, { at: [0.12, 0.025, 0.05] })
      .box([0.16, 0.05, 0.24], DARK, { at: [-0.12, 0.025, 0.05] })
      .cone(0.34, 0.8, 3, '#5f5486', { at: [-0.5, 0.6, -0.04], rotate: [0, 0, 1.2], stretch: [1, 1, 0.16] }),
    head: model()
      .ball(0.3, 1, '#9488b8', { at: [0, 0.18, 0] })
      .cone(0.2, 0.62, 5, '#8478a8', { at: [0.24, 0.6, -0.02], rotate: [0, 0, -0.35], stretch: [1, 1, 0.5] })
      .cone(0.2, 0.62, 5, '#8478a8', { at: [-0.24, 0.6, -0.02], rotate: [0, 0, 0.35], stretch: [1, 1, 0.5] })
      .cone(0.11, 0.42, 5, '#e3a8c4', { at: [0.23, 0.56, 0.05], rotate: [0, 0, -0.35], stretch: [1, 1, 0.5] })
      .cone(0.11, 0.42, 5, '#e3a8c4', { at: [-0.23, 0.56, 0.05], rotate: [0, 0, 0.35], stretch: [1, 1, 0.5] })
      .ball(0.08, 1, '#ffffff', { at: [0.12, 0.23, 0.24] })
      .ball(0.08, 1, '#ffffff', { at: [-0.12, 0.23, 0.24] })
      .box([0.05, 0.07, 0.04], NAVY, { at: [0.12, 0.23, 0.31] })
      .box([0.05, 0.07, 0.04], NAVY, { at: [-0.12, 0.23, 0.31] })
      .box([0.16, 0.03, 0.04], DARK, { at: [0, 0.08, 0.28] })
      .cone(0.03, 0.08, 4, '#ffffff', { at: [0.05, 0.04, 0.29], rotate: [Math.PI, 0, 0] }),
    headAt: [0, 0.86, 0],
    arm: model().cone(0.34, 0.8, 3, '#5f5486', { at: [0.16, -0.24, 0], rotate: [0, 0, -2.6], stretch: [1, 1, 0.16] }),
    armAt: [0.3, 0.82, -0.04],
  }),

  // Three hundred years of post office in one machine. The slot under the screen has never been used.
  sorter: () => ({
    body: model()
      .box([3.4, 1, 2.2], '#48436a', { at: [0, 0.4, -0.6], tile: 'stone' })
      .box([2.8, 1.5, 1.8], '#6b658f', { at: [0, 1.6, -0.7], tile: 'shingles' })
      .box([1.5, 0.5, 0.2], CREAM, { at: [0, 1.25, 0.24] })
      .box([1, 0.09, 0.06], DARK, { at: [0, 1.28, 0.35] })
      .cylinder(0.36, 0.36, 3, 9, '#8d8f94', { at: [0, 0.75, 0.55], rotate: [0, 0, Math.PI / 2] })
      .cylinder(0.16, 0.2, 2.6, 7, '#8d8f94', { at: [1.15, 2.7, -1.2] })
      .cylinder(0.16, 0.2, 2.1, 7, '#8d8f94', { at: [-1.15, 2.5, -1.2] })
      .cylinder(0.26, 0.2, 0.24, 7, YELLOW, { at: [1.15, 4, -1.2] })
      .cylinder(0.26, 0.2, 0.24, 7, YELLOW, { at: [-1.15, 3.55, -1.2] })
      .box([0.3, 0.3, 0.1], ORANGE, { at: [1.05, 1.9, 0.22] })
      .box([0.3, 0.3, 0.1], '#62d6d2', { at: [-1.05, 1.9, 0.22] }),
    head: model()
      .cylinder(0.24, 0.3, 0.3, 8, '#8d8f94', { at: [0, 0.12, 0] })
      .box([1.9, 1.15, 0.9], '#7d76a6', { at: [0, 0.8, 0], tile: 'stone' })
      .box([1.55, 0.8, 0.06], '#14202a', { at: [0, 0.82, 0.45] })
      .box([0.2, 0.34, 0.05], '#7ff0e0', { at: [0.36, 0.9, 0.48] })
      .box([0.2, 0.34, 0.05], '#7ff0e0', { at: [-0.36, 0.9, 0.48] })
      .box([0.4, 0.06, 0.05], '#7ff0e0', { at: [0, 0.58, 0.48] })
      .cylinder(0.03, 0.03, 0.5, 4, '#8d8f94', { at: [0.6, 1.6, 0] })
      .ball(0.11, 0, ORANGE, { at: [0.6, 1.88, 0] }),
    headAt: [0, 2.35, -0.6],
    arm: model()
      .cylinder(0.09, 0.09, 1.1, 6, '#8d8f94', { at: [0.1, -0.5, 0], rotate: [0, 0, 0.15] })
      .box([0.34, 0.24, 0.34], YELLOW, { at: [0.2, -1.08, 0] }),
    armAt: [1.6, 2, -0.4],
  }),
};

/** One eye, two feelers, three toes. Zib and Zob differ only in colour, which neither will admit. */
function alienTwin(skin: string, dark: string, light: string): NpcModel {
  return {
    body: model()
      .cone(0.4, 0.95, 7, skin, { at: [0, 0.6, 0] })
      .cylinder(0.31, 0.36, 0.14, 7, light, { at: [0, 0.34, 0] })
      .box([0.16, 0.16, 0.26], dark, { at: [0.2, 0.08, 0.05] })
      .box([0.16, 0.16, 0.26], dark, { at: [-0.2, 0.08, 0.05] })
      .box([0.16, 0.16, 0.26], dark, { at: [0, 0.08, -0.16] })
      .cylinder(0.05, 0.05, 0.42, 5, dark, { at: [-0.32, 0.66, 0.04], rotate: [0, 0, -0.6] }),
    head: model()
      .ball(0.36, 1, skin, { at: [0, 0.22, 0], stretch: [1.1, 0.9, 1] })
      .ball(0.19, 1, '#ffffff', { at: [0, 0.27, 0.24] })
      .box([0.1, 0.13, 0.05], NAVY, { at: [0, 0.27, 0.42] })
      .box([0.22, 0.035, 0.05], DARK, { at: [0, 0.05, 0.34] })
      .cylinder(0.025, 0.03, 0.4, 4, dark, { at: [0.17, 0.66, 0], rotate: [0, 0, -0.3] })
      .cylinder(0.025, 0.03, 0.4, 4, dark, { at: [-0.17, 0.66, 0], rotate: [0, 0, 0.3] })
      .ball(0.08, 0, light, { at: [0.24, 0.88, 0] })
      .ball(0.08, 0, light, { at: [-0.24, 0.88, 0] }),
    headAt: [0, 0.94, 0],
    arm: model()
      .cylinder(0.05, 0.05, 0.42, 5, dark, { at: [0.05, -0.18, 0], rotate: [0, 0, 0.25] })
      .ball(0.08, 0, skin, { at: [0.1, -0.4, 0] }),
    armAt: [0.24, 0.84, 0.04],
  };
}

export function createNpc(id: NpcId): NpcRig {
  const parts = MODELS[id]();
  const geometries: BufferGeometry[] = [];
  const joint = (parent: Group, at: [number, number, number], builder: ModelBuilder, shade = 0) => {
    const geometry = builder.build(shade);
    geometries.push(geometry);
    const group = new Group();
    group.position.set(...at);
    group.add(new Mesh(geometry, propMaterial));
    parent.add(group);
    return group;
  };

  const root = new Group();
  const body = joint(root, [0, 0, 0], parts.body, 0.4);
  const head = joint(body, parts.headAt, parts.head);
  const arm = parts.arm && parts.armAt ? joint(body, parts.armAt, parts.arm) : null;
  return { root, body, head, arm, dispose: () => geometries.forEach((geometry) => geometry.dispose()) };
}
