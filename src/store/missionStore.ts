import { create } from 'zustand';
import type { MissionId, PlaceId, PlanetId } from '../data/ids';

/** The delivery being carried out, as the interface needs to see it. */
export interface ActiveMission {
  id: MissionId;
  /** Accepted: nothing carried yet. In progress: the parcel is on Pip's back. */
  status: 'accepted' | 'inProgress';
  step: number;
  stopsLeft: PlaceId[];
  /** Parcels or critters being carried. */
  carried: number;
  /** 1 is perfect, 0 is ruined. */
  condition: number;
  seconds: number;
  bonusDone: boolean;
  /** Antennas or crystals that are right so far. */
  solved: number;
}

export interface MissionResult {
  id: MissionId;
  stars: number;
  coins: number;
  xp: number;
  care: { text: string; done: boolean };
  bonus: { text: string; done: boolean };
  levelUp: number | null;
  /** The planet this delivery opened, if any. */
  opened: PlanetId | null;
}

interface MissionState {
  active: ActiveMission | null;
  result: MissionResult | null;
  /** Metres along the surface to the nearest destination. */
  distance: number | null;
}

export const useMissionStore = create<MissionState>(() => ({ active: null, result: null, distance: null }));
