import { DataTexture, NearestFilter, RepeatWrapping, SRGBColorSpace } from 'three';
import { createRng, type Rng } from '../math';

/** Brightness of one texel, 0 to 1. Textures are grey and get their colour from vertex colours. */
type Painter = (x: number, y: number, rng: Rng) => number;

export const TILE = 32;
const ATLAS_COLUMNS = 4;

const speckle = (rng: Rng, low: number) => low + (1 - low) * rng();

const PAINTERS = {
  grain: (_x, _y, rng) => speckle(rng, 0.88),
  planks: (x, y, rng) => (y % 8 === 0 ? 0.62 : (x + Math.floor(y / 8) * 11) % 32 === 0 ? 0.7 : speckle(rng, 0.84)),
  shingles: (x, y, rng) => {
    const row = Math.floor(y / 8);
    if (y % 8 === 0) return 0.55;
    if ((x + (row % 2) * 4) % 8 === 0) return 0.68;
    return speckle(rng, 0.84) * (0.86 + (y % 8) * 0.02);
  },
  leaves: (x, y, rng) => ((x * 3 + y * 5) % 7 < 2 ? 0.72 : speckle(rng, 0.8)),
  stone: (x, y, rng) => ((x + y * 2) % 13 === 0 ? 0.76 : speckle(rng, 0.8)),
  bark: (x, _y, rng) => (x % 5 === 0 ? 0.66 : speckle(rng, 0.8)),
  stripes: (_x, y, rng) => (Math.floor(y / 4) % 2 ? 1 : 0.8) * speckle(rng, 0.94),
  parcel: (x, y, rng) => (x > 13 && x < 18 ? 0.72 : y === 16 ? 0.8 : speckle(rng, 0.88)),
} satisfies Record<string, Painter>;

export type TileName = keyof typeof PAINTERS;
const TILE_NAMES = Object.keys(PAINTERS) as TileName[];
const ATLAS_ROWS = Math.ceil(TILE_NAMES.length / ATLAS_COLUMNS);

function makeTexture(width: number, height: number, brightness: (x: number, y: number) => number): DataTexture {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = Math.round(brightness(x, y) * 255);
      data.set([value, value, value, 255], (y * width + x) * 4);
    }
  }
  const texture = new DataTexture(data, width, height);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createAtlas(): DataTexture {
  const rng = createRng(42);
  return makeTexture(ATLAS_COLUMNS * TILE, ATLAS_ROWS * TILE, (x, y) => {
    const name = TILE_NAMES[Math.floor(y / TILE) * ATLAS_COLUMNS + Math.floor(x / TILE)];
    return name ? PAINTERS[name](x % TILE, y % TILE, rng) : 1;
  });
}

/** Moves a 0-1 texture coordinate into a tile, half a texel in from the edge so tiles never bleed. */
export function atlasUv(tile: TileName, u: number, v: number): [number, number] {
  const index = TILE_NAMES.indexOf(tile);
  const inset = 0.5 / TILE;
  const fit = (n: number) => inset + Math.min(Math.max(n, 0), 1) * (1 - 2 * inset);
  return [
    ((index % ATLAS_COLUMNS) + fit(u)) / ATLAS_COLUMNS,
    (Math.floor(index / ATLAS_COLUMNS) + fit(v)) / ATLAS_ROWS,
  ];
}

/** Repeating ground texture: soft clumps with a few darker blades. */
export function createGroundTexture(): DataTexture {
  const rng = createRng(7);
  const texture = makeTexture(64, 64, (x, y) => {
    const clump = Math.sin(x * 0.39) * Math.cos(y * 0.29) * 0.04;
    return Math.min(1, 0.86 + clump + rng() * 0.12 - (rng() > 0.93 ? 0.16 : 0));
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}
