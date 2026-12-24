import { useEffect, useRef, useState } from 'react';
import { MISSION_LIST } from '../../data/missions';
import { PLANETS, PLANET_NAMES } from '../../data/planets';
import { countFound, kindOf, LETTERS, STAMPS, TREASURE_KINDS, TREASURES, treasuresOn } from '../../data/treasures';
import { isUnlocked } from '../../game/progression/PlanetUnlocks';
import { courierTitle, levelFor, MAX_LEVEL } from '../../game/progression/XPSystem';
import { useGameStore } from '../../store/gameStore';
import { usePlayerStore } from '../../store/playerStore';
import { PlanetIcon } from '../travel/PlanetIcon';
import { PixelIcon } from '../ui/PixelIcon';
import card from './Card.module.css';
import { Clipboard, closeClipboard } from './Clipboard';
import styles from './Journal.module.css';

export function Journal() {
  const phase = useGameStore((state) => state.phase);
  return phase === 'journal' ? <JournalPage /> : null;
}

function JournalPage() {
  const button = useRef<HTMLButtonElement>(null);
  // The button is at the end of a long page, so focusing it must not scroll there.
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  return (
    <Clipboard title="Journal" size={styles.book}>
      <div className={styles.pages}>
        <div>
          <Courier />
          <Collection />
        </div>
        <div>
          <Letters />
          <Stamps />
        </div>
      </div>
      <button ref={button} type="button" className={card.primary} onClick={closeClipboard}>
        Back to work
      </button>
    </Clipboard>
  );
}

function Courier() {
  const { coins, totalXp, stars } = usePlayerStore();
  const { level, intoLevel, levelSize } = levelFor(totalXp);
  const earned = Object.values(stars);
  return (
    <section>
      <p>
        <strong>Level {level}, {courierTitle(level)}.</strong>{' '}
        {level < MAX_LEVEL ? `${levelSize - intoLevel} XP to level ${level + 1}.` : 'There is no higher level. The hat is on its way.'}
      </p>
      <dl className={styles.totals}>
        <div><dt>Coins</dt><dd>{coins}</dd></div>
        <div><dt>Deliveries</dt><dd>{earned.length} of {MISSION_LIST.length}</dd></div>
        <div><dt>Stars</dt><dd>{earned.reduce((sum, count) => sum + count, 0)} of {MISSION_LIST.length * 3}</dd></div>
        <div><dt>Total XP</dt><dd>{totalXp}</dd></div>
      </dl>
    </section>
  );
}

function Collection() {
  const { found, stars } = usePlayerStore();
  return (
    <section className={styles.part}>
      <h2>Found so far</h2>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Planet</th>
            {TREASURE_KINDS.map((kind) => <th key={kind} scope="col">{TREASURES[kind].plural.split(' ')[1]}</th>)}
          </tr>
        </thead>
        <tbody>
          {PLANETS.map((planet) => {
            const open = isUnlocked(planet.id, stars);
            return (
              <tr key={planet.id}>
                <th scope="row">
                  <span className={styles.planet}><PlanetIcon planet={planet} locked={!open} size={28} />{planet.name}</span>
                </th>
                {open ? (
                  TREASURE_KINDS.map((kind) => {
                    const [have, all] = [countFound(found, kind, planet.id), TREASURES[kind].perPlanet];
                    return <td key={kind} className={have === all ? styles.full : undefined}>{have} of {all}</td>;
                  })
                ) : (
                  <td colSpan={TREASURE_KINDS.length}>Locked</td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

/** One envelope for each letter. Found ones open, the others are only an outline. */
function Letters() {
  const found = usePlayerStore((state) => state.found);
  const [open, setOpen] = useState(() => found.filter((id) => kindOf(id) === 'letter').at(-1));
  const ids = PLANETS.flatMap(({ id }) => treasuresOn(id, 'letter'));
  return (
    <section>
      <h2>Lost Letters, {countFound(found, 'letter')} of {ids.length}</h2>
      <ul className={styles.envelopes}>
        {ids.map((id, i) => (
          <li key={id}>
            {found.includes(id) ? (
              <button type="button" aria-pressed={id === open} aria-label={`Letter ${i + 1}, from ${LETTERS[id].from}`} onClick={() => setOpen(id)}>
                <PixelIcon name="letter" />
              </button>
            ) : (
              <span className={styles.gap} role="img" aria-label={`Letter ${i + 1}, missing`} />
            )}
          </li>
        ))}
      </ul>
      <div className={styles.letter} aria-live="polite">
        {open ? (
          <>
            <p>{LETTERS[open].text}</p>
            <p className={styles.from}>{LETTERS[open].from}. Found on {PLANET_NAMES[open.split('-')[0] as keyof typeof PLANET_NAMES]}.</p>
          </>
        ) : (
          <p>None yet. Letters get lost behind things. Look there.</p>
        )}
      </div>
    </section>
  );
}

function Stamps() {
  const found = usePlayerStore((state) => state.found);
  return (
    <section className={styles.part}>
      <h2>Cosmic Stamps, {countFound(found, 'stamp')} of {Object.keys(STAMPS).length}</h2>
      <ul className={styles.album}>
        {PLANETS.flatMap((planet) =>
          treasuresOn(planet.id, 'stamp').map((id) => {
            const have = found.includes(id);
            return (
              <li key={id} className={have ? styles.stamp : styles.gap}>
                {have && <PlanetIcon planet={planet} size={44} />}
                <span>{have ? STAMPS[id] : `Missing, ${planet.name}`}</span>
              </li>
            );
          }),
        )}
      </ul>
    </section>
  );
}
