import { useGameStore } from '../../store/gameStore';
import { FullscreenButton } from '../touch/FullscreenButton';
import { Button, Controls, Label, SaveNote, useEscape } from '../ui/Label';
import styles from '../ui/Overlay.module.css';
import { PAGES } from './Clipboard';

export function PauseMenu() {
  const phase = useGameStore((state) => state.phase);
  return phase === 'paused' ? <Menu /> : null;
}

function Menu() {
  const { setPhase } = useGameStore.getState();
  const resume = () => setPhase('playing');
  useEscape(resume);
  return (
    <Label title="Paused">
      <Controls />
      <SaveNote />
      <Button main onClick={resume}>Resume</Button>
      <div className={styles.pages}>
        {PAGES.map(({ phase, name }) => (
          <Button key={phase} onClick={() => setPhase(phase)}>{name}</Button>
        ))}
        <Button onClick={() => setPhase('settings')}>Settings</Button>
        <Button onClick={() => setPhase('title')}>Main menu</Button>
        <FullscreenButton />
      </div>
    </Label>
  );
}
