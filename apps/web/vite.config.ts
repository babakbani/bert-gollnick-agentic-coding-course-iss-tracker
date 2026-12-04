import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: { chunkSizeWarningLimit: 1000 }, // three.js alone is about 600 kB
  server: {
    port: 5173,
    // In dev, Vite forwards /api to the API service (nginx does this in Docker).
    proxy: { '/api': 'http://localhost:8000' },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
