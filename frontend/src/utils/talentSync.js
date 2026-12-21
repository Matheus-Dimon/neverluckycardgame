import { TREES, decodeBuild, encodeBuild, loadBuild, saveBuild, spent, validBuild } from './talents.js'
import { authAPI, talentsAPI } from './api.js'

/*
 * The talent trees live in the account. What talents.js keeps on the device is a copy: it opens the
 * tree at once, serves who plays without an account and holds what could not be sent yet.
 * META says whose copy it is and which heroes changed here and still have to go up.
 */
const META = 'neverlucky.talents.account'
const HEROES = Object.keys(TREES)

const readMeta = () => {
  try {
    const meta = JSON.parse(localStorage.getItem(META) || '{}')
    return { owner: meta.owner || null, pending: Array.isArray(meta.pending) ? meta.pending : [] }
  } catch {
    return { owner: null, pending: [] }
  }
}
const writeMeta = (meta) => {
  try { localStorage.setItem(META, JSON.stringify(meta)) } catch { /* private mode without storage */ }
}
const account = () => (authAPI.isAuthenticated() ? localStorage.getItem('userId') : null)

let sending = null
/** Sends the heroes that changed here, one at a time. What fails stays marked, for the next time. */
function send() {
  sending ||= (async () => {
    const user = account()
    for (;;) {
      const { owner, pending: [hero] } = readMeta()
      if (!hero || !user || owner !== user || account() !== user) return
      const sent = encodeBuild(loadBuild(hero))
      try {
        await talentsAPI.save(hero, sent)
      } catch (error) {
        if (error.status !== 400) return // no connection: later. A tree the server refuses never goes up
      }
      const now = readMeta()
      // Changed again while it was on its way: goes once more
      if (now.owner === user && String(encodeBuild(loadBuild(hero))) === String(sent)) writeMeta({ ...now, pending: now.pending.filter(h => h !== hero) })
    }
  })().finally(() => { sending = null })
  return sending
}

let timer
/** Keeps a tree: on the device now, in the account in a moment (several clicks go up as one). */
export function keepTalents(hero, build) {
  saveBuild(hero, build)
  const meta = readMeta()
  writeMeta({ ...meta, pending: [...meta.pending.filter(h => h !== hero), hero] })
  clearTimeout(timer)
  if (account()) timer = setTimeout(send, 500)
}

/**
 * Brings the account's trees to this device, and takes up what only the device has: changes not yet
 * sent, and the trees from before they were kept in the account. A copy left by another account is dropped.
 */
export async function syncTalents() {
  const user = account()
  if (!user) return
  const saved = await talentsAPI.list()
  if (account() !== user) return
  const { owner, pending } = readMeta()
  const mine = owner === user
  const up = []
  for (const hero of HEROES) {
    if (mine && pending.includes(hero)) { up.push(hero); continue }
    const build = saved?.[hero] && decodeBuild(saved[hero])
    if (build && validBuild(hero, build)) saveBuild(hero, build)
    else if (owner && !mine) saveBuild(hero, {})
    else if (spent(hero, loadBuild(hero))) up.push(hero)
  }
  writeMeta({ owner: user, pending: up })
  await send()
}
