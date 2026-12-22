// The reducer lives in a .jsx next to React: esbuild bundles it (as Vite would) so node:test can load it.
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const cache = new Map()

/** Imports the given modules (paths from frontend/src) bundled as one, with assets and globs stubbed. */
export async function load(source) {
  if (cache.has(source)) return cache.get(source)
  const job = build({
    stdin: { contents: source, resolveDir: root + 'src', loader: 'js' },
    bundle: true, write: false, packages: 'external', platform: 'node', format: 'esm', logLevel: 'error',
    jsx: 'automatic', loader: { '.js': 'jsx', '.png': 'empty', '.webp': 'empty', '.jpg': 'empty', '.gif': 'empty', '.mp3': 'empty', '.wav': 'empty', '.css': 'empty', '.svg': 'empty' },
    define: { 'import.meta.env': '{"DEV":false,"PROD":true,"BASE_URL":"/"}', 'import.meta.glob': 'globalThis.__glob' },
    banner: { js: 'globalThis.__glob ||= () => ({}); globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };' },
  }).then(({ outputFiles }) => {
    // Beside node_modules, so that the packages left out of the bundle are found
    const dir = root + 'node_modules/.cache/tests/'
    mkdirSync(dir, { recursive: true })
    const file = dir + createHash('sha1').update(source).digest('hex').slice(0, 12) + '.mjs'
    writeFileSync(file, outputFiles[0].text)
    return import(pathToFileURL(file).href)
  })
  cache.set(source, job)
  return job
}
