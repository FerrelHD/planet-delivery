# Tiny Planet Delivery

A PS1-style 3D browser game about Pip, a small space courier who runs around tiny round planets delivering strange parcels.

**Status:** in development. The first planet, Verdant, is playable with three deliveries. Four more planets, upgrades, collectibles, saving and sound are planned in [PLAN.md](PLAN.md) (in Indonesian).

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
| `npm test` | Simulated play: walking around the planet, collisions, all deliveries |
| `npm run build` | Type check and production build in `dist/` |
| `npm run preview` | Serves the production build |

## Controls

| Key | Action |
|---|---|
| W A S D | Move |
| Mouse | Look around |
| Shift | Sprint |
| Space | Jump, hold to go higher |
| E | Talk, pick up, deliver |
| Tab | Deliveries |
| Esc | Pause |

## How it works

- **Ground:** each planet is a subdivided icosahedron shaped by a height function. Physics and rendering read the same triangles.
- **Movement:** a fixed 60 Hz simulation. Up is always away from the planet centre. Rapier handles collisions with props only.
- **Deliveries:** missions are plain data in `src/data/missions.ts`, run by `src/game/missions/MissionManager.ts`.
- **Art:** every model and texture is generated in code. There are no asset files.

Built with React, TypeScript, Vite, Three.js, React Three Fiber, Rapier and Zustand.
