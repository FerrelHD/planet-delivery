import { useEffect, useState } from 'react';
import { MISSIONS } from '../../data/missions';
import { nextPrice, UPGRADES } from '../../data/upgrades';
import { events } from '../../game/events';
import { input } from '../../game/input/Input';
import { PARCEL } from '../../game/missions/Parcel';
import { nextGoal } from '../../game/progression/PlanetUnlocks';
import { levelFor, MAX_LEVEL } from '../../game/progression/XPSystem';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore, type ActiveMission } from '../../store/missionStore';
import { usePlayerStore } from '../../store/playerStore';
import { TouchButton } from '../touch/TouchButton';
import { TouchControls } from '../touch/TouchControls';
import styles from './Hud.module.css';
import { Arrival } from './Arrival';
import { Toast } from './Toast';

export function Hud() {
  const phase = useGameStore((state) => state.phase);
  if (phase !== 'playing') return null;
  return (
    <div className={styles.hud}>
      {/* First, so everything else that can be pressed lies on top of it. */}
      <TouchControls />
      <Objective />
      <div className={styles.corner}>
        <Wallet />
        <MenuButton />
      </div>
      <Prompt />
      <Toast />
      <Arrival />
      <MouseHint />
    </div>
  );
}

function Prompt() {
  const prompt = useGameStore((state) => state.prompt);
  const touch = useGameStore((state) => state.touch);
  if (!prompt) return null;
  if (touch) return <TouchButton className={styles.act} onPress={() => input.pressInteract()}>{prompt}</TouchButton>;
  return (
    <p className={styles.prompt} role="status">
      <kbd>E</kbd> {prompt}
    </p>
  );
}

/** Touch screens have no Esc key. The pause menu leads to everything else. */
function MenuButton() {
  const touch = useGameStore((state) => state.touch);
  return touch && <TouchButton className={styles.menu} onPress={() => useGameStore.getState().setPhase('paused')}>Menu</TouchButton>;
}

const LOOK_HINTS = {
  click: 'Click to continue looking around',
  drag: 'Hold a mouse button and drag to look around',
  swipe: 'Swipe here to look around',
};

function MouseHint() {
  const hint = useGameStore((state) => state.mouseHint);
  if (!hint) return null;
  return (
    <p className={styles.mouse} role="status">
      {LOOK_HINTS[hint]}
    </p>
  );
}

function Wallet() {
  const coins = usePlayerStore((state) => state.coins);
  const totalXp = usePlayerStore((state) => state.totalXp);
  const { level, intoLevel, levelSize } = levelFor(totalXp);
  const progress = level === MAX_LEVEL ? 1 : intoLevel / levelSize;
  const touch = useGameStore((state) => state.touch);
  const canUpgrade = usePlayerStore((state) => UPGRADES.some(({ id }) => (nextPrice(state.upgrades[id]) ?? Infinity) <= state.coins));
  return (
    <section className={styles.wallet} aria-label="Courier">
      <p>
        <span className={styles.coin} aria-hidden="true" />
        {/* A new key replays the little hop whenever the number changes. */}
        <strong key={coins} className={styles.count}>{coins}</strong> <span className={styles.unit}>coins</span>
      </p>
      <p>
        Level <strong>{level}</strong>
      </p>
      <div className={styles.bar} role="progressbar" aria-label="Progress to next level" aria-valuenow={Math.round(progress * 100)}>
        <span style={{ width: `${progress * 100}%` }} />
      </div>
      {canUpgrade && touch && (
        <TouchButton className={styles.upgrade} onPress={() => useGameStore.getState().setPhase('shop')}>Upgrade</TouchButton>
      )}
      {canUpgrade && !touch && (
        <p className={styles.hint}>
          <kbd>U</kbd> Upgrade
        </p>
      )}
    </section>
  );
}

function Objective() {
  const active = useMissionStore((state) => state.active);
  const distance = useMissionStore((state) => state.distance);
  const progress = usePlayerStore();
  const planet = useGameStore((state) => state.planet);
  if (!active) {
    const goal = nextGoal(planet, progress);
    return (
      <section className={styles.objective} aria-label="Objective">
        <h2>{goal?.title ?? 'All delivered'}</h2>
        <p>{goal?.text ?? 'Nothing left to carry here. Look around, or take the rocket.'}</p>
        {goal && distance !== null && <p className={styles.distance}>{distance} m away</p>}
      </section>
    );
  }

  const mission = MISSIONS[active.id];
  const step = mission.steps[active.step];
  const [done, total] =
    step.kind === 'collect' ? [active.carried, step.count]
    : step.kind === 'deliver' ? [step.stops.length - active.stopsLeft.length, step.stops.length]
    : step.kind === 'align' ? [active.solved, step.dials.length]
    : step.kind === 'light' ? [active.solved, step.order.length]
    : [0, 0];
  return (
    <section className={styles.objective} aria-label="Objective">
      <h2>{mission.title}</h2>
      <p>
        {step.objective}
        {total > 1 && <strong> ({done} of {total})</strong>}
      </p>
      {distance !== null && <p className={styles.distance}>{distance} m away</p>}
      {(active.status === 'inProgress' || active.seconds > 0) && <ParcelState active={active} />}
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
  if (mission.limit) {
    const left = Math.max(0, mission.limit.seconds - active.seconds);
    return (
      <p className={left <= 15 ? styles.hurry : undefined}>
        Time left {clock(left)} <span className={styles.unit}>(star under {clock(mission.parSeconds)})</span>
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
