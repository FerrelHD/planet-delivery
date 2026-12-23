import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { type Group, Mesh, Quaternion, Vector3 } from 'three';
import { useGameStore } from '../../store/gameStore';
import type { GameManager } from '../GameManager';
import { standUpright, tangent } from '../math';
import { ModelBuilder } from '../rendering/ModelBuilder';
import { CARGO_MODELS, gear } from '../player/cargoModels';
import { propMaterial, signalMaterial } from '../rendering/materials';

const ORANGE = '#ff8a35';
const Y_AXIS = new Vector3(0, 1, 0);
const MAX_MARKERS = 5;

export function MissionScene({ game }: { game: GameManager }) {
  return (
    <>
      <GuideArrow game={game} />
      <Markers game={game} />
      {game.critters.style === 'bee' ? <Bees game={game} /> : <Finds game={game} />}
    </>
  );
}

/** Lies on the ground beside Pip and points along the curve of the planet, never through it. */
function GuideArrow({ game }: { game: GameManager }) {
  const mesh = useMemo(() => {
    const geometry = new ModelBuilder()
      .cylinder(0.44, 0.44, 0.05, 3, '#2b2118', { at: [0, -0.03, 0.2] })
      .box([0.3, 0.05, 0.42], '#2b2118', { at: [0, -0.03, -0.17] })
      .cylinder(0.34, 0.34, 0.08, 3, ORANGE, { at: [0, 0, 0.2] })
      .box([0.18, 0.08, 0.36], ORANGE, { at: [0, 0, -0.14] })
      .build();
    return new Mesh(geometry, signalMaterial);
  }, []);
  useEffect(() => () => mesh.geometry.dispose(), [mesh]);
  const direction = useMemo(() => new Vector3(), []);

  useFrame(({ clock }) => {
    const target = game.nearestTarget;
    const { phase } = useGameStore.getState();
    mesh.visible = target !== null && phase === 'playing' && target.distanceTo(game.renderPosition) > 3.2;
    if (!target || !mesh.visible) return;
    direction.copy(target).sub(game.renderPosition);
    // Straight overhead there is no way to point along the ground.
    if (direction.addScaledVector(game.renderUp, -direction.dot(game.renderUp)).length() < 1.2) return void (mesh.visible = false);
    tangent(direction, game.renderUp);
    mesh.position
      .copy(game.renderPosition)
      .addScaledVector(direction, 1.25 + Math.sin(clock.elapsedTime * 5) * 0.08)
      .addScaledVector(game.renderUp, 0.3);
    standUpright(game.renderUp, direction, mesh.quaternion);
  });

  return <primitive object={mesh} />;
}

/** A bobbing pointer over every destination, and a tall beam on fixed ones that shows above the horizon. */
function Markers({ game }: { game: GameManager }) {
  const groups = useRef<(Group | null)[]>([]);
  const pointer = useMemo(
    () => new ModelBuilder().cone(0.26, 0.5, 4, ORANGE, { rotate: [Math.PI, 0, 0] }).build(),
    [],
  );
  useEffect(() => () => pointer.dispose(), [pointer]);
  const up = useMemo(() => new Vector3(), []);

  useFrame(({ clock }) => {
    const playing = useGameStore.getState().phase === 'playing';
    const floating = game.missions.collecting;
    groups.current.forEach((group, i) => {
      if (!group) return;
      const target = game.targets[i];
      group.visible = playing && target !== undefined;
      if (!target) return;
      game.gravity.upAt(target, up, game.gravity.bodyAt(target));
      group.position.copy(target);
      group.quaternion.setFromUnitVectors(Y_AXIS, up);
      const [arrow, beam] = group.children;
      arrow.position.y = (floating ? 0.85 : 2.55) + Math.sin(clock.elapsedTime * 3.5) * 0.12;
      arrow.rotation.y = clock.elapsedTime * 1.8;
      beam.visible = !floating;
    });
  });

  return Array.from({ length: MAX_MARKERS }, (_, i) => (
    <group key={i} ref={(group) => void (groups.current[i] = group)} visible={false}>
      <mesh geometry={pointer} material={signalMaterial} />
      <mesh position={[0, 10, 0]}>
        <cylinderGeometry args={[0.1, 0.22, 14, 6, 1, true]} />
        <meshBasicMaterial color={ORANGE} transparent opacity={0.38} depthWrite={false} fog={false} />
      </mesh>
    </group>
  ));
}

/** Frozen letters and lost machine parts, slowly turning above the ground. */
function Finds({ game }: { game: GameManager }) {
  const meshes = useRef<(Mesh | null)[]>([]);
  const geometry = useMemo(() => (game.critters.style === 'part' ? gear() : CARGO_MODELS.G2()), [game]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const scratch = useMemo(() => ({ up: new Vector3(), forward: new Vector3() }), []);

  useFrame(() => {
    const { up, forward } = scratch;
    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.visible = game.missions.collecting && !game.critters.caught[i];
      if (!mesh.visible) return;
      game.critters.positionAt(i, game.time, mesh.position);
      up.copy(mesh.position).normalize();
      standUpright(up, tangent(forward.set(0.3, 1, 0.2), up).applyAxisAngle(up, game.time * 1.4 + i), mesh.quaternion);
      mesh.position.addScaledVector(up, -0.35);
    });
  });

  return game.critters.spots.map((_, i) => (
    <mesh key={i} ref={(mesh) => void (meshes.current[i] = mesh)} geometry={geometry} material={propMaterial} scale={1.5} visible={false} />
  ));
}

/** Tilda's bees. Oversized, because bees are important. */
function Bees({ game }: { game: GameManager }) {
  const bees = useRef<(Group | null)[]>([]);
  const geometry = useMemo(
    () => ({
      body: new ModelBuilder()
        .ball(0.2, 1, '#e6bb48', { stretch: [1, 0.95, 1.25] })
        .cylinder(0.205, 0.205, 0.07, 8, '#33261a', { at: [0, 0, -0.03], rotate: [Math.PI / 2, 0, 0] })
        .cylinder(0.16, 0.16, 0.06, 8, '#33261a', { at: [0, 0, -0.17], rotate: [Math.PI / 2, 0, 0] })
        .box([0.05, 0.08, 0.04], '#33261a', { at: [0.08, 0.05, 0.22] })
        .box([0.05, 0.08, 0.04], '#33261a', { at: [-0.08, 0.05, 0.22] })
        .build(),
      wing: new ModelBuilder().box([0.3, 0.02, 0.18], '#f4ecd2', { at: [0.17, 0, 0] }).build(),
    }),
    [],
  );
  useEffect(
    () => () => {
      geometry.body.dispose();
      geometry.wing.dispose();
    },
    [geometry],
  );
  const scratch = useMemo(() => ({ next: new Vector3(), up: new Vector3(), forward: new Vector3(), turn: new Quaternion() }), []);

  useFrame(() => {
    const { next, up, forward } = scratch;
    bees.current.forEach((bee, i) => {
      if (!bee) return;
      bee.visible = game.missions.collecting && !game.critters.caught[i];
      if (!bee.visible) return;
      game.critters.positionAt(i, game.time, bee.position);
      game.critters.positionAt(i, game.time + 0.1, next);
      standUpright(up.copy(bee.position).normalize(), forward.copy(next).sub(bee.position), bee.quaternion);
      const flap = Math.sin(game.time * 45 + i) * 0.7;
      bee.children[1].rotation.z = 0.3 + flap;
      bee.children[2].rotation.z = Math.PI - 0.3 - flap;
    });
  });

  return game.critters.spots.map((_, i) => (
    <group key={i} ref={(group) => void (bees.current[i] = group)} visible={false}>
      <mesh geometry={geometry.body} material={propMaterial} />
      <mesh geometry={geometry.wing} material={propMaterial} position={[0, 0.17, 0]} />
      <mesh geometry={geometry.wing} material={propMaterial} position={[0, 0.17, 0]} />
    </group>
  ));
}
