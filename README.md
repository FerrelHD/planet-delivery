# Tiny Planet Delivery

A PS1-style 3D browser game about Pip, a small space courier who runs around tiny round planets delivering strange parcels.

**Status:** in development. All five planets and all 15 deliveries are playable, from the first parcel to the last letter. Upgrades, collectibles, saving, sound and the full menus are planned in [PLAN.md](PLAN.md) (in Indonesian, with story spoilers). Until saving exists, a page reload starts over.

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
| `npm test` | Simulated play: every planet, collisions, all 15 deliveries without upgrades |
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

During development, `http://localhost:5173/?all` opens every planet.

## How it works

- **Ground:** each planet is a subdivided icosahedron shaped by a height function. Physics and rendering read the same triangles.
- **Movement:** a fixed 60 Hz simulation. Up is always away from the centre of the nearest planet or floating rock. Rapier handles collisions with props only.
- **Deliveries:** missions are plain data in `src/data/missions.ts` and `src/data/missions/`, run by `src/game/missions/MissionManager.ts`.
- **Art:** every model and texture is generated in code. There are no asset files.

Built with React, TypeScript, Vite, Three.js, React Three Fiber, Rapier and Zustand.
