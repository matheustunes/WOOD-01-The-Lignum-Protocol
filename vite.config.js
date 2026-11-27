import { defineConfig } from 'vite';

export default defineConfig({
  // Vite's full reload recreates Phaser and discards the current run. Defer it
  // until the player deliberately returns to the menu; CSS HMR stays intact.
  plugins: [{
    name: 'wood-defer-full-reload',
    configureServer(server) {
      const send = server.ws.send.bind(server.ws);
      server.ws.send = (payload, ...args) => {
        if (payload && typeof payload === 'object' && payload.type === 'full-reload') {
          return send({ type: 'custom', event: 'wood:reload-pending', data: { path: payload.path } });
        }
        return send(payload, ...args);
      };
    },
  }],
  base: './',
  build: {
    rollupOptions: {
      output: { manualChunks: { phaser: ['phaser'] } },
    },
    // O motor Phaser é distribuído em um chunk próprio de aproximadamente 1,2 MB.
    chunkSizeWarningLimit: 1500,
  },
});
