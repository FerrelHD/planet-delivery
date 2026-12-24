import { useEffect, useRef, useState } from 'react';
import type { PlanetId } from '../../data/ids';
import { MISSIONS } from '../../data/missions';
import { PLANETS, PLANET_NAMES } from '../../data/planets';
import { isUnlocked, missingFor, missionsOn } from '../../game/progression/PlanetUnlocks';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore } from '../../store/missionStore';
import { usePlayerStore } from '../../store/playerStore';
import { countFound, TREASURE_KINDS, TREASURES } from '../../data/treasures';
import { Clipboard, closeClipboard } from '../menus/Clipboard';
import { PixelIcon, type IconName } from '../ui/PixelIcon';
import { PlanetIcon } from './PlanetIcon';
import styles from './PlanetMap.module.css';
import { Rocket } from './Rocket';

/** Where each stop of the route lies on the chart, in percent, in story order. */
const STOPS: [number, number][] = [[11, 66], [30, 33], [50, 66], [70, 33], [89, 62]];

export function PlanetMap() {
  const phase = useGameStore((state) => state.phase);
  return phase === 'planets' ? <Map /> : null;
}

function Map() {
  const here = useGameStore((state) => state.planet);
  const active = useMissionStore((state) => state.active);
  const stars = usePlayerStore((state) => state.stars);
  const fromTitle = useGameStore((state) => state.back === 'title');
  // The furthest open planet is almost always the one Pip came here for.
  const [chosen, choose] = useState(() => PLANETS.filter(({ id }) => id !== here && isUnlocked(id, stars)).at(-1)?.id ?? here);
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const goal = page.current?.querySelector<HTMLElement>('[data-go]') ?? page.current?.querySelector<HTMLElement>('[aria-pressed=true]');
    goal?.focus({ preventScroll: true });
  }, []);

  return (
    <Clipboard title="Where to?">
      {active && (
        <p className={styles.warning}>
          Flying away cancels "{MISSIONS[active.id].title}". You can accept it again later.
        </p>
      )}
      <div ref={page} className={styles.page}>
        <div className={styles.chart}>
          <Route />
          <ol>
            {PLANETS.map((planet, i) => {
              const open = isUnlocked(planet.id, stars);
              const [x, y] = STOPS[i];
              return (
                <li key={planet.id} style={{ left: `${x}%`, top: `${y}%` }}>
                  <button type="button" className={styles.stop} aria-pressed={planet.id === chosen} onClick={() => choose(planet.id)}>
                    <PlanetIcon planet={planet} locked={!open} size={80} />
                    {!open && <span className={styles.lock}><PixelIcon name="lock" /></span>}
                    <span className={styles.name}>{planet.name}</span>
                    {!open && <span className={styles.hidden}>, locked</span>}
                    {planet.id === here && <span className={styles.hidden}>, you are here</span>}
                  </button>
                  {planet.id === here && <Rocket className={styles.here} width={42} />}
                </li>
              );
            })}
          </ol>
        </div>
        <Ticket planet={chosen} here={here} fromTitle={fromTitle} />
      </div>
      <button type="button" className={styles.stay} onClick={closeClipboard}>
        {fromTitle ? 'Back to the menu' : `Stay on ${PLANET_NAMES[here]}`}
      </button>
    </Clipboard>
  );
}

/** The line between the stops. The part that is not open yet is only a trace. */
function Route() {
  const stars = usePlayerStore((state) => state.stars);
  return (
    <svg className={styles.route} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {STOPS.slice(1).map(([x, y], i) => {
        const [fromX, fromY] = STOPS[i];
        const middle = (fromX + x) / 2;
        return (
          <path
            key={x}
            d={`M${fromX} ${fromY}C${middle} ${fromY} ${middle} ${y} ${x} ${y}`}
            className={isUnlocked(PLANETS[i + 1].id, stars) ? styles.open : undefined}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}

/** Everything about the chosen planet, and the button that leads there. */
function Ticket({ planet, here, fromTitle }: { planet: PlanetId; here: PlanetId; fromTitle: boolean }) {
  const stars = usePlayerStore((state) => state.stars);
  const { travel, newGame, setPhase, hasSave, started } = useGameStore.getState();
  const land = () => (hasSave || started ? setPhase('playing') : newGame());
  const { name, description } = PLANETS.find(({ id }) => id === planet)!;
  const open = isUnlocked(planet, stars);
  return (
    <section className={styles.ticket} aria-live="polite">
      <div>
        <h2>{name}</h2>
        {open ? <p>{description}</p> : <Requirement planet={planet} />}
        {open && <Progress planet={planet} />}
      </div>
      {planet === here && !fromTitle && <strong className={styles.stamp}>You are here</strong>}
      {planet === here && fromTitle && <button type="button" data-go className={styles.fly} onClick={land}>Land on {name}</button>}
      {open && planet !== here && <button type="button" data-go className={styles.fly} onClick={() => travel(planet)}>Fly to {name}</button>}
    </section>
  );
}

function Progress({ planet }: { planet: PlanetId }) {
  const stars = usePlayerStore((state) => state.stars);
  const found = usePlayerStore((state) => state.found);
  const missions = missionsOn(planet);
  const facts: [IconName, string, number, number][] = [
    ['parcel', 'Deliveries', missions.filter(({ id }) => stars[id]).length, missions.length],
    ['star', 'Stars', missions.reduce((sum, { id }) => sum + (stars[id] ?? 0), 0), missions.length * 3],
    ['letter', 'Finds', TREASURE_KINDS.reduce((sum, kind) => sum + countFound(found, kind, planet), 0), TREASURE_KINDS.reduce((sum, kind) => sum + TREASURES[kind].perPlanet, 0)],
  ];
  return (
    <dl className={styles.facts}>
      {facts.map(([icon, label, have, all]) => (
        <div key={label}>
          <dt><PixelIcon name={icon} />{label}</dt>
          <dd>{have} of {all}</dd>
        </div>
      ))}
    </dl>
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
