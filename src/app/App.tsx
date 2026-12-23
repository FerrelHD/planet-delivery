import { useEffect, useState } from 'react';
import { DialogueBox } from '../components/dialogue/DialogueBox';
import { Hud } from '../components/hud/Hud';
import { Credits } from '../components/menus/Credits';
import { Journal } from '../components/menus/Journal';
import { MissionBoard } from '../components/menus/MissionBoard';
import { PauseMenu } from '../components/menus/PauseMenu';
import { Results } from '../components/menus/Results';
import { SettingsMenu } from '../components/menus/SettingsMenu';
import { Shop } from '../components/menus/Shop';
import { TitleMenu } from '../components/menus/TitleMenu';
import { StoryScreen } from '../components/story/StoryScreen';
import { FLIGHT_MS, Flight } from '../components/travel/Flight';
import { PlanetMap } from '../components/travel/PlanetMap';
import { Overlay } from '../components/ui/Overlay';
import { GameCanvas } from '../game/GameCanvas';
import { GameManager } from '../game/GameManager';
import { takeResumable } from '../game/save/SaveManager';
import { WORLDS } from '../game/worlds';
import { useGameStore } from '../store/gameStore';

function supportsWebGL(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function App() {
  const [game, setGame] = useState<GameManager | null>(null);
  const planet = useGameStore((state) => state.planet);
  const session = useGameStore((state) => state.session);

  // Runs at the start and again for every flight and new game. The canvas frees the old planet once the new one is drawn.
  useEffect(() => {
    const { phase, fail, setPhase } = useGameStore.getState();
    if (!supportsWebGL()) {
      fail('This game needs WebGL 2, and this browser has it switched off or does not support it. Turn on hardware acceleration in the browser settings, or try another desktop browser.');
      return;
    }
    let cancelled = false;
    const flying = phase === 'travelling';
    const load = async () => {
      // Lets the flight screen appear before the heavy work starts.
      const flight = pause(flying ? FLIGHT_MS : 0);
      if (flying) await pause(120);
      const next = await GameManager.load(await WORLDS[planet]());
      await flight;
      if (cancelled) return next.dispose();
      if (import.meta.env.DEV) void import('../dev/debug').then(({ exposeDebug }) => exposeDebug(next));
      const delivery = takeResumable();
      if (delivery) next.missions.accept(delivery);
      setGame(next);
      setPhase(flying ? 'playing' : session > 0 ? 'intro' : 'title');
      if (flying) useGameStore.getState().arrive();
    };
    load().catch((error: unknown) => {
      console.error(error);
      if (!cancelled) fail('The planet could not be loaded. Reload the page to try again.');
    });
    return () => {
      cancelled = true;
    };
  }, [planet, session]);

  return (
    <>
      {game && <GameCanvas game={game} />}
      <Hud />
      <DialogueBox />
      <Results />
      {game && <MissionBoard game={game} />}
      <Journal />
      <Shop />
      <PlanetMap />
      <Flight />
      <TitleMenu />
      <PauseMenu />
      <SettingsMenu />
      <Credits />
      <StoryScreen />
      <Overlay />
    </>
  );
}
