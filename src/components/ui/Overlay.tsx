import { useEffect, useRef } from 'react';
import { PLANET_NAMES } from '../../data/planets';
import { useGameStore } from '../../store/gameStore';
import styles from './Overlay.module.css';

const CONTROLS = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look around'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump, hold to go higher'],
  ['E', 'Talk, pick up, deliver, board'],
  ['Tab', 'Deliveries'],
  ['Esc', 'Pause'],
];

/** Loading, start, pause and error screens. The full menus replace this in milestone 5. */
export function Overlay() {
  const phase = useGameStore((state) => state.phase);
  const error = useGameStore((state) => state.error);
  const planet = useGameStore((state) => state.planet);

  if (phase === 'loading') return <p className={styles.loading} role="status">Loading {PLANET_NAMES[planet]}</p>;
  if (phase === 'error') {
    return (
      <div className={styles.screen}>
        <section className={styles.label} role="alert">
          <h1 className={styles.heading}>Delivery failed</h1>
          <p>{error}</p>
        </section>
      </div>
    );
  }
  if (phase === 'title' || phase === 'paused') return <StartCard paused={phase === 'paused'} />;
  return null;
}

function StartCard({ paused }: { paused: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), [paused]);

  return (
    <div className={styles.screen}>
      {/* Styled as a parcel label, because everything in this game is about parcels. */}
      <section className={styles.label} aria-labelledby="overlay-title">
        <h1 id="overlay-title" className={styles.heading}>{paused ? 'Paused' : 'Tiny Planet Delivery'}</h1>
        {!paused && <p>Small planets. Big deliveries. Weird adventures.</p>}
        <dl className={styles.controls}>
          {CONTROLS.map(([key, action]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
        <button ref={button} className={styles.button} type="button" onClick={() => useGameStore.getState().setPhase('playing')}>
          {paused ? 'Resume' : 'Start walking'}
        </button>
        {paused && (
          <button className={`${styles.button} ${styles.secondary}`} type="button" onClick={() => useGameStore.getState().setPhase('planets')}>
            Planet map
          </button>
        )}
      </section>
    </div>
  );
}
