import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MISSION_LIST } from '../../data/missions';
import { PLANET_NAMES } from '../../data/planets';
import { courierTitle, levelFor } from '../../game/progression/XPSystem';
import { useGameStore } from '../../store/gameStore';
import { usePlayerStore } from '../../store/playerStore';
import { PAGES } from '../menus/Clipboard';
import styles from './Overlay.module.css';

const CONTROLS = [
  ['W A S D', 'Move'],
  ['Mouse', 'Look around'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump, hold to go higher'],
  ['E', 'Talk, pick up, deliver, board'],
  ['Tab', 'Deliveries'],
  ['J / U / M', 'Journal, upgrades, planet map'],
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
  if (phase === 'title') return <TitleCard />;
  if (phase === 'paused') return <PauseCard />;
  return null;
}

const play = () => useGameStore.getState().setPhase('playing');

function TitleCard() {
  const hasSave = useGameStore((state) => state.hasSave);
  const [asking, setAsking] = useState(false);
  const { startOver } = useGameStore.getState();
  const main = useRef<HTMLButtonElement>(null);
  useEffect(() => main.current?.focus(), [asking]);

  if (asking) {
    return (
      <Label title="Start over?">
        <p>
          This erases <Summary /> There is no way back.
        </p>
        <button ref={main} className={styles.button} type="button" onClick={() => setAsking(false)}>
          Keep my progress
        </button>
        <button className={`${styles.button} ${styles.secondary}`} type="button" onClick={startOver}>
          Erase it and start over
        </button>
      </Label>
    );
  }
  return (
    <Label title="Tiny Planet Delivery">
      <p>Small planets. Big deliveries. Weird adventures.</p>
      <Controls />
      <SaveNote />
      {hasSave && <p className={styles.summary}>Saved: <Summary /></p>}
      <button ref={hasSave ? main : undefined} className={styles.button} type="button" disabled={!hasSave} onClick={play}>
        Continue
      </button>
      <button
        ref={hasSave ? undefined : main}
        className={hasSave ? `${styles.button} ${styles.secondary}` : `${styles.button} ${styles.next}`}
        type="button"
        onClick={() => (hasSave ? setAsking(true) : play())}
      >
        New game
      </button>
    </Label>
  );
}

function PauseCard() {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), []);
  return (
    <Label title="Paused">
      <Controls />
      <SaveNote />
      <button ref={button} className={styles.button} type="button" onClick={play}>
        Resume
      </button>
      <div className={styles.pages}>
        {PAGES.map((page) => (
          <button
            key={page.phase}
            className={`${styles.button} ${styles.secondary}`}
            type="button"
            onClick={() => useGameStore.getState().setPhase(page.phase)}
          >
            {page.name}
          </button>
        ))}
      </div>
    </Label>
  );
}

/** Styled as a parcel label, because everything in this game is about parcels. */
function Label({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.screen}>
      <section className={styles.label} aria-labelledby="overlay-title">
        <h1 id="overlay-title" className={styles.heading}>{title}</h1>
        {children}
      </section>
    </div>
  );
}

function Controls() {
  return (
    <dl className={styles.controls}>
      {CONTROLS.map(([key, action]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{action}</dd>
        </div>
      ))}
    </dl>
  );
}

function SaveNote() {
  const note = useGameStore((state) => state.saveNote);
  return note && <p className={styles.note} role="status">{note}</p>;
}

function Summary() {
  const { stars, totalXp, coins } = usePlayerStore();
  const planet = useGameStore((state) => state.planet);
  const { level } = levelFor(totalXp);
  return (
    <>
      level {level} {courierTitle(level)} on {PLANET_NAMES[planet]}, {Object.keys(stars).length} of {MISSION_LIST.length} deliveries, {coins} coins.
    </>
  );
}
