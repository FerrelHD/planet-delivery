import type { MissionId, PlanetId } from '../../data/ids';
import { MISSIONS } from '../../data/missions';
import { PLANETS } from '../../data/planets';
import { ALL_TREASURES, type TreasureId } from '../../data/treasures';
import { MAX_UPGRADE, NO_UPGRADES, type UpgradeId } from '../../data/upgrades';
import { useGameStore } from '../../store/gameStore';
import { useMissionStore } from '../../store/missionStore';
import { usePlayerStore, type Progress, type StoryId } from '../../store/playerStore';
import { isUnlocked } from '../progression/PlanetUnlocks';

export const SAVE_KEY = 'tiny-planet-delivery.progress';
/** A save that could not be read is moved here instead of being thrown away. */
export const BACKUP_KEY = 'tiny-planet-delivery.progress.unreadable';
export const SAVE_VERSION = 2;

export interface SaveData extends Progress {
  planet: PlanetId;
  /** The delivery that was running. Its parcel has to be picked up again. */
  delivery: MissionId | null;
}

type Raw = Record<string, unknown>;

/** Turns a save of version N into one of version N + 1. Add an entry whenever SAVE_VERSION goes up. */
const MIGRATIONS: Record<number, (old: Raw) => Raw> = {
  // Version 2 remembers which story moments were shown.
  1: (old) => ({ ...old, story: [] }),
};
const STORY_IDS: readonly string[] = [...PLANETS.map(({ id }) => id), 'ending', 'letters'];

const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value);
const isKey = <T extends object>(object: T, key: unknown): key is keyof T => typeof key === 'string' && Object.hasOwn(object, key);

function wholeNumber(value: unknown, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > max) throw new Error(`Bad number in save: ${value}`);
  return value;
}

function objectIn(value: unknown): Raw {
  if (!isObject(value)) throw new Error('Part of the save is missing');
  return value;
}

/** Reads a save of any known version. Throws when it is damaged or comes from a newer game. */
export function parseSave(text: string): SaveData {
  let raw = objectIn(JSON.parse(text));
  let version = wholeNumber(raw.version);
  if (version < 1 || version > SAVE_VERSION) throw new Error(`Unknown save version ${version}`);
  for (; version < SAVE_VERSION; version++) raw = MIGRATIONS[version](raw);

  // Missions, upgrades and treasures that no longer exist are left out. Impossible numbers are damage.
  const stars: Progress['stars'] = {};
  for (const [id, count] of Object.entries(objectIn(raw.stars))) if (isKey(MISSIONS, id)) stars[id] = wholeNumber(count, 3);
  const upgrades = { ...NO_UPGRADES };
  for (const [id, level] of Object.entries(objectIn(raw.upgrades))) {
    if (isKey(upgrades, id)) upgrades[id as UpgradeId] = wholeNumber(level, MAX_UPGRADE);
  }
  if (!Array.isArray(raw.found) || !Array.isArray(raw.story)) throw new Error('A list is missing');
  const found = [...new Set(raw.found)].filter((id): id is TreasureId => ALL_TREASURES.has(id));
  const story = [...new Set(raw.story)].filter((id): id is StoryId => STORY_IDS.includes(id));

  const planet = PLANETS.find(({ id }) => id === raw.planet && isUnlocked(id, stars))?.id ?? 'verdant';
  const delivery = isKey(MISSIONS, raw.delivery) ? raw.delivery : null;
  return {
    coins: wholeNumber(raw.coins),
    totalXp: wholeNumber(raw.totalXp),
    stars,
    upgrades,
    found,
    story,
    planet,
    delivery: delivery && MISSIONS[delivery].planet === planet && MISSIONS[delivery].requires.every((id) => stars[id]) ? delivery : null,
  };
}

export type LoadResult = { status: 'none' | 'unreadable' | 'blocked' } | { status: 'loaded'; data: SaveData };

export function loadSave(storage: Storage): LoadResult {
  let text: string | null;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return { status: 'blocked' };
  }
  if (text === null) return { status: 'none' };
  try {
    return { status: 'loaded', data: parseSave(text) };
  } catch (error) {
    console.warn('The saved game could not be read.', error);
    try {
      storage.setItem(BACKUP_KEY, text);
      storage.removeItem(SAVE_KEY);
    } catch {
      // Without room for a copy the damaged save simply stays until the next one replaces it.
    }
    return { status: 'unreadable' };
  }
}

function snapshot(): string {
  const { coins, totalXp, stars, upgrades, found, story } = usePlayerStore.getState();
  const { planet } = useGameStore.getState();
  const delivery = useMissionStore.getState().active?.id ?? null;
  return JSON.stringify({ version: SAVE_VERSION, coins, totalXp, stars, upgrades, found, story, planet, delivery });
}

const BLOCKED = 'This browser does not let the game save. Your progress lasts until you close the page.';
const UNREADABLE = 'Your saved game was damaged and could not be read. A copy was kept in this browser.';

let resumable: MissionId | null = null;

/** The delivery to accept again after loading, handed out once. */
export function takeResumable(): MissionId | null {
  const delivery = resumable;
  resumable = null;
  return delivery;
}

/** Restores the last game and saves every change from now on. Returns a function that stops saving. */
export function startSaving(getStorage: () => Storage = () => window.localStorage): () => void {
  let storage: Storage;
  try {
    storage = getStorage();
  } catch {
    // With cookies blocked, some browsers refuse even to hand over the storage.
    useGameStore.setState({ saveNote: BLOCKED });
    return () => undefined;
  }

  const result = loadSave(storage);
  if (result.status === 'loaded') {
    const { planet, delivery, ...progress } = result.data;
    usePlayerStore.getState().restore(progress);
    useGameStore.setState({ planet, hasSave: true });
    resumable = delivery;
  } else if (result.status !== 'none') {
    useGameStore.setState({ saveNote: result.status === 'blocked' ? BLOCKED : UNREADABLE });
  }

  const save = () => {
    try {
      storage.setItem(SAVE_KEY, snapshot());
      if (!useGameStore.getState().hasSave) useGameStore.setState({ hasSave: true });
    } catch {
      if (useGameStore.getState().saveNote !== BLOCKED) useGameStore.setState({ saveNote: BLOCKED });
    }
  };
  const stops = [
    usePlayerStore.subscribe(save),
    useGameStore.subscribe((now, before) => {
      if (now.planet !== before.planet || now.session !== before.session) save();
    }),
    useMissionStore.subscribe((now, before) => {
      if (now.active?.id !== before.active?.id) save();
    }),
  ];
  return () => stops.forEach((stop) => stop());
}
