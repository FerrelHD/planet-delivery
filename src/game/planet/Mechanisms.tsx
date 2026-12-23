import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { DoubleSide, type Group, type Mesh, Quaternion, Vector3 } from 'three';
import type { MissionId, PlaceId } from '../../data/ids';
import { useMissionStore } from '../../store/missionStore';
import { usePlayerStore } from '../../store/playerStore';
import type { GameManager } from '../GameManager';
import { damping, standUpright } from '../math';
import { DIAL_POSITIONS } from '../missions/Puzzle';
import type { Place } from '../npc/Places';
import { gear } from '../player/cargoModels';
import { glowMaterial, propMaterial } from '../rendering/materials';
import { ModelBuilder } from '../rendering/ModelBuilder';

const model = () => new ModelBuilder();

/** Everything on a planet that moves or changes: platforms, gravity bubbles, antennas, crystals, sockets and the gate. */
export function Mechanisms({ game }: { game: GameManager }) {
  const places = (prefix: string) => game.world.places.filter((place) => place.id.startsWith(prefix));
  return (
    <>
      {game.platforms.spots.map((_, i) => <Platform key={i} game={game} index={i} />)}
      {game.gravity.zones.map((zone, i) => <Bubble key={i} centre={zone.centre} radius={zone.radius} />)}
      {places('antenna').map((place) => <Antenna key={place.id} game={game} place={place} />)}
      {places('crystal').map((place) => <Crystal key={place.id} game={game} place={place} />)}
      {places('socket').map((place) => <Socket key={place.id} game={game} place={place} />)}
      {game.world.gate && <Gate game={game} dir={game.world.gate.dir} facing={game.world.gate.facing} />}
    </>
  );
}

/** Finished puzzles stay finished, except while that delivery is being played again. */
const isSolved = (mission: MissionId) =>
  Boolean(usePlayerStore.getState().stars[mission]) && useMissionStore.getState().active?.id !== mission;

function useStanding(game: GameManager, place: Place) {
  return useMemo(
    () => ({ position: game.places.position(place.id), quaternion: standUpright(place.dir, place.facing, new Quaternion()) }),
    [game, place],
  );
}

function useModel(build: () => ReturnType<ModelBuilder['build']>) {
  // The builders are constants, so one geometry per mounted component is enough.
  const geometry = useMemo(build, [build]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

function Platform({ game, index }: { game: GameManager; index: number }) {
  const { style, half } = game.platforms.spots[index];
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(() => {
    const [x, y, z] = [half[0] * 2, half[1] * 2, half[2] * 2];
    if (style === 'ice') {
      return model()
        .box([x, y, z], '#c8eff6', { at: [0, -y / 2, 0], tile: 'stone' })
        .cone(x * 0.5, 0.8, 5, '#8fd0e4', { at: [0, -y - 0.35, 0], rotate: [Math.PI, 0.4, 0] })
        .build();
    }
    return model()
      .box([x, y, z], '#c99a5e', { at: [0, -y / 2, 0], tile: 'planks' })
      .box([x + 0.06, 0.12, 0.2], '#7a5836', { at: [0, -y, z * 0.36] })
      .box([x + 0.06, 0.12, 0.2], '#7a5836', { at: [0, -y, -z * 0.36] })
      .cone(0.42, 0.5, 7, '#ee7a2b', { at: [0, -y - 0.28, 0], rotate: [Math.PI, 0, 0] })
      .build();
  }, [style, half]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(() => {
    if (mesh.current) game.platforms.poseAt(index, game.renderTime, mesh.current.position, mesh.current.quaternion);
  });
  return <mesh ref={mesh} geometry={geometry} material={propMaterial} />;
}

/** The edge of a zone with weak gravity. */
function Bubble({ centre, radius }: { centre: Vector3; radius: number }) {
  const group = useRef<Group>(null);
  useFrame((_, dt) => void group.current?.rotateY(dt * 0.15));
  return (
    <group ref={group} position={centre} scale={radius}>
      <mesh renderOrder={2}>
        <icosahedronGeometry args={[1, 2]} />
        <meshBasicMaterial color="#ffb8ee" transparent opacity={0.13} side={DoubleSide} depthWrite={false} />
      </mesh>
      <mesh renderOrder={2}>
        <icosahedronGeometry args={[1, 2]} />
        <meshBasicMaterial color="#ffe0f8" transparent opacity={0.22} wireframe depthWrite={false} />
      </mesh>
    </group>
  );
}

const dish = () =>
  model()
    .cone(0.85, 0.5, 9, '#d8cfe8', { at: [0, 0.35, 0.2], rotate: [-Math.PI / 2, 0, 0] })
    .cylinder(0.05, 0.05, 0.7, 5, '#8d9690', { at: [0, 0.35, 0.5], rotate: [Math.PI / 2, 0, 0] })
    .box([0.16, 0.16, 0.16], '#ee7a2b', { at: [0, 0.35, 0.85] })
    .build();
const lampOff = () => model().ball(0.17, 1, '#6a3a4a').build();
const lampOn = () => model().ball(0.2, 1, '#7ff0ff').build();

function Antenna({ game, place }: { game: GameManager; place: Place }) {
  const standing = useStanding(game, place);
  const head = useRef<Group>(null);
  const [off, on] = [useRef<Mesh>(null), useRef<Mesh>(null)];
  const geometry = { dish: useModel(dish), off: useModel(lampOff), on: useModel(lampOn) };

  useFrame((_, dt) => {
    const turns = isSolved('X2') ? 0 : game.puzzle.turns.get(place.id) ?? 0;
    if (off.current && on.current) off.current.visible = !(on.current.visible = turns === 0);
    if (!head.current) return;
    // Always turn the same way round, also from the last position back to the first.
    const wanted = (turns / DIAL_POSITIONS) * Math.PI * 2;
    const { rotation } = head.current;
    const left = (((wanted - rotation.y) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    rotation.y += (left > Math.PI * 1.75 ? left - Math.PI * 2 : left) * damping(9, dt);
  });
  return (
    <group {...standing}>
      <group ref={head} position={[0, 1.35, 0]}>
        <mesh geometry={geometry.dish} material={propMaterial} />
      </group>
      <mesh ref={off} geometry={geometry.off} material={propMaterial} position={[0, 2.45, 0]} />
      <mesh ref={on} geometry={geometry.on} material={glowMaterial} position={[0, 2.45, 0]} visible={false} />
    </group>
  );
}

/** Heights are far apart, because telling them apart is the puzzle. */
const CRYSTAL_SIZES: Partial<Record<PlaceId, number>> = { 'crystal-1': 0.7, 'crystal-2': 1.25, 'crystal-3': 1.9, 'crystal-4': 2.7 };

const crystal = (main: string, side: string) => () =>
  model()
    .cone(0.42, 1, 5, main, { at: [0, 0.5, 0] })
    .cone(0.24, 0.55, 5, side, { at: [0.3, 0.25, 0.1], rotate: [0, 0, -0.35] })
    .cone(0.22, 0.48, 5, side, { at: [-0.28, 0.22, 0.12], rotate: [0.2, 0, 0.4] })
    .build();
const crystalOff = crystal('#6f6a9c', '#565180');
const crystalOn = crystal('#a8fff0', '#62d6d2');

function Crystal({ game, place }: { game: GameManager; place: Place }) {
  const standing = useStanding(game, place);
  const [off, on] = [useRef<Mesh>(null), useRef<Mesh>(null)];
  const geometry = { off: useModel(crystalOff), on: useModel(crystalOn) };
  const height = CRYSTAL_SIZES[place.id] ?? 1;
  const width = 0.75 + height * 0.25;

  useFrame(() => {
    const lit = isSolved('E1') || game.puzzle.lit.has(place.id);
    if (off.current && on.current) off.current.visible = !(on.current.visible = lit);
  });
  return (
    <group {...standing}>
      <group position={[0, 0.32, 0]} scale={[width, height, width]}>
        <mesh ref={off} geometry={geometry.off} material={propMaterial} />
        <mesh ref={on} geometry={geometry.on} material={glowMaterial} visible={false} />
      </group>
    </group>
  );
}

/** Shows a turning cog once a part has been fitted. */
function Socket({ game, place }: { game: GameManager; place: Place }) {
  const standing = useStanding(game, place);
  const mesh = useRef<Mesh>(null);
  const geometry = useModel(gear);
  useFrame((_, dt) => {
    if (!mesh.current) return;
    const { active } = useMissionStore.getState();
    const fitting = active?.id === 'E2' && active.stopsLeft.length > 0 && !active.stopsLeft.includes(place.id);
    mesh.current.visible = isSolved('E2') || fitting;
    mesh.current.rotation.y += dt * 1.5;
  });
  return (
    <group {...standing}>
      <mesh ref={mesh} geometry={geometry} material={glowMaterial} position={[0, 0.95, 0]} scale={1.4} visible={false} />
    </group>
  );
}

const gateModel = () =>
  model()
    .box([2.6, 5.4, 0.3], '#3f3a60', { at: [0, 2.2, 0], tile: 'planks' })
    .box([0.12, 4.6, 0.36], '#62d6d2', { at: [0, 2.2, 0] })
    .box([1.6, 0.12, 0.36], '#62d6d2', { at: [0, 3.4, 0] })
    .box([1.6, 0.12, 0.36], '#62d6d2', { at: [0, 1.6, 0] })
    .build();

/** Sinks into the ground when it opens. */
function Gate({ game, dir, facing }: { game: GameManager; dir: Vector3; facing: Vector3 }) {
  const mesh = useRef<Mesh>(null);
  const geometry = useModel(gateModel);
  const sunk = useRef(game.gateOpen ? 1 : 0);
  const quaternion = useMemo(() => standUpright(dir, facing, new Quaternion()), [dir, facing]);

  useFrame((_, dt) => {
    if (!mesh.current) return;
    if (game.gateOpen) sunk.current = Math.min(1, sunk.current + dt / 2.5);
    mesh.current.visible = sunk.current < 1;
    game.surface.pointAt(dir, -5.6 * sunk.current, mesh.current.position);
  });
  return <mesh ref={mesh} geometry={geometry} material={propMaterial} quaternion={quaternion} />;
}
