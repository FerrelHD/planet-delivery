import { useEffect, useRef, useState } from 'react';
import { MAX_UPGRADE, nextPrice, UPGRADES, type UpgradeDefinition, type UpgradeId } from '../../data/upgrades';
import { events } from '../../game/events';
import { useGameStore } from '../../store/gameStore';
import { usePlayerStore } from '../../store/playerStore';
import card from './Card.module.css';
import { Clipboard, closeClipboard } from './Clipboard';
import styles from './Shop.module.css';

export function Shop() {
  const phase = useGameStore((state) => state.phase);
  return phase === 'shop' ? <ShopPage /> : null;
}

function ShopPage() {
  const coins = usePlayerStore((state) => state.coins);
  const list = useRef<HTMLUListElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [news, setNews] = useState('');

  useEffect(() => (list.current?.querySelector('button') ?? close.current)?.focus(), []);

  const buy = ({ id, name }: UpgradeDefinition) => {
    if (!usePlayerStore.getState().buyUpgrade(id)) return;
    const level = usePlayerStore.getState().upgrades[id];
    events.emit('upgrade:bought', { id, level });
    setNews(`${name} is now level ${level}.`);
  };

  return (
    <Clipboard title="Upgrades">
      <p>
        You have <strong>{coins} coins</strong>. <span role="status">{news}</span>
      </p>
      <ul ref={list} className={card.missions}>
        {UPGRADES.map((upgrade) => (
          <Offer key={upgrade.id} upgrade={upgrade} onBuy={() => buy(upgrade)} />
        ))}
      </ul>
      <button ref={close} type="button" className={styles.close} onClick={closeClipboard}>
        Back to work
      </button>
    </Clipboard>
  );
}

function Offer({ upgrade, onBuy }: { upgrade: UpgradeDefinition; onBuy: () => void }) {
  const coins = usePlayerStore((state) => state.coins);
  const level = usePlayerStore((state) => state.upgrades[upgrade.id]);
  const price = nextPrice(level);
  return (
    <li className={styles.offer}>
      <UpgradeIcon id={upgrade.id} />
      <div>
        <div className={styles.name}>
          <h2>{upgrade.name}</h2>
          <span className={styles.pips} role="img" aria-label={`Level ${level} of ${MAX_UPGRADE}`}>
            {Array.from({ length: MAX_UPGRADE }, (_, i) => (
              <span key={i} className={i < level ? styles.filled : undefined} />
            ))}
          </span>
        </div>
        <p>{upgrade.description}</p>
        <p className={card.details}>
          Now: {upgrade.effect(upgrade.values[level])}.
          {price !== null && <strong> Next: {upgrade.effect(upgrade.values[level + 1])}.</strong>}
        </p>
      </div>
      {price === null ? (
        <strong>Fully upgraded</strong>
      ) : price > coins ? (
        <p className={styles.price}>
          <strong>{price} coins</strong>
          <br />
          {price - coins} more needed
        </p>
      ) : (
        <button type="button" className={styles.buy} onClick={onBuy} aria-label={`Buy ${upgrade.name} level ${level + 1} for ${price} coins`}>
          Buy for {price}
        </button>
      )}
    </li>
  );
}

const ICONS: Record<UpgradeId, React.ReactNode> = {
  boots: (
    <>
      <path d="M17 6 H31 V24 L44 30 V38 H17 Z" fill="var(--cream-dark)" />
      <path d="M17 38 H44 V43 H17 Z M17 12 H31 V17 H17 Z" fill="var(--orange)" />
      <path d="M20 43 L24 54 L28 43 M33 43 L37 54 L41 43" fill="var(--orange-light)" />
    </>
  ),
  magnet: (
    <>
      <path d="M10 10 V30 A19 19 0 0 0 48 30 V10 H36 V30 A7 7 0 0 1 22 30 V10 Z" fill="var(--orange)" />
      <path d="M10 10 H22 V19 H10 Z M36 10 H48 V19 H36 Z" fill="var(--cream-dark)" />
    </>
  ),
  stabilizer: (
    <>
      <circle cx="29" cy="29" r="21" fill="var(--cream-dark)" />
      <ellipse cx="29" cy="29" rx="21" ry="8" fill="none" />
      <path d="M29 4 V54" />
      <circle cx="29" cy="29" r="7" fill="var(--orange)" />
    </>
  ),
  speed: (
    <>
      <path d="M7 42 A22 22 0 1 1 51 42 Z" fill="var(--cream-dark)" />
      <path d="M36 21 A22 22 0 0 1 51 42 H38 A10 10 0 0 0 33 32 Z" fill="var(--orange)" />
      <path d="M29 41 L42 25" strokeWidth="4" />
    </>
  ),
};

function UpgradeIcon({ id }: { id: UpgradeId }) {
  return (
    <svg width="58" height="58" viewBox="0 0 58 58" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" fill="none" aria-hidden="true">
      {ICONS[id]}
    </svg>
  );
}
