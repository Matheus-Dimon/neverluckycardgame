import { STUDIO } from '../studio/flag.js'

/*
 * Who asks for the battlefield engine (src/engine). It is off by default: the field of a match is the
 * one of the cards.
 *
 *   ?engine      the matches of this browser are drawn by the engine, from now on
 *   ?engine=0    and by the cards again: the one step back
 *
 * The answer is kept (KEY), so that it holds from the portal to the match and the next day. In the studio
 * the word only opens the proof scene (?studio&engine) and nothing is kept.
 */
const KEY = 'neverlucky.engine'
const word = typeof window !== 'undefined' && window.location ? new URLSearchParams(window.location.search).get('engine') : null
const NO = new Set(['0', 'off'])

/** Whether the address asks for it (the proof scene). */
export const ENGINE = word !== null && !NO.has(word)

/** What is kept once the address has said `asked` (null: nothing): whether the matches are the engine's. */
export function keptAs(asked, store) {
  try {
    if (asked !== null) { if (NO.has(asked)) store.removeItem(KEY); else store.setItem(KEY, 'on') }
    return store.getItem(KEY) === 'on'
  } catch { return asked !== null && !NO.has(asked) } // private mode: until the page closes
}

/** Whether the engine draws the field of the matches. */
export const MATCH_ENGINE = typeof window !== 'undefined' && !!window.location && !STUDIO && keptAs(word, { getItem: k => window.localStorage.getItem(k), setItem: (k, v) => window.localStorage.setItem(k, v), removeItem: k => window.localStorage.removeItem(k) })
