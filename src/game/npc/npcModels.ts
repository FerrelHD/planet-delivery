import { Group, Mesh, type BufferGeometry } from 'three';
import type { NpcId } from '../../data/ids';
import { ModelBuilder } from '../rendering/ModelBuilder';
import { propMaterial } from '../rendering/materials';

const CREAM = '#efe3bf';
const ORANGE = '#ee7a2b';
const NAVY = '#1f2b38';
const BROWN = '#7a5836';
const YELLOW = '#e6bb48';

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
};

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
