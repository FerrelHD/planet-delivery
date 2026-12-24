# Tiny Planet Delivery

A PS1-style 3D browser game about Pip, a small space courier who runs around tiny round planets delivering strange parcels.

**Play it:** https://ferrelhd.github.io/planet-delivery/

[![Title screen: Pip runs on top of a small green planet, with other planets around it](docs/screenshots/title.webp)](https://ferrelhd.github.io/planet-delivery/)

| | |
|---|---|
| ![Pip talks to Bram, a snail in a courier cap, in front of the delivery station](docs/screenshots/dialogue.webp) | ![Verdant: the delivery station and the rocket on a green hill](docs/screenshots/verdant.webp) |
| ![Dusty: Pip meets Nana Dune, a tortoise, beside a house in the desert](docs/screenshots/dusty.webp) | ![Glacia: a snowman in a straw hat next to a crate of mail](docs/screenshots/glacia.webp) |
| ![Vortex: Zib stands on the ground and Zob hangs from the floating rock above](docs/screenshots/vortex.webp) | ![Eclipse: Umbra waits in front of a tall closed gate in the dark](docs/screenshots/eclipse.webp) |
| ![The planet map: five planets joined by a route, two of them still locked](docs/screenshots/map.webp) | ![The journal, an open book with found letters and stamps](docs/screenshots/journal.webp) |

**Status:** complete. Five planets and 15 deliveries from the intro to the ending, with music, sound, settings, upgrades, collectibles, automatic saving and free play afterwards. The design is in [PLAN.md](PLAN.md) (in Indonesian, with story spoilers).

## Run it

You need Node.js 22 or newer.

```sh
npm install
npm run dev
```

Then open the address it prints. The game needs a browser with WebGL 2, on a computer, phone or tablet.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Simulated play: every planet, all 15 deliveries without upgrades, every collectible, saving, settings, the story |
| `npm run build` | Type check and production build in `dist/` |
| `npm run preview` | Serves the production build at `http://localhost:4173` |
| `npm run audio` | Renders all music and sounds again, about 10 seconds |

## Put it online

Every push to `main` runs the tests and publishes the game to GitHub Pages, through `.github/workflows/pages.yml`. If a test fails, the published version stays as it was.

To host it somewhere else:

`npm run build` writes a static site to `dist/`. Upload that folder to any web host. All paths are relative, so a subfolder works too. Opening `dist/index.html` straight from the disk does not work, because browsers block modules there.

The first visit downloads about 1.6 MB compressed, provided the host compresses `.js` and `.wasm` files, plus the music and sounds (2.9 MB in total).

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

On a touch screen the game shows its own controls, upright or sideways:

| Touch | Action |
|---|---|
| Left thumb | Move, push to the rim to sprint |
| Swipe anywhere else | Look around |
| Jump | Hold to go higher |
| Orange button | Talk, pick up, deliver, board the rocket |
| Menu | Pause, deliveries, journal, upgrades, planet map, full screen (not on iPhone) |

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

## Settings

Volume for everything, music and sounds, mouse or swipe speed, inverted camera, sharpness (240, 360 or 480 lines, or the sharpness of the screen) and the retro effects. They are stored apart from the progress, so a new game keeps them.

If the browser does not hand over the mouse, hold a mouse button and drag to look around.

## How it works

- **Ground:** each planet is a subdivided icosahedron shaped by a height function. Physics and rendering read the same triangles.
- **Movement:** a fixed 60 Hz simulation. Up is always away from the centre of the nearest planet or floating rock. Rapier handles collisions with props only.
- **Deliveries:** missions are plain data in `src/data/missions.ts` and `src/data/missions/`, run by `src/game/missions/MissionManager.ts`.
- **Controls:** `src/game/input/Input.ts` turns keys, mouse and fingers into the same few commands. The buttons for fingers are in `src/components/touch`.
- **Look of the interface:** colors and fonts are set in `src/styles/global.css`, small pixel drawings in `src/components/ui/PixelIcon.tsx`. The portraits in conversations are taken from the 3D characters by `src/game/npc/PortraitStudio.tsx`. The fonts Jersey 15 and Bitter are under the SIL Open Font License, see `public/assets/fonts/LICENSE.txt`.
- **Collectibles:** placed in each world file, picked up by `src/game/collectibles/Collectibles.ts`. Saves refer to them by number, so add new ones at the end.
- **Saves:** `src/game/save/SaveManager.ts` checks every value it reads. When the format changes, raise `SAVE_VERSION` and add a migration.
- **Picture:** `src/game/rendering/materials.ts` snaps corners to a coarse grid and bends textures on small props. `RetroPass.ts` reduces the colors and adds the dither pattern.
- **Menus and story scenes** share the little solar system in `src/game/space/SolarSystem.tsx`. The texts are in `src/data/story.ts`.
- **Sound:** `src/game/audio/AudioManager.ts` listens to game events. Nothing else in the game knows about sound.
- **Assets:** models and textures are generated while the game runs. Music and sounds are synthesized by `scripts/audio/` into `public/assets/audio`, so no file comes from elsewhere.

### Where things are

| Folder | Contents |
|---|---|
| `src/app` | Starts the game and loads one planet at a time |
| `src/components` | HUD, dialogue, menus, shop, journal and story screens |
| `src/data` | Texts and numbers: missions, people, planets, upgrades, finds, story |
| `src/store` | Zustand stores for progress, missions, dialogue, settings and the current screen |
| `src/game` | The simulation and everything drawn in 3D, one folder per system |
| `src/game/worlds` | Layout, height and colors of each planet, loaded when Pip flies there |
| `src/game/config/tuning.ts` | Speeds, jump height, camera and picture settings |
| `src/dev` | Test helpers that are left out of production builds |
| `scripts` | The music and sound renderer |
| `tests` | Simulated players and checks |

`vite.config.ts` ships the Rapier binary as a separate file in production builds, because the package carries it as text inside its script.

## Known limitations

- No gamepad support.
- The touch controls were tested in an emulated phone, not yet on many real ones.
- One save per browser, with no slots and no online copy. Clearing the site data erases it.
- Deliveries are not saved halfway. After a reload the parcel is back at its pickup.
- Tested in Microsoft Edge and the browser of the Claude desktop app, both built on Chromium. Firefox and Safari are untested.
- The console shows one deprecation notice about `THREE.Clock`. It comes from React Three Fiber and is harmless.

Built with React, TypeScript, Vite, Three.js, React Three Fiber, Rapier, Zustand and Howler.js.
