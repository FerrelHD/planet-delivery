import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import type { PerspectiveCamera } from 'three';
import { inSpace, useGameStore } from '../store/gameStore';
import { useSettingsStore } from '../store/settingsStore';
import { CAMERA, RENDER } from './config/tuning';
import { CollectibleScene } from './collectibles/CollectibleScene';
import type { GameManager } from './GameManager';
import { input } from './input/Input';
import { MissionScene } from './missions/MissionScene';
import { Npcs } from './npc/NPC';
import { PortraitStudio } from './npc/PortraitStudio';
import { Planet } from './planet/Planet';
import { Mechanisms } from './planet/Mechanisms';
import { Sky } from './planet/Sky';
import { Weather } from './planet/Weather';
import { Player } from './player/Player';
import { retroUniforms } from './rendering/materials';
import { Particles } from './rendering/Particles';
import { RetroPass } from './rendering/RetroPass';
import { space, SpaceStage } from './space/SolarSystem';

export function GameCanvas({ game }: { game: GameManager }) {
  return (
    <Canvas
      flat
      dpr={usePixelScale()}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: CAMERA.fov, near: 0.1, far: 400 }}
    >
      {/* A new key per loaded planet, so nothing of the old one stays behind. */}
      <World key={game.serial} game={game} />
      <Particles />
      <SpaceStage />
      <PortraitStudio />
      <Screen />
    </Canvas>
  );
}

function World({ game }: { game: GameManager }) {
  // Only once nothing draws it any more.
  useEffect(() => () => game.dispose(), [game]);
  return (
    <>
      <GameLoop game={game} />
      <Sky game={game} />
      <Weather game={game} />
      <Planet game={game} />
      <Mechanisms game={game} />
      <Player game={game} />
      <Npcs game={game} />
      <MissionScene game={game} />
      <CollectibleScene game={game} />
    </>
  );
}

const shortSide = () => Math.min(window.innerWidth, window.innerHeight);

/** Ratio that keeps the internal picture at the chosen resolution whatever the window size. */
function usePixelScale(): number {
  const resolution = useSettingsStore((state) => state.resolution);
  // Phones can be held upright, so the short side counts.
  const [lines, setLines] = useState(shortSide);
  useEffect(() => {
    const onResize = () => setLines(shortSide());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const sharp = Math.min(window.devicePixelRatio, RENDER.maxPixelRatio);
  return resolution === 'full' ? sharp : Math.min(sharp, resolution / Math.max(1, lines));
}

/** Draws the finished frame: the planet or the solar system, with or without the retro effects. */
function Screen() {
  const canvas = useThree((state) => state.gl.domElement);
  const pass = useMemo(() => new RetroPass(), []);
  useEffect(() => () => pass.dispose(), [pass]);
  useEffect(() => {
    const listeners = new AbortController();
    // The renderer rebuilds everything by itself once the browser gives the picture back.
    const report = (pictureLost: boolean) => () => {
      const { phase, setPhase } = useGameStore.getState();
      if (pictureLost && phase === 'playing') setPhase('paused');
      useGameStore.setState({ pictureLost });
    };
    canvas.addEventListener('webglcontextlost', report(true), { signal: listeners.signal });
    canvas.addEventListener('webglcontextrestored', report(false), { signal: listeners.signal });
    return () => listeners.abort();
  }, [canvas]);

  // A priority above 0 replaces the automatic drawing.
  useFrame(({ gl, scene, camera, clock, size }) => {
    const { retro } = useSettingsStore.getState();
    retroUniforms.uRetro.value = retro ? 1 : 0;
    const half = RENDER.snapHeight / 2 / Math.min(size.width, size.height);
    retroUniforms.uGrid.value.set(size.width * half, size.height * half);
    retroUniforms.uTime.value = clock.elapsedTime;
    const [show, eye] = inSpace(useGameStore.getState()) ? [space.scene, space.camera] : [scene, camera];
    if (retro) pass.render(gl, show, eye);
    else gl.render(show, eye);
  }, 1);
  return null;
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
    }
    game.updateCamera(Math.min(dt, 0.1), camera);
  }, -1);

  return null;
}
