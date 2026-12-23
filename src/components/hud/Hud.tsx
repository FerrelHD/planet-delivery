import { useEffect, useState } from 'react';
import { MISSIONS } from '../../data/missions';
import { events } from '../../game/events';
import { PARCEL } from '../../game/missions/Parcel';
import { levelFor } from '../../game/progression/XPSystem';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore, type ActiveMission } from '../../store/missionStore';
import { usePlayerStore } from '../../store/playerStore';
import styles from './Hud.module.css';

export function Hud() {
  const phase = useGameStore((state) => state.phase);
  if (phase !== 'playing') return null;
  return (
    <div className={styles.hud}>
      <Objective />
      <Wallet />
      <Prompt />
    </div>
  );
}

function Prompt() {
  const prompt = useGameStore((state) => state.prompt);
  if (!prompt) return null;
  return (
    <p className={styles.prompt} role="status">
      <kbd>E</kbd> {prompt}
    </p>
  );
}

function Wallet() {
  const coins = usePlayerStore((state) => state.coins);
  const totalXp = usePlayerStore((state) => state.totalXp);
  const { level, intoLevel, levelSize } = levelFor(totalXp);
  const progress = Math.min(1, intoLevel / levelSize);
  return (
    <section className={styles.wallet} aria-label="Courier">
      <p>
        <span className={styles.coin} aria-hidden="true" />
        <strong>{coins}</strong> <span className={styles.unit}>coins</span>
      </p>
      <p>
        Level <strong>{level}</strong>
      </p>
      <div className={styles.bar} role="progressbar" aria-label="Progress to next level" aria-valuenow={Math.round(progress * 100)}>
        <span style={{ width: `${progress * 100}%` }} />
      </div>
    </section>
  );
}

function Objective() {
  const active = useMissionStore((state) => state.active);
  const distance = useMissionStore((state) => state.distance);
  const stars = usePlayerStore((state) => state.stars);
  if (!active) {
    return (
      <section className={styles.objective} aria-label="Objective">
        <h2>{stars.V1 ? 'No active delivery' : 'Your first day'}</h2>
        <p>{stars.V1 ? 'Talk to someone who needs a courier.' : 'Talk to Bram, the snail at the station.'}</p>
      </section>
    );
  }

  const mission = MISSIONS[active.id];
  const step = mission.steps[active.step];
  const total = step.kind === 'collect' ? step.count : step.kind === 'deliver' ? step.stops.length : 0;
  const done = step.kind === 'collect' ? active.carried : step.kind === 'deliver' ? total - active.stopsLeft.length : 0;
  return (
    <section className={styles.objective} aria-label="Objective">
      <h2>{mission.title}</h2>
      <p>
        {step.objective}
        {total > 1 && <strong> ({done} of {total})</strong>}
      </p>
      {distance !== null && <p className={styles.distance}>{distance} m away</p>}
      {active.status === 'inProgress' && <ParcelState active={active} />}
      <p className={styles.bonus}>
        <span className={active.bonusDone ? styles.checked : styles.box} aria-hidden="true" />
        <span>
          Bonus: {mission.bonus.text}
          {active.bonusDone && <span className={styles.hidden}> (done)</span>}
        </span>
      </p>
    </section>
  );
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function ParcelState({ active }: { active: ActiveMission }) {
  const mission = MISSIONS[active.id];
  const { trait, name } = mission.package;
  const [shaken, setShaken] = useState(0);
  useEffect(() => events.on('package:damaged', () => setShaken((n) => n + 1)), []);

  if (trait.kind === 'fragile') {
    const marks = Math.round(active.condition * PARCEL.fragileMarks);
    return (
      // A new key restarts the shake animation on every hit.
      <p key={shaken} className={shaken ? styles.shake : undefined}>
        {name}: {marks === 0 ? 'mostly crumbs' : `${marks} of ${PARCEL.fragileMarks} intact`}
      </p>
    );
  }
  if (trait.kind === 'melting') return <p>{name}: {Math.round(active.condition * 100)}% solid</p>;
  return (
    <p>
      Time {clock(active.seconds)} <span className={styles.unit}>(star under {clock(mission.parSeconds)})</span>
    </p>
  );
}
