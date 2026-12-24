import { useGameStore, type MouseHint, type Phase } from '../../store/gameStore';
import { useSettingsStore } from '../../store/settingsStore';
import { CAMERA } from '../config/tuning';
import type { MoveIntent } from '../player/PlayerController';
import type { Stick } from './touch';

/** Keys the browser would otherwise use for scrolling or moving focus. */
const GAME_KEYS = new Set(['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/** Keys that open a page of the clipboard. */
const PAGE_KEYS: Partial<Record<string, Phase>> = { Tab: 'missions', KeyJ: 'journal', KeyU: 'shop', KeyM: 'planets' };

/** Whoever turned the camera this far by dragging does not need the hint any more. */
const UNDERSTOOD = 0.8;

const NO_PUSH: Stick = { x: 0, y: 0, sprint: false };

const isPlaying = () => useGameStore.getState().phase === 'playing';

/**
 * Keyboard, mouse and touch. The mouse is captured while playing. If the browser refuses to capture it,
 * holding a mouse button and dragging turns the camera instead, so the game is never stuck.
 */
class Input {
  private readonly held = new Set<string>();
  /** Radians turned by dragging while the hint about it is shown. */
  private dragged = 0;
  /** The player has turned the camera with a finger, so there is nothing left to explain. */
  private swiped = false;
  private stick = NO_PUSH;
  private jumpTouched = false;
  private canvas: HTMLCanvasElement | null = null;
  private jumpQueued = false;
  private interactQueued = false;
  private yaw = 0;
  private pitch = 0;

  attach(canvas: HTMLCanvasElement): () => void {
    this.canvas = canvas;
    const listeners = new AbortController();
    const { signal } = listeners;

    window.addEventListener('keydown', this.onKeyDown, { signal });
    window.addEventListener('keyup', (event) => this.held.delete(event.code), { signal });
    window.addEventListener('blur', () => this.pause(), { signal });
    // Phones do not always report a blur when another app comes to the front.
    document.addEventListener('visibilitychange', () => document.hidden && this.pause(), { signal });
    window.addEventListener('mousemove', this.onMouseMove, { signal });
    canvas.addEventListener('mousedown', () => isPlaying() && this.captureMouse('drag'), { signal });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
    // The browser itself uses Esc to release the mouse, so losing the mouse is the pause signal.
    document.addEventListener(
      'pointerlockchange',
      () => {
        if (!this.mouseCaptured) return this.pause();
        this.hint(null);
        // A conversation or menu opened while the browser was still thinking about the request.
        if (!isPlaying()) document.exitPointerLock();
      },
      { signal },
    );
    // Menus and conversations need the cursor, and going back to play takes it again.
    const unsubscribe = useGameStore.subscribe((state, previous) => {
      if (state.phase === previous.phase) return;
      this.reset();
      if (state.phase === 'playing' && state.touch) this.hint(this.swiped ? null : 'swipe');
      else if (state.phase === 'playing') this.captureMouse('click');
      else if (this.mouseCaptured) document.exitPointerLock();
    });
    return () => {
      listeners.abort();
      unsubscribe();
    };
  }

  private pause(): void {
    if (isPlaying()) useGameStore.getState().setPhase('paused');
  }

  readMove(): MoveIntent {
    const down = (...codes: string[]) => (codes.some((code) => this.held.has(code)) ? 1 : 0);
    return {
      x: down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + this.stick.x,
      y: down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + this.stick.y,
      sprint: down('ShiftLeft', 'ShiftRight') === 1 || this.stick.sprint,
      jumpPressed: this.jumpQueued,
      jumpHeld: down('Space') === 1 || this.jumpTouched,
    };
  }

  setStick(stick: Stick): void {
    this.stick = stick;
  }

  setJump(down: boolean): void {
    this.jumpTouched = down;
    if (down) this.jumpQueued = true;
  }

  /** The same as pressing E. */
  pressInteract(): void {
    this.interactQueued = true;
  }

  /** Turns the camera by a finger movement in CSS pixels. */
  swipe(dx: number, dy: number): void {
    this.turn(dx, dy, CAMERA.radiansPerTouchPixel);
  }

  /** A jump stays queued until a simulation step has really used it. */
  clearJump(): void {
    this.jumpQueued = false;
  }

  /** True once for each press of E or its button. */
  takeInteract(): boolean {
    const pressed = this.interactQueued;
    this.interactQueued = false;
    return pressed;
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

  private hint(mouseHint: MouseHint): void {
    this.dragged = 0;
    if (useGameStore.getState().mouseHint !== mouseHint) useGameStore.setState({ mouseHint });
  }

  /** `advice` is what to tell the player if the browser refuses. */
  private captureMouse(advice: 'click' | 'drag'): void {
    // Browsers also send mouse events for a tap.
    if (this.mouseCaptured || !this.canvas || useGameStore.getState().touch) return;
    // Browsers refuse for about a second after Esc. Dragging works until the next click captures it.
    const request = this.canvas.requestPointerLock() as Promise<void> | undefined;
    request?.catch(() => isPlaying() && !this.mouseCaptured && this.hint(advice));
  }

  private reset(): void {
    this.held.clear();
    this.stick = NO_PUSH;
    this.jumpTouched = false;
    this.jumpQueued = this.interactQueued = false;
    this.yaw = this.pitch = 0;
  }

  private readonly onKeyDown = (event: KeyboardEvent) => {
    if (!isPlaying()) return;
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (event.code === 'Escape') return this.pause();
    const page = PAGE_KEYS[event.code];
    if (page) return useGameStore.getState().setPhase(page);
    if (event.code === 'KeyE' && !event.repeat) this.interactQueued = true;
    if (event.code === 'Space' && !event.repeat) this.jumpQueued = true;
    this.held.add(event.code);
  };

  private readonly onMouseMove = (event: MouseEvent) => {
    if (!isPlaying() || !(this.mouseCaptured || event.buttons)) return;
    this.turn(event.movementX, event.movementY, CAMERA.radiansPerPixel);
  };

  private turn(dx: number, dy: number, radiansPerPixel: number): void {
    const { sensitivity, invertY } = useSettingsStore.getState();
    this.yaw -= dx * radiansPerPixel * sensitivity;
    this.pitch += dy * radiansPerPixel * sensitivity * (invertY ? -1 : 1);
    if (this.mouseCaptured) return;
    this.dragged += (Math.abs(dx) + Math.abs(dy)) * radiansPerPixel;
    const { mouseHint } = useGameStore.getState();
    if (this.dragged < UNDERSTOOD || !mouseHint) return;
    if (mouseHint === 'swipe') this.swiped = true;
    this.hint(null);
  }
}

export const input = new Input();
