import type { MissionDefinition } from '../missions';

const REWARD = { coins: 110, xp: 180 };

export const GLACIA: Record<'G1' | 'G2' | 'G3', MissionDefinition> = {
  G1: {
    id: 'G1',
    title: 'Handle With Mittens',
    description: 'A snow globe for a snowman. It is made of glass, and there is a frozen lake in the way.',
    type: 'Standard',
    planet: 'glacia',
    main: true,
    giver: 'brrt',
    requires: ['D1', 'D2'],
    offer: [
      { who: 'brrt', text: "A courier! Shut the door. There is no door? That explains thirty years." },
      { who: 'brrt', text: "This globe goes to Ollie, across the lake. It is glass. The lake is ice. You see my concern." },
      { who: 'pip', text: "What if I slip?" },
      { who: 'brrt', text: "Then you slide. Ice does not stop you, so steer early. And no big jumps." },
    ],
    reminder: "The globe is on my table. Ollie is across the lake. Steer early, stop earlier.",
    package: { name: 'Snow globe', trait: { kind: 'fragile' }, count: 1 },
    steps: [
      { kind: 'pickup', at: 'brrt-table', objective: "Pick up the snow globe at Professor Brrt's table" },
      {
        kind: 'deliver',
        objective: 'Bring the globe to Ollie without hard landings',
        stops: [
          {
            at: 'ollie',
            lines: [
              { who: 'ollie', text: "Is that... summer? In a ball?" },
              { who: 'pip', text: "There is a beach in it. If you shake it, it snows sand." },
              { who: 'ollie', text: "I am going to cry. Give me a moment. It takes a while to melt." },
            ],
          },
        ],
      },
    ],
    parSeconds: 90,
    bonus: { kind: 'visit', place: 'lake-centre', text: 'Cross the very middle of the lake' },
    reward: REWARD,
  },

  G2: {
    id: 'G2',
    title: 'Cold Case',
    description: 'Four bundles of letters froze where they fell. Professor Brrt would like to know why.',
    type: 'Collect and deliver',
    planet: 'glacia',
    main: true,
    giver: 'brrt',
    requires: ['G1'],
    offer: [
      { who: 'brrt', text: "You survived the lake. Good. Now, science. Four bundles of mail are frozen around the planet." },
      { who: 'brrt', text: "They fell from the sky the day the network stopped. Bring them here. One is on a pillar, one hangs from the arch." },
      { who: 'pip', text: "And the other two?" },
      { who: 'brrt', text: "Cold, probably." },
    ],
    reminder: "Four bundles. Jump if you have to. I would help, but it is cold out there. And in here.",
    package: { name: 'Frozen letters', trait: { kind: 'normal' }, count: 4 },
    steps: [
      { kind: 'collect', count: 4, objective: 'Collect the frozen bundles of letters' },
      {
        kind: 'deliver',
        objective: 'Bring the bundles to Professor Brrt',
        stops: [
          {
            at: 'brrt',
            lines: [
              { who: 'brrt', text: "Fascinating. A thousand letters, and every one is stamped by the same hand. A single 'S.'" },
              { who: 'pip', text: "S for Sorter?" },
              { who: 'brrt', text: "Or for 'silly'. But yes. Someone sorted all of this, alone, for a very long time." },
            ],
          },
        ],
      },
    ],
    parSeconds: 120,
    bonus: { kind: 'midairCatch', text: 'Grab a bundle in mid-air' },
    reward: REWARD,
    outro: [
      { who: 'brrt', text: "Courier! My radio picked something up. A voice, from Vortex, saying the same three words. I only study cold. You go." },
    ],
  },

  G3: {
    id: 'G3',
    title: 'Overnight Delivery',
    description: 'A postcard to the sun, from the highest mailbox on Glacia. The collection is very soon.',
    type: 'Timed',
    planet: 'glacia',
    main: false,
    giver: 'ollie',
    requires: ['G1'],
    offer: [
      { who: 'ollie', text: "I wrote to the sun! It has to go in the mailbox on the peak. The highest one, so it is closer." },
      { who: 'ollie', text: "Collection is in ninety seconds. If you miss it, come back, and we try again." },
      { who: 'pip', text: "Ninety seconds. Up a mountain. On ice." },
      { who: 'ollie', text: "You say it like it is a problem." },
    ],
    reminder: "The postcard is in my box. The clock starts when you take it!",
    package: { name: 'Postcard', trait: { kind: 'normal' }, count: 1 },
    steps: [
      { kind: 'pickup', at: 'ollie-box', objective: "Take the postcard from Ollie's box. The clock starts then" },
      {
        kind: 'deliver',
        objective: 'Climb to the mailbox on the peak in time',
        stops: [{ at: 'summit-mailbox', prompt: 'Post the card' }],
      },
    ],
    parSeconds: 70,
    limit: {
      seconds: 90,
      lines: [{ who: 'ollie', text: "Missed it! The card blew right back into my box. The sun can wait. Try again?" }],
    },
    bonus: { kind: 'visit', place: 'ice-arch', text: 'Run under the ice arch on the way' },
    reward: REWARD,
    outro: [{ who: 'ollie', text: "Posted! Now I wait. I am extremely good at staying in one place." }],
  },
};
