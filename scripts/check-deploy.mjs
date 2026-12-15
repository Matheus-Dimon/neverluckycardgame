#!/usr/bin/env node
/*
 * Does the public site run the code of this repository?
 *
 *   node scripts/check-deploy.mjs            compares with the HEAD of this clone
 *   node scripts/check-deploy.mjs <commit>   compares with that commit
 *
 * The front writes the commit it was built from in /version.json (see frontend/vite.config.js);
 * the back says the one Render deployed in /health. Exit code 0 only when both match.
 * FRONT_URL and BACK_URL change where it looks.
 */
import { execSync } from 'node:child_process'

const FRONT = process.env.FRONT_URL || 'https://neverluckycardgame.vercel.app'
const BACK = process.env.BACK_URL || 'https://neverlucky-backend-x0rh.onrender.com'
const expected = process.argv[2] || execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim()

async function json(url) {
  // The back sleeps on the free plan: the first answer can take a minute
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(120_000) })
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response.json()
}

async function check(name, url, read) {
  try {
    const commit = read(await json(url))
    const ok = commit === expected
    console.log(`${ok ? 'OK  ' : 'DIFF'} ${name}: ${commit}`)
    return ok
  } catch (error) {
    console.log(`FAIL ${name}: ${error.message}`)
    return false
  }
}

console.log(`expected: ${expected}`)
const results = [
  await check('front', `${FRONT}/version.json`, body => body.commit),
  await check('back ', `${BACK}/health`, body => body.status === 'UP' ? body.commit : `status ${body.status}`),
]
process.exit(results.every(Boolean) ? 0 : 1)
