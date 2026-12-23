import { PLANET_NAMES } from '../../data/planets';
import { useGameStore } from '../../store/gameStore';
import { Button, Label } from './Label';
import styles from './Overlay.module.css';

/** Loading, and the two things that can go wrong with the picture. */
export function Overlay() {
  const phase = useGameStore((state) => state.phase);
  const error = useGameStore((state) => state.error);
  const planet = useGameStore((state) => state.planet);
  const hasSave = useGameStore((state) => state.hasSave);
  const pictureLost = useGameStore((state) => state.pictureLost);

  if (phase === 'loading') {
    return (
      <div className={styles.loading} role="status">
        <div className={styles.parcel} aria-hidden="true" />
        <p>Loading {PLANET_NAMES[planet]}</p>
      </div>
    );
  }
  if (phase === 'error') {
    return (
      <Label title="Delivery failed">
        <p role="alert">{error}</p>
        <Button main onClick={() => window.location.reload()}>Reload the page</Button>
      </Label>
    );
  }
  if (pictureLost) {
    return (
      <p className={styles.lost} role="alert">
        The graphics card took the picture away. It usually comes back by itself in a moment. If not, reload the page.{hasSave && ' Your progress is saved.'}
      </p>
    );
  }
  return null;
}
