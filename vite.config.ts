import { readFile } from 'node:fs/promises';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * The physics engine carries its binary as text inside the script, which makes it a third larger to download.
 * Production builds ship the same binary as a file of its own. If a new version of the engine is packed
 * differently, nothing is replaced and the game still works.
 */
function separatePhysicsBinary(): Plugin {
  return {
    name: 'separate-physics-binary',
    apply: 'build',
    transform: {
      filter: { id: /rapier3d-compat[\\/]dist[\\/]rapier\.mjs$/ },
      async handler(code, id) {
        const embedded = /\w+\.toByteArray\("[A-Za-z0-9+/=]{20000,}"\)\.buffer/;
        if (!embedded.test(code)) {
          this.warn('The physics binary was not found and stays inside the script.');
          return null;
        }
        const source = await readFile(id.replace(/rapier\.mjs$/, 'rapier_wasm3d_bg.wasm'));
        const file = this.emitFile({ type: 'asset', name: 'physics.wasm', source });
        return { code: code.replace(embedded, `new URL(import.meta.ROLLUP_FILE_URL_${file})`), map: null };
      },
    },
  };
}

export default defineConfig({
  // Relative paths let the build run from any subfolder of a static host.
  base: './',
  plugins: [react(), separatePhysicsBinary()],
  build: { chunkSizeWarningLimit: 1800 },
  // Some tests simulate many minutes of play, which takes a few seconds on a busy computer.
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 30_000 },
});
