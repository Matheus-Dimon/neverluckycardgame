// How hard the modes against the computer are, measured with simulated matches.
//   node scripts/balance/simulate.mjs challenge --player regular --levels 1-10 --matches 12
//   node scripts/balance/simulate.mjs challenge --levels 5 --hp 40,50,60     (looks for the right life)
//   node scripts/balance/simulate.mjs rogue --player strong --matches 9 --scale 1,1.2
//   node scripts/balance/simulate.mjs story --player strong --decks admin.json --split 1   (the decks of an account, each in its row; see savedSetupOf)
// Prints the share of victories (or the floors won, in the Dungeon). The same call always gives the
// same numbers, unless it stops at --seconds (55 by default), when it tells how many it played.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { PLAYERS, SOURCE, descend, fight } from './match.mjs'

const WORKERS = 3

if (!isMainThread) {
  console.log = console.error = () => {} // the reducer and the account talk to the browser's console
  // planTurn stops now and then to let the screen move: here there is no screen
  globalThis.setTimeout = (run) => setImmediate(run)
  const m = await import(workerData)
  parentPort.on('message', async (job) => {
    parentPort.postMessage({ job, result: await (job.mode === 'rogue' ? descend : fight)(m, job) })
  })
  parentPort.postMessage({})
} else {
  const [mode, ...rest] = process.argv.slice(2)
  const options = {}
  for (let i = 0; i < rest.length; i += 2) options[rest[i].slice(2)] = rest[i + 1]
  const range = (text) => { const [from, to = from] = text.split('-').map(Number); return Array.from({ length: to - from + 1 }, (_, i) => from + i) }
  const players = options.player ? options.player.split(',') : Object.keys(PLAYERS)
  const matches = Number(options.matches || 12)
  const list = (text) => text ? text.split(',').map(Number) : [undefined]
  const levels = mode === 'rogue' ? [undefined] : range(options.levels || '1-10')
  const end = Date.now() + Number(options.seconds || 55) * 1000
  const saved = options.decks ? JSON.parse(readFileSync(options.decks, 'utf8')) : undefined

  // Seed by seed, so that stopping early leaves every row with about as many matches
  const jobs = []
  for (let seed = 1; seed <= matches; seed++) for (const player of players) for (const level of levels) {
    for (const hp of list(options.hp)) for (const scale of list(options.scale)) jobs.push({ mode, player, level, hp, scale, seed, saved, rivalSkill: Number(options.rivalSkill) || undefined })
  }

  const { load } = await import('../../tests/bundle.mjs')
  await load(SOURCE)
  const bundle = fileURLToPath(new URL('../../node_modules/.cache/tests/', import.meta.url)) + createHash('sha1').update(SOURCE).digest('hex').slice(0, 12) + '.mjs'

  const rows = new Map()
  let played = 0
  await Promise.all(Array.from({ length: WORKERS }, () => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: pathToFileURL(bundle).href })
    const stop = setTimeout(() => worker.terminate(), Math.max(0, end - Date.now()))
    worker.on('error', fail).on('exit', () => { clearTimeout(stop); done() })
    worker.on('message', ({ job, result }) => {
      if (job) {
        played++
        const deck = job.saved && options.split ? job.saved.presets[(job.seed - 1) % job.saved.presets.length].name : null
        const key = [job.player, deck, job.level && `level ${job.level}`, job.hp && `hp ${job.hp}`, job.scale && `scale ${job.scale}`].filter(Boolean).join(' · ')
        rows.set(key, [...(rows.get(key) || []), result])
      }
      const next = jobs.shift()
      if (next && Date.now() < end) worker.postMessage(next)
      else worker.terminate()
    })
  })))

  const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length
  for (const key of [...rows.keys()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    const results = rows.get(key)
    console.log(key.padEnd(34), mode === 'rogue'
      ? `floors won: ${results.map(r => r.floors).sort((a, b) => a - b).join(' ')} (mean ${mean(results.map(r => r.floors)).toFixed(1)}), ${mean(results.map(r => r.rounds)).toFixed(0)} rounds`
      : `${String(Math.round(100 * mean(results.map(r => r.won ? 1 : 0)))).padStart(3)}% of ${results.length}, ${mean(results.map(r => r.rounds)).toFixed(1)} rounds`)
  }
  if (jobs.length) console.log(`(stopped by the time after ${played} matches)`)
}
