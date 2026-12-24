import { useEffect, useRef, type ReactNode } from 'react';
import { MISSION_LIST } from '../../data/missions';
import { PLANET_NAMES } from '../../data/planets';
import { courierTitle, levelFor } from '../../game/progression/XPSystem';
import { useGameStore } from '../../store/gameStore';
import { usePlayerStore } from '../../store/playerStore';
import styles from './Overlay.module.css';

/** Styled as a parcel label, because everything in this game is about parcels. */
export function Label({ title, wide = false, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={styles.screen}>
      <section className={wide ? `${styles.label} ${styles.wide}` : styles.label} aria-labelledby="overlay-title">
        <h1 id="overlay-title" className={styles.heading}>{title}</h1>
        {children}
      </section>
    </div>
  );
}

interface ButtonProps {
  children: ReactNode;
  onClick: () => void;
  /** The one thing most players want here. Only one for each card, and it has the focus. */
  main?: boolean;
  disabled?: boolean;
}

export function Button({ children, onClick, main = false, disabled }: ButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // On small screens the card is longer than the screen and has to open at its top.
    if (main) button.current?.focus({ preventScroll: true });
  }, [main]);
  return (
    <button ref={button} type="button" className={main ? styles.button : `${styles.button} ${styles.secondary}`} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

/** Calls back on Escape while it is on screen. */
export function useEscape(onEscape: () => void): void {
  const latest = useRef(onEscape);
  useEffect(() => {
    latest.current = onEscape;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.code === 'Escape' && !event.repeat && latest.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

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

const TOUCH_CONTROLS = [
  ['Left thumb', 'Move, push to the rim to sprint'],
  ['Right thumb', 'Swipe to look around'],
  ['Jump', 'Hold to go higher'],
  ['Orange button', 'Talk, pick up, deliver, board'],
];

export function Controls() {
  const touch = useGameStore((state) => state.touch);
  return (
    <dl className={styles.controls}>
      {(touch ? TOUCH_CONTROLS : CONTROLS).map(([key, action]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{action}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SaveNote() {
  const note = useGameStore((state) => state.saveNote);
  return note && <p className={styles.note} role="status">{note}</p>;
}

/** The progress in one sentence. */
export function Summary() {
  const { stars, totalXp, coins } = usePlayerStore();
  const planet = useGameStore((state) => state.planet);
  const { level } = levelFor(totalXp);
  return (
    <>
      level {level} {courierTitle(level)} on {PLANET_NAMES[planet]}, {Object.keys(stars).length} of {MISSION_LIST.length} deliveries, {coins} coins.
    </>
  );
}
