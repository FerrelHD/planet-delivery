import { useEffect, useState } from 'react';
import { countFound, kindOf, LETTERS, STAMPS, TREASURES, type TreasureId } from '../../data/treasures';
import { events } from '../../game/events';
import { courierTitle, levelFor } from '../../game/progression/XPSystem';
import { useGameStore } from '../../store/gameStore';
import { usePlayerStore } from '../../store/playerStore';
import styles from './Hud.module.css';

const SHOWN_MS = 5000;

interface Message {
  title: string;
  text: string;
  levelUp: string | null;
}

function describe(id: TreasureId): Message {
  const kind = kindOf(id);
  const { found, totalXp } = usePlayerStore.getState();
  const { name, coins, xp } = TREASURES[kind];
  const count = countFound(found, kind);
  const level = levelFor(totalXp).level;
  return {
    title: `${name} ${count} of ${TREASURES[kind].perPlanet * 5}`,
    text:
      kind === 'letter' ? `From: ${LETTERS[id].from}. ${useGameStore.getState().touch ? 'Read it in your journal.' : 'Press J to read it.'}`
      : kind === 'stamp' ? `"${STAMPS[id]}". It is in your journal.`
      : `Well hidden. Worth ${coins} coins.`,
    levelUp: levelFor(totalXp - xp).level < level ? `You are now a level ${level} courier: ${courierTitle(level)}.` : null,
  };
}

/** Says what was just found. Coins are too common for this and only show in the wallet. */
export function Toast() {
  const [message, setMessage] = useState<Message | null>(null);
  useEffect(() => events.on('treasure:found', ({ id }) => kindOf(id) !== 'coin' && setMessage(describe(id))), []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [message]);
  return (
    <div className={styles.toast} role="status">
      {message && (
        <div>
          <strong>{message.title}</strong>
          <p>{message.text}</p>
          {message.levelUp && <p><strong>{message.levelUp}</strong></p>}
        </div>
      )}
    </div>
  );
}
