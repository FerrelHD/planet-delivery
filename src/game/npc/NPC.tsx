import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { MathUtils, Vector3 } from 'three';
import type { NpcId } from '../../data/ids';
import { NPCS } from '../../data/npcs';
import { useDialogueStore } from '../../store/dialogueStore';
import type { GameManager } from '../GameManager';
import { damping, standUpright, tangent } from '../math';
import { createNpc } from './npcModels';
import type { Place } from './Places';

const NOTICE_DISTANCE = 6;

export function Npcs({ game }: { game: GameManager }) {
  return game.world.places
    .filter((place) => place.id in NPCS)
    .map((place) => <Npc key={place.id} game={game} place={place} id={place.id as NpcId} />);
}

/** Idles, notices Pip with a small hop and a wave, and turns to whoever is close. */
function Npc({ game, place, id }: { game: GameManager; place: Place; id: NpcId }) {
  const rig = useMemo(() => createNpc(id), [id]);
  useEffect(() => rig.dispose, [rig]);

  const state = useMemo(() => {
    const facing = tangent(place.facing.clone(), place.dir);
    return { facing, home: facing.clone(), wanted: new Vector3(), noticed: false, sinceNotice: 10, talk: 0 };
  }, [place]);

  useFrame(({ clock }, frameTime) => {
    const dt = Math.min(frameTime, 0.05);
    const time = clock.elapsedTime + id.length * 1.7;
    // The Sorter is a building with feelings. It looks, but it stays where it is.
    const fixed = id === 'sorter';
    const near = !fixed && game.distanceTo(id) < NOTICE_DISTANCE;
    if (near && !state.noticed) state.sinceNotice = 0;
    state.noticed = near;
    state.sinceNotice += dt;

    if (near) tangent(state.wanted.copy(game.renderPosition).sub(game.places.position(id)), place.dir);
    else state.wanted.copy(state.home);
    if (state.wanted.dot(state.facing) < -0.98) state.facing.applyAxisAngle(place.dir, 0.2);
    tangent(state.facing.lerp(state.wanted, damping(5, dt)), place.dir);

    const { conversation, index } = useDialogueStore.getState();
    const speaking = conversation?.lines[index].who === id;
    state.talk += ((speaking ? 1 : 0) - state.talk) * damping(10, dt);

    const breath = Math.sin(time * 2.1);
    const hop = state.sinceNotice < 0.45 ? Math.sin((state.sinceNotice / 0.45) * Math.PI) * 0.28 : 0;
    const wave = MathUtils.clamp(2.2 - state.sinceNotice, 0, 1) * Math.min(1, state.sinceNotice * 6);

    rig.root.position.copy(game.places.position(id)).addScaledVector(place.dir, hop);
    standUpright(place.dir, state.facing, rig.root.quaternion);
    rig.body.scale.set(1 - breath * 0.012, 1 + breath * 0.018, 1 - breath * 0.012);
    rig.head.rotation.set(
      Math.sin(time * 9) * 0.09 * state.talk + breath * 0.02,
      near ? 0 : Math.sin(time * 0.6) * (fixed ? 0.12 : 0.35),
      Math.sin(time * 5.5) * 0.06 * state.talk + (rig.arm ? 0 : Math.sin(time * 9) * 0.16 * wave),
    );
    // Arm hangs at rest, and swings up beside the head to wave.
    rig.arm?.rotation.set(0, 0, 0.1 + breath * 0.04 + wave * (2.3 + Math.sin(time * 14) * 0.35));
  });

  return <primitive object={rig.root} />;
}
