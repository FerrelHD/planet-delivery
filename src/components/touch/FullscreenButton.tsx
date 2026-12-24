import { useSyncExternalStore } from 'react';
import { useGameStore } from '../../store/gameStore';
import { Button } from '../ui/Label';

const isFull = () => document.fullscreenElement !== null;
const watch = (changed: () => void) => {
  document.addEventListener('fullscreenchange', changed);
  return () => document.removeEventListener('fullscreenchange', changed);
};

/** Phones lose a lot of picture to the address bar. iPhones have no full screen for web pages, so there it is left out. */
export function FullscreenButton() {
  const touch = useGameStore((state) => state.touch);
  const full = useSyncExternalStore(watch, isFull);
  if (!touch || !document.fullscreenEnabled) return null;
  const toggle = () => {
    const change = full ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change.catch((error: unknown) => console.warn('Full screen was refused', error));
  };
  return <Button onClick={toggle}>{full ? 'Leave full screen' : 'Full screen'}</Button>;
}
