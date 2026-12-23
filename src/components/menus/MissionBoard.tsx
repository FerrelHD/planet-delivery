import { useEffect, useRef } from 'react';
import { MISSION_LIST, MISSIONS } from '../../data/missions';
import { NPCS } from '../../data/npcs';
import type { GameManager } from '../../game/GameManager';
import { missionStatus, type MissionStatus } from '../../game/missions/MissionManager';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore } from '../../store/missionStore';
import { coinsForStars, usePlayerStore } from '../../store/playerStore';
import styles from './Card.module.css';

const LABEL: Record<MissionStatus, string> = {
  locked: 'Locked',
  available: 'Available',
  accepted: 'Accepted',
  inProgress: 'In progress',
  completed: 'Completed',
};

export function MissionBoard({ game }: { game: GameManager }) {
  const phase = useGameStore((state) => state.phase);
  return phase === 'missions' ? <Board game={game} /> : null;
}

function Board({ game }: { game: GameManager }) {
  const active = useMissionStore((state) => state.active);
  const stars = usePlayerStore((state) => state.stars);
  const close = () => useGameStore.getState().setPhase('playing');
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    button.current?.focus();
    const onKey = (event: KeyboardEvent) => event.code === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const missions = MISSION_LIST.filter((mission) => mission.planet === game.world.id);
  return (
    <div className={styles.screen}>
      <section className={`${styles.card} ${styles.wide}`} aria-labelledby="board-title">
        <h1 id="board-title">Deliveries on {game.world.name}</h1>
        <ul className={styles.missions}>
          {missions.map((mission) => {
            const status = missionStatus(mission.id, active, stars);
            const needed = mission.requires.filter((id) => !stars[id]).map((id) => MISSIONS[id].title);
            return (
              <li key={mission.id}>
                <div className={styles.row}>
                  <h2>{mission.title}</h2>
                  <strong>{LABEL[status]}</strong>
                </div>
                {status === 'locked' ? (
                  <p>Finish {needed.join(' and ')} first.</p>
                ) : (
                  <>
                    <p>{mission.description}</p>
                    <p className={styles.details}>
                      {mission.type}, from {NPCS[mission.giver].name}. Pays {mission.reward.coins} to{' '}
                      {coinsForStars(mission.reward.coins, 3)} coins and {mission.reward.xp} XP.
                      {stars[mission.id] && ` Best result: ${stars[mission.id]} of 3 stars.`}
                      {!mission.main && ' Optional.'}
                    </p>
                  </>
                )}
                {active?.id === mission.id && (
                  <button type="button" onClick={() => game.missions.cancel()}>
                    Cancel this delivery
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <button ref={button} type="button" className={styles.primary} onClick={close}>
          Back to work
        </button>
      </section>
    </div>
  );
}
