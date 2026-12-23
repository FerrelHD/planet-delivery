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
      { text: "The printer stopped. Then it printed one more label. It says 'THANK YOU'. I have framed it.", after: 'E3' },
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

  carl: {
    name: 'Carl',
    chatter: [
      { text: "Before you ask: no. I am not a cactus. I am a man with excellent posture." },
      { text: "People keep hugging me by accident. Only once each." },
      { text: "I water myself twice a year. As people do." },
      { text: "You carried an anvil up a tower. And they call me strange.", after: 'D3' },
    ],
  },
  nana: {
    name: 'Nana Dune',
    chatter: [
      { text: "I have won every race on this planet. There were two. I was the only entry." },
      { text: "Sand is slippery, dear. Start turning before you need to turn." },
      { text: "Rusty liked the ice cream? He has no mouth. What a sweet robot.", after: 'D1' },
    ],
  },
  rusty: {
    name: 'Rusty',
    chatter: [
      { text: "HALT. State your business. Actually, state mine. I have forgotten it." },
      { text: "I guard something. It was large. Or small. It definitely had a door." },
      { text: "All parcels stopped at 4:44. I also stopped at 4:44. I thought that was lunch.", after: 'D2' },
    ],
  },

  brrt: {
    name: 'Professor Brrt',
    chatter: [
      { text: "I have studied the cold for thirty years. My conclusion: awful." },
      { text: "Do not run on the lake. Or do, and write down what happens." },
      { text: "Every frozen letter was stamped 'S.' One hand sorted all of it. Or one machine.", after: 'G2' },
    ],
  },
  ollie: {
    name: 'Ollie',
    chatter: [
      { text: "One day I will see summer. Just a quick look. Ten minutes, tops." },
      { text: "I hear on Dusty it is warm enough to become a puddle. Imagine the freedom." },
      { text: "I look at the globe every day. There is a tiny beach in there. Tiny me would love it.", after: 'G1' },
    ],
  },

  zib: {
    name: 'Zib',
    chatter: [
      { text: "My twin Zob lives right above me. Upside down. Poor thing never noticed." },
      { text: "If you jump under Zob's rock, you fall up. Bend your knees." },
      { text: "Zob says I am the upside-down one. That is exactly what an upside-down person would say.", after: 'X1' },
    ],
  },
  zob: {
    name: 'Zob',
    chatter: [
      { text: "Look up. See Zib? Hanging from the ceiling like that. We do not talk about it." },
      { text: "To get down, just jump. To get up, also jump. It is a very simple place." },
      { text: "I sent Zib a compass, to help. It came back with a note saying 'you first'.", after: 'X1' },
    ],
  },
  orbit: {
    name: 'Madame Orbit',
    chatter: [
      { text: "I see your past. You were... somewhere else. And then you walked here." },
      { text: "I can only read what already happened. It is still a gift. People keep forgetting things." },
      { text: "'Anything for me?' it asked, over and over. In all the past I can see, nobody ever said yes.", after: 'X2' },
    ],
  },

  umbra: {
    name: 'Umbra',
    chatter: [
      { text: "A visitor! Stay. We could talk. Or stand. I am very good at standing." },
      { text: "I have guarded this gate for ninety years. You are the second one to talk to me. The first was wind." },
      { text: "The gate is open. You can still visit me, though. If you want. No pressure. Please.", after: 'E1' },
    ],
  },
  echo: {
    name: 'Echo',
    chatter: [
      { text: "Hello there. Yellow hair. Sorry. I repeat things. I defeat wings." },
      { text: "Special delivery! Spatial celery! Close enough." },
      { text: "You fixed the machine. You mixed the sardines. I am so proud.", after: 'E2' },
    ],
  },
  sorter: {
    name: 'The Sorter',
    chatter: [
      { text: "SORTING CAPACITY: ONE MILLION PER HOUR. LETTERS RECEIVED: ZERO. LETTERS FOR ME, I MEAN." },
      { text: "I KNOW EVERY ADDRESS. I NEVER HAD ONE." },
      { text: "I HAVE READ IT FOUR THOUSAND TIMES. IT IS STILL GOOD.", after: 'E3' },
    ],
  },
};
