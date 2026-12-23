/// <reference types="node" />
import { existsSync, readFileSync, statSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { NPCS } from '../src/data/npcs';
import { PLANETS } from '../src/data/planets';
import { ARRIVALS, PRELUDES, SCENES } from '../src/data/story';
import { soundtrackFor, VOICES } from '../src/game/audio/soundtrack';
import tracks from '../src/game/audio/tracks.json';
import { events, type GameEvents } from '../src/game/events';
import { parseSettings, SETTINGS_KEY, startSavingSettings } from '../src/game/save/SettingsStorage';
import { useGameStore, type Phase } from '../src/store/gameStore';
import { newProgress, usePlayerStore } from '../src/store/playerStore';
import { DEFAULT_SETTINGS, useSettingsStore } from '../src/store/settingsStore';
import { useStoryStore } from '../src/store/storyStore';
import { intent, loadPlanet, run } from './helpers';

const AUDIO = new URL('../public/assets/audio/', import.meta.url);
const game = () => useGameStore.getState();

beforeEach(() => {
  usePlayerStore.setState(newProgress());
  useSettingsStore.setState(DEFAULT_SETTINGS);
  useStoryStore.setState({ page: 0 });
  useGameStore.setState({ phase: 'title', back: 'playing', planet: 'verdant', hasSave: false, started: false, arrival: null, session: 0 });
});

describe('settings', () => {
  const memory = () => {
    const items = new Map<string, string>();
    return { items, getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value) } as unknown as Storage & { items: Map<string, string> };
  };

  it('come back after a reload', () => {
    const storage = memory();
    const stop = startSavingSettings(() => storage);
    game();
    useSettingsStore.getState().change({ music: 0.25, invertY: true, resolution: 'full', retro: false });
    stop();
    useSettingsStore.setState(DEFAULT_SETTINGS);
    startSavingSettings(() => storage)();
    expect(useSettingsStore.getState()).toMatchObject({ music: 0.25, invertY: true, resolution: 'full', retro: false, master: DEFAULT_SETTINGS.master });
    expect(storage.items.has(SETTINGS_KEY)).toBe(true);
  });

  it('use the default for whatever is missing or makes no sense', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    for (const broken of ['{"mas', 'null', '7', '[]']) expect(parseSettings(broken)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings(JSON.stringify({ master: 3, music: '1', sfx: 0, sensitivity: 0, invertY: 1, resolution: 1080, retro: false })))
      .toEqual({ ...DEFAULT_SETTINGS, sfx: 0, retro: false });
  });

  it('work without storage', () => {
    startSavingSettings(() => { throw new Error('SecurityError'); })();
    useSettingsStore.getState().change({ sfx: 0.1 });
    expect(useSettingsStore.getState().sfx).toBe(0.1);
  });
});

describe('menus', () => {
  const visit = (from: Phase, page: Phase) => {
    useGameStore.setState({ phase: from, back: 'playing' });
    game().setPhase(page);
    game().goBack();
    return game().phase;
  };

  it('lead back to where they were opened', () => {
    for (const page of ['settings', 'credits'] as const) expect(visit('title', page)).toBe('title');
    expect(visit('title', 'planets')).toBe('title');
    expect(visit('paused', 'settings')).toBe('paused');
    expect(visit('playing', 'journal')).toBe('playing');
    expect(visit('paused', 'shop')).toBe('playing');
  });

  it('stay in space for pages of the main menu only', () => {
    game().setPhase('planets');
    expect(soundtrackFor(game()).music).toBe('title');
    game().travel('dusty');
    expect(game()).toMatchObject({ phase: 'travelling', back: 'playing' });
  });

  it('start a first game with the intro, and erase an old one before that', () => {
    game().newGame();
    expect(game()).toMatchObject({ phase: 'intro', session: 0 });
    useGameStore.setState({ phase: 'title', hasSave: true });
    usePlayerStore.setState({ coins: 50 });
    game().newGame();
    expect(game()).toMatchObject({ phase: 'loading', session: 1 });
    expect(usePlayerStore.getState().coins).toBe(0);
  });

  it('can continue a game that could not be saved', () => {
    game().setPhase('intro');
    useStoryStore.getState().finish();
    game().setPhase('paused');
    game().setPhase('title');
    expect(game()).toMatchObject({ hasSave: false, started: true });
  });
});

describe('story', () => {
  it('greets with a clue on the first landing only', () => {
    game().setPhase('intro');
    SCENES.intro.pages.forEach(() => useStoryStore.getState().next());
    expect(game()).toMatchObject({ phase: 'playing', arrival: { planet: 'verdant', first: true } });
    game().arrive();
    expect(game().arrival).toEqual({ planet: 'verdant', first: false });
  });

  it('has a clue for every planet, and text without long dashes', () => {
    for (const { id } of PLANETS) expect(ARRIVALS[id]).toBeTruthy();
    expect(JSON.stringify([SCENES, PRELUDES, ARRIVALS])).not.toMatch(/[\u2013\u2014]/);
  });
});

describe('sound', () => {
  it('has a file for every song and place', () => {
    const files = [
      ...Object.keys(tracks.music).map((name) => `music-${name}.mp3`), ...Object.keys(tracks.ambient).map((name) => `ambient-${name}.mp3`), 'sounds.wav',
    ];
    for (const file of files) expect(existsSync(new URL(file, AUDIO)), file).toBe(true);
    for (const { id } of PLANETS) expect(tracks.music).toHaveProperty(id);
    expect(Object.keys(VOICES).sort()).toEqual([...Object.keys(NPCS), 'pip'].sort());
  });

  it('cuts the short sounds from inside the file', () => {
    const file = new URL('sounds.wav', AUDIO);
    const bytesPerSecond = readFileSync(file).readUInt32LE(28);
    const length = ((statSync(file).size - 44) / bytesPerSecond) * 1000;
    let end = 0;
    for (const [name, [start, duration]] of Object.entries(tracks.sounds)) {
      expect(start, name).toBeGreaterThanOrEqual(end);
      end = start + duration;
      expect(end, name).toBeLessThanOrEqual(length);
    }
  });

  it('follows the game', () => {
    const during = (phase: Phase, back: Phase = 'playing') => soundtrackFor({ phase, back, planet: 'glacia' });
    expect(during('playing')).toEqual({ music: 'glacia', ambient: 'glacia', quiet: false });
    expect(during('paused')).toMatchObject({ music: 'glacia', quiet: true });
    expect(during('settings', 'paused')).toMatchObject({ music: 'glacia' });
    expect(during('settings', 'title')).toMatchObject({ music: 'title', ambient: null });
    expect(during('ending').music).toBe('ending');
    expect(during('credits').music).toBe('ending');
    expect(during('travelling').music).toBeNull();
  });
});

describe('feet', () => {
  const listen = <K extends keyof GameEvents>(name: K) => {
    const heard: GameEvents[K][] = [];
    return { heard, stop: events.on(name, (event) => void heard.push(event)) };
  };

  it('step while walking, and are quiet while standing', async () => {
    const planet = await loadPlanet('verdant', false);
    run(planet, 1, () => intent());
    const steps = listen('pip:step');
    run(planet, 1, () => intent());
    expect(steps.heard).toHaveLength(0);
    run(planet, 3, () => intent({ y: 1 }));
    const walked = steps.heard.length;
    expect(walked).toBeGreaterThan(5);
    expect(steps.heard.every(({ footing, sprinting }) => footing === 'grass' && !sprinting)).toBe(true);
    run(planet, 3, () => intent({ y: 1, sprint: true }));
    expect(steps.heard.length - walked).toBeGreaterThan(walked);
    expect(steps.heard.at(-1)!.sprinting).toBe(true);
    steps.stop();
    planet.dispose();
  });

  it('jump once and land once', async () => {
    const planet = await loadPlanet('glacia', false);
    run(planet, 1, () => intent());
    const [jumps, landings] = [listen('pip:jump'), listen('pip:land')];
    run(planet, 2, (step) => intent({ jumpPressed: step === 0, jumpHeld: step < 30 }));
    expect(jumps.heard).toHaveLength(1);
    expect(landings.heard).toHaveLength(1);
    expect(landings.heard[0].speed).toBeGreaterThan(3);
    jumps.stop();
    landings.stop();
    planet.dispose();
  });
});
