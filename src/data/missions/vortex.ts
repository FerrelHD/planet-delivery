import type { MissionDefinition } from '../missions';

const REWARD = { coins: 140, xp: 220 };

export const VORTEX: Record<'X1' | 'X2' | 'X3', MissionDefinition> = {
  X1: {
    id: 'X1',
    title: 'This Side Up',
    description: 'Three jumping beans for three addresses. One address is on the ceiling, and the beans are awake.',
    type: 'Multi-stop',
    planet: 'vortex',
    main: true,
    giver: 'zib',
    requires: ['G1', 'G2'],
    offer: [
      { who: 'zib', text: "Jumping beans! One for Zob, one for Madame Orbit, one for the far mailbox. They jump when they feel like it." },
      { who: 'pip', text: "Where does Zob live?" },
      { who: 'zib', text: "Look up. No, more up. Hanging upside down, the poor thing. Stand under that rock and jump. You will fall up." },
    ],
    reminder: "Beans are in the crate. For Zob: stand under the rock, jump, and let go of the idea of down.",
    package: { name: 'Jumping beans', trait: { kind: 'alive' }, count: 3 },
    steps: [
      { kind: 'pickup', at: 'zib-crate', objective: "Take the jumping beans from Zib's crate" },
      {
        kind: 'deliver',
        objective: 'Deliver a bean to each address',
        stops: [
          {
            at: 'zob',
            prompt: 'Give Zob a bean',
            lines: [
              { who: 'zob', text: "At last, someone the right way up! Did you see Zib, stuck to the ceiling?" },
              { who: 'pip', text: "Zib said the same about you." },
              { who: 'zob', text: "Denial. It is very sad." },
            ],
          },
          {
            at: 'orbit',
            prompt: 'Give Madame Orbit a bean',
            lines: [
              { who: 'orbit', text: "I saw this coming. I mean, I saw it just now, while it was coming." },
              { who: 'orbit', text: "The bean says someone has been calling. Come back and ask me about the antennas." },
            ],
          },
          { at: 'far-mailbox', prompt: 'Post a bean' },
        ],
      },
    ],
    parSeconds: 110,
    bonus: { kind: 'firstStop', place: 'zob', text: 'Visit Zob first' },
    reward: REWARD,
  },

  X2: {
    id: 'X2',
    title: 'Signal From Nowhere',
    description: 'Somebody is calling, and all three antennas are looking the wrong way.',
    type: 'Puzzle',
    planet: 'vortex',
    main: true,
    giver: 'orbit',
    requires: ['X1'],
    offer: [
      { who: 'orbit', text: "A voice was calling yesterday. And the day before. I can only hear the past, and badly." },
      { who: 'orbit', text: "Turn the three antennas until each one faces my tall tower. A lamp turns blue when it is right." },
      { who: 'pip', text: "And then?" },
      { who: 'orbit', text: "Then the receiver at the tower records it. Bring me the tape. You already did. Or you will. I mix them up." },
    ],
    reminder: "Three antennas, all facing the tower. Blue lamp means yes. Then the tape, from the receiver.",
    package: { name: 'Tape', trait: { kind: 'normal' }, count: 1 },
    steps: [
      { kind: 'align', dials: ['antenna-1', 'antenna-2', 'antenna-3'], objective: 'Turn each antenna until it faces the tall tower' },
      { kind: 'pickup', at: 'receiver', objective: 'Take the tape from the receiver at the tower' },
      {
        kind: 'deliver',
        objective: 'Bring the tape to Madame Orbit',
        stops: [
          {
            at: 'orbit',
            lines: [
              { who: 'orbit', text: "Listen. '...sorted... all sorted... anything for me? ...anything for me?'" },
              { who: 'pip', text: "It sounds lonely." },
              { who: 'orbit', text: "It has asked that every night for three hundred years. I checked. It is all in the past." },
            ],
          },
        ],
      },
    ],
    parSeconds: 120,
    bonus: { kind: 'visit', place: 'zib', text: 'Play the tape for Zib on the way' },
    reward: REWARD,
    outro: [
      { who: 'orbit', text: "The voice comes from Eclipse. The dark one. I see you going there. That means you already left. Hurry." },
    ],
  },

  X3: {
    id: 'X3',
    title: 'Return To Sender',
    description: 'A heavy trunk with no return address. The sender lives above everyone else.',
    type: 'Exploration',
    planet: 'vortex',
    main: false,
    giver: 'orbit',
    requires: ['X1'],
    offer: [
      { who: 'orbit', text: "This trunk was delivered to me by mistake, ninety years ago. I have been polite about it long enough." },
      { who: 'pip', text: "Who sent it?" },
      { who: 'orbit', text: "Someone up high. Go up to Zob's rock, walk to the top of it, and jump again. That is how I would have done it." },
    ],
    reminder: "The trunk goes above Zob. Up to Zob's rock, over the top, and jump once more.",
    package: { name: 'Heavy trunk', trait: { kind: 'heavy' }, count: 1 },
    steps: [
      { kind: 'pickup', at: 'orbit-trunk', objective: "Pick up the trunk beside Madame Orbit's tent" },
      {
        kind: 'deliver',
        hidden: true,
        objective: "Find the sender, somewhere above Zob's rock",
        stops: [
          {
            at: 'secret-rock',
            prompt: 'Put down the trunk',
            lines: [
              { who: 'pip', text: "Nobody home. Just a chair, a telescope, and a note: 'Moved to Eclipse. Somebody has to keep it company. Umbra.'" },
            ],
          },
        ],
      },
    ],
    parSeconds: 100,
    bonus: { kind: 'visit', place: 'zob', text: 'Say hello to Zob on the way up' },
    reward: REWARD,
  },
};
