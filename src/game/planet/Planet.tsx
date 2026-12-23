import { useEffect, useMemo } from 'react';
import type { GameManager } from '../GameManager';
import { groundMaterial } from '../rendering/materials';
import { buildGroundGeometry, buildPropMeshes } from './PlanetGenerator';

/** Draws the loaded planet and frees its GPU memory when it is replaced. */
export function Planet({ game }: { game: GameManager }) {
  const grounds = useMemo(() => game.bodies.map((_, i) => buildGroundGeometry(game.world, game.bodies, i)), [game]);
  const props = useMemo(() => buildPropMeshes(game.world, game.bodies), [game]);

  useEffect(
    () => () => {
      grounds.forEach((ground) => ground.dispose());
      for (const mesh of props) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
    },
    [grounds, props],
  );

  return (
    <group>
      {grounds.map((ground, i) => (
        <mesh key={i} geometry={ground} material={groundMaterial} position={game.bodies[i].centre} />
      ))}
      {props.map((mesh) => (
        <primitive key={mesh.name} object={mesh} />
      ))}
    </group>
  );
}
