import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BACKUP_KEY, parseSave, SAVE_KEY, SAVE_VERSION, startSaving, takeResumable } from '../src/game/save/SaveManager';
import { useGameStore } from '../src/store/gameStore';
import { useMissionStore } from '../src/store/missionStore';
import { newProgress, usePlayerStore } from '../src/store/playerStore';
import { loadPlanet } from './helpers';

class FakeStorage {
  readonly items = new Map<string, string>();
  full = false;
  getItem = (key: string) => this.items.get(key) ?? null;
  removeItem = (key: string) => void this.items.delete(key);
  setItem = (key: string, value: string) => {
    if (this.full) throw new Error('QuotaExceededError');
    this.items.set(key, value);
  };
}

let storage: FakeStorage;
let stop = () => {};
const start = () => {
  stop();
  stop = startSaving(() => storage as unknown as Storage);
};
/** What a page reload does: everything in memory is gone, the storage stays. */
const reload = () => {
  stop();
  stop = () => {};
  usePlayerStore.setState(newProgress());
  useMissionStore.setState({ active: null, result: null });
  useGameStore.setState({ planet: 'verdant', phase: 'loading', hasSave: false, saveNote: null, session: 0 });
  takeResumable();
  start();
};
const saved = () => JSON.parse(storage.items.get(SAVE_KEY)!);
const valid = { version: SAVE_VERSION, coins: 40, totalXp: 120, stars: { V1: 2 }, upgrades: { boots: 1 }, found: ['verdant-coin-3'], story: ['verdant'], planet: 'verdant', delivery: null };

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  storage = new FakeStorage();
  reload();
});
afterEach(() => {
  stop();
  vi.restoreAllMocks();
});

describe('saving', () => {
  it('starts without a save, and has one after the first progress', () => {
    expect(useGameStore.getState()).toMatchObject({ hasSave: false, saveNote: null });
    usePlayerStore.getState().find('verdant-coin-1');
    expect(useGameStore.getState().hasSave).toBe(true);
  });

  it('brings everything back after a reload', () => {
    const { finishMission, find, buyUpgrade } = usePlayerStore.getState();
    finishMission('V1', 3, { coins: 400, xp: 100 });
    finishMission('V2', 2, { coins: 50, xp: 100 });
    find('verdant-letter-2');
    find('verdant-token-1');
    usePlayerStore.getState().tell('dusty');
    expect(buyUpgrade('speed')).toBe(true);
    useGameStore.getState().travel('dusty');
    const { coins, totalXp, stars, upgrades, found, story } = usePlayerStore.getState();

    reload();
    expect(usePlayerStore.getState()).toMatchObject({ coins, totalXp, stars, upgrades, found, story });
    expect(story).toEqual(['dusty']);
    expect(useGameStore.getState()).toMatchObject({ planet: 'dusty', hasSave: true, saveNote: null });
  });

  it('keeps the running delivery, which starts again at the pickup', async () => {
    const game = await loadPlanet('verdant');
    game.missions.accept('V1');
    expect(saved().delivery).toBe('V1');
    reload();
    expect(takeResumable()).toBe('V1');
    expect(takeResumable()).toBeNull();
    game.missions.accept('V1');
    game.missions.cancel();
    expect(saved().delivery).toBeNull();
    game.dispose();
  });

  it('reads a save from before the story was remembered', () => {
    const { story: _, ...old } = valid;
    storage.items.set(SAVE_KEY, JSON.stringify({ ...old, version: 1 }));
    reload();
    expect(usePlayerStore.getState()).toMatchObject({ coins: 40, totalXp: 120, stars: { V1: 2 }, story: [] });
    expect(useGameStore.getState()).toMatchObject({ hasSave: true, saveNote: null });
    usePlayerStore.getState().find('verdant-coin-1');
    expect(saved().version).toBe(SAVE_VERSION);
  });

  it('forgets everything after starting over', () => {
    usePlayerStore.getState().finishMission('V1', 3, { coins: 400, xp: 100 });
    usePlayerStore.getState().buyUpgrade('boots');
    useGameStore.getState().startOver();
    expect(saved()).toMatchObject({ coins: 0, totalXp: 0, stars: {}, found: [], planet: 'verdant', upgrades: { boots: 0 } });
    reload();
    expect(usePlayerStore.getState()).toMatchObject(newProgress());
  });
});

describe('damaged saves', () => {
  it.each([
    ['cut off text', '{"version":1,"coins":4'],
    ['not a save at all', '[1,2,3]'],
    ['nothing', 'null'],
    ['a newer version', JSON.stringify({ ...valid, version: SAVE_VERSION + 1 })],
    ['negative coins', JSON.stringify({ ...valid, coins: -5 })],
    ['coins that are text', JSON.stringify({ ...valid, coins: '999' })],
    ['four stars', JSON.stringify({ ...valid, stars: { V1: 4 } })],
    ['an impossible upgrade', JSON.stringify({ ...valid, upgrades: { boots: 9 } })],
    ['a missing collection', JSON.stringify({ ...valid, found: undefined })],
    ['a missing story', JSON.stringify({ ...valid, story: undefined })],
  ])('%s: starts fresh, says so and keeps a copy', (_, text) => {
    storage.items.set(SAVE_KEY, text);
    reload();
    expect(usePlayerStore.getState()).toMatchObject(newProgress());
    expect(useGameStore.getState().hasSave).toBe(false);
    expect(useGameStore.getState().saveNote).toMatch(/damaged/);
    expect(storage.items.get(BACKUP_KEY)).toBe(text);
    usePlayerStore.getState().find('verdant-coin-1');
    expect(saved().coins).toBe(5);
  });

  it('leaves out things this version does not know, and planets that are not open', () => {
    const data = parseSave(JSON.stringify({
      ...valid, stars: { V1: 2, Z9: 3 }, found: ['verdant-coin-3', 'verdant-coin-3', 'moon-coin-1', 7, 'verdant-coin-21'], story: ['verdant', 'verdant', 'moon', 3], planet: 'eclipse', delivery: 'E3',
    }));
    expect(data).toMatchObject({ stars: { V1: 2 }, found: ['verdant-coin-3'], story: ['verdant'], planet: 'verdant', delivery: null });
  });

  it('stays playable when the browser refuses to save', () => {
    storage.full = true;
    usePlayerStore.getState().find('verdant-coin-1');
    expect(usePlayerStore.getState().coins).toBe(5);
    expect(useGameStore.getState().saveNote).toMatch(/does not let the game save/);
    stop();
    useGameStore.setState({ saveNote: null });
    stop = startSaving(() => { throw new Error('SecurityError'); });
    expect(useGameStore.getState().saveNote).toMatch(/does not let the game save/);
  });
});
