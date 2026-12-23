import { DEFAULT_SETTINGS, RESOLUTIONS, SENSITIVITY, useSettingsStore, type Settings } from '../../store/settingsStore';

/** Apart from the progress, so a new game keeps the settings. */
export const SETTINGS_KEY = 'tiny-planet-delivery.settings';

/** Keeps every setting that makes sense and uses the default for the rest. */
export function parseSettings(text: string | null): Settings {
  let raw: Partial<Record<keyof Settings, unknown>> = {};
  try {
    const value: unknown = JSON.parse(text ?? '{}');
    if (typeof value === 'object' && value !== null) raw = value;
  } catch {
    // Damaged settings are not worth a message.
  }
  const number = (key: 'master' | 'music' | 'sfx' | 'sensitivity', min: number, max: number) => {
    const value = raw[key];
    return typeof value === 'number' && value >= min && value <= max ? value : DEFAULT_SETTINGS[key];
  };
  const flag = (key: 'invertY' | 'retro') => (typeof raw[key] === 'boolean' ? raw[key] : DEFAULT_SETTINGS[key]);
  return {
    master: number('master', 0, 1),
    music: number('music', 0, 1),
    sfx: number('sfx', 0, 1),
    sensitivity: number('sensitivity', SENSITIVITY.min, SENSITIVITY.max),
    invertY: flag('invertY'),
    retro: flag('retro'),
    resolution: RESOLUTIONS.find((value) => value === raw.resolution) ?? DEFAULT_SETTINGS.resolution,
  };
}

/** Restores the settings and writes every change. Returns a function that stops writing. */
export function startSavingSettings(getStorage: () => Storage = () => window.localStorage): () => void {
  try {
    const storage = getStorage();
    useSettingsStore.setState(parseSettings(storage.getItem(SETTINGS_KEY)));
    return useSettingsStore.subscribe(({ change: _, ...settings }) => {
      try {
        storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      } catch {
        // Full or blocked storage: the settings simply last until the page closes.
      }
    });
  } catch {
    return () => undefined;
  }
}
