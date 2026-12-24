import { create } from 'zustand';

/** Height of the internal picture in pixels, or the sharpness of the screen itself. */
export type Resolution = 240 | 360 | 480 | 'full';
export const RESOLUTIONS: Resolution[] = [240, 360, 480, 'full'];

export interface Settings {
  /** Volumes from 0 to 1. */
  master: number;
  music: number;
  sfx: number;
  /** Multiplies the speed of the mouse and of swipes. */
  sensitivity: number;
  invertY: boolean;
  resolution: Resolution;
  /** Wobbly corners, dithering and few colours. */
  retro: boolean;
}

export const SENSITIVITY = { min: 0.3, max: 2.5 } as const;

export const DEFAULT_SETTINGS: Settings = {
  master: 0.8, music: 0.7, sfx: 0.9, sensitivity: 1, invertY: false, resolution: 360, retro: true,
};

interface SettingsStore extends Settings {
  change: (changes: Partial<Settings>) => void;
}

export const useSettingsStore = create<SettingsStore>((set) => ({ ...DEFAULT_SETTINGS, change: (changes) => set(changes) }));
