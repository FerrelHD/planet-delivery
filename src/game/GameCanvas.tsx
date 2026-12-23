import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import type { PerspectiveCamera } from 'three';
import { useGameStore } from '../store/gameStore';
import { CAMERA, RENDER } from './config/tuning';
import type { GameManager } from './GameManager';
import { input } from './input/Input';
import { MissionScene } from './missions/MissionScene';
import { Npcs } from './npc/NPC';
import { Planet } from './planet/Planet';
import { Sky } from './planet/Sky';
import { Player } from './player/Player';
import { Confetti } from './rendering/Confetti';

export function GameCanvas({ game }: { game: GameManager }) {
  return (
    <Canvas
      flat
      dpr={usePixelScale()}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: CAMERA.fov, near: 0.1, far: 400 }}
    >
      <GameLoop game={game} />
      <Sky game={game} />
      <Planet game={game} />
      <Player game={game} />
      <Npcs game={game} />
      <MissionScene game={game} />
      <Confetti />
    </Canvas>
  );
}

/** Ratio that keeps the internal picture at the retro resolution whatever the window size. */
function usePixelScale(): number {
  const measure = () => Math.min(1, RENDER.height / window.innerHeight);
  const [scale, setScale] = useState(measure);
  useEffect(() => {
    const onResize = () => setScale(measure());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return scale;
}

const STAND_STILL = { x: 0, y: 0, sprint: false, jumpPressed: false, jumpHeld: false };

/** Runs before every other frame callback, so everything drawn uses this frame's positions. */
function GameLoop({ game }: { game: GameManager }) {
  const canvas = useThree((state) => state.gl.domElement);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;

  useEffect(() => input.attach(canvas), [canvas]);

  useFrame((_, dt) => {
    const { phase } = useGameStore.getState();
    if (phase === 'playing') {
      const move = input.readMove();
      const look = input.readLook();
      game.camera.orbit(look.yaw, look.pitch);
      game.update(dt, move);
      if (!move.jumpPressed) input.clearJump();
      if (input.takeInteract()) game.interact();
    } else if (phase === 'dialogue' || phase === 'results') {
      game.update(dt, { ...STAND_STILL }, false);
    } else if (phase === 'title' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      game.camera.orbit(dt * 0.12, 0);
    }
    game.updateCamera(Math.min(dt, 0.1), camera);
  }, -1);

  return null;
}
