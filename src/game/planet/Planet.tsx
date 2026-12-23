import { useEffect, useMemo } from 'react';
import type { GameManager } from '../GameManager';
import { groundMaterial } from '../rendering/materials';
import { buildGroundGeometry, buildPropMeshes } from './PlanetGenerator';

/** Draws the loaded planet and frees its GPU memory when it is replaced. */
export function Planet({ game }: { game: GameManager }) {
  const ground = useMemo(() => buildGroundGeometry(game.world, game.surface), [game]);
  const props = useMemo(() => buildPropMeshes(game.world, game.surface), [game]);

  useEffect(
    () => () => {
      ground.dispose();
      for (const mesh of props) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
    },
    [ground, props],
  );

  return (
    <group>
      <mesh geometry={ground} material={groundMaterial} />
      {props.map((mesh) => (
        <primitive key={mesh.name} object={mesh} />
      ))}
    </group>
  );
}
