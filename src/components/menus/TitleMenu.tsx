import { useState, type KeyboardEvent } from 'react';
import { useGameStore } from '../../store/gameStore';
import { FullscreenButton } from '../touch/FullscreenButton';
import { Button, Label, SaveNote, Summary } from '../ui/Label';
import overlay from '../ui/Overlay.module.css';
import styles from './TitleMenu.module.css';

export function TitleMenu() {
  const phase = useGameStore((state) => state.phase);
  return phase === 'title' ? <Menu /> : null;
}

/** Up and down walk through the buttons, as on a console. */
function moveFocus(event: KeyboardEvent<HTMLElement>): void {
  const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
  if (!step) return;
  event.preventDefault();
  const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
  const now = buttons.indexOf(document.activeElement as HTMLButtonElement);
  buttons[(now + step + buttons.length) % buttons.length].focus();
}

function Menu() {
  const canContinue = useGameStore((state) => state.hasSave || state.started);
  const [asking, setAsking] = useState(false);
  const { setPhase, newGame } = useGameStore.getState();

  if (asking) {
    return (
      <Label title="Start over?">
        <p>
          This erases <Summary /> There is no way back.
        </p>
        <Button key="keep" main onClick={() => setAsking(false)}>Keep my progress</Button>
        <Button onClick={newGame}>Erase it and start over</Button>
      </Label>
    );
  }
  return (
    <main className={styles.screen}>
      <h1 className={styles.logo}>
        <span className={styles.small}>Tiny Planet</span> <span className={styles.big}>Delivery</span>
      </h1>
      <p className={styles.tagline}>Small planets. Big deliveries. Weird adventures.</p>
      <nav className={styles.menu} aria-label="Main menu" onKeyDown={moveFocus}>
        <SaveNote />
        <Button key={`continue-${canContinue}`} main={canContinue} disabled={!canContinue} onClick={() => setPhase('playing')}>Continue</Button>
        {canContinue && <p className={overlay.summary}>So far: <Summary /></p>}
        <Button key={`new-${canContinue}`} main={!canContinue} onClick={() => (canContinue ? setAsking(true) : newGame())}>New game</Button>
        <div className={overlay.pages}>
          <Button onClick={() => setPhase('planets')}>Planets</Button>
          <Button onClick={() => setPhase('settings')}>Settings</Button>
          <Button onClick={() => setPhase('credits')}>Credits</Button>
          <FullscreenButton />
        </div>
      </nav>
    </main>
  );
}
