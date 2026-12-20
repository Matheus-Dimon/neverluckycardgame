/*
 * The sound effects of the whole game: one AudioContext, one reverb (a short, stony room) and a
 * sound for each action.
 *
 * Each sound is made of recordings (sounds/sons.mp3, built by scripts/sound/build.mjs from CC0
 * packs; see AUDIO_CREDITS.md) with a little synthesis on top. Where there are several takes of
 * the same thing, each play takes the next one, a bit higher or lower and a bit to one side, so
 * that ten blows in a row are ten different blows.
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
let master, room, hiss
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
  hiss = ctx.createBuffer(1, sampleRate * 2, sampleRate)
  const noise = hiss.getChannelData(0)
  for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1

  // Stone walls: a few early echoes and a dark tail of less than a second
  const echo = ctx.createBuffer(2, sampleRate * 0.9, sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = echo.getChannelData(channel)
    let low = 0
    for (let i = 0; i < data.length; i++) {
      const left = 1 - i / data.length
      low += ((Math.random() * 2 - 1) - low) * 0.35
      data[i] = low * left ** 3.2 * 0.8
    }
    for (const [ms, level] of [[11, 0.7], [23, 0.5], [37, 0.36], [58, 0.22]]) {
      data[Math.floor((ms + channel * 4) / 1000 * sampleRate)] += level
    }
  }
  const reverb = ctx.createConvolver()
  reverb.buffer = echo
  room = ctx.createGain()
  room.gain.value = 0.34
  room.connect(reverb)
  reverb.connect(master)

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
   rec(s, ['hit1', 'hit2']) plays the next take of the list; `rate` above 1 is higher and shorter. */
const turns = {}
function rec(s, names, { at = 0, rate = 1, gain = 1, from = 0, cut } = {}) {
  if (!recordings) return
  const list = Array.isArray(names) ? names : [names]
  const key = list.join()
  turns[key] = ((turns[key] ?? Math.floor(Math.random() * list.length)) + 1) % list.length
  const [begin, length] = SPRITE[list[turns[key]]] || []
  if (begin === undefined) return
  const source = ctx.createBufferSource()
  source.buffer = recordings
  source.playbackRate.value = rate * s.pitch * s.speed
  const node = ctx.createGain()
  node.gain.value = gain
  const time = Math.min(length - from, cut ?? Infinity)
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

function air(s, { freq, to, q = 1, type = 'bandpass', ...shape }) {
  const [gain, t, end] = envelope(s, shape)
  const source = ctx.createBufferSource()
  source.buffer = hiss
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

const thud = (s, at = 0, gain = 0.5, freq = 92) => {
  tone(s, { at, freq, to: freq * 0.42, time: 0.22, gain })
  air(s, { at, freq: 420, to: 140, type: 'lowpass', time: 0.1, gain: gain * 0.6 })
}
const scrape = (s, at, time, gain = 0.15, freq = 700) => {
  for (let i = 0; i < 6; i++) {
    air(s, { at: at + time * i / 6, freq: freq * (0.8 + Math.random() * 0.5), q: 2.2, time: time / 4, gain: gain * (0.6 + Math.random() * 0.4), attack: 0.012 })
  }
}
const bell = (s, at = 0, gain = 0.2, freq = 220, time = 1.4) => {
  for (const [ratio, level, long] of [[0.5, 0.5, 1.2], [1, 1, 1], [1.19, 0.5, 0.8], [2, 0.5, 0.55], [2.52, 0.3, 0.4], [4.07, 0.16, 0.22]]) {
    tone(s, { at, freq: freq * ratio, time: time * long, gain: gain * level * 0.5, attack: 0.003 })
  }
}
const whoosh = (s, at, time, gain = 0.2, from = 500, to = 1800) =>
  air(s, { at, freq: from, to, q: 1.6, time, gain, attack: time * 0.55 })
const string = (s, at = 0, gain = 0.3, freq = 150) => {
  tone(s, { at, freq, to: freq * 0.8, type: 'sawtooth', time: 0.13, gain: gain * 0.5 })
  tone(s, { at, freq: freq * 2.02, type: 'triangle', time: 0.09, gain: gain * 0.6 })
}
const low = (s, at, freq, time, gain = 0.3) => {
  tone(s, { at, freq, type: 'sawtooth', time, gain: gain * 0.28, attack: 0.05 })
  tone(s, { at, freq: freq * 1.006, type: 'triangle', time, gain: gain * 0.7, attack: 0.05 })
}
/** A war horn: a soft brassy note that swells and bends up into place. */
const horn = (s, at, freq, time, gain = 0.3) => {
  for (const [ratio, level, type] of [[1, 0.5, 'sawtooth'], [1.003, 0.6, 'triangle'], [2, 0.18, 'sawtooth']]) {
    tone(s, { at, freq: freq * ratio * 0.94, to: freq * ratio, type, time, gain: gain * level, attack: Math.min(0.12, time * 0.3), vibrato: 0.006 })
  }
  air(s, { at, freq: freq * 3, q: 3, time: time * 0.6, gain: gain * 0.12, attack: 0.06 })
}
/** Several voices on one vowel, each a little out of tune with the others. */
const choir = (s, at, freqs, time, gain = 0.25) => {
  for (const freq of freqs) {
    for (const detune of [0.995, 1.005]) {
      tone(s, { at, freq: freq * detune, type: 'triangle', time, gain: gain * 0.22, attack: time * 0.35, vibrato: 0.008 })
    }
  }
  air(s, { at, freq: 750, q: 6, time, gain: gain * 0.25, attack: time * 0.35 })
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
  meleeHit: (s) => { rec(s, HITS, { gain: 0.85 }); rec(s, CLANGS, { gain: 0.3, rate: 1.05 }); thud(s, 0, 0.35) },
  counter: (s) => { rec(s, CLANGS, { gain: 0.6 }); rec(s, 'shieldBang2', { at: 0.02, gain: 0.4 }) },
  bowShot: (s) => {
    rec(s, 'creak3', { gain: 0.4, rate: 1.4 }) // the string being drawn
    string(s, 0.12, 0.35, 174)
    rec(s, 'swish1', { at: 0.13, gain: 0.5, rate: 1.4 })
    whoosh(s, 0.16, 0.45, 0.1, 2600, 1300)
  },
  arrowHit: (s) => { rec(s, ['woodHit1', 'woodHit2', 'woodHit3'], { gain: 0.8 }); thud(s, 0, 0.3, 115) },
  stoneThrow: (s) => { rec(s, 'swish1', { gain: 0.5, rate: 0.7 }); scrape(s, 0, 0.1, 0.1, 500) },
  stoneHit: (s) => { rec(s, ['stoneHit1', 'stoneHit2', 'stoneHit3'], { gain: 0.85 }); rec(s, 'stones', { at: 0.06, gain: 0.3, cut: 0.4 }) },
  magicCast: (s) => { rec(s, ['spell1', 'spell2'], { gain: 0.55 }); low(s, 0, 110, 0.5, 0.25) },
  magicHit: (s) => { rec(s, 'gem4', { gain: 0.5 }); rec(s, 'glass', { gain: 0.25, rate: 0.8 }); thud(s, 0, 0.4, 84) },
  healCast: (s) => { rec(s, GEMS, { gain: 0.35, rate: 0.9 }); whoosh(s, 0, 0.7, 0.07, 900, 1700) },
  heal: (s) => { rec(s, 'bellSmall', { gain: 0.35, rate: 1.2 }); rec(s, GEMS, { at: 0.05, gain: 0.3 }); bell(s, 0.02, 0.18, 330, 1.3) },
  fireCast: (s) => { rec(s, ['fire1', 'fire3'], { gain: 0.6, cut: 0.6 }); whoosh(s, 0.1, 0.5, 0.12, 260, 800) },
  fireHit: (s) => { rec(s, 'explosion', { gain: 0.8 }); rec(s, 'fire2', { at: 0.05, gain: 0.45, cut: 0.7 }) },
  heroHit: (s) => { rec(s, SLAMS, { gain: 0.85 }); rec(s, ['hurt1', 'hurt2'], { at: 0.04, gain: 0.25, rate: 0.85 }); low(s, 0.02, 55, 0.35, 0.3) },
  armorHit: (s) => { rec(s, ['shieldBang1', 'shieldBang2'], { gain: 0.65 }); rec(s, CLANGS, { at: 0.02, gain: 0.3, rate: 0.85 }) },
  lifesteal: (s) => { rec(s, 'slurp', { gain: 0.5 }); air(s, { freq: 300, to: 1100, q: 4, time: 0.35, gain: 0.2, attack: 0.2 }) },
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
  powerDestroy: (s) => { rec(s, 'spell2', { gain: 0.6, rate: 0.6 }); rec(s, 'explosion', { at: 0.15, gain: 0.5, rate: 0.6 }); low(s, 0, 49, 0.9, 0.5) },

  /* Area spells: arrows on many, hands out of the ground, acid over both fields */
  areaArrows: (s) => {
    string(s, 0, 0.3, 164)
    for (let i = 0; i < 4; i++) whoosh(s, i * 0.05, 0.34, 0.09, 2600, 1000)
    for (let i = 0; i < 6; i++) rec(s, ['woodHit1', 'woodHit2', 'woodHit3'], { at: 0.26 + i * 0.055 + Math.random() * 0.02, gain: 0.55 - i * 0.05, rate: 0.95 + Math.random() * 0.25 })
  },
  areaHands: (s) => { rec(s, 'stones', { gain: 0.6, rate: 0.8 }); bones(s, 0.12, 0.6); rec(s, ['monster3', 'hurt1'], { at: 0.2, gain: 0.45, rate: 0.6 }); thud(s, 0.1, 0.4, 70) },
  areaMist: (s) => {
    air(s, { freq: 5200, to: 2400, q: 0.8, time: 1.1, gain: 0.12, attack: 0.18 })
    rec(s, ['slime2', 'slime1'], { gain: 0.5, rate: 0.8 })
    rec(s, 'slurp', { at: 0.4, gain: 0.35, rate: 0.7 })
  },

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
for (const [name, voice] of Object.entries(VOICES)) {
  SOUNDS[`voice.${name}`] = voice
  SOUNDS[`fall.${name}`] = (s) => voice({ ...s, speed: 0.8 })
}

/* ── Music steps back for the big ones ───────────────────── */
const LOUD = {
  heroHit: 500, fireHit: 600, powerStorm: 900, cryDamage: 500, legendary: 1000, powerDestroy: 800,
  matched: 900, invite: 900, victory: 3200, defeat: 3600, 'voice.dragon': 900, 'voice.thunder': 900,
}
const duckers = new Set()

export const sfx = {
  /** delay: seconds to wait, still counted as part of the same event. */
  play(name, { delay = 0, gain = 1 } = {}) {
    const sound = SOUNDS[name]
    if (!sound || !ctx || ctx.state !== 'running' || settings.muted || !settings.volume) return
    const now = performance.now() + delay * 1000
    if (Math.abs(now - (lastPlayed[name] ?? -Infinity)) < REPEAT_MS) return
    lastPlayed[name] = now
    try {
      const out = ctx.createGain()
      out.gain.value = gain * 0.9
      let to = out
      // Not everything from the same spot in the room
      if (ctx.createStereoPanner) {
        to = ctx.createStereoPanner()
        to.pan.value = (Math.random() - 0.5) * 0.3
        out.connect(to)
      }
      to.connect(master)
      to.connect(room)
      sound({ t: ctx.currentTime + 0.005 + delay, pitch: 0.96 + Math.random() * 0.08, speed: 1, out })
      setTimeout(() => { out.disconnect(); to.disconnect() }, (delay + 6) * 1000)
      if (LOUD[name]) setTimeout(() => duckers.forEach(duck => duck(LOUD[name])), delay * 1000)
    } catch (error) {
      console.error('Sound not played:', name, error)
    }
  },

  /** What a creature says when it comes into play (falls: false) or dies (falls: true). */
  voice(voice, falls, options) {
    if (VOICES[voice]) sfx.play(`${falls ? 'fall' : 'voice'}.${voice}`, options)
  },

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
