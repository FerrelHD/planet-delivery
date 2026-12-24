import { useGameStore } from '../../store/gameStore';

/** How far the thumb can push the stick, in CSS pixels. */
export const STICK_RADIUS = 52;
/** Smaller pushes are a thumb that is only resting there. */
const DEAD_ZONE = 0.16;
/** Pushed this far, Pip walks at full speed. */
const FULL_WALK = 0.7;
/** Sprinting starts at the rim and only ends further in, so it does not flicker. */
const SPRINT_ON = 0.94;
const SPRINT_OFF = 0.78;

export interface Stick {
  x: number;
  y: number;
  sprint: boolean;
}

/** Turns the way a thumb moved on the screen into a direction to walk in. Screen y points down. */
export function readStick(dx: number, dy: number, sprinting: boolean): Stick {
  const length = Math.hypot(dx, dy);
  const push = Math.min(1, length / STICK_RADIUS);
  if (push < DEAD_ZONE) return { x: 0, y: 0, sprint: false };
  const strength = Math.min(1, push / FULL_WALK);
  return { x: (dx / length) * strength, y: (-dy / length) * strength, sprint: push >= (sprinting ? SPRINT_OFF : SPRINT_ON) };
}

/**
 * Where the centre of the stick belongs. A thumb that slides past the rim drags the stick along. Otherwise the
 * centre is left far behind, and moving the thumb sideways or back hardly changes the direction.
 */
export function followThumb(centre: { x: number; y: number }, thumb: { x: number; y: number }): { x: number; y: number } {
  const [dx, dy] = [thumb.x - centre.x, thumb.y - centre.y];
  const length = Math.hypot(dx, dy);
  if (length <= STICK_RADIUS) return centre;
  const keep = STICK_RADIUS / length;
  return { x: thumb.x - dx * keep, y: thumb.y - dy * keep };
}

/** Shows the controls that fit what the player is using. Laptops with a touch screen can switch at any time. */
export function watchTouch(): void {
  const use = (touch: boolean) => {
    if (touch === useGameStore.getState().touch) return;
    useGameStore.setState({ touch, mouseHint: null });
    document.documentElement.toggleAttribute('data-touch', touch);
  };
  use(window.matchMedia('(pointer: coarse)').matches);
  window.addEventListener('pointerdown', (event) => use(event.pointerType !== 'mouse'), { capture: true });
}
