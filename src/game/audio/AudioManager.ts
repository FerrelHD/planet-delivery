import { Howl, Howler } from 'howler';
import { kindOf } from '../../data/treasures';
import { useGameStore } from '../../store/gameStore';
import { usePlayerStore } from '../../store/playerStore';
import { useSettingsStore } from '../../store/settingsStore';
import { events } from '../events';
import { levelFor } from '../progression/XPSystem';
import { soundtrackFor, STAR_MS, VOICES, type SoundName } from './soundtrack';
import tracks from './tracks.json';

const FOLDER = `${import.meta.env.BASE_URL}assets/audio/`;
const FADE_MS = 900;
/** Music sits under the sounds of the game. */
const MUSIC_LEVEL = 0.5;
const AMBIENT_LEVEL = 0.75;
const QUIET_LEVEL = 0.4;
/** Coins picked up within this time of each other rise in pitch. */
const COIN_STREAK_MS = 1400;

type Loops = Record<string, number[]>;

/** One endless track at a time, blending from the last one into the next. */
class Loop {
  private name: string | null = null;
  private howl: Howl | null = null;
  private volume = 0;

  constructor(private readonly prefix: string, private readonly times: Loops) {}

  play(name: string | null, volume: number): void {
    if (name === this.name) {
      if (volume === this.volume) return;
      this.volume = volume;
      this.howl?.volume(volume);
      return;
    }
    this.leave();
    this.name = name;
    this.volume = volume;
    if (!name) return;
    const [start, length] = this.times[name];
    const src = `${FOLDER}${this.prefix}-${name}.mp3`;
    const howl = new Howl({ src, sprite: { loop: [start, length, true] }, volume: 0, onloaderror: () => console.warn(`Could not load ${src}`) });
    this.howl = howl;
    howl.once('load', () => {
      if (this.howl !== howl) return;
      howl.play('loop');
      howl.fade(0, this.volume, FADE_MS);
    });
  }

  private leave(): void {
    const { howl, volume } = this;
    this.howl = null;
    if (!howl) return;
    howl.fade(volume, 0, FADE_MS);
    // A decoded song takes several megabytes, so it does not stay in memory.
    setTimeout(() => howl.unload(), FADE_MS + 100);
  }
}

/** Listens to what happens in the game and makes it audible. Nothing else knows about sound. */
class AudioManager {
  private readonly music = new Loop('music', tracks.music);
  private readonly ambient = new Loop('ambient', tracks.ambient);
  private sounds: Howl | null = null;
  private streak = 0;
  private lastCoin = 0;

  /** Browsers stay silent until the player presses something, so everything starts there. */
  waitForPlayer(): void {
    const controller = new AbortController();
    const begin = () => {
      controller.abort();
      this.start();
    };
    for (const name of ['pointerdown', 'keydown']) window.addEventListener(name, begin, { signal: controller.signal, capture: true });
  }

  private start(): void {
    const sprite = Object.fromEntries(Object.entries(tracks.sounds).map(([name, [at, length]]) => [name, [at, length] as [number, number]]));
    this.sounds = new Howl({ src: `${FOLDER}sounds.wav`, sprite, onloaderror: () => console.warn('Could not load the sounds') });

    useSettingsStore.subscribe(() => this.mix());
    useGameStore.subscribe((now, before) => {
      if (now.phase === before.phase && now.planet === before.planet) return;
      this.mix();
      if (now.phase === 'travelling') this.play('rocket', 0.7);
      const page = ['missions', 'journal', 'shop', 'planets', 'paused'];
      if (before.phase === 'playing' && page.includes(now.phase)) this.play('open', 0.6);
      if (now.phase === 'playing' && page.includes(before.phase)) this.play('close', 0.6);
    });
    usePlayerStore.subscribe((now, before) => {
      const rose = levelFor(now.totalXp).level > levelFor(before.totalXp).level;
      // After a delivery the results card has its own moment for this.
      if (rose && now.totalXp > before.totalXp && now.stars === before.stars) this.play('levelup', 0.7, 1, 500);
    });
    document.addEventListener('visibilitychange', () => Howler.mute(document.hidden));
    document.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('button, input[type=checkbox], input[type=radio]')) this.play('click', 0.6);
    });
    this.listen();
    this.mix();
  }

  private listen(): void {
    const about = (rate: number) => rate * (0.93 + Math.random() * 0.14);
    events.on('pip:step', ({ footing, sprinting }) => this.play(`step-${footing}`, sprinting ? 0.6 : 0.42, about(1)));
    events.on('pip:jump', () => this.play('jump', 0.45, about(1)));
    events.on('pip:land', ({ speed }) => this.play('land', Math.min(0.9, speed / 14), about(1)));
    events.on('dialogue:letter', ({ who }) => this.play('blip', 0.4, about(VOICES[who])));
    events.on('mission:accepted', () => this.play('accept', 0.7));
    events.on('mission:failed', () => this.play('fail', 0.8));
    events.on('package:picked', () => this.play('pickup', 0.7));
    events.on('package:damaged', () => this.play('damage', 0.7));
    events.on('package:delivered', ({ last }) => this.play(last ? 'complete' : 'deliver', 0.8));
    events.on('puzzle:used', ({ right }) => this.play(right ? 'right' : 'wrong', 0.7));
    events.on('gate:opened', () => this.play('gate', 0.8));
    events.on('critter:caught', () => this.play('catch', 0.7));
    events.on('bonus:done', () => this.play('star', 0.7));
    events.on('upgrade:bought', () => this.play('buy', 0.8));
    events.on('treasure:found', ({ id }) => {
      if (kindOf(id) !== 'coin') return this.play('find', 0.8);
      const now = performance.now();
      this.streak = now - this.lastCoin < COIN_STREAK_MS ? Math.min(this.streak + 1, 7) : 0;
      this.lastCoin = now;
      this.play('coin', 0.6, 2 ** (this.streak / 12));
    });
    events.on('result:shown', ({ stars, levelUp, opened }) => {
      this.play('printer', 0.6);
      for (let n = 1; n <= stars; n++) this.play('star', 0.8, 2 ** ((n - 1) / 6), n * STAR_MS);
      const after = (stars + 2) * STAR_MS;
      if (levelUp) this.play('levelup', 0.7, 1, after);
      if (opened) this.play('unlock', 0.7, 1, after + (levelUp ? 900 : 0));
    });
  }

  private play(name: SoundName, volume: number, rate = 1, delay = 0): void {
    if (delay) return void setTimeout(() => this.play(name, volume, rate), delay);
    const { sfx } = useSettingsStore.getState();
    // Sounds that would come late because the file is still loading are left out.
    if (!this.sounds || sfx === 0 || this.sounds.state() !== 'loaded') return;
    const id = this.sounds.play(name);
    this.sounds.volume(volume * sfx, id);
    this.sounds.rate(rate, id);
  }

  /** Brings tracks and volumes in line with the game and the settings. */
  private mix(): void {
    const { master, music, sfx } = useSettingsStore.getState();
    const now = soundtrackFor(useGameStore.getState());
    const level = now.quiet ? QUIET_LEVEL : 1;
    Howler.volume(master);
    this.music.play(now.music, music * MUSIC_LEVEL * level);
    this.ambient.play(now.ambient, sfx * AMBIENT_LEVEL * level);
  }
}

export const audio = new AudioManager();
