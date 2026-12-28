import { STUDIO } from '../studio/flag.js'

/*
 * Whether the battlefield engine (src/engine) draws the field of the matches. It does, unless told not to:
 *
 *   ?engine=0    the matches of this browser are drawn by the cards, from now on: the one step back
 *   ?engine      and by the engine again
 *
 * To take everybody back at once, BY_DEFAULT is the one word to change. The answer is kept (KEY), so that
 * it holds from the portal to the match and the next day. In the studio the word only opens the proof
 * scene (?studio&engine) and nothing is kept.
 */
const BY_DEFAULT = true
const KEY = 'neverlucky.engine' // 'on' | 'off'; nothing: BY_DEFAULT
const word = typeof window !== 'undefined' && window.location ? new URLSearchParams(window.location.search).get('engine') : null
const NO = new Set(['0', 'off'])

/** Whether the address asks for it (the proof scene). */
export const ENGINE = word !== null && !NO.has(word)

/** What is kept once the address has said `asked` (null: nothing): whether the matches are the engine's. */
export function keptAs(asked, store) {
  try {
    if (asked !== null) store.setItem(KEY, NO.has(asked) ? 'off' : 'on')
    const kept = store.getItem(KEY)
    return kept ? kept !== 'off' : BY_DEFAULT
  } catch { return asked === null ? BY_DEFAULT : !NO.has(asked) } // private mode: until the page closes
}

/** Whether the engine draws the field of the matches. */
export const MATCH_ENGINE = typeof window !== 'undefined' && !!window.location && !STUDIO && keptAs(word, { getItem: k => window.localStorage.getItem(k), setItem: (k, v) => window.localStorage.setItem(k, v) })
