import type { PlanetId } from './ids';

export interface PlanetInfo {
  id: PlanetId;
  name: string;
  description: string;
  /** Main colour and band colour, for the map and for the sky of the other planets. */
  colors: [string, string];
}

/** In story order. Each one opens when the main deliveries of the one before are done. */
export const PLANETS: PlanetInfo[] = [
  { id: 'verdant', name: 'Verdant', description: 'Green hills, three mailboxes, one very old snail.', colors: ['#7ea64c', '#c9aa72'] },
  { id: 'dusty', name: 'Dusty', description: 'Loose sand and a depot that nobody remembers locking.', colors: ['#d18a4a', '#a35c33'] },
  { id: 'glacia', name: 'Glacia', description: 'Ice all the way round. Bring mittens. Brake early.', colors: ['#a9cdd4', '#eef6f4'] },
  { id: 'vortex', name: 'Vortex', description: 'Down is more of a suggestion here.', colors: ['#80618c', '#d06ba0'] },
  { id: 'eclipse', name: 'Eclipse', description: 'Dark and quiet. Something is waiting for the mail.', colors: ['#3a3260', '#62d6d2'] },
];

export const PLANET_NAMES = Object.fromEntries(PLANETS.map(({ id, name }) => [id, name])) as Record<PlanetId, string>;
