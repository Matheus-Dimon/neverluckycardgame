import { progressAPI } from './api.js'

/*
 * The player's progress against the computer. It belongs to the account, but a copy is kept in this
 * device: the screens open at once, and nothing is lost if the server is asleep or unreachable.
 */

const storageKey = (name) => `neverlucky.${name}.${localStorage.getItem('userId') || 'guest'}`

function read(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(name))) ?? fallback
  } catch {
    return fallback
  }
}
const write = (name, value) => localStorage.setItem(storageKey(name), JSON.stringify(value))

/* ------------------- CHALLENGE ------------------- */
const START = { level: 1, best: 1 }

/** level: the rival to face now; best: the highest level ever reached. */
export function localChallenge() {
  const { level, best } = read('challenge', START)
  return level >= 1 && best >= level ? { level, best } : START
}

// One thing at a time, or a result could be sent twice
let queue = Promise.resolve()
const inOrder = (task) => {
  const done = queue.then(task)
  queue = done.catch(() => {})
  return done
}

// Refused for good: sending it again would not help
const isRefusal = ({ status }) => status >= 400 && status < 500 && ![401, 403, 408, 429].includes(status)

/** Sends what is still only in this device and returns the situation in the account. */
async function syncChallenge() {
  let mine = await progressAPI.challenge()
  // From before the progress was kept in the account
  const local = localChallenge()
  if (!mine.saved && local.best > 1) mine = await progressAPI.importChallenge(local)

  for (let pending; (pending = read('challenge.pending', [])).length > 0;) {
    try {
      mine = pending[0].restart ? await progressAPI.restartChallenge() : await progressAPI.challengeResult(pending[0])
    } catch (error) {
      if (!isRefusal(error)) throw error
      console.error('Challenge result refused:', error)
    }
    write('challenge.pending', read('challenge.pending', []).slice(1))
  }
  write('challenge', { level: mine.level, best: mine.best })
  return mine
}

export const loadChallenge = () => inOrder(syncChallenge)

/** result: { level, won, life, rounds }. Resolves to the account's situation, with the points gained. */
export function recordChallenge(result) {
  if (result.won) {
    const { level, best } = localChallenge()
    const next = Math.max(level, result.level + 1)
    write('challenge', { level: next, best: Math.max(best, next) })
  }
  write('challenge.pending', [...read('challenge.pending', []), result])
  return loadChallenge()
}

/**
 * Back to level 1, at once in this device. The account is told in its turn, after the results still
 * waiting: a win sent after the restart would take the player back up. So neither a server asleep
 * nor a result it does not take yet (429) keeps the player from starting over.
 */
export function restartChallenge() {
  write('challenge', { level: 1, best: localChallenge().best })
  write('challenge.pending', [...read('challenge.pending', []), { restart: true }])
  return loadChallenge()
}

/* ------------------- STORY ------------------- */
/** How many chapters have been finished. */
export const localStory = () => read('story', 0)

export async function loadStory() {
  const { chapters } = await progressAPI.story()
  const finished = Math.max(localStory(), chapters)
  write('story', finished)
  if (finished > chapters) await progressAPI.finishChapter(finished)
  return finished
}

export function finishChapter(chapter) {
  write('story', Math.max(localStory(), chapter))
  // If it fails, the next visit to the story sends it
  progressAPI.finishChapter(chapter).catch(error => console.error('Chapter not saved yet:', error))
}
