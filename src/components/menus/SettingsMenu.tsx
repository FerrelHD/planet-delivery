import { useId } from 'react';
import { useGameStore } from '../../store/gameStore';
import { DEFAULT_SETTINGS, RESOLUTIONS, SENSITIVITY, useSettingsStore, type Settings } from '../../store/settingsStore';
import { Button, Label, useEscape } from '../ui/Label';
import styles from './SettingsMenu.module.css';

export function SettingsMenu() {
  const phase = useGameStore((state) => state.phase);
  return phase === 'settings' ? <Menu /> : null;
}

type NumberKey = 'master' | 'music' | 'sfx' | 'sensitivity';
type FlagKey = 'invertY' | 'retro';

function Menu() {
  const settings = useSettingsStore();
  const { change } = settings;
  const touch = useGameStore((state) => state.touch);
  const { back, goBack } = useGameStore.getState();
  useEscape(goBack);
  const percent = (value: number) => `${Math.round(value * 100)}%`;

  return (
    <Label title="Settings" wide>
      <div className={styles.groups}>
        <fieldset>
          <legend>Sound</legend>
          <Slider name="master" label="Everything" min={0} max={1} step={0.05} show={percent} />
          <Slider name="music" label="Music" min={0} max={1} step={0.05} show={percent} />
          <Slider name="sfx" label="Sounds" min={0} max={1} step={0.05} show={percent} />
        </fieldset>
        <fieldset>
          <legend>Camera</legend>
          <Slider name="sensitivity" label={touch ? 'Swipe speed' : 'Mouse speed'} min={SENSITIVITY.min} max={SENSITIVITY.max} step={0.1} show={(value) => `${value.toFixed(1)}x`} />
          <Check name="invertY" label="Invert up and down" />
        </fieldset>
        <fieldset>
          <legend>Picture</legend>
          <div className={styles.choices} role="radiogroup" aria-label="Sharpness">
            {RESOLUTIONS.map((resolution) => (
              <label key={resolution}>
                <input type="radio" name="resolution" checked={settings.resolution === resolution} onChange={() => change({ resolution })} />
                <span>{resolution === 'full' ? 'Sharp' : `${resolution} lines`}</span>
              </label>
            ))}
          </div>
          <p className={styles.hint}>Fewer lines means bigger pixels and less work for the graphics card.</p>
          <Check name="retro" label="Retro effects (wobble, dithering, few colors)" />
        </fieldset>
      </div>
      <Button main onClick={goBack}>{back === 'paused' ? 'Back to pause' : 'Back to the menu'}</Button>
      <Button onClick={() => change(DEFAULT_SETTINGS)}>Use the standard settings</Button>
    </Label>
  );
}

interface SliderProps {
  name: NumberKey;
  label: string;
  min: number;
  max: number;
  step: number;
  show: (value: number) => string;
}

function Slider({ name, label, min, max, step, show }: SliderProps) {
  const value = useSettingsStore((state) => state[name]);
  const id = useId();
  const filled = `${((value - min) / (max - min)) * 100}%`;
  return (
    <div className={styles.row}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={show(value)}
        style={{ '--filled': filled } as React.CSSProperties}
        onChange={(event) => useSettingsStore.getState().change({ [name]: Number(event.target.value) } as Partial<Settings>)}
      />
      <output htmlFor={id}>{show(value)}</output>
    </div>
  );
}

function Check({ name, label }: { name: FlagKey; label: string }) {
  const checked = useSettingsStore((state) => state[name]);
  return (
    <label className={styles.check}>
      <input type="checkbox" checked={checked} onChange={(event) => useSettingsStore.getState().change({ [name]: event.target.checked } as Partial<Settings>)} />
      <span>{label}</span>
    </label>
  );
}
