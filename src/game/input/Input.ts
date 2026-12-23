import { useGameStore } from '../../store/gameStore';
import { CAMERA } from '../config/tuning';
import type { MoveIntent } from '../player/PlayerController';

/** Keys the browser would otherwise use for scrolling or moving focus. */
const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

const isPlaying = () => useGameStore.getState().phase === 'playing';

/**
 * Keyboard and mouse. The mouse is captured while playing. If the browser refuses to capture it,
 * holding a mouse button and dragging turns the camera instead, so the game is never stuck.
 */
class Input {
  private readonly held = new Set<string>();
  private canvas: HTMLCanvasElement | null = null;
  private jumpQueued = false;
  private yaw = 0;
  private pitch = 0;

  attach(canvas: HTMLCanvasElement): () => void {
    this.canvas = canvas;
    const listeners = new AbortController();
    const { signal } = listeners;

    window.addEventListener('keydown', this.onKeyDown, { signal });
    window.addEventListener('keyup', (event) => this.held.delete(event.code), { signal });
    window.addEventListener('blur', () => this.pause(), { signal });
    window.addEventListener('mousemove', this.onMouseMove, { signal });
    canvas.addEventListener('mousedown', () => isPlaying() && this.captureMouse(), { signal });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
    // The browser itself uses Esc to release the mouse, so losing the mouse is the pause signal.
    document.addEventListener('pointerlockchange', () => !this.mouseCaptured && this.pause(), { signal });
    return () => listeners.abort();
  }

  play(): void {
    this.reset();
    useGameStore.getState().setPhase('playing');
    this.captureMouse();
  }

  pause(): void {
    this.reset();
    if (isPlaying()) useGameStore.getState().setPhase('paused');
    if (this.mouseCaptured) document.exitPointerLock();
  }

  readMove(): MoveIntent {
    const down = (...codes: string[]) => (codes.some((code) => this.held.has(code)) ? 1 : 0);
    const move: MoveIntent = {
      x: down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
      y: down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
      sprint: down('ShiftLeft', 'ShiftRight') === 1,
      jumpPressed: this.jumpQueued,
      jumpHeld: down('Space') === 1,
    };
    return move;
  }

  /** A jump stays queued until a simulation step has really used it. */
  clearJump(): void {
    this.jumpQueued = false;
  }

  /** Camera turn since the last call, in radians. */
  readLook(): { yaw: number; pitch: number } {
    const look = { yaw: this.yaw, pitch: this.pitch };
    this.yaw = this.pitch = 0;
    return look;
  }

  private get mouseCaptured(): boolean {
    return this.canvas !== null && document.pointerLockElement === this.canvas;
  }

  private captureMouse(): void {
    if (this.mouseCaptured || !this.canvas) return;
    // Browsers refuse for about a second after Esc. Dragging works until the next click captures it.
    const request = this.canvas.requestPointerLock() as Promise<void> | undefined;
    request?.catch(() => undefined);
  }

  private reset(): void {
    this.held.clear();
    this.jumpQueued = false;
    this.yaw = this.pitch = 0;
  }

  private readonly onKeyDown = (event: KeyboardEvent) => {
    if (!isPlaying()) return;
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (event.code === 'Escape') return this.pause();
    if (event.code === 'Space' && !event.repeat) this.jumpQueued = true;
    this.held.add(event.code);
  };

  private readonly onMouseMove = (event: MouseEvent) => {
    if (!isPlaying() || !(this.mouseCaptured || event.buttons)) return;
    this.yaw -= event.movementX * CAMERA.radiansPerPixel;
    this.pitch += event.movementY * CAMERA.radiansPerPixel;
  };
}

export const input = new Input();
