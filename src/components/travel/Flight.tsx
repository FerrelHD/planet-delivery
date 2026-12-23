import { useEffect, useState } from 'react';
import type { PlanetId } from '../../data/ids';
import { PLANETS } from '../../data/planets';
import { useGameStore } from '../../store/gameStore';
import styles from './Flight.module.css';
import { PlanetIcon } from './PlanetIcon';

/** Shortest time the flight stays on screen, also when the planet was ready sooner. */
export const FLIGHT_MS = 1700;

export function Flight() {
  const planet = useGameStore((state) => state.planet);
  const phase = useGameStore((state) => state.phase);
  const [origin, setOrigin] = useState<PlanetId>(planet);
  useEffect(() => {
    if (phase !== 'travelling') setOrigin(planet);
  }, [phase, planet]);
  if (phase !== 'travelling') return null;

  const [from, to] = [origin, planet].map((id) => PLANETS.find((entry) => entry.id === id)!);
  return (
    <div className={styles.flight}>
      <p role="status">Flying to {to.name}</p>
      <div className={styles.route}>
        <PlanetIcon planet={from} size={96} />
        <div className={styles.line}>
          <svg className={styles.rocket} width="56" height="32" viewBox="0 0 56 32" aria-hidden="true">
            <path d="M14 7 H36 Q48 9 54 16 Q48 23 36 25 H14 Z" fill="var(--cream)" stroke="#120d08" strokeWidth="2" />
            <path d="M14 7 L6 1 V12 Z M14 25 L6 31 V20 Z" fill="var(--orange)" />
            <circle cx="37" cy="16" r="4.5" fill="var(--orange)" stroke="#120d08" strokeWidth="2" />
            <path d="M12 11 L0 16 L12 21 Z" fill="var(--orange-light)" />
          </svg>
        </div>
        <PlanetIcon planet={to} size={96} />
      </div>
    </div>
  );
}
