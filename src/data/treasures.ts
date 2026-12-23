import type { PlanetId } from './ids';
import { PLANETS } from './planets';

export type TreasureKind = 'coin' | 'letter' | 'stamp' | 'token';
export type TreasureId = `${PlanetId}-${TreasureKind}-${number}`;

/** How many of each lie on every planet, and what finding one pays. */
export const TREASURES: Record<TreasureKind, { name: string; plural: string; perPlanet: number; coins: number; xp: number }> = {
  coin: { name: 'Space Coin', plural: 'Space Coins', perPlanet: 20, coins: 5, xp: 0 },
  letter: { name: 'Lost Letter', plural: 'Lost Letters', perPlanet: 3, coins: 0, xp: 20 },
  stamp: { name: 'Cosmic Stamp', plural: 'Cosmic Stamps', perPlanet: 2, coins: 0, xp: 20 },
  token: { name: 'Delivery Token', plural: 'Delivery Tokens', perPlanet: 1, coins: 60, xp: 20 },
};

export const TREASURE_KINDS = Object.keys(TREASURES) as TreasureKind[];

export const treasureId = (planet: PlanetId, kind: TreasureKind, number: number): TreasureId => `${planet}-${kind}-${number}`;

export function kindOf(id: TreasureId): TreasureKind {
  return id.split('-')[1] as TreasureKind;
}

/** Every treasure of a kind on one planet, found or not. */
export const treasuresOn = (planet: PlanetId, kind: TreasureKind): TreasureId[] =>
  Array.from({ length: TREASURES[kind].perPlanet }, (_, i) => treasureId(planet, kind, i + 1));

export const ALL_TREASURES: ReadonlySet<string> = new Set(
  PLANETS.flatMap(({ id }) => TREASURE_KINDS.flatMap((kind) => treasuresOn(id, kind))),
);

export function countFound(found: readonly TreasureId[], kind: TreasureKind, planet?: PlanetId): number {
  return found.filter((id) => kindOf(id) === kind && (!planet || id.startsWith(`${planet}-`))).length;
}

/** The lost letters. All of them were written to the same address, and none arrived. */
export const LETTERS: Record<string, { from: string; text: string }> = {
  'verdant-letter-1': { from: 'A gardener', text: 'Dear whoever sorts the mail, my seeds arrived in the right order. Alphabetical. Was that you?' },
  'verdant-letter-2': { from: 'The North Pole, population 0', text: 'Nobody lives here, but the post still comes. Thank you for not giving up on us.' },
  'verdant-letter-3': { from: 'A child, age 6', text: 'Do you have a mum? If not you can borrow mine on Sundays.' },
  'dusty-letter-1': { from: 'The depot night shift', text: 'We never met, but every crate you send is packed so neatly that we clap a little.' },
  'dusty-letter-2': { from: 'A retired racer', text: 'You sent my trophy to the wrong house. They kept it polished for nine years. Best mistake ever.' },
  'dusty-letter-3': { from: 'Definitely a person', text: 'I wrote to ask what your favourite colour is. This is my fourth letter. Mine is green.' },
  'glacia-letter-1': { from: 'A cold scientist', text: 'Observation: the mail is always warm when it gets here. Hypothesis: somebody cares.' },
  'glacia-letter-2': { from: 'Someone made of snow', text: 'Is it sunny where you are? Please describe it slowly.' },
  'glacia-letter-3': { from: 'The mountain rescue', text: 'Your parcel had soup in it. We were lost. The soup knew the way, or you did.' },
  'vortex-letter-1': { from: 'The one the right way up', text: 'Please settle an argument. Which one of us do you deliver to first?' },
  'vortex-letter-2': { from: 'A fortune teller', text: 'I looked into your past. So many letters. Not one of them for you. That cannot be right.' },
  'vortex-letter-3': { from: 'The radio tower', text: 'We heard you ask if there was anything for you. We answered. Did it get lost?' },
  'eclipse-letter-1': { from: 'The gatekeeper', text: 'I stand right outside. I could knock. I wrote this instead, and then I lost it.' },
  'eclipse-letter-2': { from: 'Someone who repeats things', text: 'Thank you. Thank you. Tank you. Thank yew.' },
  'eclipse-letter-3': { from: 'The engineers who built you', text: 'We forgot to give you an address. We are so sorry. We hope somebody writes anyway.' },
};

export const STAMPS: Record<string, string> = {
  'verdant-stamp-1': 'The Old Tree',
  'verdant-stamp-2': 'Roof With a View',
  'dusty-stamp-1': 'Finish Line',
  'dusty-stamp-2': 'Lonely Pillar',
  'glacia-stamp-1': 'Heart of the Lake',
  'glacia-stamp-2': 'Arch, From Above',
  'vortex-stamp-1': 'Top of the Top Rock',
  'vortex-stamp-2': 'Antenna Two',
  'eclipse-stamp-1': 'Crystal Garden',
  'eclipse-stamp-2': 'The Quiet Side',
};
