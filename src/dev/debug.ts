import type { GameManager } from '../game/GameManager';
import { dirFromLatLon, tangent } from '../game/math';
import { useGameStore } from '../store/gameStore';

/** Development helpers on `window.__tpd`. Production builds do not include this file. */
export function exposeDebug(game: GameManager): void {
  Object.assign(window, {
    __tpd: {
      game,
      store: useGameStore,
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
