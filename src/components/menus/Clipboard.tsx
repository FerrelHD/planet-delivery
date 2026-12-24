import { useEffect, type ReactNode } from 'react';
import { useGameStore, type Phase } from '../../store/gameStore';
import card from './Card.module.css';
import styles from './Clipboard.module.css';

/** The pages of Pip's clipboard, with the key that opens each one while playing. */
export const PAGES = [
  { phase: 'missions', name: 'Deliveries', key: 'Tab', code: 'Tab' },
  { phase: 'journal', name: 'Journal', key: 'J', code: 'KeyJ' },
  { phase: 'shop', name: 'Upgrades', key: 'U', code: 'KeyU' },
  { phase: 'planets', name: 'Planet map', key: 'M', code: 'KeyM' },
] as const satisfies readonly { phase: Phase; name: string; key: string; code: string }[];

export const closeClipboard = () => useGameStore.getState().goBack();

/** Frame around every page: the tabs on top, and the keys that switch or close it. */
export function Clipboard({ title, size = card.wide, children }: { title: string; size?: string; children: ReactNode }) {
  const phase = useGameStore((state) => state.phase);
  // The main menu opens single pages and not the whole clipboard.
  const single = useGameStore((state) => state.back === 'title');

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code === 'Escape') return closeClipboard();
      // Tab moves the focus in here, like everywhere else.
      if (single) return;
      const page = event.code !== 'Tab' && !event.repeat && PAGES.find(({ code }) => code === event.code);
      if (!page) return;
      if (page.phase === useGameStore.getState().phase) closeClipboard();
      else useGameStore.getState().setPhase(page.phase);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [single]);

  return (
    <div className={card.screen}>
      <section className={`${card.card} ${size}`} aria-labelledby="page-title">
        {!single && <nav className={styles.tabs} aria-label="Clipboard">
          {PAGES.map((page) => (
            <button
              key={page.phase}
              type="button"
              aria-current={page.phase === phase ? 'page' : undefined}
              onClick={() => useGameStore.getState().setPhase(page.phase)}
            >
              {page.name}
            </button>
          ))}
        </nav>}
        <h1 id="page-title">{title}</h1>
        {children}
      </section>
    </div>
  );
}
