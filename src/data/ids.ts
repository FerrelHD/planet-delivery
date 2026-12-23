export type PlanetId = 'verdant' | 'dusty' | 'glacia' | 'vortex' | 'eclipse';

export type NpcId = 'bram' | 'momo' | 'tilda';

/** Spots that are not people: counters, mailboxes and landmarks. */
export type SpotId = 'station-counter' | 'momo-mailbox' | 'tilda-mailbox' | 'north-mailbox' | 'old-tree';

export type PlaceId = NpcId | SpotId;

export type MissionId = 'V1' | 'V2' | 'V3';

export interface Line {
  who: NpcId | 'pip';
  text: string;
}
