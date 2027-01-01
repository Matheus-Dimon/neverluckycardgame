import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { adsTxt, adsenseClient } from './src/ads/adsenseIds.js';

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
const { version: VERSION, minAppVersion: MIN_APP } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
// The newest version of the Windows program: the page tells the older ones to update (src/native/updateCheck.js).
// A build made without the rest of the repository says nothing of it
const DESKTOP = (() => {
  try { return JSON.parse(readFileSync(new URL('../desktop/package.json', import.meta.url), 'utf8')).version; } catch { return undefined; }
})();
const BUILT_AT = new Date().toISOString();

const versionFile = () => ({
  name: 'neverlucky-version-file',
  apply: 'build',
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'version.json',
      source: JSON.stringify({ commit: COMMIT, version: VERSION, builtAt: BUILT_AT, desktop: DESKTOP }, null, 2) + '\n',
    });
  },
});

// What the Android app reads to update itself (src/native/liveUpdate.js): every file of this build
// with its hash, so it downloads only what changed. Written last, when public/ is already copied.
const appManifest = () => {
  let out = 'dist';
  return {
    name: 'neverlucky-app-manifest',
    apply: 'build',
    configResolved(config) { out = resolve(config.root, config.build.outDir); },
    closeBundle() {
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile())
        .map(entry => join(entry.parentPath ?? entry.path, entry.name))
        .map(path => [relative(out, path).replaceAll('\\', '/'), path])
        .filter(([name]) => !name.startsWith('app/'))
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([name, path]) => [name, createHash('sha256').update(readFileSync(path)).digest('hex')]);
      if (!files.some(([name]) => name === 'index.html')) return; // the build failed: nothing to announce
      mkdirSync(join(out, 'app'), { recursive: true });
      writeFileSync(join(out, 'app', 'latest.json'), JSON.stringify({ commit: COMMIT, version: VERSION, builtAt: BUILT_AT, minApp: MIN_APP, files }));
    },
  };
};

// What search engines, link previews and AdSense read at the root of the site. ads.txt and the
// AdSense tag (which proves who owns the site, and loads no ad) exist only with the owner's real
// publisher id in VITE_ADSENSE_CLIENT: without it there is no file, never a made-up one.
const siteFiles = (env) => {
  const site = (env.VITE_PUBLIC_SITE_URL || 'https://neverluckycardgame.vercel.app').replace(/\/+$/, '');
  const client = adsenseClient(env.VITE_ADSENSE_CLIENT);
  if (env.VITE_ADSENSE_CLIENT && !client) console.warn('VITE_ADSENSE_CLIENT is not a publisher id (ca-pub- and 16 digits): ignored');
  return {
    name: 'neverlucky-site-files',
    transformIndexHtml: (html) => ({
      html: html.replaceAll('%SITE_URL%', site),
      tags: client ? [{ tag: 'meta', attrs: { name: 'google-adsense-account', content: client }, injectTo: 'head' }] : [],
    }),
    generateBundle() {
      const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
      if (client) emit('ads.txt', adsTxt(client));
      emit('robots.txt', `User-agent: *\nAllow: /\nDisallow: /reset-password\n\nSitemap: ${site}/sitemap.xml\n`);
      const pages = ['/', '/portal', '/news', '/roadmap', '/download', '/about', '/terms', '/privacy'].map(path => `  <url><loc>${site}${path}</loc></url>`).join('\n');
      emit('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages}\n</urlset>\n`);
    },
  };
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), versionFile(), appManifest(), siteFiles(loadEnv(mode, process.cwd(), 'VITE_'))],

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
    // Pictures (art of the cards and of the effects, WebP; the icons, PNG) stay as files: inlined as
    // base64 they were 428 kB of the first download, for pictures that only the board and the deck show
    assetsInlineLimit: (file) => (/\.(webp|png)$/.test(file) ? false : undefined),
    rollupOptions: {
      input: './index.html'
    }
  },

  resolve: {
    alias: {
      '@': '/src'
    }
  }
}));
