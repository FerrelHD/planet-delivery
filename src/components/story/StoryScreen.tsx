import { useEffect, useRef } from 'react';
import { SCENES, type SceneId } from '../../data/story';
import { useGameStore } from '../../store/gameStore';
import { useStoryStore } from '../../store/storyStore';
import { useEscape } from '../ui/Label';
import styles from './StoryScreen.module.css';

/** Captions under the little solar system: the intro and both endings. */
export function StoryScreen() {
  const phase = useGameStore((state) => state.phase);
  return phase in SCENES ? <Caption key={phase} scene={phase as SceneId} /> : null;
}

function Caption({ scene }: { scene: SceneId }) {
  const page = useStoryStore((state) => state.page);
  const { next, finish } = useStoryStore.getState();
  const { pages, done } = SCENES[scene];
  const last = page === pages.length - 1;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), []);
  useEscape(finish);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.code === 'KeyE' && !event.repeat && next();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next]);

  return (
    <section className={styles.strip} aria-label="Story">
      <p key={page} className={styles.text} role="status">{pages[page].text}</p>
      <div className={styles.actions}>
        <span className={styles.count}>{page + 1} of {pages.length}</span>
        {!last && <button type="button" onClick={finish}>Skip</button>}
        <button ref={button} type="button" className={styles.next} onClick={next}>
          <kbd>E</kbd> {last ? done : 'Next'}
        </button>
      </div>
    </section>
  );
}
