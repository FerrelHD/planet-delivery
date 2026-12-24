import { useEffect, useRef, useState } from 'react';
import { MISSIONS } from '../../data/missions';
import { PLANET_NAMES } from '../../data/planets';
import { courierTitle } from '../../game/progression/XPSystem';
import { STAR_MS } from '../../game/audio/soundtrack';
import { events } from '../../game/events';
import { closeResults } from '../../game/missions/MissionManager';
import { useMissionStore, type MissionResult } from '../../store/missionStore';
import { NPCS } from '../../data/npcs';
import { PixelIcon } from '../ui/PixelIcon';
import card from './Card.module.css';
import styles from './Results.module.css';

/** Leaves room to watch Pip celebrate before the paperwork. */
const DELAY = 1300;

export function Results() {
  const result = useMissionStore((state) => state.result);
  return result && <ResultCard result={result} />;
}

function ResultCard({ result }: { result: MissionResult }) {
  const [visible, setVisible] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), DELAY);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!visible) return;
    events.emit('result:shown', { stars: result.stars, levelUp: result.levelUp !== null, opened: result.opened !== null });
    button.current?.focus();
    const onKey = (event: KeyboardEvent) => event.code === 'KeyE' && !event.repeat && closeResults();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result, visible]);
  if (!visible) return null;

  const { title, package: parcel, giver, planet } = MISSIONS[result.id];
  const checks = [{ text: 'Deliver the parcel', done: true }, result.care, result.bonus];
  return (
    <div className={card.screen}>
      <section className={`${card.card} ${styles.receipt}`} aria-labelledby="result-title">
        <h1 id="result-title" className={styles.stamp}>Delivered</h1>
        <h2>{title}</h2>
        <p>{parcel.name} from {NPCS[giver].name}, {PLANET_NAMES[planet]}</p>
        <p className={styles.stars} role="img" aria-label={`${result.stars} of 3 stars`}>
          {[1, 2, 3].map((n) => (
            <span key={n} className={n <= result.stars ? undefined : card.missed} style={{ animationDelay: `${n * STAR_MS}ms` }}><PixelIcon name="star" size={6} /></span>
          ))}
        </p>
        <ul className={styles.checks}>
          {checks.map((check) => (
            <li key={check.text} className={check.done ? undefined : styles.undone}>
              <span>{check.text}</span>
              <strong>{check.done ? 'Done' : 'Missed'}</strong>
            </li>
          ))}
        </ul>
        <dl className={styles.pay}>
          <div><dt><PixelIcon name="coin" size={3} />Coins</dt><dd>+{result.coins}</dd></div>
          <div><dt>XP</dt><dd>+{result.xp}</dd></div>
        </dl>
        {result.opened && <p className={styles.level}>New planet open: {PLANET_NAMES[result.opened]}. Take the rocket.</p>}
        {result.levelUp && <p className={styles.level}>You are now a level {result.levelUp} courier: {courierTitle(result.levelUp)}.</p>}
        <button ref={button} type="button" className={card.primary} onClick={closeResults}>
          Continue
        </button>
      </section>
    </div>
  );
}
