/*
 * The sound effects of the whole game: one AudioContext, a short, stony room (and a longer hall for
 * the great moments) and a sound for each action.
 *
 * Each sound is made of recordings (sounds/sons.mp3, built by scripts/sound/build.mjs from CC0
 * packs; see AUDIO_CREDITS.md) with a little synthesis on top. Where there are several takes of
 * the same thing, they come from a shuffled bag, never the same twice in a row, each layer a bit
 * higher or lower, louder or softer, earlier or later, so that ten blows in a row are ten blows.
 *
 * A sound may be told what it is about (see play): where it happens, how far, how strong the blow
 * is and what it lands on. Whatever it is not told, it does without.
 *
 * sfx.play(name) never throws and never waits: without sound support, or before the file has
 * arrived, it plays what it can (the synthesised part) or nothing.
 */
import spriteUrl from '../sounds/sons.mp3'
import SPRITE from '../sounds/sons.json'

const SETTINGS_KEY = 'neverlucky.sfx'
const REPEAT_MS = 45 // the same sound again within this time is the same event, told twice

const settings = { volume: 0.7, muted: false, ...read(SETTINGS_KEY) }
const listeners = new Set()
const lastPlayed = {}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}

/* ── Engine ──────────────────────────────────────────────── */
let ctx = null
let master, room, hall
const noises = {} // white (hiss), pink (wind, cloth), brown (earth, weight)
let curve // the soft saturation of warm()
let recordings = null // the decoded file
let offset = 0 // where its first sound really starts: the encoder adds a little silence before it
const file = fetch(spriteUrl).then(answer => answer.arrayBuffer())
file.catch(() => {}) // without it, only the synthesised layers play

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

  const { sampleRate } = ctx
  const data = {}
  for (const colour of ['white', 'pink', 'brown']) {
    noises[colour] = ctx.createBuffer(1, sampleRate * 2, sampleRate)
    data[colour] = noises[colour].getChannelData(0)
  }
  let slow = 0, middle = 0, quick = 0, walk = 0
  for (let i = 0; i < data.white.length; i++) {
    const w = Math.random() * 2 - 1
    slow = 0.99765 * slow + w * 0.099
    middle = 0.963 * middle + w * 0.2965
    quick = 0.57 * quick + w * 1.0527
    walk = (walk + 0.02 * w) / 1.02
    data.white[i] = w
    data.pink[i] = (slow + middle + quick + w * 0.1848) * 0.22
    data.brown[i] = walk * 3.5
  }
  curve = new Float32Array(513)
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 256 - 1) * 2.2) / Math.tanh(2.2)

  // Stone walls: a few early echoes and a dark tail of less than a second; the hall's is longer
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

  file.then(data => ctx.decodeAudioData(data)).then(
    (buffer) => {
      // The file begins with a click: the first loud sample is where time zero is
      const data = buffer.getChannelData(0)
      let i = 0
      while (i < data.length && i < buffer.sampleRate && Math.abs(data[i]) < 0.4) i++
      offset = i < buffer.sampleRate ? Math.max(0, i / buffer.sampleRate - SPRITE.sync) : 0
      recordings = buffer
    },
    error => console.error('Sounds not loaded:', error)
  )
}

function wake() {
  start()
  // A phone suspends it again when its screen goes off
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {})
}

function applyVolume() {
  if (master) master.gain.value = settings.muted ? 0 : settings.volume
}

/* ── Recordings ──────────────────────────────────────────────
   rec(s, ['hit1', 'hit2']) plays a take of the list; `rate` above 1 is higher and shorter. */
const bags = {}
/** The takes in a shuffled bag: all of them before any comes again, and never one twice in a row. */
function nextTake(list) {
  if (list.length === 1) return list[0]
  const bag = bags[list.join()] ||= { left: [], last: null }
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
function rec(s, names, { at = 0, rate = 1, gain = 1, from = 0, cut } = {}) {
  if (!recordings) return
  const list = Array.isArray(names) ? names : [names]
  const take = nextTake(list)
  const [begin, length] = SPRITE[take] || []
  if (begin === undefined) { console.error('No such recording:', take); return }
  // The first layer is the attack and stays on time; the others fall a few milliseconds around it
  if (s.life.layers++) at += Math.random() * 0.007
  gain *= 10 ** ((Math.random() - 0.5) * 3 / 20)
  if (s.short) cut = Math.min(cut ?? Infinity, s.short)
  const source = ctx.createBufferSource()
  source.buffer = recordings
  source.playbackRate.value = rate * s.pitch * s.speed * (0.98 + Math.random() * 0.04)
  const node = ctx.createGain()
  node.gain.value = gain
  const time = Math.min(length - from, cut ?? Infinity)
  s.life.end = Math.max(s.life.end, s.t + at + time / source.playbackRate.value)
  // A cut sound must not click
  if (cut) {
    const end = s.t + at + time / source.playbackRate.value
    node.gain.setValueAtTime(gain, end - 0.03)
    node.gain.linearRampToValueAtTime(0.0001, end)
  }
  source.connect(node)
  node.connect(s.out)
  source.start(s.t + at, offset + begin + from, time)
}

/* ── Synthesis: what goes on top ─────────────────────────────
   `at` is in seconds from the start of the sound; `s.pitch` varies a little at each play. */
function envelope(s, { at = 0, time, gain, attack = 0.004 }) {
  const t = s.t + at
  const node = ctx.createGain()
  node.gain.setValueAtTime(0.0001, t)
  node.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t + attack)
  node.gain.exponentialRampToValueAtTime(0.0001, t + attack + time)
  node.connect(s.out)
  s.life.end = Math.max(s.life.end, t + attack + time)
  return [node, t, t + attack + time + 0.02]
}

function glide(param, s, from, to, t, time) {
  const pitch = s.pitch * s.speed
  param.setValueAtTime(from * pitch, t)
  if (to) param.exponentialRampToValueAtTime(to * pitch, t + time)
}

function tone(s, { freq, to, type = 'sine', vibrato = 0, ...shape }) {
  const [gain, t, end] = envelope(s, shape)
  const osc = ctx.createOscillator()
  osc.type = type
  glide(osc.frequency, s, freq, to, t, shape.time)
  if (vibrato) {
    // A held note in a living throat or a horn is never quite still
    const wobble = ctx.createOscillator()
    const depth = ctx.createGain()
    wobble.frequency.value = 5 + Math.random()
    depth.gain.value = freq * vibrato
    wobble.connect(depth)
    depth.connect(osc.frequency)
    wobble.start(t)
    wobble.stop(end)
  }
  osc.connect(gain)
  osc.start(t)
  osc.stop(end)
}

function air(s, { freq, to, q = 1, type = 'bandpass', noise = 'white', ...shape }) {
  const [gain, t, end] = envelope(s, shape)
  const source = ctx.createBufferSource()
  source.buffer = noises[noise]
  source.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.Q.value = q
  glide(filter.frequency, s, freq, to, t, shape.time)
  source.connect(filter)
  filter.connect(gain)
  source.start(t, Math.random())
  source.stop(end)
}

/* Places a layer may go through before the room: each returns the sound with another way out */
/** A light saturation: the harmonics that let a small speaker tell there is weight below. */
const warm = (s) => {
  const shaper = ctx.createWaveShaper()
  shaper.curve = curve
  shaper.connect(s.out)
  return { ...s, out: shaper }
}
/** Behind something: only what is below `freq`. */
const dull = (s, freq) => {
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = freq
  filter.connect(s.out)
  return { ...s, out: filter }
}
/** A throat: the resonances of a vowel, as [Hz, Q, level]. */
const VOWELS = { a: [[700, 5, 1], [1150, 7, 0.55], [2700, 9, 0.2]], o: [[430, 5, 1], [820, 7, 0.45], [2500, 9, 0.12]] }
const throat = (s, vowel) => {
  const mouth = ctx.createGain()
  mouth.gain.value = 2.2
  for (const [freq, q, level] of VOWELS[vowel]) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q
    const loud = ctx.createGain()
    loud.gain.value = level
    mouth.connect(filter)
    filter.connect(loud)
    loud.connect(s.out)
  }
  return { ...s, out: mouth }
}

const thud = (s, at = 0, gain = 0.5, freq = 92) => {
  const body = warm(s)
  tone(body, { at, freq, to: freq * 0.42, time: 0.22, gain: gain * 0.85 })
  // An octave above: where a phone can still hear the weight
  tone(body, { at, freq: freq * 2.1, to: freq * 0.9, type: 'triangle', time: 0.11, gain: gain * 0.28 })
  air(s, { at, freq: 420, to: 140, type: 'lowpass', noise: 'brown', time: 0.1, gain: gain * 0.5 })
}
const scrape = (s, at, time, gain = 0.15, freq = 700) => {
  for (let i = 0; i < 6; i++) {
    air(s, { at: at + time * i / 6, freq: freq * (0.8 + Math.random() * 0.5), q: 2.2, noise: 'pink', time: time / 4, gain: gain * 1.4 * (0.6 + Math.random() * 0.4), attack: 0.012 })
  }
}
const bell = (s, at = 0, gain = 0.2, freq = 220, time = 1.4) => {
  for (const [ratio, level, long] of [[0.5, 0.5, 1.2], [1, 1, 1], [1.19, 0.5, 0.8], [2, 0.5, 0.55], [2.52, 0.3, 0.4], [4.07, 0.16, 0.22]]) {
    tone(s, { at, freq: freq * ratio, time: time * long, gain: gain * level * 0.5, attack: 0.003 })
  }
}
const whoosh = (s, at, time, gain = 0.2, from = 500, to = 1800) =>
  air(s, { at, freq: from, to, q: 1.6, noise: 'pink', time, gain: gain * 1.4, attack: time * 0.55 })
const string = (s, at = 0, gain = 0.3, freq = 150) => {
  tone(s, { at, freq, to: freq * 0.8, type: 'sawtooth', time: 0.13, gain: gain * 0.5 })
  tone(s, { at, freq: freq * 2.02, type: 'triangle', time: 0.09, gain: gain * 0.6 })
}
const low = (s, at, freq, time, gain = 0.3) => {
  s = warm(s)
  tone(s, { at, freq, type: 'sawtooth', time, gain: gain * 0.28, attack: 0.05 })
  tone(s, { at, freq: freq * 1.006, type: 'triangle', time, gain: gain * 0.7, attack: 0.05 })
}
/** A war horn: a soft brassy note that swells and bends up into place. */
const horn = (s, at, freq, time, gain = 0.3) => {
  // Brass: pushed until it rasps a little, then the bell of the horn takes the edge off
  s = warm(dull(s, freq * 7))
  for (const [ratio, level, type] of [[1, 0.5, 'sawtooth'], [1.003, 0.6, 'triangle'], [2, 0.18, 'sawtooth']]) {
    tone(s, { at, freq: freq * ratio * 0.94, to: freq * ratio, type, time, gain: gain * level, attack: Math.min(0.12, time * 0.3), vibrato: 0.006 })
  }
  air(s, { at, freq: freq * 3, q: 3, time: time * 0.6, gain: gain * 0.12, attack: 0.06 })
}
/** Several voices on one vowel, each a little out of tune with the others. */
const choir = (s, at, freqs, time, gain = 0.25) => {
  const mouths = throat(s, 'a')
  for (const freq of freqs) {
    for (const detune of [0.994, 1.006]) {
      tone(mouths, { at: at + Math.random() * 0.04, freq: freq * detune, type: 'sawtooth', time, gain: gain * 0.17, attack: time * 0.35, vibrato: 0.009 })
    }
    tone(s, { at, freq, type: 'triangle', time, gain: gain * 0.13, attack: time * 0.35, vibrato: 0.006 })
  }
  air(mouths, { at, freq: 900, q: 0.8, noise: 'pink', time, gain: gain * 0.12, attack: time * 0.35 }) // breath
}
const chirp = (s, at, freq = 2600, gain = 0.12) => tone(s, { at, freq, to: freq * 1.5, time: 0.06, gain, attack: 0.005 })

/* Takes */
const HITS = ['hit1', 'hit2', 'hit3', 'hit4']
const SLAMS = ['slam1', 'slam2', 'slam3']
const CLANGS = ['clang1', 'clang2', 'clang3']
const STEPS = ['step1', 'step2', 'step3', 'step4']
const SLIDES = ['slide1', 'slide2', 'slide3', 'slide4']
const PLACES = ['place1', 'place2', 'place3']
const WOODS = ['wood1', 'wood2', 'wood3']
const GEMS = ['gem1', 'gem2', 'gem3']
const SWISHES = ['swish1', 'swish2', 'swish3']
const gallop = (s, at, beats = 6, gain = 0.5) => {
  for (let i = 0; i < beats; i++) rec(s, STEPS, { at: at + i * 0.085 + (i % 3 === 2 ? 0.05 : 0), rate: 1.4, gain: gain * (i % 3 === 0 ? 1 : 0.7) })
}
const bones = (s, at = 0, gain = 0.6) => {
  for (let i = 0; i < 5; i++) rec(s, WOODS, { at: at + i * 0.055 + Math.random() * 0.02, rate: 1.5 + Math.random() * 0.4, gain: gain * (1 - i * 0.12) })
}

/* ── What each kind of creature sounds like ────────────────
   On entering, as itself; on falling, the same voice, slower and darker (s.speed). */
const VOICES = {
  old: (s) => rec(s, ['cough1', 'cough2'], { rate: 0.95, gain: 0.8 }),
  kid: (s) => rec(s, ['cute1', 'cute2'], { rate: 1.15, gain: 0.7 }),
  man: (s) => rec(s, ['grunt1', 'grunt2'], { gain: 0.8 }),
  woman: (s) => rec(s, 'ooh', { rate: 1.3, gain: 0.65 }),
  horn: (s) => { horn(s, 0, 147, 0.45, 0.32); horn(s, 0.38, 196, 0.7, 0.32) },
  fire: (s) => rec(s, ['fire1', 'fire3'], { gain: 0.7, cut: 0.7 }),
  horse: (s) => { gallop(s, 0, 6, 0.55); rec(s, 'snort', { at: 0.45, gain: 0.6 }) },
  magic: (s) => { rec(s, ['spell1', 'spell2'], { gain: 0.65 }); rec(s, GEMS, { at: 0.12, gain: 0.35, rate: 1.2 }) },
  iron: (s) => { rec(s, ['chain1', 'chain2'], { gain: 0.7 }); rec(s, CLANGS, { at: 0.05, gain: 0.35, rate: 0.8 }) },
  thunder: (s) => rec(s, 'thunder', { gain: 0.55, cut: 1.2 }),
  choir: (s) => choir(s, 0, [262, 330, 392], 1.1, 0.4),
  dragon: (s) => { rec(s, 'roar2', { gain: 0.8, rate: 0.85 }); thud(s, 0, 0.3, 55) },
  bird: (s) => { rec(s, ['cloth1', 'cloth2'], { gain: 0.5, rate: 1.3 }); [0, 0.09, 0.2].forEach((at, i) => chirp(s, 0.05 + at, 2400 + i * 300)) },
  bones: (s) => bones(s, 0, 0.6),
  goblin: (s) => rec(s, ['goblin1', 'goblin2'], { gain: 0.7, rate: 1.1 }),
  undead: (s) => rec(s, ['monster3', 'hurt1'], { gain: 0.7, rate: 0.7 }),
  bug: (s) => rec(s, ['bug1', 'bug2'], { gain: 0.6 }),
  orc: (s) => rec(s, ['orc', 'grunt3'], { gain: 0.8, rate: 0.8 }),
  slime: (s) => rec(s, ['slime1', 'slime2', 'slurp'], { gain: 0.65 }),
  beast: (s) => rec(s, ['monster1', 'roar1'], { gain: 0.7, rate: 1.05 }),
  troll: (s) => rec(s, ['troll1', 'troll2'], { gain: 0.75 }),
  rock: (s) => { rec(s, 'stones', { gain: 0.7, rate: 0.8 }); thud(s, 0, 0.3, 60) },
}

/* The short cry of a creature that strikes or is struck: [takes, rate]. The rest have no throat. */
const CRIES = {
  old: [['grunt1', 'grunt2'], 0.9], kid: [['cute1', 'cute2'], 1.25], man: [['grunt1', 'grunt2'], 1.05], woman: ['ooh', 1.4],
  horn: [['grunt1', 'grunt2'], 0.95], choir: [['grunt1', 'grunt2'], 1.1], horse: ['snort', 1], iron: [['grunt2', 'grunt3'], 0.85],
  dragon: [['roar1', 'roar2'], 0.85], bones: [WOODS, 1.6], goblin: [['goblin1', 'goblin2'], 1.15], undead: [['monster3', 'hurt1'], 0.75],
  bug: [['bug1', 'bug2'], 1.1], orc: [['orc', 'grunt3'], 0.85], slime: [['slime1', 'slurp'], 1.2], beast: [['monster1', 'monster2'], 1],
  troll: [['troll1', 'troll2'], 0.9], rock: ['stones', 0.85],
}

/* ── What a blow lands on ────────────────────────────────────
   level: how much of the blow reaches it (the arrow and the stone bring a sound of their own). */
const SURFACE = {
  armor: (s, level, rate) => { rec(dull(s, 2400), CLANGS, { gain: 0.6 * level, rate: 0.78 * rate }); rec(s, 'shieldBang2', { gain: 0.4 * level, rate: 0.8 * rate }) },
  stone: (s, level, rate) => rec(s, ['stoneHit1', 'stoneHit2', 'stoneHit3'], { gain: 0.8 * level, rate: 1.1 * rate, cut: 0.3 }),
  bone: (s, level, rate) => { rec(s, WOODS, { gain: 0.8 * level, rate: 1.25 * rate }); rec(s, WOODS, { at: 0.035, gain: 0.4 * level, rate: 1.7 * rate }) },
  slime: (s, level, rate) => { rec(s, ['slime1', 'slime2'], { gain: 0.8 * level, rate: 1.15 * rate, cut: 0.35 }); air(s, { freq: 900, to: 260, q: 2.5, noise: 'pink', time: 0.12, gain: 0.3 * level }) },
  spirit: (s, level, rate) => { rec(s, GEMS, { gain: 0.55 * level, rate: 0.85 * rate }); rec(s, 'glass', { at: 0.01, gain: 0.35 * level, rate: 1.1 * rate }) },
  hide: (s, level, rate) => { rec(dull(s, 2000), HITS, { gain: 0.8 * level, rate: 0.85 * rate }); rec(s, 'leather', { gain: 0.5 * level, rate: 0.9 * rate }) },
  flesh: (s, level, rate) => { rec(dull(s, 2800), HITS, { gain: 0.85 * level, rate }); rec(s, ['cloth1', 'cloth2'], { at: 0.01, gain: 0.18 * level }) },
}
/* What is left falling after the heavy ones */
const DEBRIS = {
  armor: (s, at) => rec(s, ['chain1', 'chain2'], { at, gain: 0.4, rate: 0.85 }),
  stone: (s, at) => rec(s, 'stones', { at, gain: 0.45, rate: 0.9 }),
  bone: (s, at) => bones(s, at, 0.35),
  slime: (s, at) => rec(s, 'slurp', { at, gain: 0.35, rate: 0.75 }),
  spirit: (s, at) => [0, 0.06, 0.13].forEach((more, i) => rec(s, GEMS, { at: at + more, gain: 0.25, rate: 1.5 - i * 0.25 })),
  hide: (s, at) => rec(s, 'leather', { at, gain: 0.45, rate: 0.7 }),
  flesh: (s, at) => rec(s, 'leather', { at, gain: 0.4, rate: 0.85 }),
}
/**
 * A blow on a material: the surface, then (by band) the body under it. A graze is only a short, dry
 * surface; a blow has a body; a heavy one a slam and what falls after it; the one that kills, a tail.
 */
function blow(s, level = 1) {
  const { material, power = 1, weight = 1 } = s.about
  const rate = weight ** -0.6
  const surface = SURFACE[material] || SURFACE.flesh
  if (power === 0) { surface({ ...s, short: 0.11 }, 0.6 * level, 1.15 * rate); return }
  surface(s, level, rate)
  thud(s, 0, (power === 1 ? 0.28 : 0.48) * level, 92 * rate)
  if (power < 2) return
  rec(s, SLAMS, { gain: 0.55 * level, rate: 0.95 * rate })
  ;(DEBRIS[material] || DEBRIS.flesh)(s, 0.09)
  if (power < 3) return
  low(s, 0.02, 58 * rate, 0.5, 0.3 * level)
  air(s, { at: 0.04, freq: 520, to: 90, type: 'lowpass', noise: 'brown', time: 0.55, gain: 0.3 * level })
}

/* ── Action → sound ──────────────────────────────────────── */
const SOUNDS = {
  /* Interface */
  hover: (s) => air(s, { freq: 900, q: 1.2, time: 0.035, gain: 0.04 }),
  stone: (s) => rec(s, ['click1', 'click2'], { gain: 0.55 }),
  back: (s) => { rec(s, 'click3', { gain: 0.45, rate: 0.9 }); scrape(s, 0.03, 0.14, 0.07, 480) },
  error: (s) => { rec(s, 'latch2', { rate: 0.7, gain: 0.5 }); thud(s, 0, 0.4, 70); thud(s, 0.11, 0.3, 58) },
  select: (s) => { rec(s, SLIDES, { gain: 0.55 }); rec(s, 'latch1', { at: 0.02, gain: 0.2, rate: 1.4 }) },
  deselect: (s) => rec(s, SLIDES, { gain: 0.4, rate: 0.85 }),
  page: (s) => rec(s, ['page1', 'page2', 'page3'], { gain: 0.6 }),
  aim: (s) => rec(s, ['blade1', 'blade2', 'blade3'], { gain: 0.35, rate: 1.1 }), // an attacker, or who receives a power, is being chosen
  invite: (s) => { horn(s, 0, 147, 0.4, 0.3); horn(s, 0.34, 196, 0.8, 0.32); rec(s, 'bellSmall', { at: 0.34, gain: 0.3, rate: 0.9 }) },
  matched: (s) => { rec(s, 'creak2', { gain: 0.5 }); rec(s, 'gong1', { at: 0.45, gain: 0.6 }); thud(s, 0.45, 0.6) },

  /* Dice and luck */
  dice: (s) => { rec(s, 'diceShake', { gain: 0.8 }); rec(s, ['diceThrow1', 'diceThrow2'], { at: 1.05, gain: 0.85 }) },
  dicePlain: (s) => { rec(s, ['die1', 'die2'], { gain: 0.8 }); rec(s, 'bellSmall', { at: 0.1, gain: 0.3, rate: 0.85 }) },
  diceWon: (s) => { rec(s, ['die1', 'die2'], { gain: 0.8 }); rec(s, 'bellSmall', { at: 0.1, gain: 0.4 }); rec(s, 'coinsShort', { at: 0.2, gain: 0.5 }) },
  diceLost: (s) => { rec(s, ['die1', 'die2'], { gain: 0.8 }); rec(s, 'gong2', { at: 0.1, gain: 0.5, rate: 0.7 }) },
  luck: (s) => { rec(s, 'coins', { gain: 0.6 }); rec(s, 'diceThrow1', { at: 0.9, gain: 0.6 }); rec(s, 'bellBig', { at: 1.15, gain: 0.4, rate: 0.9 }) },

  /* Cards */
  draw: (s) => rec(s, SLIDES, { gain: 0.5, rate: 1.05 }),
  deal: (s) => { rec(s, 'shuffle', { gain: 0.6 }); [1.1, 1.24, 1.38].forEach(at => rec(s, SLIDES, { at, gain: 0.45 })) },
  playWarrior: (s) => { rec(s, PLACES, { gain: 0.7 }); rec(s, STEPS, { at: 0.04, gain: 0.5, rate: 0.9 }); rec(s, CLANGS, { at: 0.07, gain: 0.22, rate: 1.1 }) },
  playArcher: (s) => { rec(s, PLACES, { gain: 0.7 }); rec(s, 'creak3', { at: 0.05, gain: 0.35, rate: 1.3 }); string(s, 0.2, 0.18, 196) },
  playCleric: (s) => { rec(s, PLACES, { gain: 0.7 }); rec(s, ['cloth1', 'cloth2'], { at: 0.02, gain: 0.4 }); rec(s, 'bellSmall', { at: 0.06, gain: 0.25, rate: 0.75 }) },
  legendary: (s) => { rec(s, 'gong1', { gain: 0.65, rate: 0.8 }); thud(s, 0, 0.7, 64); low(s, 0.05, 73, 1.3, 0.4) },
  cryDamage: (s) => { rec(s, 'explosion', { gain: 0.6, rate: 0.85 }); rec(s, ['stoneHit1', 'stoneHit3'], { at: 0.05, gain: 0.5 }) },
  cryHeal: (s) => { rec(s, GEMS, { gain: 0.45, rate: 1.1 }); bell(s, 0.04, 0.16, 392); bell(s, 0.14, 0.14, 494); bell(s, 0.24, 0.12, 587) },
  cryDraw: (s) => { rec(s, SLIDES, { gain: 0.5 }); rec(s, SLIDES, { at: 0.13, gain: 0.5 }) },
  cryBuff: (s) => { rec(s, 'chain3', { gain: 0.5 }); horn(s, 0, 98, 0.5, 0.25); horn(s, 0.14, 147, 0.6, 0.25) },
  charge: (s) => { gallop(s, 0, 4, 0.45); whoosh(s, 0.1, 0.3, 0.18) },
  taunt: (s) => { rec(s, 'shieldBang1', { gain: 0.6, rate: 0.85 }); thud(s, 0, 0.4) },

  /* Combat: preparation, flight and impact */
  meleeSwing: (s) => { rec(s, ['blade1', 'blade2'], { gain: 0.3 }); rec(s, SWISHES, { at: 0.07, gain: 0.6 }) },
  meleeHit: (s) => { if (s.about.material) return blow(s); rec(s, HITS, { gain: 0.85 }); rec(s, CLANGS, { gain: 0.3, rate: 1.05 }); thud(s, 0, 0.35) },
  counter: (s) => { rec(s, CLANGS, { gain: 0.6 }); rec(s, 'shieldBang2', { at: 0.02, gain: 0.4 }) },
  bowShot: (s) => {
    rec(s, 'creak3', { gain: 0.4, rate: 1.4 }) // the string being drawn
    string(s, 0.12, 0.35, 174)
    rec(s, 'swish1', { at: 0.13, gain: 0.5, rate: 1.4 })
    whoosh(s, 0.16, 0.45, 0.1, 2600, 1300)
  },
  arrowHit: (s) => {
    rec(s, ['woodHit1', 'woodHit2', 'woodHit3'], { gain: s.about.material ? 0.6 : 0.8, rate: 1.05 })
    if (s.about.material) blow(s, 0.55)
    else thud(s, 0, 0.3, 115)
    tone(s, { at: 0.02, freq: 210, to: 150, type: 'triangle', time: 0.16, gain: 0.07, vibrato: 0.05 }) // the shaft still shaking
  },
  stoneThrow: (s) => { rec(s, 'swish1', { gain: 0.5, rate: 0.7 }); scrape(s, 0, 0.1, 0.1, 500) },
  stoneHit: (s) => { rec(s, ['stoneHit1', 'stoneHit2', 'stoneHit3'], { gain: s.about.material ? 0.6 : 0.85 }); rec(s, 'stones', { at: 0.06, gain: 0.3, cut: 0.4 }); if (s.about.material) blow(s, 0.5) },
  healCast: (s) => { rec(s, GEMS, { gain: 0.35, rate: 0.9 }); whoosh(s, 0, 0.7, 0.07, 900, 1700) },
  heal: (s) => { rec(s, 'bellSmall', { gain: 0.35, rate: 1.2 }); rec(s, GEMS, { at: 0.05, gain: 0.3 }); bell(s, 0.02, 0.18, 330, 1.3) },
  heroHit: (s) => {
    const { power = 1 } = s.about
    rec(s, SLAMS, { gain: power ? 0.85 : 0.55, rate: 1.1 - power * 0.08 })
    if (power) rec(s, ['hurt1', 'hurt2'], { at: 0.04, gain: 0.25, rate: 0.85 })
    low(s, 0.02, 55, power ? 0.35 : 0.15, 0.3)
    if (power < 2) return
    thud(s, 0, 0.5, 70)
    rec(s, 'stones', { at: 0.1, gain: 0.4, rate: 0.8 })
  },
  armorHit: (s) => { rec(s, ['shieldBang1', 'shieldBang2'], { gain: 0.65 }); rec(s, CLANGS, { at: 0.02, gain: 0.3, rate: 0.85 }) },
  // A liquid drawn upwards: each bubble higher than the one before
  lifesteal: (s) => {
    rec(s, 'slurp', { gain: 0.5 })
    air(s, { freq: 260, to: 1300, q: 4, noise: 'pink', time: 0.45, gain: 0.3, attack: 0.25 })
    for (let i = 0; i < 6; i++) tone(s, { at: 0.06 + i * 0.065, freq: 240 + i * 70, to: 420 + i * 120, time: 0.05, gain: 0.12, attack: 0.012 })
  },
  immune: (s) => { rec(s, 'gem4', { gain: 0.5, rate: 1.2 }); rec(s, 'shieldBang2', { gain: 0.35, rate: 1.4 }) },
  death: (s) => { rec(s, 'leather', { gain: 0.7 }); rec(s, ['cloth1', 'cloth2'], { at: 0.03, gain: 0.35, rate: 0.8 }); scrape(s, 0.05, 0.3, 0.1, 340) },
  deathrattle: (s) => { bones(s, 0, 0.55); low(s, 0.12, 62, 0.7, 0.35) },

  /* Hero powers that hit no one in particular */
  powerArmor: (s) => { rec(s, 'chain2', { gain: 0.5 }); rec(s, 'shieldBang1', { at: 0.14, gain: 0.55 }); rec(s, 'latch2', { at: 0.3, gain: 0.4 }) },
  powerDraw: (s) => { rec(s, ['page1', 'page2'], { gain: 0.5 }); rec(s, SLIDES, { at: 0.12, gain: 0.5 }) },
  powerCharge: (s) => { horn(s, 0, 110, 0.45, 0.35); horn(s, 0.1, 165, 0.75, 0.32); gallop(s, 0.2, 6, 0.5) },
  powerStorm: (s) => { rec(s, 'thunder', { gain: 0.8 }); rec(s, SLAMS, { at: 0.2, gain: 0.5, rate: 0.8 }) },
  powerMana: (s) => [0, 0.07, 0.14, 0.24].forEach((at, i) => rec(s, GEMS, { at, gain: 0.4, rate: 1 + i * 0.12 })),
  powerRevive: (s) => { rec(s, 'creak2', { gain: 0.5, rate: 0.8 }); rec(s, 'stones', { at: 0.2, gain: 0.45 }); choir(s, 0.3, [131, 156, 196], 1.2, 0.3) },
  powerSummon: (s) => { rec(s, 'stones', { gain: 0.55 }); rec(s, SLAMS, { at: 0.3, gain: 0.6, rate: 0.75 }) },
  // A bell tolls once, low, and what it tolled for crumbles
  powerDestroy: (s) => {
    rec(s, 'bellBig', { gain: 0.55, rate: 0.55 })
    low(s, 0, 49, 0.9, 0.4)
    rec(s, ['stoneHit1', 'stoneHit3'], { at: 0.22, gain: 0.55, rate: 0.75 })
    rec(s, 'stones', { at: 0.3, gain: 0.55, rate: 0.7 })
    scrape(s, 0.3, 0.6, 0.12, 300)
  },
  // Ice closing: cracks that come faster and higher, then it is still
  freeze: (s) => {
    air(s, { freq: 3200, to: 6500, q: 1.2, time: 0.45, gain: 0.07, attack: 0.3 })
    ;[0, 0.11, 0.19, 0.25, 0.29, 0.32].forEach((at, i) => rec(s, i % 2 ? 'glass' : WOODS, { at, gain: 0.28 + i * 0.05, rate: 1.6 + i * 0.16, cut: 0.09 }))
    rec(s, 'gem4', { at: 0.36, gain: 0.35, rate: 1.5 })
  },
  // Sent back to the hand: a gust that swells backwards and stops dead
  bounce: (s) => {
    air(s, { freq: 300, to: 2600, q: 1.5, noise: 'pink', time: 0.04, gain: 0.55, attack: 0.42 })
    rec(s, SLIDES, { at: 0.44, gain: 0.55, rate: 1.2 })
  },

  /* Area spells: arrows on many, hands out of the ground, acid over both fields */
  areaArrows: (s) => {
    string(s, 0, 0.3, 164)
    for (let i = 0; i < 4; i++) whoosh(s, i * 0.05, 0.34, 0.09, 2600, 1000)
    for (let i = 0; i < 6; i++) rec(s, ['woodHit1', 'woodHit2', 'woodHit3'], { at: 0.26 + i * 0.055 + Math.random() * 0.02, gain: 0.55 - i * 0.05, rate: 0.95 + Math.random() * 0.25 })
  },
  areaHands: (s) => { rec(s, 'stones', { gain: 0.6, rate: 0.8 }); bones(s, 0.12, 0.6); rec(s, ['monster3', 'hurt1'], { at: 0.2, gain: 0.45, rate: 0.6 }); thud(s, 0.1, 0.4, 70) },
  // The sun of judgement: voices that open, light that falls all at once
  areaSun: (s) => {
    choir(s, 0, [294, 370, 440], 0.9, 0.35)
    air(s, { freq: 500, to: 4200, q: 0.9, noise: 'pink', time: 0.1, gain: 0.3, attack: 0.3 })
    rec(s, SLAMS, { at: 0.32, gain: 0.55, rate: 0.85 })
    bell(s, 0.32, 0.18, 294, 1.6)
    if (s.about.power >= 2) rec(s, 'gong1', { at: 0.32, gain: 0.4, rate: 0.9 })
  },
  // A blizzard: wind with a voice of its own, ice rattling in it
  areaBlizzard: (s) => {
    air(s, { freq: 700, to: 1500, q: 2.2, noise: 'pink', time: 0.8, gain: 0.35, attack: 0.3 })
    air(s, { at: 0.2, freq: 1700, to: 800, q: 3, noise: 'pink', time: 0.7, gain: 0.2, attack: 0.25 })
    for (let i = 0; i < 6; i++) rec(s, 'glass', { at: 0.25 + i * 0.08 + Math.random() * 0.03, gain: 0.22, rate: 1.4 + Math.random() * 0.8 })
  },
  areaMist: (s) => {
    air(s, { freq: 5200, to: 2400, q: 0.8, time: 1.1, gain: 0.12, attack: 0.18 })
    rec(s, ['slime2', 'slime1'], { gain: 0.5, rate: 0.8 })
    rec(s, 'slurp', { at: 0.4, gain: 0.35, rate: 0.7 })
  },

  /* Schools of magic: the gathering, the flight (as long as s.about.time) and the landing */
  'cast.fire': (s) => { rec(s, ['fire1', 'fire3'], { gain: 0.6, cut: 0.6 }); whoosh(s, 0.05, 0.4, 0.12, 260, 800) },
  'cast.ice': (s) => { air(s, { freq: 4200, to: 6800, q: 2, time: 0.35, gain: 0.08, attack: 0.2 }); rec(s, GEMS, { gain: 0.4, rate: 1.6 }); rec(s, GEMS, { at: 0.12, gain: 0.3, rate: 1.9 }) },
  'cast.lightning': (s) => { for (let i = 0; i < 7; i++) air(s, { at: i * 0.045 + Math.random() * 0.02, freq: 3000 + Math.random() * 2500, q: 1.5, time: 0.018, gain: 0.1 + i * 0.02, attack: 0.002 }); low(s, 0, 98, 0.4, 0.2) },
  'cast.holy': (s) => { choir(s, 0, [294, 370], 0.5, 0.3); rec(s, 'bellSmall', { gain: 0.3, rate: 0.9 }) },
  'cast.shadow': (s) => { rec(s, 'spell2', { gain: 0.5, rate: 0.65 }); air(s, { freq: 500, to: 180, q: 1.2, noise: 'brown', time: 0.5, gain: 0.35, attack: 0.15 }); tone(throat(s, 'o'), { freq: 82, to: 69, type: 'sawtooth', time: 0.5, gain: 0.2, attack: 0.12, vibrato: 0.02 }) },
  'cast.arcane': (s) => { rec(s, ['spell1', 'spell2'], { gain: 0.55 }); rec(s, GEMS, { at: 0.1, gain: 0.25, rate: 1.15 }) },
  'cast.nature': (s) => { rec(s, ['cloth1', 'cloth2'], { gain: 0.45, rate: 1.2 }); rec(s, 'creak3', { at: 0.05, gain: 0.3 }); whoosh(s, 0, 0.4, 0.12, 400, 1300) },

  'fly.fire': (s) => air(s, { freq: 320, to: 1000, q: 1, noise: 'pink', time: s.about.time * 0.2, gain: 0.28, attack: s.about.time * 0.75 }),
  'fly.ice': (s) => air(s, { freq: 5200, to: 2600, q: 2.5, time: s.about.time * 0.3, gain: 0.09, attack: s.about.time * 0.65 }),
  'fly.lightning': (s) => { for (let i = 0; i < 6; i++) air(s, { at: s.about.time * (0.3 + i * 0.11), freq: 2400 + Math.random() * 2600, q: 2, time: 0.02, gain: 0.12, attack: 0.002 }) },
  'fly.holy': (s) => [0.2, 0.45, 0.7].forEach((k, i) => tone(s, { at: s.about.time * k, freq: 880 + i * 220, time: 0.22, gain: 0.05, attack: 0.03 })),
  'fly.shadow': (s) => air(s, { freq: 160, to: 520, q: 3, noise: 'brown', time: s.about.time * 0.15, gain: 0.5, attack: s.about.time * 0.8 }),
  'fly.arcane': (s) => air(s, { freq: 900, to: 2000, q: 3, noise: 'pink', time: s.about.time * 0.3, gain: 0.18, attack: s.about.time * 0.65 }),
  'fly.nature': (s) => air(s, { freq: 1500, to: 700, q: 1.2, noise: 'pink', time: s.about.time * 0.3, gain: 0.2, attack: s.about.time * 0.65 }),

  'hit.fire': (s) => { rec(s, 'explosion', { gain: 0.8 }); rec(s, 'fire2', { at: 0.05, gain: 0.45, cut: 0.7 }); tail(s) },
  'hit.ice': (s) => { rec(s, 'glass', { gain: 0.5, rate: 0.9 }); rec(s, ['stoneHit1', 'stoneHit3'], { gain: 0.5, rate: 1.5 }); rec(s, 'glass', { at: 0.06, gain: 0.3, rate: 1.5 }); tail(s) },
  'hit.lightning': (s) => { air(s, { freq: 3600, q: 0.7, time: 0.05, gain: 0.3, attack: 0.001 }); rec(s, 'thunder', { gain: 0.65, cut: 1.1 }); thud(s, 0, 0.4, 75); tail(s) },
  'hit.holy': (s) => { rec(s, 'bellSmall', { gain: 0.4, rate: 0.75 }); rec(s, SLAMS, { gain: 0.45, rate: 1.1 }); bell(s, 0.02, 0.14, 392, 1); tail(s) },
  'hit.shadow': (s) => { rec(dull(s, 1500), SLAMS, { gain: 0.8, rate: 0.75 }); rec(s, ['monster3', 'hurt1'], { at: 0.05, gain: 0.3, rate: 0.55 }); low(s, 0, 58, 0.5, 0.3); tail(s) },
  'hit.arcane': (s) => { rec(s, 'gem4', { gain: 0.5 }); rec(s, 'glass', { gain: 0.25, rate: 0.8 }); thud(s, 0, 0.4, 84); tail(s) },
  'hit.nature': (s) => { rec(s, ['woodHit1', 'woodHit2', 'woodHit3'], { gain: 0.6, rate: 0.85 }); rec(s, ['slime1', 'slime2'], { gain: 0.35, cut: 0.3 }); thud(s, 0, 0.3, 80); tail(s) },

  /* The hero's own mark on their power: the helmet that is a pan, the sneeze, the two strings */
  'sign.warrior': (s) => { rec(s, 'pot', { gain: 0.45, rate: 0.9, cut: 0.4 }); rec(s, ['grunt1', 'grunt2'], { at: 0.05, gain: 0.25, rate: 0.85, cut: 0.3 }) },
  'sign.mage': (s) => { air(s, { freq: 700, to: 2600, q: 1, noise: 'pink', time: 0.05, gain: 0.25, attack: 0.16 }); rec(s, GEMS, { at: 0.2, gain: 0.35, rate: 1.1 }); rec(s, GEMS, { at: 0.27, gain: 0.3, rate: 1.35 }) },
  'sign.archer': (s) => { string(s, 0, 0.28, 196); string(s, 0.09, 0.26, 262); rec(s, 'swish1', { at: 0.1, gain: 0.3, rate: 1.5 }) },
  // A legendary look adds an ornament over it, quieter than the mark itself
  'trim.warrior': (s) => rec(s, 'bellSmall', { gain: 0.18, rate: 1.4 }),
  'trim.mage': (s) => [0, 0.08, 0.17].forEach((at, i) => tone(s, { at, freq: 1320 + i * 330, time: 0.3, gain: 0.035, attack: 0.01 })),
  'trim.archer': (s) => { rec(s, ['cloth1', 'cloth2'], { gain: 0.15, rate: 1.6 }); chirp(s, 0.08, 2300, 0.035) },

  /* Match */
  endTurn: (s) => { rec(s, 'shove', { gain: 0.5 }); rec(s, ['stoneHit2'], { at: 0.18, gain: 0.45, rate: 0.8 }) },
  myTurn: (s) => { horn(s, 0, 110, 0.3, 0.3); horn(s, 0.2, 165, 0.8, 0.32); rec(s, 'bellSmall', { at: 0.2, gain: 0.25, rate: 0.8 }) },
  surrender: (s) => { rec(s, 'clang3', { gain: 0.5, rate: 0.85 }); rec(s, 'leather', { at: 0.18, gain: 0.6 }); rec(s, 'clang2', { at: 0.3, gain: 0.25, rate: 0.7 }) },
  victory: (s) => {
    rec(s, 'gong1', { gain: 0.6 })
    ;[[0, 147], [0.22, 196], [0.44, 247], [0.7, 294]].forEach(([at, freq]) => horn(s, at, freq, at === 0.7 ? 1.5 : 0.35, 0.3))
    rec(s, 'coins', { at: 0.7, gain: 0.35 })
    choir(s, 0.7, [294, 370, 440], 1.8, 0.25)
  },
  defeat: (s) => {
    rec(s, 'bellBig', { gain: 0.6, rate: 0.7 })
    rec(s, 'bellBig', { at: 0.85, gain: 0.5, rate: 0.62 })
    low(s, 0, 49, 2.4, 0.4)
    rec(s, 'creak1', { at: 1.7, gain: 0.4, rate: 0.7 })
  },
}
/** The bigger the spell, the longer it takes to settle. */
function tail(s) {
  const { power = 1 } = s.about
  if (power < 2) return
  thud(s, 0, 0.35, 64)
  air(s, { at: 0.05, freq: 600, to: 110, type: 'lowpass', noise: 'brown', time: 0.7, gain: 0.3 })
}
for (const [name, [takes, rate]] of Object.entries(CRIES)) {
  SOUNDS[`effort.${name}`] = (s) => rec({ ...s, short: 0.24 }, takes, { gain: 0.4, rate: rate * 0.92 })
  SOUNDS[`hurt.${name}`] = (s) => rec({ ...s, short: 0.18 }, takes, { gain: 0.35, rate: rate * 1.12 })
}
for (const [name, voice] of Object.entries(VOICES)) {
  SOUNDS[`voice.${name}`] = voice
  SOUNDS[`fall.${name}`] = (s) => voice({ ...s, speed: 0.8 })
}

/* ── Music steps back for the big ones ───────────────────── */
const LOUD = {
  heroHit: 500, powerStorm: 900, cryDamage: 500, legendary: 1000, powerDestroy: 800,
  matched: 900, invite: 900, victory: 3200, defeat: 3600, 'voice.dragon': 900, 'voice.thunder': 900,
  areaSun: 900, areaBlizzard: 800, 'hit.fire': 600, 'hit.lightning': 700,
}
const duckers = new Set()
/** A blow or a spell told to be heavy (power 2) or the last one (3) also asks for room. */
const quiet = (name, { power }) => LOUD[name] || (power >= 2 && /Hit$|^hit\./.test(name) ? 250 + power * 80 : 0)

/* ── Where each kind of sound is, and which gives way ────── */
const DRY = new Set(['hover', 'stone', 'back', 'error', 'select', 'deselect', 'page', 'aim']) // the interface: no room, in the middle
const CLOSE = new Set(['draw', 'deal', 'playWarrior', 'playArcher', 'playCleric', 'dice', 'dicePlain', 'diceWon', 'diceLost']) // on the table
const GRAND = new Set(['legendary', 'victory', 'defeat', 'matched', 'invite']) // the long hall
const MAX_SOUNDS = 16 // at the same time; past it the least important one fades
function rank(name) {
  if (name === 'hover') return 0
  if (/^(effort|hurt|trim|fly)\./.test(name)) return 1
  if (CLOSE.has(name) || /^(voice|cast)\./.test(name)) return 2
  if (['victory', 'defeat', 'myTurn', 'endTurn'].includes(name)) return 6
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

export const sfx = {
  /**
   * delay: seconds to wait, still counted as part of the same event.
   * Where: pan (−1 left to 1 right), panTo and time (s) for what crosses the screen, far (0 to 1).
   * About what: power (0 graze, 1, 2 heavy, 3 the last blow), material and weight (soundContext.js).
   */
  play(name, options = {}) {
    const { delay = 0, gain = 1, pan, panTo, far = 0, time = 0.6 } = options
    const sound = SOUNDS[name]
    if (!sound || !ctx || ctx.state !== 'running' || settings.muted || !settings.volume) return
    const now = performance.now() + delay * 1000
    if (Math.abs(now - (lastPlayed[name] ?? -Infinity)) < REPEAT_MS) return
    const start = ctx.currentTime + 0.005 + delay
    const level = rank(name)
    if (!makeRoom(start, level)) return
    lastPlayed[name] = now
    try {
      const dry = DRY.has(name)
      const out = ctx.createGain()
      out.gain.value = gain * 0.9 * (1 - 0.25 * far)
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
      const life = { end: start, layers: 0 }
      sound({ t: start, pitch: 0.96 + Math.random() * 0.08, speed: 1, out, life, about: { ...options, time } })
      playing.push({ start, end: life.end, rank: level, out })
      setTimeout(() => chain.forEach(node => node.disconnect()), (life.end - ctx.currentTime + 0.5) * 1000)
      const hush = quiet(name, options)
      if (hush) setTimeout(() => duckers.forEach(duck => duck(hush)), delay * 1000)
    } catch (error) {
      console.error('Sound not played:', name, error)
    }
  },

  /** What a creature says when it comes into play (falls: false) or dies (falls: true). */
  voice(voice, falls, options) {
    if (VOICES[voice]) sfx.play(`${falls ? 'fall' : 'voice'}.${voice}`, options)
  },

  /** A short cry: of who strikes ('effort') or of who is struck and stands ('hurt'). */
  cry(kind, voice, options) {
    if (CRIES[voice]) sfx.play(`${kind}.${voice}`, options)
  },

  has: (name) => name in SOUNDS,
  get names() { return Object.keys(SOUNDS) },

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
    if (button && !button.disabled) sfx.play(button.dataset.sfx || 'stone')
  }, true)

  let hovered = null
  document.addEventListener('pointerover', (event) => {
    const button = event.pointerType === 'mouse' ? control(event) : null
    if (button && button !== hovered && !button.disabled) sfx.play('hover')
    hovered = button
  }, { passive: true })
}
