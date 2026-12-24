import { useRef, type PointerEvent } from 'react';
import { input } from '../../game/input/Input';
import { followThumb, readStick, STICK_RADIUS } from '../../game/input/touch';
import { useGameStore } from '../../store/gameStore';
import styles from './TouchControls.module.css';

/** A stick for the left thumb, a jump button for the right one, and the rest of the screen turns the camera. */
export function TouchControls() {
  const touch = useGameStore((state) => state.touch);
  if (!touch) return null;
  return (
    <div className={styles.controls} onContextMenu={(event) => event.preventDefault()}>
      <LookArea />
      <StickArea />
      <JumpButton />
    </div>
  );
}

/** Follows the first finger that lands on an element and ignores the others until it is lifted. */
function useFinger(down: (event: PointerEvent<HTMLElement>) => void, move: (event: PointerEvent<HTMLElement>) => void, up: () => void) {
  const finger = useRef<number | null>(null);
  const release = (event: PointerEvent) => {
    if (event.pointerId !== finger.current) return;
    finger.current = null;
    up();
  };
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      // The first finger on an empty screen is the primary one. A finger still remembered then was lifted without
      // the browser saying so, and must not block the controls.
      const held = finger.current !== null && !event.isPrimary && event.currentTarget.hasPointerCapture(finger.current);
      if (held) return;
      finger.current = event.pointerId;
      event.currentTarget.setPointerCapture(event.pointerId);
      down(event);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => event.pointerId === finger.current && move(event),
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
  };
}

function LookArea() {
  const last = useRef({ x: 0, y: 0 });
  const remember = ({ clientX: x, clientY: y }: PointerEvent) => (last.current = { x, y });
  const finger = useFinger(
    remember,
    (event) => {
      const { x, y } = last.current;
      input.swipe(event.clientX - x, event.clientY - y);
      remember(event);
    },
    () => undefined,
  );
  return <div className={styles.look} {...finger} />;
}

/** The stick jumps to wherever the thumb lands, so nobody has to look for it. */
function StickArea() {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const centre = useRef({ x: 0, y: 0 });
  const sprinting = useRef(false);

  const push = (dx: number, dy: number) => {
    const stick = readStick(dx, dy, sprinting.current);
    sprinting.current = stick.sprint;
    input.setStick(stick);
    knob.current!.style.transform = `translate(${dx}px, ${dy}px)`;
    base.current!.toggleAttribute('data-sprint', stick.sprint);
  };
  const place = (area: HTMLElement, { x, y }: { x: number; y: number }) => {
    const { left, top } = area.getBoundingClientRect();
    const rest = base.current!;
    rest.style.translate = `${x - left - rest.offsetLeft - rest.offsetWidth / 2}px ${y - top - rest.offsetTop - rest.offsetHeight / 2}px`;
    centre.current = { x, y };
  };
  const finger = useFinger(
    ({ clientX: x, clientY: y, currentTarget }) => {
      place(currentTarget, { x, y });
      push(0, 0);
    },
    ({ clientX: x, clientY: y, currentTarget }) => {
      const next = followThumb(centre.current, { x, y });
      if (next !== centre.current) place(currentTarget, next);
      push(x - next.x, y - next.y);
    },
    () => {
      push(0, 0);
      base.current!.style.translate = '';
    },
  );
  return (
    <div className={styles.stickArea} {...finger}>
      <div ref={base} className={styles.base} style={{ width: STICK_RADIUS * 2, height: STICK_RADIUS * 2 }}>
        <div ref={knob} className={styles.knob} />
      </div>
    </div>
  );
}

function JumpButton() {
  const button = useRef<HTMLButtonElement>(null);
  const press = (down: boolean) => {
    input.setJump(down);
    button.current?.toggleAttribute('data-down', down);
  };
  const finger = useFinger(() => press(true), () => undefined, () => press(false));
  return (
    <button ref={button} type="button" className={styles.jump} {...finger}>
      Jump
    </button>
  );
}
