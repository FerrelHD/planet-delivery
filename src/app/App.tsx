import { useEffect, useState } from 'react';
import { DialogueBox } from '../components/dialogue/DialogueBox';
import { Hud } from '../components/hud/Hud';
import { MissionBoard } from '../components/menus/MissionBoard';
import { Results } from '../components/menus/Results';
import { Overlay } from '../components/ui/Overlay';
import { GameCanvas } from '../game/GameCanvas';
import { GameManager } from '../game/GameManager';
import { createVerdant } from '../game/worlds/verdant';
import { useGameStore } from '../store/gameStore';

function supportsWebGL(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

export function App() {
  const [game, setGame] = useState<GameManager | null>(null);

  useEffect(() => {
    const { setPhase, fail } = useGameStore.getState();
    if (!supportsWebGL()) {
      fail('This game needs WebGL 2, and this browser has it switched off or does not support it. Turn on hardware acceleration in the browser settings, or try another desktop browser.');
      return;
    }
    let cancelled = false;
    let loaded: GameManager | undefined;
    GameManager.load(createVerdant())
      .then((next) => {
        if (cancelled) return next.dispose();
        loaded = next;
        if (import.meta.env.DEV) void import('../dev/debug').then(({ exposeDebug }) => exposeDebug(next));
        setGame(next);
        setPhase('title');
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) fail('The planet could not be loaded. Reload the page to try again.');
      });
    return () => {
      cancelled = true;
      setGame(null);
      loaded?.dispose();
    };
  }, []);

  return (
    <>
      {game && <GameCanvas game={game} />}
      <Hud />
      <DialogueBox />
      <Results />
      {game && <MissionBoard game={game} />}
      <Overlay />
    </>
  );
}
