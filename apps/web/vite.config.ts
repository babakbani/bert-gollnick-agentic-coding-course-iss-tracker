import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: { chunkSizeWarningLimit: 1000 }, // three.js alone is about 600 kB
  // satellite.js 7 ships an optional WebAssembly worker that uses top-level await; we only use
  // its plain JavaScript functions, but the worker must still be bundled as an ES module.
  worker: { format: 'es' },
  server: {
    port: 5173,
    // In dev, Vite forwards /api to the API service (nginx does this in Docker).
    proxy: { '/api': 'http://localhost:8000' },
  },
  test: {
    environment: 'node',
    // Process CSS so `style.css?raw` returns the real text (by default Vitest gives CSS as an empty string).
    css: true,
    include: ['src/**/*.test.ts'],
  },
});
