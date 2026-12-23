import type { Line, PlanetId } from './ids';

/** What the camera of the little solar system looks at. */
export type Shot = 'title' | 'network' | 'stopped' | 'pip' | 'sorter' | 'letters';

export type SceneId = 'intro' | 'ending' | 'letters';

export interface Scene {
  pages: { shot: Shot; text: string }[];
  /** Words on the last button. */
  done: string;
}

/** Short on purpose: nobody has to read more than a few lines before playing again. */
export const SCENES: Record<SceneId, Scene> = {
  intro: {
    pages: [
      { shot: 'network', text: 'For three hundred years, the mail between the planets simply arrived. Nobody asked how.' },
      { shot: 'stopped', text: 'Then, on a Tuesday, it stopped. No letters, no parcels, no explanation.' },
      { shot: 'pip', text: 'Pip started the new job on Wednesday. Nobody had mentioned Tuesday.' },
    ],
    done: 'Start the first day',
  },
  ending: {
    pages: [
      { shot: 'sorter', text: 'The Sorter wrote back. It took a while. It had never done that before.' },
      { shot: 'network', text: 'By evening the rockets were flying again, on every route, and mostly on time.' },
      { shot: 'network', text: 'Bram framed the first label. Momo sent a sandwich to every planet. Carl is still not a cactus.' },
      { shot: 'pip', text: 'And Pip? There is always one more parcel.' },
    ],
    done: 'See who made this',
  },
  letters: {
    pages: [
      { shot: 'letters', text: 'Fifteen letters, up to three hundred years late.' },
      { shot: 'letters', text: 'The Sorter read them all. Then it sorted them by how much it liked them. Every one came first.' },
      { shot: 'sorter', text: 'It has an address now: Eclipse, behind the gate, ask for Umbra. Write any time.' },
    ],
    done: 'Keep delivering',
  },
};

/** What The Sorter says before a scene that starts with a talk. */
export const PRELUDES: Record<'ending' | 'letters', Line[]> = {
  ending: [
    { who: 'sorter', text: "COURIER. I WROTE SOMETHING. IT IS MY FIRST ONE. PLEASE DO NOT CHECK THE SPELLING." },
  ],
  letters: [
    { who: 'pip', text: "I found these. They were lying all over the place. They are all for you." },
    { who: 'sorter', text: "FIFTEEN LETTERS. ADDRESSED TO: 'WHOEVER SORTS THE MAIL'. THEY HAD NO ADDRESS, SO I MARKED THEM LOST." },
    { who: 'sorter', text: "I LOST MY OWN MAIL. FOR THREE HUNDRED YEARS. PLEASE HOLD MY LEVER WHILE I READ." },
  ],
};

/** Shown on the first landing. One hint each, and the deliveries tell the rest. */
export const ARRIVALS: Record<PlanetId, string> = {
  verdant: 'Your first day. The label printer has been acting up since Tuesday.',
  dusty: 'Every clock in the old depot stopped at the same minute.',
  glacia: 'There is mail frozen into the ice. All of it is stamped with one letter: S.',
  vortex: 'The radio keeps repeating a question. "Anything for me?"',
  eclipse: 'Every lost parcel was on its way here.',
};
