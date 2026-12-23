import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { type Mesh, Quaternion, Vector3 } from 'three';
import type { GameManager } from '../GameManager';
import { standUpright } from '../math';
import type { GroundSample } from '../planet/PlanetSurface';
import { createPip } from './pipModel';
import { PlayerAnimation } from './PlayerAnimation';

const Z_AXIS = new Vector3(0, 0, 1);
const SHADOW_FADE_HEIGHT = 7;

export function Player({ game }: { game: GameManager }) {
  const pip = useMemo(createPip, []);
  const animation = useMemo(() => new PlayerAnimation(pip), [pip]);
  useEffect(() => pip.dispose, [pip]);

  useFrame(({ camera }, dt) => {
    const { player } = game;
    pip.root.position.copy(game.renderPosition);
    standUpright(game.renderUp, player.facing, pip.root.quaternion);
    // When a wall pushes the camera right up to Pip, hide them instead of showing the inside of the helmet.
    pip.root.visible = camera.position.distanceTo(game.renderPosition) > 1.35;
    animation.update(Math.min(dt, 0.05), player);
    player.landingImpact = 0;
  });

  return (
    <>
      <primitive object={pip.root} />
      <BlobShadow game={game} />
    </>
  );
}

/** A dark disc under Pip. Cheap, true to the era, and shows exactly where a jump will land. */
function BlobShadow({ game }: { game: GameManager }) {
  const mesh = useRef<Mesh>(null);
  const scratch = useMemo(
    () => ({
      ground: { radius: 0, normal: new Vector3() } as GroundSample,
      down: new Vector3(),
      chest: new Vector3(),
      rotation: new Quaternion(),
    }),
    [],
  );

  useFrame(() => {
    const shadow = mesh.current;
    if (!shadow) return;
    const { ground, down, chest } = scratch;
    const up = game.renderUp;
    game.surface.sample(up, ground);
    let height = game.renderPosition.length() - ground.radius;
    let normal = ground.normal;

    chest.copy(game.renderPosition).addScaledVector(up, 0.5);
    const prop = game.physics.propBelow(chest, down.copy(up).negate(), 30);
    if (prop !== null && prop - 0.5 < height) {
      height = prop - 0.5;
      normal = up;
    }

    const size = Math.max(0.35, 1 - Math.max(0, height) / SHADOW_FADE_HEIGHT);
    shadow.position.copy(game.renderPosition).addScaledVector(up, 0.03 - height);
    shadow.quaternion.copy(scratch.rotation.setFromUnitVectors(Z_AXIS, normal));
    shadow.scale.setScalar(size);
  });

  return (
    <mesh ref={mesh} renderOrder={1}>
      <circleGeometry args={[0.42, 10]} />
      <meshBasicMaterial color="#1c2412" transparent opacity={0.42} depthWrite={false} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
    </mesh>
  );
}
