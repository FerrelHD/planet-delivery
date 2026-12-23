# Tiny Planet Delivery

A PS1-style 3D browser game about Pip, a small space courier who runs around tiny round planets delivering strange parcels.

**Status:** in development. All five planets and all 15 deliveries are playable, with upgrades, collectibles, a journal and automatic saving. Sound, settings, the full menus and the ending sequence are planned in [PLAN.md](PLAN.md) (in Indonesian, with story spoilers).

## Run it

You need Node.js 22 or newer.

```sh
npm install
npm run dev
```

Then open the address it prints.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Simulated play: every planet, all 15 deliveries without upgrades, every collectible, saving |
| `npm run build` | Type check and production build in `dist/` |
| `npm run preview` | Serves the production build |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look around |
| Shift | Sprint |
| Space | Jump, hold to go higher |
| E | Talk, pick up, deliver, board the rocket |
| Tab | Deliveries |
| J | Journal |
| U | Upgrades |
| M | Planet map |
| Esc | Pause |

## Planets

Finish both main deliveries on a planet to open the next one, then board the rocket at the landing site. Open planets can be visited again at any time.

| Planet | What is different |
|---|---|
| Verdant | Hills and first steps |
| Dusty | Slippery loose sand, moving platforms, a hidden depot |
| Glacia | A frozen lake, long slides, a climb against the clock |
| Vortex | Bubbles of weak gravity, and rocks to stand on upside down |
| Eclipse | Darkness, a crystal puzzle, and The Sorter |

During development, `http://localhost:5173/?all` opens every planet. Nothing is saved in that mode.

## Progress

- **Coins** come from deliveries, stars and finds. They buy four upgrades with three levels each: Rocket Boots, Magnet Backpack, Gravity Stabilizer and Speed Module.
- **Finds:** every planet hides 20 Space Coins, 3 Lost Letters, 2 Cosmic Stamps and 1 Delivery Token. The journal keeps count.
- **Saving** is automatic, in the `localStorage` of the browser, so each browser has its own save. A delivery that was running starts again at the pickup. A damaged save is set aside and the game starts fresh.

## How it works

- **Ground:** each planet is a subdivided icosahedron shaped by a height function. Physics and rendering read the same triangles.
- **Movement:** a fixed 60 Hz simulation. Up is always away from the centre of the nearest planet or floating rock. Rapier handles collisions with props only.
- **Deliveries:** missions are plain data in `src/data/missions.ts` and `src/data/missions/`, run by `src/game/missions/MissionManager.ts`.
- **Collectibles:** placed in each world file, picked up by `src/game/collectibles/Collectibles.ts`. Saves refer to them by number, so add new ones at the end.
- **Saves:** `src/game/save/SaveManager.ts` checks every value it reads. When the format changes, raise `SAVE_VERSION` and add a migration.
- **Art:** every model and texture is generated in code. There are no asset files.

Built with React, TypeScript, Vite, Three.js, React Three Fiber, Rapier and Zustand.
