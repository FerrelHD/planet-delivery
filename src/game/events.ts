import type { Vector3 } from 'three';
import type { MissionId, NpcId } from '../data/ids';
import type { TreasureId } from '../data/treasures';
import type { UpgradeId } from '../data/upgrades';

/** What Pip's feet touch. */
export type Footing = 'grass' | 'sand' | 'snow' | 'ice' | 'stone' | 'wood';

interface Footprint {
  position: Vector3;
  up: Vector3;
  footing: Footing;
}

/** Things that happen in the world. Effects, animation and sound listen; game logic only sends. */
export interface GameEvents {
  'pip:step': Footprint & { sprinting: boolean };
  'pip:jump': Footprint;
  'pip:land': Footprint & { speed: number };
  /** Another letter of a sentence appeared. */
  'dialogue:letter': { who: NpcId | 'pip' };
  /** The results card is on screen. */
  'result:shown': { stars: number; levelUp: boolean; opened: boolean };
  'npc:talk': { npc: NpcId };
  'mission:accepted': { mission: MissionId };
  'package:picked': { position: Vector3 };
  'package:damaged': { condition: number };
  'package:delivered': { position: Vector3; last: boolean };
  'mission:failed': { mission: MissionId };
  /** Pip turned an antenna or touched a crystal, and it was the right thing to do or not. */
  'puzzle:used': { position: Vector3; right: boolean };
  'gate:opened': { position: Vector3 };
  'critter:caught': { position: Vector3 };
  'bonus:done': { mission: MissionId };
  'treasure:found': { id: TreasureId; position: Vector3 };
  'upgrade:bought': { id: UpgradeId; level: number };
}

type Listener<K extends keyof GameEvents> = (event: GameEvents[K]) => void;

class EventBus {
  private readonly listeners = new Map<keyof GameEvents, Set<Listener<never>>>();

  /** Returns a function that stops listening. */
  on<K extends keyof GameEvents>(name: K, listener: Listener<K>): () => void {
    const set = this.listeners.get(name) ?? new Set();
    this.listeners.set(name, set);
    set.add(listener as Listener<never>);
    return () => void set.delete(listener as Listener<never>);
  }

  emit<K extends keyof GameEvents>(name: K, event: GameEvents[K]): void {
    this.listeners.get(name)?.forEach((listener) => (listener as Listener<K>)(event));
  }
}

export const events = new EventBus();
