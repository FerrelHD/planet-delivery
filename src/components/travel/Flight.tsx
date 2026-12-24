import { useEffect, useState } from 'react';
import type { PlanetId } from '../../data/ids';
import { PLANETS } from '../../data/planets';
import { useGameStore } from '../../store/gameStore';
import styles from './Flight.module.css';
import { PlanetIcon } from './PlanetIcon';
import { Rocket } from './Rocket';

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
          <Rocket className={styles.rocket} />
        </div>
        <PlanetIcon planet={to} size={96} />
      </div>
    </div>
  );
}
