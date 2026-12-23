import type { MissionId, NpcId } from './ids';

export interface NpcDefinition {
  name: string;
  /** Small talk when there is no business. Lines with `after` appear once that mission is done. */
  chatter: { text: string; after?: MissionId }[];
}

export const NPCS: Record<NpcId, NpcDefinition> = {
  bram: {
    name: 'Bram',
    chatter: [
      { text: "Fastest snail in the postal service. The other one retired." },
      { text: "I sent a postcard to the next planet once. I beat it there. On foot. Foot, singular." },
      { text: "The network has been quiet for weeks. No parcels in, no parcels out. Just us and the printer." },
      { text: "That printer keeps going. Two hundred labels now, all of them blank except 'RETURN TO SORTER'. Who is Sorter?", after: 'V2' },
    ],
  },
  momo: {
    name: 'Momo',
    chatter: [
      { text: "I planted a sandwich last spring. Nothing yet. Patience is part of gardening." },
      { text: "Shh. The turnips are sleeping." },
      { text: "I finished the sandwich. We are both different now.", after: 'V1' },
    ],
  },
  tilda: {
    name: 'Tilda',
    chatter: [
      { text: "I am a beekeeper. I had one job, and it flew away." },
      { text: "Bees can smell fear. Also jam. Mostly jam." },
      { text: "Five bees! I named them all Kevin, to save time.", after: 'V3' },
    ],
  },
};
