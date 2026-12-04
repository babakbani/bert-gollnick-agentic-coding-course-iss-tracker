import { defineConfig } from 'vite';

export default defineConfig({
  build: { chunkSizeWarningLimit: 1000 }, // three.js alone is ~600 kB
  server: {
    port: 5173,
    // In dev, the Vite server forwards /api to the Node server.
    proxy: { '/api': 'http://localhost:3000' },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js', 'server/**/*.test.js'],
  },
});
