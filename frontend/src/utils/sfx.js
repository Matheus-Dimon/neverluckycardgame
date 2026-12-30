/*
 * The sound effects of the whole game: one AudioContext, a short, stony room (and a longer hall for
 * the great moments) and a sound for each event.
 *
 * Every sound is a few recordings laid over one another (sfxRecipes.js says which), never a
 * synthesised one. The recordings are in public/sfx, all CC0 (see LICENSES.md there). The takes of
 * a family come from a shuffled bag, never the same twice in a row, each play a bit higher or
 * lower and each layer a bit louder or softer, so that ten blows in a row are ten blows. Only the
 * grunts of the units that fall are played as they are: which one, and how high, is for the unit to say
 * (audio/cries.js), and they go to the voices' channel.
 *
 * Nothing is downloaded before the player first touches the page. Then come the interface and the
 * heart of the battle; the rest when a screen asks for it (sfx.load) or when first needed.
 *
 * playSfx(event, options) never throws and never waits: without sound support, or with a recording
 * still on its way, it plays the layers it has, or nothing. A late sound is never played.
 */
import { quality } from './quality.js'
import { createDesk, createRoom } from './sfxMix.js'
import { RECIPES, TRIM } from './sfxRecipes.js'

const SETTINGS_KEY = 'neverlucky.sfx'
const REPEAT_MS = 45 // the same sound again within this time is the same event, told twice
const FOLDER = `${import.meta.env.BASE_URL || '/'}sfx/`

const settings = { volume: 0.7, muted: false, ...read(SETTINGS_KEY) }
// The channels besides the effects (settings.volume/muted): the interface's and the voices', each with
// its own volume and mute, kept on the device. The interface starts as the effects were set.
settings.ui ||= { volume: settings.volume, muted: settings.muted }
// The voices are far under the blows and the music. Until 28 December 2026 they began at 0.85: who never
// touched them comes down too, once (quieter: it has been done, so a player may go back up to any volume)
const VOICE = 0.32, LOUD_VOICE = 0.85
settings.voice ||= { volume: VOICE, muted: false }
if (!settings.voice.quieter && settings.voice.volume === LOUD_VOICE) settings.voice.volume = VOICE
settings.voice.quieter = true
const listeners = new Set()
const lastPlayed = {}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}

/* ── Engine ──────────────────────────────────────────────── */
let ctx = null
let desk, room, hall
let channels = null // { effects, ui, voice }: gains into the desk

function start() {
  if (ctx) return
  const Context = window.AudioContext || window.webkitAudioContext
  if (!Context) return
  ctx = new Context()
  desk = createDesk(ctx)
  channels = Object.fromEntries(['effects', 'ui', 'voice'].map(name => {
    const gain = ctx.createGain()
    gain.connect(desk.bus)
    return [name, gain]
  }))
  applyVolume()
  // The rooms answer the effects: muting them mutes their echo too
  room = createRoom(ctx, channels.effects, 0.95, 3, 0.36)
  hall = createRoom(ctx, channels.effects, 2.2, 3.4, 0.34)
  // A call, a phone's lock or Safari's interruption: back as soon as the page is seen again
  ctx.onstatechange = () => { if (ctx.state === 'interrupted' && !document.hidden) ctx.resume().catch(() => {}) }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx.state !== 'running') ctx.resume().catch(() => {}) })
  load('ui', 'battle')
}

function wake() {
  start()
  // A phone suspends it again when its screen goes off
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {})
}

function applyVolume() {
  if (!desk) return
  desk.volume.gain.value = 1
  channels.effects.gain.value = settings.muted ? 0 : settings.volume
  channels.ui.gain.value = settings.ui.muted ? 0 : settings.ui.volume
  channels.voice.gain.value = settings.voice.muted ? 0 : settings.voice.volume
}

/** A sound that comes out of a throat: on the voices' channel, with the room already in the recording. */
const isGrunt = (name) => name.startsWith('grunt.')
/** Whether the channel a sound goes to is heard. A grunt is of the battle too: without effects there is none. */
const heard = (name) => (isGrunt(name) ? [settings, settings.voice] : [DRY.has(name) ? settings.ui : settings])
  .every(channel => !channel.muted && channel.volume > 0)

/* ── Recordings ──────────────────────────────────────────── */
let manifest = null // { families: { name: { group, files } } }
let listing = null // the request for it
const wanted = new Set() // groups and families asked for, some maybe before there was sound at all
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

/** Brings groups of recordings (ui, battle, magic, creature, reward), or families by name, once there is sound. */
function load(...names) {
  names.forEach(name => wanted.add(name))
  if (!ctx) return
  listing ||= fetch(`${FOLDER}manifest.json`).then(answer => answer.json()).then((list) => { manifest = list }).catch(() => { listing = null })
  listing.then(() => {
    for (const [name, { group }] of Object.entries(manifest?.families || {})) if (wanted.has(group) || wanted.has(name)) loadFamily(name)
  })
}

const prepared = new Set() // the events asked for one by one (sfx.loadEvents)

/*
 * The lines' recordings: their bytes, fetched ahead for the cards of the match (small: a few KB each),
 * and the last few decoded (a decoded second of voice is ~190 KB, so only DECODED_MAX are kept).
 */
const bytes = new Map() // url → Promise<ArrayBuffer | null>
const lines = new Map() // url → Promise<AudioBuffer | null>, the most recent last
const DECODED_MAX = 24
function fetched(url) {
  if (!bytes.has(url)) {
    const job = fetch(url).then(answer => (answer.ok === false ? null : answer.arrayBuffer())).catch(() => null)
    bytes.set(url, job)
    job.then(data => { if (!data) bytes.delete(url) }) // the next time, again
  }
  return bytes.get(url)
}
/** A line's recording, decoded; null when it cannot be had (then the cry stands for it). */
function decoded(url) {
  if (!ctx) return Promise.resolve(null)
  if (lines.has(url)) {
    const job = lines.get(url)
    lines.delete(url)
    lines.set(url, job) // the most recent last
    return job
  }
  // decodeAudioData takes the bytes away: it is given a copy, the bytes stay for the next time
  const job = fetched(url).then(data => data && ctx.decodeAudioData(data.slice(0))).catch(() => null)
  lines.set(url, job)
  job.then(buffer => { if (!buffer) lines.delete(url) })
  while (lines.size > DECODED_MAX) lines.delete(lines.keys().next().value)
  return job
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

/** Plays one layer; returns when it ends. steady: exactly as told, nothing left to chance. */
function layer({ take, at, gain, rate, cut }, index, { out, start, pitch, variation, steady }) {
  if (!takes[take]) { loadFamily(take); return 0 }
  const { buffer, from } = variation === undefined ? nextTake(take) : takes[take][variation % takes[take].length]
  // The first layer is the attack and stays on time; the others fall a few milliseconds around it
  const when = start + at + (index ? Math.random() * 0.006 : 0)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = rate * pitch * (steady ? 1 : 0.99 + Math.random() * 0.02)
  const node = ctx.createGain()
  const loud = steady ? gain : gain * 10 ** ((Math.random() - 0.5) * 2.5 / 20)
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
  heroFall: 900, heroHit: 500, powerStorm: 900, cryDamage: 500, legendary: 1000, deathLegendary: 1200, powerDestroy: 800,
  matched: 900, invite: 900, purchase: 1300, reward: 900, victory: 3200, defeat: 3600, 'voice.dragon': 900, 'voice.thunder': 900,
  areaSun: 900, areaBlizzard: 800, 'hit.fire': 600, 'hit.lightning': 700,
}
const duckers = new Set()
const DEEPEST = new Set(['victory', 'defeat', 'heroFall', 'deathLegendary', 'legendary']) // the music nearly leaves
/** A blow or a spell told to be heavy (power 2) or the last one (3) also asks for room. */
const quiet = (name, { power }) => LOUD[name] || (power >= 2 && /Hit$|^hit\./.test(name) ? 250 + power * 80 : 0)

/* ── Where each kind of sound is, and which gives way ────── */
const DRY = new Set(['hover', 'stone', 'back', 'error', 'select', 'deselect', 'page', 'aim', 'equip']) // the interface: no room, in the middle
const CLOSE = new Set(['draw', 'deal', 'playWarrior', 'playArcher', 'playCleric', 'dice', 'dicePlain', 'diceWon', 'diceLost']) // on the table
const GRAND = new Set(['legendary', 'deathLegendary', 'victory', 'defeat', 'matched', 'invite', 'purchase', 'reward']) // the long hall
// Recordings playing at the same time (fewer on a device that struggles): past it the least important sound fades
const maxVoices = () => (quality.level >= 2 ? 24 : 40)
function rank(name) {
  if (name === 'hover') return 0
  if (/^(effort|hurt|trim|fly|comic)\./.test(name)) return 1
  if (CLOSE.has(name) || /^(voice|cast)\./.test(name)) return 2
  if (['victory', 'defeat', 'heroFall', 'myTurn', 'endTurn', 'purchase', 'reward'].includes(name)) return 6
  if (/Hit$|^hit\.|^grunt\.|^creak\.|^area|^death/.test(name)) return 5
  return DRY.has(name) ? 4 : 3
}
let playing = [] // { start, end, rank, out, voices }
/** Whether there is room for one more sound at `start`; a lesser one leaves to make it. */
function makeRoom(start, level, voices) {
  playing = playing.filter(sound => sound.end > ctx.currentTime)
  let together = playing.filter(sound => sound.start < start + 0.05 && sound.end > start)
  let count = together.reduce((sum, sound) => sum + sound.voices, voices)
  while (count > maxVoices() && together.length) {
    const least = together.reduce((a, b) => (b.rank < a.rank ? b : a))
    if (least.rank >= level) return false
    least.out.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
    playing = playing.filter(sound => sound !== least)
    together = together.filter(sound => sound !== least)
    count -= least.voices
  }
  return true
}

/**
 * Plays the sound of an event (a name of sfxRecipes.js).
 * volume: 1 is as it was mixed. pitch: 1 as recorded, on top of the little that always varies.
 * variation: which take, when it must not be any. delay: seconds to wait, still the same event.
 * Where: pan (−1 left to 1 right), panTo and time (s) for what crosses the screen, far (0 to 1).
 * About what: power (0 graze, 1, 2 heavy, 3 the last blow), material and weight (soundContext.js).
 * Returns whether something of it will be heard.
 */
export function playSfx(name, options = {}) {
  const { delay = 0, volume = 1, pitch = 1, variation, pan, panTo, far = 0, time = 0.6 } = options
  const recipe = RECIPES[name]
  if (!recipe || !ctx || ctx.state !== 'running' || !heard(name)) return false
  const now = performance.now() + delay * 1000
  if (Math.abs(now - (lastPlayed[name] ?? -Infinity)) < REPEAT_MS) return false
  const start = ctx.currentTime + 0.005 + delay
  const level = rank(name)
  try {
    const parts = recipe({ ...options, time })
    if (!makeRoom(start, level, parts.length)) return false
    lastPlayed[name] = now
    const dry = DRY.has(name), throat = isGrunt(name)
    const out = ctx.createGain()
    out.gain.value = volume * 0.9 * (1 - 0.25 * far) * 10 ** ((TRIM[name] || 0) / 20)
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
    last.connect(throat ? channels.voice : dry ? channels.ui : channels.effects)
    if (!dry && !throat) {
      const send = ctx.createGain()
      send.gain.value = (CLOSE.has(name) ? 0.5 : 1) * (1 + 0.8 * far)
      last.connect(send)
      send.connect(GRAND.has(name) && quality.level < 2 ? hall : room)
      chain.push(send)
    }
    const how = { out, start, variation, steady: throat, pitch: throat ? pitch : pitch * (0.94 + Math.random() * 0.12) }
    const end = Math.max(start, ...parts.map((part, i) => layer(part, i, how)))
    playing.push({ start, end, rank: level, out, voices: parts.length })
    setTimeout(() => chain.forEach(node => node.disconnect()), (end - ctx.currentTime + 0.5) * 1000)
    const hush = quiet(name, options)
    const depth = DEEPEST.has(name) ? 0.22 : hush >= 800 ? 0.32 : 0.5
    if (hush) setTimeout(() => duckers.forEach(duck => duck(hush, depth)), delay * 1000)
    return end > start
  } catch (error) {
    console.error('Sound not played:', name, error)
    return false
  }
}

export const sfx = {
  play: playSfx,
  load,
  /** Brings what these events are made of and nothing else of their group: the grunts of who is on the field. */
  loadEvents(...names) {
    const more = names.filter(name => RECIPES[name] && !prepared.has(name))
    if (!more.length) return
    more.forEach(name => prepared.add(name))
    load(...more.flatMap(name => RECIPES[name]({}).map(({ take }) => take)))
  },

  /** What a creature is heard as when it comes into play. */
  voice(voice, options) {
    playSfx(`voice.${voice}`, options)
  },

  /** A short cry: of who strikes ('effort') or of who is struck and stands ('hurt'). */
  cry(kind, voice, options) {
    playSfx(`${kind}.${voice}`, options)
  },

  /**
   * A recorded line of a character (the URL of its file): fetched and decoded once, played dry on the
   * voices' channel, the music stepping back while it lasts. Resolves to { duration, stop, ended }
   * once it starts, or null when it cannot be heard (no sound yet, the voices muted, no network).
   * timeout: ms after which a line still on its way is not played (it would come too late).
   */
  async line(url, { volume = 1, timeout = 700 } = {}) {
    if (!ctx || ctx.state !== 'running' || settings.voice.muted || !settings.voice.volume) return null
    const asked = performance.now()
    const buffer = await decoded(url)
    if (!buffer || performance.now() - asked > timeout || ctx.state !== 'running') return null
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const gain = ctx.createGain()
    gain.gain.value = volume
    source.connect(gain)
    gain.connect(channels.voice)
    const ended = new Promise(resolve => { source.onended = resolve })
    source.start()
    ended.then(() => { source.disconnect(); gain.disconnect() })
    duckers.forEach(duck => duck(buffer.duration * 1000 + 250, 0.45))
    return {
      duration: buffer.duration,
      ended,
      stop() {
        try {
          gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03)
          source.stop(ctx.currentTime + 0.12)
        } catch { /* already over */ }
      },
    }
  },
  /** Brings the recordings of these lines before they are needed (the cards of the match). */
  preload(urls) { urls.forEach(url => fetched(url)) },

  /** Whether a sound asked for now would be heard: the player has touched the page, and it woke up. */
  get ready() { return ctx?.state === 'running' },

  has: (name) => name in RECIPES,
  get names() { return Object.keys(RECIPES) },

  get settings() { return settings },
  /** change: { volume, muted } of the effects, and { ui: {...} } or { voice: {...} } of those channels. */
  set(change) {
    for (const name of ['ui', 'voice']) if (change[name]) change = { ...change, [name]: { ...settings[name], ...change[name] } }
    Object.assign(settings, change)
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    applyVolume()
    listeners.forEach(listener => listener())
  },
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  /** duck(ms, level): called when the music should step back to that level (0 to 1) for that long. */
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
