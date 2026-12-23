import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three';
import { TREASURE_KINDS, type TreasureKind } from '../../data/treasures';
import type { GameManager } from '../GameManager';
import { standUpright, tangent } from '../math';
import { glowMaterial, propMaterial } from '../rendering/materials';
import { ModelBuilder } from '../rendering/ModelBuilder';

const CREAM = '#f7edcf';
const ORANGE = '#ee7a2b';
const GOLD = '#f2b93b';

export const TREASURE_MODELS: Record<TreasureKind, () => BufferGeometry> = {
  coin: () =>
    new ModelBuilder()
      .cylinder(0.27, 0.27, 0.07, 10, GOLD, { rotate: [Math.PI / 2, 0, 0] })
      .cylinder(0.17, 0.17, 0.1, 6, '#c97b1e', { rotate: [Math.PI / 2, 0, 0] })
      .build(),
  letter: () =>
    new ModelBuilder()
      .box([0.62, 0.42, 0.05], CREAM)
      .cylinder(0.2, 0.2, 0.07, 3, '#dccb9a', { at: [0, 0.09, 0], rotate: [Math.PI / 2, 0, 0], stretch: [1.5, 0.7, 1] })
      .cylinder(0.07, 0.07, 0.1, 6, '#c3392b', { rotate: [Math.PI / 2, 0, 0] })
      .build(),
  stamp: () =>
    new ModelBuilder()
      .box([0.5, 0.6, 0.04], CREAM)
      .box([0.38, 0.48, 0.06], '#2f8f8a')
      .cylinder(0.12, 0.12, 0.08, 8, ORANGE, { at: [0, 0.05, 0], rotate: [Math.PI / 2, 0, 0] })
      .build(),
  token: () =>
    new ModelBuilder()
      .cylinder(0.42, 0.42, 0.1, 6, '#8d4fc0', { rotate: [Math.PI / 2, 0, 0] })
      .box([0.32, 0.26, 0.15], GOLD)
      .box([0.07, 0.27, 0.17], '#8d4fc0')
      .build(),
};

/** Every treasure on the planet, one draw call for each kind. */
export function CollectibleScene({ game }: { game: GameManager }) {
  const groups = useMemo(() => {
    // Lambert colours vanish on the dark planet, so treasures shine there.
    const material = game.world.sky.lantern ? glowMaterial : propMaterial;
    return TREASURE_KINDS.map((kind) => {
      const treasures = game.collectibles.treasures.filter((treasure) => treasure.kind === kind);
      const mesh = new InstancedMesh(TREASURE_MODELS[kind](), material, treasures.length);
      mesh.frustumCulled = false;
      return { mesh, treasures };
    });
  }, [game]);
  useEffect(
    () => () =>
      groups.forEach(({ mesh }) => {
        mesh.geometry.dispose();
        mesh.dispose();
      }),
    [groups],
  );
  const scratch = useMemo(
    () => ({ matrix: new Matrix4(), turn: new Quaternion(), forward: new Vector3(), position: new Vector3(), scale: new Vector3() }), [],
  );

  useFrame(({ clock }) => {
    const { matrix, turn, forward, position, scale } = scratch;
    const time = clock.elapsedTime;
    for (const { mesh, treasures } of groups) {
      let shown = 0;
      for (const treasure of treasures) {
        if (treasure.taken) continue;
        const offset = treasure.position.x + treasure.position.y;
        tangent(forward.set(0.3, 1, 0.2), treasure.up).applyAxisAngle(treasure.up, time * 2.2 + offset);
        standUpright(treasure.up, forward, turn);
        position.copy(treasure.position).addScaledVector(treasure.up, Math.sin(time * 2.5 + offset) * 0.08);
        scale.setScalar(treasure.pull ? 0.7 : 1);
        mesh.setMatrixAt(shown++, matrix.compose(position, turn, scale));
      }
      mesh.count = shown;
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return groups.map(({ mesh }) => <primitive key={mesh.uuid} object={mesh} />);
}
