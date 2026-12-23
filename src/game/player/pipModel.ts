import { Group, Mesh, MeshBasicMaterial, SphereGeometry, BoxGeometry, TorusGeometry, type BufferGeometry } from 'three';
import { ModelBuilder } from '../rendering/ModelBuilder';
import { propMaterial, retro } from '../rendering/materials';

const SUIT = '#efe3bf';
const SUIT_SHADE = '#d8c99f';
const ORANGE = '#ee7a2b';
const VISOR = '#1d2a38';
const PARCEL = '#b37a3e';

/** The parts of Pip that move. Each group's origin is its joint. */
export interface PipRig {
  root: Group;
  /** Everything except the legs. Squashes, stretches and leans. */
  body: Group;
  head: Group;
  eyes: Group;
  armLeft: Group;
  armRight: Group;
  legLeft: Group;
  legRight: Group;
  pack: Group;
  /** Parcels are attached here, on top of the backpack. */
  cargo: Group;
  antenna: Group;
  dispose: () => void;
}

/** Pip is 1.3 m tall and faces +Z: big round helmet, short legs, parcel-shaped backpack. */
export function createPip(): PipRig {
  const geometries: BufferGeometry[] = [];
  const joint = (parent: Group, at: [number, number, number], model?: ModelBuilder) => {
    const group = new Group();
    group.position.set(...at);
    parent.add(group);
    if (model) {
      const geometry = model.build();
      geometries.push(geometry);
      group.add(new Mesh(geometry, propMaterial));
    }
    return group;
  };
  const model = () => new ModelBuilder();

  const root = new Group();
  const leg = () =>
    model()
      .cylinder(0.1, 0.09, 0.22, 6, SUIT_SHADE, { at: [0, -0.1, 0] })
      .box([0.19, 0.14, 0.29], ORANGE, { at: [0, -0.25, 0.04] });
  const legLeft = joint(root, [0.12, 0.32, 0], leg());
  const legRight = joint(root, [-0.12, 0.32, 0], leg());

  const body = joint(
    root,
    [0, 0.3, 0],
    model()
      .cylinder(0.2, 0.27, 0.4, 8, SUIT, { at: [0, 0.18, 0] })
      .cylinder(0.275, 0.275, 0.08, 8, ORANGE, { at: [0, 0.05, 0] })
      .box([0.17, 0.12, 0.05], VISOR, { at: [0, 0.22, 0.22] })
      .box([0.05, 0.05, 0.03], ORANGE, { at: [0.04, 0.22, 0.25] }),
  );

  const arm = (side: 1 | -1) =>
    model()
      .cylinder(0.075, 0.07, 0.26, 6, SUIT, { at: [side * 0.02, -0.12, 0] })
      .ball(0.095, 1, ORANGE, { at: [side * 0.02, -0.28, 0] });
  const armLeft = joint(body, [0.25, 0.32, 0], arm(1));
  const armRight = joint(body, [-0.25, 0.32, 0], arm(-1));

  const pack = joint(
    body,
    [0, 0.2, -0.33],
    model()
      .box([0.44, 0.44, 0.28], PARCEL, { tile: 'parcel' })
      .box([0.46, 0.07, 0.3], ORANGE)
      .box([0.12, 0.12, 0.02], SUIT, { at: [0.12, 0.13, -0.145] }),
  );

  const cargo = joint(pack, [0, 0.22, -0.08]);

  const head = joint(
    body,
    [0, 0.4, 0],
    model()
      .add(new SphereGeometry(0.35, 10, 7), SUIT, { at: [0, 0.27, 0] })
      .add(new SphereGeometry(0.3, 9, 6), VISOR, { at: [0, 0.26, 0.105], stretch: [1.02, 0.8, 0.95] })
      .add(new TorusGeometry(0.24, 0.035, 4, 10), ORANGE, { at: [0, 0, 0], rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.09, 0.09, 0.08, 6, ORANGE, { at: [0.35, 0.27, 0], rotate: [0, 0, Math.PI / 2] })
      .cylinder(0.09, 0.09, 0.08, 6, ORANGE, { at: [-0.35, 0.27, 0], rotate: [0, 0, Math.PI / 2] }),
  );
  const antenna = joint(
    head,
    [0.16, 0.57, -0.05],
    model().cylinder(0.014, 0.018, 0.2, 4, VISOR, { at: [0, 0.08, 0] }).ball(0.05, 0, ORANGE, { at: [0, 0.2, 0] }),
  );

  // Two plain rectangles are the whole face. They ignore light so they always read clearly.
  const eyes = joint(head, [0, 0.29, 0.385]);
  const eyeGeometry = new BoxGeometry(0.055, 0.12, 0.03);
  const eyeMaterial = retro(new MeshBasicMaterial({ color: '#ffe9b0', fog: false }));
  geometries.push(eyeGeometry);
  for (const x of [-0.09, 0.09]) {
    const eye = new Mesh(eyeGeometry, eyeMaterial);
    eye.position.x = x;
    eyes.add(eye);
  }

  return {
    root, body, head, eyes, armLeft, armRight, legLeft, legRight, pack, cargo, antenna,
    dispose: () => {
      geometries.forEach((geometry) => geometry.dispose());
      eyeMaterial.dispose();
    },
  };
}
