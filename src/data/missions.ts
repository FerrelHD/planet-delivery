import type { Line, MissionId, NpcId, PlaceId, PlanetId } from './ids';
import { DUSTY } from './missions/dusty';
import { ECLIPSE } from './missions/eclipse';
import { GLACIA } from './missions/glacia';
import { VORTEX } from './missions/vortex';

/** What a parcel does to the trip. */
export type Trait =
  | { kind: 'normal' }
  /** Loses one of three marks on each hard landing. */
  | { kind: 'fragile' }
  | { kind: 'heavy' }
  /** Completely melted after this many seconds. */
  | { kind: 'melting'; seconds: number }
  /** Hops by itself, with a short wriggle as warning. */
  | { kind: 'alive' };

export type MissionStep =
  | { kind: 'pickup'; at: PlaceId; objective: string }
  | { kind: 'collect'; count: number; objective: string }
  /** Several stops can be visited in any order. */
  | {
      kind: 'deliver';
      stops: { at: PlaceId; lines?: Line[]; prompt?: string }[];
      objective: string;
      /** The address is unknown: no arrow until Pip is close, or has searched for a while. */
      hidden?: boolean;
    }
  /** Turn every antenna until it faces the tower. */
  | { kind: 'align'; dials: PlaceId[]; objective: string }
  /** Light crystals in this order. A wrong one puts them all out. */
  | { kind: 'light'; order: PlaceId[]; objective: string };

export type Bonus = { text: string } & (
  | { kind: 'visit'; place: PlaceId }
  | { kind: 'firstStop'; place: PlaceId }
  | { kind: 'midairCatch' }
  /** Solve the puzzle without a single wrong move. */
  | { kind: 'flawless' }
);

export interface MissionDefinition {
  id: MissionId;
  title: string;
  description: string;
  type: 'Standard' | 'Multi-stop' | 'Collect and deliver' | 'Timed' | 'Exploration' | 'Puzzle' | 'Multi-stage' | 'Final delivery';
  planet: PlanetId;
  /** Main missions open the next planet. */
  main: boolean;
  giver: NpcId;
  requires: MissionId[];
  offer: Line[];
  /** What the giver says when asked again halfway through. */
  reminder: string;
  package: { name: string; trait: Trait; count: number };
  steps: MissionStep[];
  /** For parcels without a condition: arriving within this time earns the second star. */
  parSeconds: number;
  bonus: Bonus;
  reward: { coins: number; xp: number };
  /** Over this time the parcel goes back to where it came from. */
  limit?: { seconds: number; lines: Line[] };
  /** Said over the radio after the results screen. */
  outro?: Line[];
}

export const MISSIONS: Record<MissionId, MissionDefinition> = {
  V1: {
    id: 'V1',
    title: 'Extremely Fragile',
    description: 'Momo has waited three weeks for a mysterious box. Do not drop it, shake it, or ask.',
    type: 'Standard',
    planet: 'verdant',
    main: true,
    giver: 'bram',
    requires: [],
    offer: [
      { who: 'bram', text: "You are the new courier? Good. I was about to deliver this one myself. It would have taken until Thursday." },
      { who: 'bram', text: "It goes to Momo. It says FRAGILE eleven times, so no big jumps. Small hops are fine." },
      { who: 'pip', text: "What is in it?" },
      { who: 'bram', text: "A courier never asks. I asked. Nobody knows." },
    ],
    reminder: "The box is on the counter, right here. Then to Momo. Gently.",
    package: { name: 'Fragile box', trait: { kind: 'fragile' }, count: 1 },
    steps: [
      { kind: 'pickup', at: 'station-counter', objective: 'Pick up the fragile box at the station counter' },
      {
        kind: 'deliver',
        objective: 'Bring the box to Momo without hard landings',
        stops: [
          {
            at: 'momo',
            lines: [
              { who: 'momo', text: "Finally! My package! I have been waiting for this mysterious box for three weeks." },
              { who: 'pip', text: "It was marked fragile. I had to walk very carefully." },
              { who: 'momo', text: "It's a sandwich." },
            ],
          },
        ],
      },
    ],
    parSeconds: 90,
    bonus: { kind: 'visit', place: 'old-tree', text: 'Show the box to the old tree on the way' },
    reward: { coins: 50, xp: 100 },
    outro: [
      { who: 'bram', text: "Bram here, on the radio. Not a scratch on Momo, I hear. Come back, I have letters." },
    ],
  },

  V2: {
    id: 'V2',
    title: 'Three Doors Down',
    description: 'Three letters for three mailboxes. One of them is at the North Pole, for reasons nobody remembers.',
    type: 'Multi-stop',
    planet: 'verdant',
    main: true,
    giver: 'bram',
    requires: ['V1'],
    offer: [
      { who: 'bram', text: "Three letters, three mailboxes. Momo, Tilda, and the North Pole." },
      { who: 'pip', text: "Who lives at the North Pole?" },
      { who: 'bram', text: "Nobody. It just likes getting mail." },
    ],
    reminder: "Letters are on the counter. Any order you like. The North Pole gets impatient, though.",
    package: { name: 'Letters', trait: { kind: 'normal' }, count: 3 },
    steps: [
      { kind: 'pickup', at: 'station-counter', objective: 'Pick up the letters at the station counter' },
      {
        kind: 'deliver',
        objective: 'Post a letter in each mailbox',
        stops: [{ at: 'momo-mailbox' }, { at: 'tilda-mailbox' }, { at: 'north-mailbox' }],
      },
    ],
    parSeconds: 75,
    bonus: { kind: 'firstStop', place: 'north-mailbox', text: 'Visit the North Pole first' },
    reward: { coins: 50, xp: 100 },
    outro: [
      { who: 'bram', text: "All three? Before lunch? Hm. The label printer just woke up on its own." },
      { who: 'bram', text: "Every label says the same thing. 'RETURN TO SORTER'. We do not have a Sorter." },
      { who: 'bram', text: "Your rocket is fuelled, and it is pointing at Dusty. I would take the hint." },
    ],
  },

  V3: {
    id: 'V3',
    title: 'Some Bees Required',
    description: 'Tilda is a beekeeper with zero bees. Find the five that wandered off.',
    type: 'Collect and deliver',
    planet: 'verdant',
    main: false,
    giver: 'tilda',
    requires: ['V1'],
    offer: [
      { who: 'tilda', text: "Courier! Do you deliver bees?" },
      { who: 'pip', text: "From where?" },
      { who: 'tilda', text: "That is the problem. They are all over the planet. Five of them. Just walk into them, politely." },
      { who: 'tilda', text: "One of them likes heights. You will have to jump." },
    ],
    reminder: "Still short a few bees. Listen for the buzzing. Or follow your arrow, that also works.",
    package: { name: 'Jar of bees', trait: { kind: 'normal' }, count: 5 },
    steps: [
      { kind: 'collect', count: 5, objective: 'Catch the runaway bees' },
      {
        kind: 'deliver',
        objective: 'Take the bees home to Tilda',
        stops: [
          {
            at: 'tilda',
            lines: [
              { who: 'tilda', text: "My bees! Did they behave?" },
              { who: 'pip', text: "One of them is wearing my antenna." },
              { who: 'tilda', text: "That means he trusts you." },
            ],
          },
        ],
      },
    ],
    parSeconds: 100,
    bonus: { kind: 'midairCatch', text: 'Catch a bee in mid-air' },
    reward: { coins: 50, xp: 100 },
  },
  ...DUSTY,
  ...GLACIA,
  ...VORTEX,
  ...ECLIPSE,
};

export const MISSION_LIST = Object.values(MISSIONS);
