import type { MissionDefinition } from '../missions';

const REWARD = { coins: 170, xp: 260 };

export const ECLIPSE: Record<'E1' | 'E2' | 'E3', MissionDefinition> = {
  E1: {
    id: 'E1',
    title: 'Lights On',
    description: 'The gate opens for light, and the four crystals have gone out.',
    type: 'Puzzle',
    planet: 'eclipse',
    main: true,
    giver: 'umbra',
    requires: ['X1', 'X2'],
    offer: [
      { who: 'umbra', text: "You came! Sit. Or stand. Behind this gate is The Sorter. It has not said a word in weeks." },
      { who: 'umbra', text: "The gate opens for crystal light. There are four, in the garden. They are shy, so begin with the smallest." },
      { who: 'pip', text: "And if I get it wrong?" },
      { who: 'umbra', text: "They all go dark, and we get to talk again. So no pressure either way." },
    ],
    reminder: "Four crystals. Smallest first, then the next one up. Then bring the light to me. Me!",
    package: { name: 'Crystal light', trait: { kind: 'normal' }, count: 1 },
    steps: [
      { kind: 'light', order: ['crystal-1', 'crystal-2', 'crystal-3', 'crystal-4'], objective: 'Light the crystals from the smallest to the tallest' },
      {
        kind: 'deliver',
        objective: 'Bring the light to Umbra at the gate',
        stops: [
          {
            at: 'umbra',
            lines: [
              { who: 'umbra', text: "Oh. That is bright. I have a face! I had wondered." },
              { who: 'umbra', text: "The gate is opening. Go in, it likes visitors. I think. Nobody has ever tried." },
            ],
          },
        ],
      },
    ],
    parSeconds: 90,
    bonus: { kind: 'flawless', text: 'Light them all without a mistake' },
    reward: REWARD,
    outro: [
      { who: 'sorter', text: "...ANYTHING... FOR ME?" },
    ],
  },

  E2: {
    id: 'E2',
    title: 'Parts and Labor',
    description: 'The Sorter is missing three parts. They rolled away, which took them a hundred years.',
    type: 'Multi-stage',
    planet: 'eclipse',
    main: true,
    giver: 'sorter',
    requires: ['E1'],
    offer: [
      { who: 'sorter', text: "VISITOR DETECTED. I SORTED EVERY LETTER FOR THREE HUNDRED YEARS. THEN I STOPPED. NOBODY ASKED WHY." },
      { who: 'pip', text: "Why did you stop?" },
      { who: 'sorter', text: "MISSING PARTS: THREE. ALSO, I WAS SAD. THE PARTS ARE EASIER TO FIND. THEY ARE OUTSIDE, AND HEAVY." },
    ],
    reminder: "THREE PARTS OUTSIDE. THREE SOCKETS INSIDE. I WILL WAIT. I AM GOOD AT IT.",
    package: { name: 'Machine parts', trait: { kind: 'heavy' }, count: 3 },
    steps: [
      { kind: 'collect', count: 3, objective: "Find The Sorter's missing parts" },
      {
        kind: 'deliver',
        objective: 'Fit a part into each socket around The Sorter',
        stops: [
          { at: 'socket-1', prompt: 'Fit a part' },
          { at: 'socket-2', prompt: 'Fit a part' },
          { at: 'socket-3', prompt: 'Fit a part' },
        ],
      },
    ],
    parSeconds: 130,
    bonus: { kind: 'visit', place: 'echo', text: 'Show Echo one of the parts' },
    reward: REWARD,
    outro: [
      { who: 'sorter', text: "ALL PARTS FITTED. I COULD START AGAIN. I DO NOT SEE A REASON TO." },
      { who: 'umbra', text: "Pip? Come to the gate. I had an idea, and I have been writing to everyone you met." },
    ],
  },

  E3: {
    id: 'E3',
    title: 'One Letter',
    description: 'In three hundred years The Sorter has sorted millions of letters. This one is addressed to it.',
    type: 'Final delivery',
    planet: 'eclipse',
    main: true,
    giver: 'umbra',
    requires: ['E1', 'E2'],
    offer: [
      { who: 'umbra', text: "It never got a letter. Not one. So we wrote it one. Everybody signed." },
      { who: 'umbra', text: "Bram signed twice. Momo pressed a turnip leaf in it. Carl's signature has holes." },
      { who: 'pip', text: "Who is missing?" },
      { who: 'umbra', text: "Only Echo. Then take it to The Sorter. Walk slowly. This is the good part." },
    ],
    reminder: "The letter is on my desk. Echo still has to sign. Then to The Sorter.",
    package: { name: 'Letter', trait: { kind: 'normal' }, count: 1 },
    steps: [
      { kind: 'pickup', at: 'letter-desk', objective: "Take the letter from Umbra's desk" },
      {
        kind: 'deliver',
        objective: "Get Echo's signature",
        stops: [
          {
            at: 'echo',
            prompt: 'Ask Echo to sign',
            lines: [
              { who: 'echo', text: "Sign here? Shine, dear! There. I wrote 'thank you'. It may say 'tank ewe'." },
              { who: 'pip', text: "It is perfect." },
            ],
          },
        ],
      },
      {
        kind: 'deliver',
        objective: 'Deliver the letter to The Sorter',
        stops: [
          {
            at: 'sorter',
            lines: [
              { who: 'pip', text: "Special delivery. For you." },
              { who: 'sorter', text: "ERROR. RECIPIENT: 'THE SORTER'. THAT IS... THAT IS ME." },
              { who: 'sorter', text: "'DEAR SORTER. THANK YOU FOR EVERY LETTER. WE NEVER KNEW IT WAS YOU. COME AND VISIT.'" },
              { who: 'sorter', text: "THERE ARE FOURTEEN SIGNATURES. ONE OF THEM IS A LEAF. PLEASE WAIT. I AM SORTING SOMETHING." },
            ],
          },
        ],
      },
    ],
    parSeconds: 110,
    bonus: { kind: 'visit', place: 'crystal-4', text: 'Carry the letter past the tallest crystal' },
    reward: REWARD,
    outro: [
      { who: 'sorter', text: "NETWORK RESTARTED. ALL PLANETS ONLINE. FIRST PARCEL OUT: ONE POSTCARD, TO THE SUN." },
      { who: 'bram', text: "Bram here! The printer just said 'THANK YOU'. Then it asked how we are. How are we, Pip?" },
      { who: 'pip', text: "Busy. The mail is moving again." },
    ],
  },
};
