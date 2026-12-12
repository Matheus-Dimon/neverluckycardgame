import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  server: {
    open: true,
    proxy: {
      '/api': { target: 'http://localhost:8081', changeOrigin: true },
      '/ws':  { target: 'http://localhost:8081', changeOrigin: true, ws: true },
      '/actuator': { target: 'http://localhost:8081', changeOrigin: true },
    },
  },

  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: './index.html'
    }
  },

  resolve: {
    alias: {
      '@': '/src'
    }
  }
});
