import type { PlanetInfo } from '../../data/planets';

/** A small drawing of a planet, outlined in the color of the text. Locked ones are only an outline. */
export function PlanetIcon({ planet, locked = false, size = 64 }: { planet: PlanetInfo; locked?: boolean; size?: number }) {
  const [main, band] = planet.colors;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {locked ? (
        <circle cx="32" cy="32" r="25" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="7 6" />
      ) : (
        <>
          <circle cx="32" cy="32" r="25" fill={main} />
          <path d="M8 26 Q32 44 57 30 L56 39 Q32 53 9.5 41 Z" fill={band} />
          <circle cx="32" cy="32" r="25" fill="none" stroke="currentColor" strokeWidth="3" />
        </>
      )}
    </svg>
  );
}
