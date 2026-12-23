import { useEffect, useRef } from 'react';
import type { PlanetId } from '../../data/ids';
import { MISSIONS } from '../../data/missions';
import { PLANETS, PLANET_NAMES } from '../../data/planets';
import { isUnlocked, missingFor, missionsOn } from '../../game/progression/PlanetUnlocks';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore } from '../../store/missionStore';
import { usePlayerStore } from '../../store/playerStore';
import { countFound, TREASURE_KINDS, TREASURES } from '../../data/treasures';
import card from '../menus/Card.module.css';
import { Clipboard, closeClipboard } from '../menus/Clipboard';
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
  const fromTitle = useGameStore((state) => state.back === 'title');
  const { travel, newGame, setPhase, hasSave, started } = useGameStore.getState();
  const land = () => (hasSave || started ? setPhase('playing') : newGame());

  useEffect(() => {
    // The furthest open planet is almost always the one Pip came here for.
    const buttons = list.current?.querySelectorAll('button');
    buttons?.item(buttons.length - 1)?.focus();
  }, []);

  return (
    <Clipboard title="Where to?">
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
              {planet.id === here && !fromTitle && <strong>You are here</strong>}
              {planet.id === here && fromTitle && (
                <button type="button" className={styles.fly} onClick={land}>
                  Land on {planet.name}
                </button>
              )}
              {open && planet.id !== here && (
                <button type="button" className={styles.fly} onClick={() => travel(planet.id)}>
                  Fly to {planet.name}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" className={styles.stay} onClick={closeClipboard}>
        {fromTitle ? 'Back to the menu' : `Stay on ${PLANET_NAMES[here]}`}
      </button>
    </Clipboard>
  );
}

function Progress({ planet }: { planet: PlanetId }) {
  const stars = usePlayerStore((state) => state.stars);
  const found = usePlayerStore((state) => state.found);
  const finds = TREASURE_KINDS.reduce((sum, kind) => sum + countFound(found, kind, planet), 0);
  const hidden = TREASURE_KINDS.reduce((sum, kind) => sum + TREASURES[kind].perPlanet, 0);
  const missions = missionsOn(planet);
  const earned = missions.reduce((sum, { id }) => sum + (stars[id] ?? 0), 0);
  return (
    <p className={card.details}>
      {missions.filter(({ id }) => stars[id]).length} of {missions.length} deliveries done, {earned} of {missions.length * 3} stars, {finds} of {hidden} finds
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
