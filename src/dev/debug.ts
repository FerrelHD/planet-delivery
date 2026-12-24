import type { GameManager } from '../game/GameManager';
import { dirFromLatLon, tangent } from '../game/math';
import type { MissionId, PlanetId } from '../data/ids';
import { MISSION_LIST } from '../data/missions';
import { PLANETS } from '../data/planets';
import type { PlaceId } from '../data/ids';
import { useMissionStore } from '../store/missionStore';
import { useDialogueStore } from '../store/dialogueStore';
import { useGameStore } from '../store/gameStore';
import { usePlayerStore } from '../store/playerStore';

/** Marks the main deliveries before a planet as done, so it can be visited. */
function openUpTo(planet: PlanetId): void {
  const before = PLANETS.slice(0, PLANETS.findIndex(({ id }) => id === planet)).map(({ id }) => id);
  const stars: Partial<Record<MissionId, number>> = { ...usePlayerStore.getState().stars };
  for (const mission of MISSION_LIST) if (mission.main && before.includes(mission.planet)) stars[mission.id] ??= 1;
  usePlayerStore.setState({ stars });
}

/** Development helpers on `window.__tpd`. Production builds do not include this file. */
export function exposeDebug(game: GameManager): void {
  if (new URLSearchParams(window.location.search).has('all')) openUpTo('eclipse');
  Object.assign(window, {
    __tpd: {
      game,
      store: useGameStore,
      players: usePlayerStore,
      missions: useMissionStore,
      dialogue: useDialogueStore,
      fly(planet: PlanetId) {
        openUpTo(planet);
        useGameStore.getState().travel(planet);
      },
      /** Puts Pip two metres in front of a place on the ground. */
      goTo(id: PlaceId) {
        const place = game.world.places.find((entry) => entry.id === id)!;
        const dir = game.places.position(id).clone().addScaledVector(tangent(place.facing.clone(), place.dir), 1.9).normalize();
        game.player.spawn(dir, tangent(place.facing.clone().negate(), dir));
        game.camera.reset(game.player.position, game.player.up, game.player.facing);
      },
      teleport(lat: number, lon: number) {
        const dir = dirFromLatLon(lat, lon);
        game.player.spawn(dir, tangent(game.player.facing.clone(), dir));
        game.camera.reset(game.player.position, game.player.up, game.player.facing);
      },
      /** Average and worst frame time over a few seconds. */
      measure(seconds = 3) {
        return new Promise((resolve) => {
          const times: number[] = [];
          let last = performance.now();
          const end = last + seconds * 1000;
          const tick = (now: number) => {
            times.push(now - last);
            last = now;
            if (now < end) return void requestAnimationFrame(tick);
            times.sort((a, b) => a - b);
            const average = times.reduce((sum, t) => sum + t, 0) / times.length;
            resolve({ fps: 1000 / average, slowestMs: times.at(-1), p99Ms: times[Math.floor(times.length * 0.99)] });
          };
          requestAnimationFrame(tick);
        });
      },
    },
  });
}
