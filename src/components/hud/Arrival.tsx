import { useEffect } from 'react';
import { PLANET_NAMES } from '../../data/planets';
import { ARRIVALS } from '../../data/story';
import { useGameStore } from '../../store/gameStore';
import styles from './Hud.module.css';

/** The first landing comes with a line of story, so it stays long enough to read. */
const FIRST_MS = 6500;
const AGAIN_MS = 2400;

/** Name of the planet Pip just landed on. */
export function Arrival() {
  const arrival = useGameStore((state) => state.arrival);
  useEffect(() => {
    if (!arrival) return;
    const timer = setTimeout(() => useGameStore.setState({ arrival: null }), arrival.first ? FIRST_MS : AGAIN_MS);
    return () => clearTimeout(timer);
  }, [arrival]);
  return (
    <div className={styles.arrival} role="status">
      {arrival && (
        <div key={arrival.planet}>
          <strong>{PLANET_NAMES[arrival.planet]}</strong>
          {arrival.first && <p>{ARRIVALS[arrival.planet]}</p>}
        </div>
      )}
    </div>
  );
}
