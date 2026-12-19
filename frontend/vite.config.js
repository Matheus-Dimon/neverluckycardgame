import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The commit this build came from: Vercel and GitHub Actions say it; on a machine, git does.
// It goes into the bundle and into /version.json, so anyone can check what the public site runs
// (see scripts/check-deploy.mjs at the root of the repository).
function commitOfBuild() {
  const fromCi = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA;
  if (fromCi) return fromCi;
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return 'unknown';
  }
}

const COMMIT = commitOfBuild();
// The game's version (package.json): shown on the menu, and the Android app's versionName/versionCode
const VERSION = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
const BUILT_AT = new Date().toISOString();

const versionFile = () => ({
  name: 'neverlucky-version-file',
  apply: 'build',
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'version.json',
      source: JSON.stringify({ commit: COMMIT, version: VERSION, builtAt: BUILT_AT }, null, 2) + '\n',
    });
  },
});

export default defineConfig({
  plugins: [react(), versionFile()],

  define: {
    // sockjs-client usa `global` (Node), que não existe no navegador
    global: 'globalThis',
    __APP_COMMIT__: JSON.stringify(COMMIT),
    __APP_BUILT_AT__: JSON.stringify(BUILT_AT),
    __APP_VERSION__: JSON.stringify(VERSION),
  },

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
    // PNGs (art of the cards and of the effects) stay as files: inlined as base64 they were
    // 428 kB of the first download, for pictures that only the board and the deck show
    assetsInlineLimit: (file) => (file.endsWith('.png') ? false : undefined),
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
