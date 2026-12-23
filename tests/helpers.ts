import { PerspectiveCamera } from 'three';
import { STEP } from '../src/game/config/tuning';
import { GameManager } from '../src/game/GameManager';
import type { MoveIntent } from '../src/game/player/PlayerController';
import { createVerdant } from '../src/game/worlds/verdant';

export const loadVerdant = (withProps = true) => {
  const world = createVerdant();
  return GameManager.load(withProps ? world : { ...world, props: [] });
};

export const intent = (changes: Partial<MoveIntent> = {}): MoveIntent => ({
  x: 0, y: 0, sprint: false, jumpPressed: false, jumpHeld: false, ...changes,
});

/** Runs the same update order as the real game loop. */
export function run(
  game: GameManager,
  seconds: number,
  input: (step: number) => MoveIntent,
  check?: (step: number, camera: PerspectiveCamera) => void,
): void {
  const camera = new PerspectiveCamera(58, 16 / 9, 0.1, 400);
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    // Slightly more than one step, so rounding never skips a tick.
    game.update(STEP + 1e-9, input(i));
    game.updateCamera(STEP, camera);
    check?.(i, camera);
  }
}

/** Height of the feet above the visible ground. */
export function clearance(game: GameManager): number {
  const { position } = game.player;
  return position.length() - game.surface.radiusAt(position.clone().normalize());
}
