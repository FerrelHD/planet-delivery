export type PlanetId = 'verdant' | 'dusty' | 'glacia' | 'vortex' | 'eclipse';

export type NpcId =
  | 'bram' | 'momo' | 'tilda'
  | 'carl' | 'nana' | 'rusty'
  | 'brrt' | 'ollie'
  | 'zib' | 'zob' | 'orbit'
  | 'umbra' | 'echo' | 'sorter';

/** Spots that are not people: counters, mailboxes, puzzle pieces and landmarks. */
export type SpotId =
  | 'rocket'
  | 'station-counter' | 'momo-mailbox' | 'tilda-mailbox' | 'north-mailbox' | 'old-tree'
  | 'nana-cooler' | 'rusty-hook' | 'old-depot' | 'carl-crate' | 'finish-tower'
  | 'brrt-table' | 'lake-centre' | 'ollie-box' | 'ice-arch' | 'summit-mailbox'
  | 'zib-crate' | 'far-mailbox' | 'antenna-1' | 'antenna-2' | 'antenna-3' | 'receiver' | 'orbit-trunk' | 'secret-rock'
  | 'crystal-1' | 'crystal-2' | 'crystal-3' | 'crystal-4' | 'socket-1' | 'socket-2' | 'socket-3' | 'letter-desk';

export type PlaceId = NpcId | SpotId;

export type MissionId =
  | 'V1' | 'V2' | 'V3'
  | 'D1' | 'D2' | 'D3'
  | 'G1' | 'G2' | 'G3'
  | 'X1' | 'X2' | 'X3'
  | 'E1' | 'E2' | 'E3';

export interface Line {
  who: NpcId | 'pip';
  text: string;
}
