/*
 * The sound effects of the whole game: one AudioContext, a short, stony room (and a longer hall for
 * the great moments) and a sound for each event.
 *
 * Every sound is a few recordings laid over one another (sfxRecipes.js says which), never a
 * synthesised one. The recordings are in public/sfx, all CC0 (see LICENSES.md there). The takes of
 * a family come from a shuffled bag, never the same twice in a row, each play a bit higher or
 * lower and each layer a bit louder or softer, so that ten blows in a row are ten blows.
 *
 * Nothing is downloaded before the player first touches the page. Then come the interface and the
 * heart of the battle; the rest when a screen asks for it (sfx.load) or when first needed.
 *
 * playSfx(event, options) never throws and never waits: without sound support, or with a recording
 * still on its way, it plays the layers it has, or nothing. A late sound is never played.
 */
import { RECIPES } from './sfxRecipes.js'

const SETTINGS_KEY = 'neverlucky.sfx'
const REPEAT_MS = 45 // the same sound again within this time is the same event, told twice
const FOLDER = `${import.meta.env.BASE_URL || '/'}sfx/`

const settings = { volume: 0.7, muted: false, ...read(SETTINGS_KEY) }
const listeners = new Set()
const lastPlayed = {}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}

/* ── Engine ──────────────────────────────────────────────── */
let ctx = null
let master, room, hall

function start() {
  if (ctx) return
  const Context = window.AudioContext || window.webkitAudioContext
  if (!Context) return
  ctx = new Context()

  // Many sounds at once must not distort
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.ratio.value = 8
  limiter.connect(ctx.destination)
  master = ctx.createGain()
  master.connect(limiter)
  applyVolume()

  // Stone walls: a few early echoes and a dark tail of less than a second; the hall's is longer
  const { sampleRate } = ctx
  const walls = (seconds, fade, level) => {
    const echo = ctx.createBuffer(2, Math.floor(sampleRate * seconds), sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const samples = echo.getChannelData(channel)
      let low = 0
      for (let i = 0; i < samples.length; i++) {
        const left = 1 - i / samples.length
        low += ((Math.random() * 2 - 1) - low) * 0.35
        samples[i] = low * left ** fade * 0.8
      }
      for (const [ms, loud] of [[11, 0.7], [23, 0.5], [37, 0.36], [58, 0.22]]) {
        samples[Math.floor((ms + channel * 4) / 1000 * sampleRate)] += loud
      }
    }
    const reverb = ctx.createConvolver()
    reverb.buffer = echo
    const send = ctx.createGain()
    send.gain.value = level
    send.connect(reverb)
    reverb.connect(master)
    return send
  }
  room = walls(0.9, 3.2, 0.34)
  hall = walls(2.4, 3.6, 0.32)

  load('ui', 'battle')
}

function wake() {
  start()
  // A phone suspends it again when its screen goes off
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {})
}

function applyVolume() {
  if (master) master.gain.value = settings.muted ? 0 : settings.volume
}

/* ── Recordings ──────────────────────────────────────────── */
let manifest = null // { families: { name: { group, files } } }
let listing = null // the request for it
const wanted = new Set() // groups asked for, some maybe before there was sound at all
const takes = {} // family: [{ buffer, from }], as they arrive
const asked = new Set() // families requested

// Safari only knows Vorbis in its latest versions
const EXTENSIONS = (() => {
  try { return new Audio().canPlayType('audio/ogg; codecs="vorbis"') ? ['ogg', 'mp3'] : ['mp3'] } catch { return ['ogg', 'mp3'] }
})()

async function fetchTake(name) {
  for (const extension of EXTENSIONS) {
    try {
      const answer = await fetch(`${FOLDER}${name}.${extension}`)
      if (answer.ok === false) continue
      const buffer = await ctx.decodeAudioData(await answer.arrayBuffer())
      // The mp3 encoder leaves a little silence at the start: the blow must not wait for it
      const data = buffer.getChannelData(0)
      const last = Math.min(data.length, buffer.sampleRate * 0.1)
      let i = 0
      while (i < last && Math.abs(data[i]) < 0.004) i++
      return { buffer, from: i < last ? i / buffer.sampleRate : 0 }
    } catch { /* the other format, if there is one */ }
  }
  return null
}

function loadFamily(name) {
  if (asked.has(name) || !manifest?.families[name]) return
  asked.add(name)
  Promise.all(manifest.families[name].files.map(fetchTake)).then((all) => {
    const arrived = all.filter(Boolean)
    if (arrived.length) takes[name] = arrived
    else asked.delete(name) // no network now: the next time it is needed, again
  })
}

/** Brings groups of recordings (ui, battle, magic, creature, reward), once there is sound. */
function load(...groups) {
  groups.forEach(group => wanted.add(group))
  if (!ctx) return
  listing ||= fetch(`${FOLDER}manifest.json`).then(answer => answer.json()).then((list) => { manifest = list }).catch(() => { listing = null })
  listing.then(() => {
    for (const [name, { group }] of Object.entries(manifest?.families || {})) if (wanted.has(group)) loadFamily(name)
  })
}

const bags = {}
/** The takes in a shuffled bag: all of them before any comes again, and never one twice in a row. */
function nextTake(family) {
  const list = takes[family]
  if (list.length === 1) return list[0]
  const bag = bags[family] ||= { left: [], last: null }
  if (!bag.left.length) {
    bag.left = [...list]
    for (let i = bag.left.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[bag.left[i], bag.left[j]] = [bag.left[j], bag.left[i]]
    }
    if (bag.left.at(-1) === bag.last) bag.left.unshift(bag.left.pop())
  }
  return (bag.last = bag.left.pop())
}

/** Plays one layer; returns when it ends. */
function layer({ take, at, gain, rate, cut }, index, { out, start, pitch, variation }) {
  if (!takes[take]) { loadFamily(take); return 0 }
  const { buffer, from } = variation === undefined ? nextTake(take) : takes[take][variation % takes[take].length]
  // The first layer is the attack and stays on time; the others fall a few milliseconds around it
  const when = start + at + (index ? Math.random() * 0.006 : 0)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = rate * pitch * (0.99 + Math.random() * 0.02)
  const node = ctx.createGain()
  const loud = gain * 10 ** ((Math.random() - 0.5) * 2.5 / 20)
  node.gain.value = loud
  const whole = (buffer.duration - from) / source.playbackRate.value
  const time = Math.min(whole, cut ?? Infinity)
  // A cut sound must not click
  if (time < whole) {
    node.gain.setValueAtTime(loud, when + time * 0.7)
    node.gain.linearRampToValueAtTime(0.0001, when + time)
  }
  source.connect(node)
  node.connect(out)
  source.start(when, from, time * source.playbackRate.value)
  return when + time
}

/* ── Music steps back for the big ones ───────────────────── */
const LOUD = {
  heroHit: 500, powerStorm: 900, cryDamage: 500, legendary: 1000, deathLegendary: 1200, powerDestroy: 800,
  matched: 900, invite: 900, purchase: 1300, reward: 900, victory: 3200, defeat: 3600, 'voice.dragon': 900, 'voice.thunder': 900,
  areaSun: 900, areaBlizzard: 800, 'hit.fire': 600, 'hit.lightning': 700,
}
const duckers = new Set()
/** A blow or a spell told to be heavy (power 2) or the last one (3) also asks for room. */
const quiet = (name, { power }) => LOUD[name] || (power >= 2 && /Hit$|^hit\./.test(name) ? 250 + power * 80 : 0)

/* ── Where each kind of sound is, and which gives way ────── */
const DRY = new Set(['hover', 'stone', 'back', 'error', 'select', 'deselect', 'page', 'aim', 'equip']) // the interface: no room, in the middle
const CLOSE = new Set(['draw', 'deal', 'playWarrior', 'playArcher', 'playCleric', 'dice', 'dicePlain', 'diceWon', 'diceLost']) // on the table
const GRAND = new Set(['legendary', 'deathLegendary', 'victory', 'defeat', 'matched', 'invite', 'purchase', 'reward']) // the long hall
const MAX_SOUNDS = 16 // at the same time; past it the least important one fades
function rank(name) {
  if (name === 'hover') return 0
  if (/^(effort|hurt|trim|fly)\./.test(name)) return 1
  if (CLOSE.has(name) || /^(voice|cast)\./.test(name)) return 2
  if (['victory', 'defeat', 'myTurn', 'endTurn', 'purchase', 'reward'].includes(name)) return 6
  if (/Hit$|^hit\.|^fall\.|^area|^death/.test(name)) return 5
  return DRY.has(name) ? 4 : 3
}
let playing = [] // { start, end, rank, out }
/** Whether there is room for one more sound at `start`; a lesser one leaves to make it. */
function makeRoom(start, level) {
  playing = playing.filter(sound => sound.end > ctx.currentTime)
  const together = playing.filter(sound => sound.start < start + 0.05 && sound.end > start)
  if (together.length < MAX_SOUNDS) return true
  const least = together.reduce((a, b) => (b.rank < a.rank ? b : a))
  if (least.rank >= level) return false
  least.out.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
  playing = playing.filter(sound => sound !== least)
  return true
}

/**
 * Plays the sound of an event (a name of sfxRecipes.js).
 * volume: 1 is as it was mixed. pitch: 1 as recorded, on top of the little that always varies.
 * variation: which take, when it must not be any. delay: seconds to wait, still the same event.
 * Where: pan (−1 left to 1 right), panTo and time (s) for what crosses the screen, far (0 to 1).
 * About what: power (0 graze, 1, 2 heavy, 3 the last blow), material and weight (soundContext.js).
 */
export function playSfx(name, options = {}) {
  const { delay = 0, volume = 1, pitch = 1, variation, pan, panTo, far = 0, time = 0.6 } = options
  const recipe = RECIPES[name]
  if (!recipe || !ctx || ctx.state !== 'running' || settings.muted || !settings.volume) return
  const now = performance.now() + delay * 1000
  if (Math.abs(now - (lastPlayed[name] ?? -Infinity)) < REPEAT_MS) return
  const start = ctx.currentTime + 0.005 + delay
  const level = rank(name)
  if (!makeRoom(start, level)) return
  lastPlayed[name] = now
  try {
    const dry = DRY.has(name)
    const out = ctx.createGain()
    out.gain.value = volume * 0.9 * (1 - 0.25 * far)
    const chain = [out]
    const through = (node) => { chain.at(-1).connect(node); chain.push(node) }
    // Far away: softer, the highs gone, and more of the room than of the thing itself
    if (far > 0.05) {
      const distance = ctx.createBiquadFilter()
      distance.type = 'lowpass'
      distance.frequency.value = 14000 * 0.36 ** far
      through(distance)
    }
    if (ctx.createStereoPanner && !dry) {
      const panner = ctx.createStereoPanner()
      // Without a place, anywhere near the middle: not everything from the same spot in the room
      const side = (value) => Math.max(-1, Math.min(1, value + (Math.random() - 0.5) * 0.08))
      panner.pan.value = pan === undefined ? (Math.random() - 0.5) * 0.3 : side(pan)
      if (pan !== undefined && panTo !== undefined) {
        panner.pan.setValueAtTime(panner.pan.value, start)
        panner.pan.linearRampToValueAtTime(side(panTo), start + time)
      }
      through(panner)
    }
    const last = chain.at(-1)
    last.connect(master)
    if (!dry) {
      const send = ctx.createGain()
      send.gain.value = (CLOSE.has(name) ? 0.5 : 1) * (1 + 0.8 * far)
      last.connect(send)
      send.connect(GRAND.has(name) ? hall : room)
      chain.push(send)
    }
    const how = { out, start, variation, pitch: pitch * (0.94 + Math.random() * 0.12) }
    const end = Math.max(start, ...recipe({ ...options, time }).map((part, i) => layer(part, i, how)))
    playing.push({ start, end, rank: level, out })
    setTimeout(() => chain.forEach(node => node.disconnect()), (end - ctx.currentTime + 0.5) * 1000)
    const hush = quiet(name, options)
    if (hush) setTimeout(() => duckers.forEach(duck => duck(hush)), delay * 1000)
  } catch (error) {
    console.error('Sound not played:', name, error)
  }
}

export const sfx = {
  play: playSfx,
  load,

  /** What a creature says when it comes into play (falls: false) or dies (falls: true). */
  voice(voice, falls, options) {
    playSfx(`${falls ? 'fall' : 'voice'}.${voice}`, options)
  },

  /** A short cry: of who strikes ('effort') or of who is struck and stands ('hurt'). */
  cry(kind, voice, options) {
    playSfx(`${kind}.${voice}`, options)
  },

  has: (name) => name in RECIPES,
  get names() { return Object.keys(RECIPES) },

  get settings() { return settings },
  set(change) {
    Object.assign(settings, change)
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    applyVolume()
    listeners.forEach(listener => listener())
  },
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  /** duck(ms): called when the music should be quiet for that long. */
  onDuck(duck) {
    duckers.add(duck)
    return () => duckers.delete(duck)
  },
}

/**
 * The sounds of every button, in any screen. `data-sfx` chooses another sound than the stone
 * slab's; "none" leaves it to whoever handles the click.
 */
export function installInterfaceSounds() {
  for (const gesture of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(gesture, wake, { capture: true, passive: true })
  const control = (event) => event.target.closest?.('button, [data-sfx]')

  // Capture: some of them stop the event, and a click may take the button off the screen
  document.addEventListener('click', (event) => {
    const button = control(event)
    if (button && !button.disabled) playSfx(button.dataset.sfx || 'stone')
  }, true)

  let hovered = null
  document.addEventListener('pointerover', (event) => {
    const button = event.pointerType === 'mouse' ? control(event) : null
    if (button && button !== hovered && !button.disabled) playSfx('hover')
    hovered = button
  }, { passive: true })
}
