import { MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { createAtlas, createGroundTexture } from './textures';

/** Shared by the whole game and kept for its lifetime, so switching planets never recompiles them. */
export const propMaterial = new MeshLambertMaterial({ map: createAtlas(), vertexColors: true });
/** Clouds are seen from below, so they glow a little instead of showing a dark underside. */
export const cloudMaterial = new MeshLambertMaterial({ map: propMaterial.map, vertexColors: true, emissive: '#8f8a72' });
/** Crystals, lamps and mushrooms that shine by themselves. */
export const glowMaterial = new MeshBasicMaterial({ map: propMaterial.map, vertexColors: true });
/** Arrows and markers. Ignores light, so it is never lost in the shade. */
export const signalMaterial = new MeshBasicMaterial({ vertexColors: true, fog: false });
export const groundMaterial = new MeshLambertMaterial({ map: createGroundTexture(), vertexColors: true });
