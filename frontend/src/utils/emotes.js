/*
 * The emotes in a match: who has which, what is being shown on each side, and the silence a player can
 * ask for. The heroes' movements are in holograms/dances.js and the drawings in emblems.js. Nothing
 * here touches the state of the match: an emote never waits for a move nor makes one wait.
 */
import { DANCES } from '../holograms/dances.js'

export const FREE_EMOTES = ['emote_aceno', 'emote_aplauso', 'emote_reverencia']
export const EMOTE_WAIT = 4000 // the server refuses another one before this (EmoteService.WAIT)
const MUTE_KEY = 'neverlucky.emotes.muted'

/** The emotes a player can use, the free ones first. */
export function emotesOf(catalog = [], owned = []) {
  const has = new Set(owned.map(o => o.itemId))
  const bought = catalog.filter(item => item.type === 'EMOTE' && DANCES[item.id] && !FREE_EMOTES.includes(item.id) && has.has(item.id))
  return [...FREE_EMOTES, ...bought.map(item => item.id)]
}

const showing = { player1: null, player2: null } // { id, at }
const listeners = new Set()
const incoming = new Set()
const notify = () => listeners.forEach(fn => fn())
let muted = null

export const emotes = {
  get: (side) => showing[side],
  subscribe(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },

  /** The hero of that side does it: the drawing over them, and the dance (HeroStage.jsx). */
  show(side, id) {
    const dance = DANCES[id]
    if (!dance || !(side in showing)) return false
    const now = { id, at: Date.now() }
    showing[side] = now
    notify()
    setTimeout(() => {
      if (showing[side] !== now) return
      showing[side] = null
      notify()
    }, dance.ms)
    return true
  },

  /** A match that begins or ends takes them down. */
  clear() {
    showing.player1 = showing.player2 = null
    notify()
  },

  /** From the other player (WebSocketContext.jsx): kept apart from the messages that carry the match. */
  receive(payload) { if (payload) incoming.forEach(fn => fn(payload)) },
  onReceive(fn) {
    incoming.add(fn)
    return () => incoming.delete(fn)
  },

  get muted() {
    if (muted === null) { try { muted = localStorage.getItem(MUTE_KEY) === '1' } catch { muted = false } }
    return muted
  },
  mute(on) {
    muted = on
    try { localStorage.setItem(MUTE_KEY, on ? '1' : '0') } catch { /* private mode: until the page closes */ }
    if (on) showing.player2 = null
    notify()
  },
}
