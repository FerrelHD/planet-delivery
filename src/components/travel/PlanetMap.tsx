import { useEffect, useRef } from 'react';
import type { PlanetId } from '../../data/ids';
import { MISSIONS } from '../../data/missions';
import { PLANETS, PLANET_NAMES } from '../../data/planets';
import { isUnlocked, missingFor, missionsOn } from '../../game/progression/PlanetUnlocks';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore } from '../../store/missionStore';
import { usePlayerStore } from '../../store/playerStore';
import card from '../menus/Card.module.css';
import { PlanetIcon } from './PlanetIcon';
import styles from './PlanetMap.module.css';

export function PlanetMap() {
  const phase = useGameStore((state) => state.phase);
  return phase === 'planets' ? <Map /> : null;
}

function Map() {
  const here = useGameStore((state) => state.planet);
  const active = useMissionStore((state) => state.active);
  const stars = usePlayerStore((state) => state.stars);
  const list = useRef<HTMLUListElement>(null);
  const close = () => useGameStore.getState().setPhase('playing');

  useEffect(() => {
    // The furthest open planet is almost always the one Pip came here for.
    const buttons = list.current?.querySelectorAll('button');
    buttons?.item(buttons.length - 1)?.focus();
    const onKey = (event: KeyboardEvent) => event.code === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={card.screen}>
      <section className={`${card.card} ${card.wide}`} aria-labelledby="map-title">
        <h1 id="map-title">Where to?</h1>
        {active && (
          <p className={styles.warning}>
            Flying away cancels "{MISSIONS[active.id].title}". You can accept it again later.
          </p>
        )}
        <ul ref={list} className={card.missions}>
          {PLANETS.map((planet) => {
            const open = isUnlocked(planet.id, stars);
            return (
              <li key={planet.id} className={styles.planet}>
                <PlanetIcon planet={planet} locked={!open} />
                <div>
                  <h2>{planet.name}</h2>
                  {open ? (
                    <>
                      <p>{planet.description}</p>
                      <Progress planet={planet.id} />
                    </>
                  ) : (
                    <Requirement planet={planet.id} />
                  )}
                </div>
                {planet.id === here && <strong>You are here</strong>}
                {open && planet.id !== here && (
                  <button type="button" className={styles.fly} onClick={() => useGameStore.getState().travel(planet.id)}>
                    Fly to {planet.name}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <button type="button" className={styles.stay} onClick={close}>
          Stay on {PLANET_NAMES[here]}
        </button>
      </section>
    </div>
  );
}

function Progress({ planet }: { planet: PlanetId }) {
  const stars = usePlayerStore((state) => state.stars);
  const missions = missionsOn(planet);
  const earned = missions.reduce((sum, { id }) => sum + (stars[id] ?? 0), 0);
  return (
    <p className={card.details}>
      {missions.filter(({ id }) => stars[id]).length} of {missions.length} deliveries done, {earned} of {missions.length * 3} stars
    </p>
  );
}

function Requirement({ planet }: { planet: PlanetId }) {
  const stars = usePlayerStore((state) => state.stars);
  const missing = missingFor(planet, stars);
  const before = PLANETS[PLANETS.findIndex(({ id }) => id === planet) - 1];
  if (!isUnlocked(before.id, stars)) return <p>Locked. {before.name} comes first.</p>;
  return (
    <p>
      Locked. Finish {missing.map(({ title }) => `"${title}"`).join(' and ')} on {before.name}.
    </p>
  );
}
