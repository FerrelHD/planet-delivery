import type { PlanetId } from '../../data/ids';
import type { WorldDefinition } from './types';

/** Each planet is its own download, fetched when Pip first flies there. */
export const WORLDS: Record<PlanetId, () => Promise<WorldDefinition>> = {
  verdant: async () => (await import('./verdant')).createVerdant(),
  dusty: async () => (await import('./dusty')).createDusty(),
  glacia: async () => (await import('./glacia')).createGlacia(),
  vortex: async () => (await import('./vortex')).createVortex(),
  eclipse: async () => (await import('./eclipse')).createEclipse(),
};
