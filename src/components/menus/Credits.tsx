import { useGameStore } from '../../store/gameStore';
import { usePlayerStore } from '../../store/playerStore';
import { Button, Label, useEscape } from '../ui/Label';
import styles from './Credits.module.css';

export function Credits() {
  const phase = useGameStore((state) => state.phase);
  return phase === 'credits' ? <Card /> : null;
}

const MADE_WITH = ['React', 'Three.js', 'React Three Fiber', 'Rapier', 'Zustand', 'Howler.js', 'Vite'];

function Card() {
  const { back, goBack } = useGameStore.getState();
  const finished = usePlayerStore((state) => state.story.includes('ending'));
  useEscape(goBack);
  return (
    <Label title="Credits">
      <dl className={styles.list}>
        <div>
          <dt>Everything you see and hear</dt>
          <dd>Every model, texture, sound and song was made with code, for this game.</dd>
        </div>
        <div>
          <dt>Built with</dt>
          <dd>{MADE_WITH.join(', ')}. Thank you to everyone who works on them.</dd>
        </div>
        <div>
          <dt>Fonts</dt>
          <dd>Jersey 15 by the Soft Type Project Authors and Bitter by the Bitter Project Authors, both under the SIL Open Font License.</dd>
        </div>
        <div>
          <dt>Delivered by</dt>
          <dd>Pip.</dd>
        </div>
        {finished && (
          <div>
            <dt>Special thanks</dt>
            <dd>To you, from fourteen strange neighbors and one very large machine.</dd>
          </div>
        )}
      </dl>
      <Button main onClick={goBack}>{back === 'title' ? 'Back to the menu' : 'Keep delivering'}</Button>
    </Label>
  );
}
