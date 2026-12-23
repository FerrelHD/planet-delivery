import type { MissionDefinition } from '../missions';

const REWARD = { coins: 80, xp: 140 };

export const DUSTY: Record<'D1' | 'D2' | 'D3', MissionDefinition> = {
  D1: {
    id: 'D1',
    title: 'Ice Cream, Allegedly',
    description: 'Nana Dune made ice cream in a desert. Bring it to Rusty before it becomes soup.',
    type: 'Timed',
    planet: 'dusty',
    main: true,
    giver: 'nana',
    requires: ['V1', 'V2'],
    offer: [
      { who: 'nana', text: "You are quick, dear, I can tell by the boots. This is ice cream. For Rusty, on the far side." },
      { who: 'pip', text: "Ice cream. Here. In this heat." },
      { who: 'nana', text: "It was ice cream when I started the sentence. Go! Dark sand is slippery, so take the road." },
    ],
    reminder: "The cooler is right behind me, dear. Every second counts, and I have used four.",
    package: { name: 'Ice cream', trait: { kind: 'melting', seconds: 90 }, count: 1 },
    steps: [
      { kind: 'pickup', at: 'nana-cooler', objective: "Take the ice cream from Nana Dune's cooler" },
      {
        kind: 'deliver',
        objective: 'Bring the ice cream to Rusty before it melts',
        stops: [
          {
            at: 'rusty',
            lines: [
              { who: 'rusty', text: "HALT. What is this cold object?" },
              { who: 'pip', text: "Ice cream. From Nana." },
              { who: 'rusty', text: "I have no mouth. I will hold it with great respect." },
            ],
          },
        ],
      },
    ],
    parSeconds: 60,
    bonus: { kind: 'visit', place: 'carl', text: 'Let Carl see the ice cream on the way' },
    reward: REWARD,
  },

  D2: {
    id: 'D2',
    title: 'The Depot Nobody Locked',
    description: 'Rusty found a key and has no idea what it opens. Somewhere out there is a door.',
    type: 'Exploration',
    planet: 'dusty',
    main: true,
    giver: 'rusty',
    requires: ['D1'],
    offer: [
      { who: 'rusty', text: "The cold object woke up a memory. I guard a depot. I have the key. I have lost the depot." },
      { who: 'pip', text: "How do you lose a depot?" },
      { who: 'rusty', text: "Slowly. It had a red door, down in a hollow, with rocks all around. The old lamp posts lead to it. No address." },
    ],
    reminder: "The key hangs on the hook. Follow the old lamp posts, down into the hollow. Red door.",
    package: { name: 'Old key', trait: { kind: 'normal' }, count: 1 },
    steps: [
      { kind: 'pickup', at: 'rusty-hook', objective: "Take the old key from Rusty's hook" },
      {
        kind: 'deliver',
        hidden: true,
        objective: 'Find the lost depot. Follow the old lamp posts to a hollow between rocks',
        stops: [
          {
            at: 'old-depot',
            prompt: 'Unlock the depot',
            lines: [
              { who: 'pip', text: "It opened. Shelves and shelves of parcels. All of them sorted. None of them sent." },
              { who: 'pip', text: "There is a note on the clock. 'Everything stopped at 4:44. All at once. On every planet.'" },
            ],
          },
        ],
      },
    ],
    parSeconds: 110,
    bonus: { kind: 'visit', place: 'nana', text: 'Ask Nana Dune about the key first' },
    reward: REWARD,
    outro: [
      { who: 'rusty', text: "RUSTY TO COURIER. I remember now! The label on every shelf says 'via SORTER'. It must be a place." },
      { who: 'rusty', text: "The last rocket out was headed for Glacia. Follow it. Wear something." },
    ],
  },

  D3: {
    id: 'D3',
    title: 'Anvil Express',
    description: 'Nana Dune needs an anvil on top of her finish tower. It keeps the flag from leaving.',
    type: 'Standard',
    planet: 'dusty',
    main: false,
    giver: 'carl',
    requires: ['D1'],
    offer: [
      { who: 'carl', text: "I have an anvil. For Nana's finish tower, right at the top. I would go, but I am rooted here. Emotionally." },
      { who: 'pip', text: "Up there? With an anvil?" },
      { who: 'carl', text: "Climb the stone steps, then ride the platforms. You jump lower with an anvil. Trust me. I have never tried." },
    ],
    reminder: "Anvil is in the crate beside me. Up the steps, over the platforms, onto the tower.",
    package: { name: 'Anvil', trait: { kind: 'heavy' }, count: 1 },
    steps: [
      { kind: 'pickup', at: 'carl-crate', objective: "Pick up the anvil from Carl's crate" },
      {
        kind: 'deliver',
        objective: 'Carry the anvil to the top of the finish tower',
        stops: [{ at: 'finish-tower', prompt: 'Put down the anvil' }],
      },
    ],
    parSeconds: 110,
    bonus: { kind: 'visit', place: 'nana', text: 'Show Nana Dune the anvil first' },
    reward: REWARD,
    outro: [{ who: 'nana', text: "The flag stopped flapping about! Now it just looks tired. Perfect, dear." }],
  },
};
