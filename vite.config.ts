import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths let the build run from any subfolder of a static host.
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 3500 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
