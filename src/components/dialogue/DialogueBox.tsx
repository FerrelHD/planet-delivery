import { useCallback, useEffect, useRef, useState } from 'react';
import type { Line } from '../../data/ids';
import { NPCS } from '../../data/npcs';
import { events } from '../../game/events';
import { PLANETS } from '../../data/planets';
import { useDialogueStore } from '../../store/dialogueStore';
import { useGameStore } from '../../store/gameStore';
import { usePortraitStore } from '../../store/portraitStore';
import styles from './DialogueBox.module.css';

const LETTERS_PER_SECOND = 55;
/** Letters between two sounds of the voice. */
const BLIP_EVERY = 4;

export function DialogueBox() {
  const conversation = useDialogueStore((state) => state.conversation);
  const index = useDialogueStore((state) => state.index);
  if (!conversation) return null;
  const line = conversation.lines[index];
  const last = index === conversation.lines.length - 1;
  return (
    <SpokenLine
      key={index}
      who={line.who}
      speaker={line.who === 'pip' ? 'Pip' : NPCS[line.who].name}
      text={line.text}
      offer={last && conversation.onAccept !== undefined}
    />
  );
}

function SpokenLine({ who, speaker, text, offer }: { who: Line['who']; speaker: string; text: string; offer: boolean }) {
  const { advance, decline } = useDialogueStore.getState();
  const [shown, setShown] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? text.length : 0,
  );
  const complete = shown >= text.length;
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => primary.current?.focus(), []);
  useEffect(() => {
    if (complete) return;
    const timer = setInterval(() => setShown((n) => n + 1), 1000 / LETTERS_PER_SECOND);
    return () => clearInterval(timer);
  }, [complete]);
  useEffect(() => {
    if (!complete && shown % BLIP_EVERY === 1 && text[shown] !== ' ') events.emit('dialogue:letter', { who });
  }, [complete, shown, text, who]);

  // The first press finishes the sentence, the next one moves on.
  const proceed = useCallback(() => (complete ? advance() : setShown(text.length)), [advance, complete, text]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.code === 'KeyE') proceed();
      if (event.code === 'Escape' && offer) decline();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [decline, offer, proceed]);

  return (
    <section className={who === 'pip' ? `${styles.box} ${styles.pip}` : styles.box} aria-label={`${speaker} is talking`}>
      <Portrait who={who} />
      <h2 className={styles.speaker}>{speaker}</h2>
      {/* The full text sits underneath, so the box never changes size and screen readers get it at once. */}
      <p className={styles.text}>
        <span aria-hidden="true">
          {text.slice(0, shown)}
          <span className={styles.unsaid}>{text.slice(shown)}</span>
        </span>
        <span className={styles.hidden} role="status">{text}</span>
      </p>
      <div className={styles.actions}>
        {offer && (
          <button type="button" onClick={decline}>
            Not now
          </button>
        )}
        <button ref={primary} type="button" className={styles.primary} onClick={proceed}>
          <kbd>E</kbd> {offer ? 'Accept delivery' : 'Continue'}
        </button>
      </div>
    </section>
  );
}

/** Everyone here is on a postage stamp, in the color of the planet they live on. Pip belongs to all of them. */
function Portrait({ who }: { who: Line['who'] }) {
  const picture = usePortraitStore((state) => state[who]);
  const planet = useGameStore((state) => state.planet);
  const [main, band] = PLANETS.find(({ id }) => id === planet)!.colors;
  // Everyone on Eclipse is as dark as the planet, so there the bright color goes behind them.
  const color = who === 'pip' ? undefined : planet === 'eclipse' ? band : main;
  return (
    <div className={styles.stamp} aria-hidden="true">
      <div style={{ backgroundColor: color }}>{picture && <img src={picture} alt="" />}</div>
    </div>
  );
}
