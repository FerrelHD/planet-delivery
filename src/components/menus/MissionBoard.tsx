import { useEffect, useRef } from 'react';
import { MISSION_LIST, MISSIONS, type MissionDefinition } from '../../data/missions';
import { NPCS } from '../../data/npcs';
import type { GameManager } from '../../game/GameManager';
import { missionStatus, type MissionStatus } from '../../game/missions/MissionManager';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore } from '../../store/missionStore';
import { coinsForStars, usePlayerStore } from '../../store/playerStore';
import { PixelIcon } from '../ui/PixelIcon';
import card from './Card.module.css';
import { Clipboard, closeClipboard } from './Clipboard';
import styles from './MissionBoard.module.css';

const LABEL: Record<MissionStatus, string> = {
  locked: 'Locked',
  available: 'Available',
  accepted: 'Accepted',
  inProgress: 'In progress',
  completed: 'Delivered',
};

export function MissionBoard({ game }: { game: GameManager }) {
  const phase = useGameStore((state) => state.phase);
  return phase === 'missions' ? <Board game={game} /> : null;
}

function Board({ game }: { game: GameManager }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  return (
    <Clipboard title={`Deliveries on ${game.world.name}`}>
      <ul className={styles.receipts}>
        {MISSION_LIST.filter((mission) => mission.planet === game.world.id).map((mission) => (
          <Receipt key={mission.id} mission={mission} onCancel={() => game.missions.cancel()} />
        ))}
      </ul>
      <button ref={button} type="button" className={card.primary} onClick={closeClipboard}>
        Back to work
      </button>
    </Clipboard>
  );
}

/** The job on the left, and what it pays on the stub that gets torn off. */
function Receipt({ mission, onCancel }: { mission: MissionDefinition; onCancel: () => void }) {
  const active = useMissionStore((state) => state.active);
  const stars = usePlayerStore((state) => state.stars);
  const status = missionStatus(mission.id, active, stars);
  const best = stars[mission.id];
  const { coins, xp } = mission.reward;
  if (status === 'locked') {
    const needed = mission.requires.filter((id) => !stars[id]).map((id) => MISSIONS[id].title);
    return (
      <li className={`${styles.receipt} ${styles.locked}`}>
        <div className={styles.job}>
          <h2>{mission.title}</h2>
          <p>Finish {needed.join(' and ')} first.</p>
        </div>
        <div className={styles.stub}><span className={styles.state}><PixelIcon name="lock" />{LABEL.locked}</span></div>
      </li>
    );
  }
  return (
    <li className={styles.receipt}>
      <div className={styles.job}>
        <h2>{mission.title}</h2>
        <p className={styles.kind}>{mission.type}, from {NPCS[mission.giver].name}{!mission.main && '. Optional'}</p>
        <p>{mission.description}</p>
        {active?.id === mission.id && <button type="button" onClick={onCancel}>Cancel this delivery</button>}
      </div>
      <div className={styles.stub}>
        <strong className={status === 'available' ? styles.state : `${styles.state} ${styles.stamp}`}>{LABEL[status]}</strong>
        {best && (
          <span className={styles.stars} role="img" aria-label={`Best result: ${best} of 3 stars`}>
            {[1, 2, 3].map((n) => <span key={n} className={n > best ? card.missed : undefined}><PixelIcon name="star" /></span>)}
          </span>
        )}
        <span className={styles.pay}><PixelIcon name="coin" /> {coins} to {coinsForStars(coins, 3)}<span className={styles.hidden}> coins</span></span>
        <span className={styles.pay}>{xp} XP</span>
      </div>
    </li>
  );
}
