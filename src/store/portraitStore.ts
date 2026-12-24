import { create } from 'zustand';
import type { Line } from '../data/ids';

export type Speaker = Line['who'];

/** Pictures of everyone who has spoken since the page was opened, as image addresses. */
export const usePortraitStore = create<Partial<Record<Speaker, string>>>(() => ({}));
