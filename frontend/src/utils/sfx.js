/*
 * The sound effects of the whole game: one AudioContext, one reverb (a short, stony room) and a
 * sound for each action. Almost everything is synthesised here; the .wav files are layers of the
 * class sounds. See AUDIO_CREDITS.md.
 *
 * sfx.play(name) never throws and never waits: without sound support it does nothing.
 */
import warriorWav from '../SoundEffects/guerreiros.wav'
import archerWav from '../SoundEffects/arqueiros.wav'
import clericWav from '../SoundEffects/clerigos.wav'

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
const samples = {}
const files = {}
for (const [name, url] of Object.entries({ warrior: warriorWav, archer: archerWav, cleric: clericWav })) {
  files[name] = fetch(url).then(answer => answer.arrayBuffer())
  files[name].catch(() => {}) // without it, only the synthesised layers play
}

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
  room.gain.value = 0.42
  room.connect(reverb)
  reverb.connect(master)

  for (const [name, file] of Object.entries(files)) {
    file.then(data => ctx.decodeAudioData(data)).then(
      buffer => { samples[name] = buffer },
      error => console.error('Sound not loaded:', name, error)
    )
  }
}

function wake() {
  start()
  // A phone suspends it again when its screen goes off
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {})
}

function applyVolume() {
  if (master) master.gain.value = settings.muted ? 0 : settings.volume
}

/* ── Voices: what every sound is made of ─────────────────────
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
  param.setValueAtTime(from * s.pitch, t)
  if (to) param.exponentialRampToValueAtTime(to * s.pitch, t + time)
}

function tone(s, { freq, to, type = 'sine', ...shape }) {
  const [gain, t, end] = envelope(s, shape)
  const osc = ctx.createOscillator()
  osc.type = type
  glide(osc.frequency, s, freq, to, t, shape.time)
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

function sample(s, name, { at = 0, rate = 1, gain = 0.7 }) {
  if (!samples[name]) return
  const source = ctx.createBufferSource()
  source.buffer = samples[name]
  source.playbackRate.value = rate * s.pitch
  const node = ctx.createGain()
  node.gain.value = gain
  source.connect(node)
  node.connect(s.out)
  source.start(s.t + at)
}

/* Materials */
const thud = (s, at = 0, gain = 0.7, freq = 92) => {
  tone(s, { at, freq, to: freq * 0.42, time: 0.22, gain })
  air(s, { at, freq: 420, to: 140, type: 'lowpass', time: 0.1, gain: gain * 0.7 })
}
/** Stone against stone: short grains of dust over a dull knock. */
const stone = (s, at = 0, gain = 0.4) => {
  tone(s, { at, freq: 170, to: 78, type: 'triangle', time: 0.09, gain })
  air(s, { at, freq: 1500, to: 600, q: 0.8, time: 0.045, gain: gain * 0.9 })
  air(s, { at: at + 0.035, freq: 2600, q: 1.5, time: 0.03, gain: gain * 0.3 })
}
const scrape = (s, at, time, gain = 0.2, freq = 700) => {
  for (let i = 0; i < 6; i++) {
    air(s, { at: at + time * i / 6, freq: freq * (0.8 + Math.random() * 0.5), q: 2.2, time: time / 4, gain: gain * (0.6 + Math.random() * 0.4), attack: 0.012 })
  }
}
const metal = (s, at = 0, gain = 0.3, freq = 620, time = 0.5) => {
  for (const [ratio, level] of [[1, 1], [1.483, 0.7], [2.13, 0.6], [2.76, 0.45], [3.91, 0.3]]) {
    tone(s, { at, freq: freq * ratio, type: 'triangle', time: time / ratio ** 0.5, gain: gain * level * 0.5, attack: 0.002 })
  }
  air(s, { at, freq: 4200, q: 0.7, time: 0.04, gain: gain * 0.8, attack: 0.001 })
}
const bell = (s, at = 0, gain = 0.3, freq = 220, time = 1.4) => {
  for (const [ratio, level, long] of [[0.5, 0.5, 1.2], [1, 1, 1], [1.19, 0.5, 0.8], [2, 0.5, 0.55], [2.52, 0.3, 0.4], [4.07, 0.16, 0.22]]) {
    tone(s, { at, freq: freq * ratio, time: time * long, gain: gain * level * 0.5, attack: 0.003 })
  }
}
const whoosh = (s, at, time, gain = 0.3, from = 500, to = 1800) =>
  air(s, { at, freq: from, to, q: 1.6, time, gain, attack: time * 0.55 })
const wood = (s, at = 0, gain = 0.4, freq = 330) => {
  tone(s, { at, freq, to: freq * 0.7, type: 'triangle', time: 0.07, gain })
  air(s, { at, freq: freq * 3, q: 4, time: 0.04, gain: gain * 0.6 })
}
const string = (s, at = 0, gain = 0.35, freq = 150) => {
  tone(s, { at, freq, to: freq * 0.8, type: 'sawtooth', time: 0.13, gain: gain * 0.5 })
  tone(s, { at, freq: freq * 2.02, type: 'triangle', time: 0.09, gain: gain * 0.6 })
}
const paper = (s, at = 0, gain = 0.25) => {
  air(s, { at, freq: 2400, to: 4800, q: 0.8, time: 0.09, gain, attack: 0.03 })
  air(s, { at: at + 0.09, freq: 3600, to: 1700, q: 0.9, time: 0.07, gain: gain * 0.7, attack: 0.01 })
}
const fire = (s, at, time, gain = 0.4) => {
  air(s, { at, freq: 320, to: 900, q: 0.6, type: 'lowpass', time, gain, attack: time * 0.3 })
  for (let i = 0; i < 5; i++) air(s, { at: at + Math.random() * time, freq: 2600, q: 3, time: 0.02, gain: gain * 0.4, attack: 0.001 })
}
const low = (s, at, freq, time, gain = 0.3) => {
  tone(s, { at, freq, type: 'sawtooth', time, gain: gain * 0.28, attack: 0.05 })
  tone(s, { at, freq: freq * 1.006, type: 'triangle', time, gain: gain * 0.7, attack: 0.05 })
}

/* ── Action → sound ──────────────────────────────────────── */
const SOUNDS = {
  /* Interface */
  hover: (s) => air(s, { freq: 900, q: 1.2, time: 0.035, gain: 0.05 }),
  stone: (s) => stone(s),
  back: (s) => { stone(s, 0, 0.28); scrape(s, 0.03, 0.14, 0.1, 480) },
  error: (s) => { thud(s, 0, 0.5, 70); thud(s, 0.11, 0.35, 58) },
  select: (s) => { stone(s, 0, 0.3); metal(s, 0.03, 0.12, 880, 0.2) },
  deselect: (s) => { stone(s, 0, 0.26); scrape(s, 0.02, 0.1, 0.1, 900) },
  page: (s) => paper(s),
  aim: (s) => metal(s, 0, 0.14, 1040, 0.25), // an attacker, or who receives a power, is being chosen
  invite: (s) => { low(s, 0, 147, 0.4, 0.5); low(s, 0.34, 196, 0.9, 0.6) },
  matched: (s) => { scrape(s, 0, 0.5, 0.3, 300); thud(s, 0.5, 0.8); metal(s, 0.5, 0.25, 300, 1); low(s, 0.6, 110, 0.9, 0.5) },

  /* Dice and luck */
  dice: (s) => [0, 0.16, 0.36, 0.6, 0.9, 1.25, 1.5].forEach((at, i) => wood(s, at, 0.34 - i * 0.025, 420 + (i % 3) * 90)),
  dicePlain: (s) => { thud(s, 0, 0.6); bell(s, 0.05, 0.3, 196) },
  diceWon: (s) => { thud(s, 0, 0.6); bell(s, 0.05, 0.35, 294); bell(s, 0.2, 0.3, 392) },
  diceLost: (s) => { thud(s, 0, 0.8, 70); bell(s, 0.05, 0.35, 139, 1.9) },
  luck: (s) => { for (let i = 0; i < 9; i++) metal(s, i * 0.11, 0.09, 1300 + (i % 4) * 160, 0.1); thud(s, 1.15, 0.7); bell(s, 1.17, 0.3, 174) },

  /* Cards */
  draw: (s) => paper(s, 0, 0.3),
  deal: (s) => { scrape(s, 0, 0.4, 0.22, 260); [0.45, 0.6, 0.75].forEach(at => paper(s, at, 0.26)) },
  playWarrior: (s) => { thud(s, 0, 0.6); metal(s, 0.03, 0.2, 420, 0.3); scrape(s, 0.06, 0.12, 0.12, 380) },
  playArcher: (s) => { wood(s, 0, 0.5, 240); string(s, 0.07, 0.4, 196); wood(s, 0.1, 0.2, 520) },
  playCleric: (s) => { thud(s, 0, 0.3, 80); bell(s, 0.02, 0.5, 131, 1.8) },
  legendary: (s) => { thud(s, 0, 1, 64); low(s, 0.05, 73, 1.3, 0.7); bell(s, 0.1, 0.35, 110, 2) },
  cryDamage: (s) => { thud(s, 0, 0.8, 74); air(s, { freq: 1200, to: 150, q: 0.5, time: 0.5, gain: 0.5 }) },
  cryHeal: (s) => { bell(s, 0, 0.26, 392); bell(s, 0.1, 0.24, 494); bell(s, 0.2, 0.22, 587) },
  cryDraw: (s) => { paper(s, 0, 0.28); paper(s, 0.12, 0.28) },
  cryBuff: (s) => { low(s, 0, 98, 0.6, 0.6); low(s, 0.12, 147, 0.6, 0.5); metal(s, 0.12, 0.14, 520, 0.4) },
  charge: (s) => { [0, 0.09, 0.2, 0.29].forEach(at => thud(s, at, 0.4, 120)); whoosh(s, 0.1, 0.3, 0.25) },
  taunt: (s) => { metal(s, 0, 0.5, 260, 0.9); thud(s, 0, 0.5) },

  /* Combat: preparation, flight and impact */
  meleeSwing: (s) => { scrape(s, 0, 0.09, 0.12, 400); whoosh(s, 0.08, 0.17, 0.4, 400, 1500) },
  meleeHit: (s) => { sample(s, 'warrior', { gain: 0.75 }); thud(s, 0, 0.6); metal(s, 0.01, 0.16, 540, 0.3) },
  counter: (s) => { metal(s, 0, 0.4, 780, 0.35); thud(s, 0.02, 0.4, 110) },
  bowShot: (s) => {
    scrape(s, 0, 0.11, 0.11, 1300) // the string being drawn
    sample(s, 'archer', { at: 0.11, gain: 0.65 })
    string(s, 0.12, 0.5, 174)
    whoosh(s, 0.16, 0.5, 0.16, 2600, 1300)
  },
  arrowHit: (s) => { wood(s, 0, 0.6, 210); thud(s, 0, 0.45, 115); tone(s, { at: 0.02, freq: 96, to: 88, type: 'triangle', time: 0.2, gain: 0.16 }) },
  stoneThrow: (s) => { scrape(s, 0, 0.1, 0.16, 500); whoosh(s, 0.1, 0.5, 0.24, 300, 700) },
  stoneHit: (s) => { thud(s, 0, 0.7); stone(s, 0.02, 0.5); scrape(s, 0.08, 0.2, 0.14, 900) },
  magicCast: (s) => { low(s, 0, 110, 0.6, 0.4); whoosh(s, 0.05, 0.6, 0.18, 700, 2200) },
  magicHit: (s) => { thud(s, 0, 0.5, 84); bell(s, 0, 0.3, 165, 0.9) },
  healCast: (s) => { whoosh(s, 0, 0.8, 0.1, 900, 1700); bell(s, 0.02, 0.14, 262, 0.9) },
  heal: (s) => { sample(s, 'cleric', { gain: 0.5 }); bell(s, 0, 0.4, 330, 1.5); bell(s, 0.09, 0.2, 494, 1) },
  fireCast: (s) => { fire(s, 0, 0.7, 0.42); whoosh(s, 0.1, 0.6, 0.2, 260, 800) },
  fireHit: (s) => { thud(s, 0, 1, 70); fire(s, 0, 0.55, 0.6) },
  heroHit: (s) => { thud(s, 0, 0.9, 66); low(s, 0.02, 55, 0.4, 0.5) },
  armorHit: (s) => { metal(s, 0, 0.34, 340, 0.45); thud(s, 0, 0.5) },
  lifesteal: (s) => { air(s, { freq: 300, to: 1100, q: 4, time: 0.35, gain: 0.35, attack: 0.2 }); low(s, 0.1, 131, 0.5, 0.4) },
  immune: (s) => { metal(s, 0, 0.3, 1180, 0.8); bell(s, 0, 0.16, 784, 0.7) },
  death: (s) => { stone(s, 0, 0.5); scrape(s, 0.04, 0.35, 0.24, 340); tone(s, { freq: 130, to: 44, type: 'triangle', time: 0.5, gain: 0.4 }) },
  deathrattle: (s) => { [0, 0.07, 0.13, 0.22].forEach((at, i) => wood(s, at, 0.3, 560 - i * 70)); low(s, 0.12, 62, 0.8, 0.6) },

  /* Hero powers that hit no one in particular */
  powerArmor: (s) => { metal(s, 0, 0.3, 300, 0.5); metal(s, 0.13, 0.36, 380, 0.7); thud(s, 0.13, 0.4) },
  powerDraw: (s) => { paper(s, 0, 0.3); paper(s, 0.11, 0.3); bell(s, 0.1, 0.14, 523, 0.6) },
  powerCharge: (s) => { low(s, 0, 110, 0.5, 0.7); low(s, 0.1, 165, 0.8, 0.6); [0.15, 0.25, 0.37, 0.47].forEach(at => thud(s, at, 0.4, 120)) },
  powerStorm: (s) => { thud(s, 0, 1, 60); air(s, { freq: 2200, to: 120, q: 0.4, time: 0.9, gain: 0.7 }); thud(s, 0.22, 0.6, 52) },
  powerMana: (s) => { fire(s, 0, 0.35, 0.22); [523, 659, 880].forEach((freq, i) => bell(s, 0.05 + i * 0.07, 0.18, freq, 0.6)) },
  powerRevive: (s) => { scrape(s, 0, 0.5, 0.3, 240); low(s, 0.2, 65, 1, 0.6); bell(s, 0.35, 0.22, 156, 1.4) },
  powerSummon: (s) => { scrape(s, 0, 0.35, 0.3, 220); thud(s, 0.3, 0.7, 60) },
  powerDestroy: (s) => { low(s, 0, 49, 0.9, 0.9); whoosh(s, 0, 0.7, 0.3, 1800, 200) },

  /* Match */
  endTurn: (s) => { scrape(s, 0, 0.2, 0.22, 300); thud(s, 0.19, 0.6) },
  myTurn: (s) => { low(s, 0, 110, 0.3, 0.6); low(s, 0.2, 165, 0.9, 0.7); thud(s, 0.2, 0.35) },
  surrender: (s) => { metal(s, 0, 0.2, 500, 0.2); wood(s, 0.16, 0.5, 180); metal(s, 0.3, 0.13, 430, 0.25); scrape(s, 0.3, 0.3, 0.12, 600) },
  victory: (s) => {
    thud(s, 0, 0.8)
    ;[[0, 147], [0.22, 196], [0.44, 247], [0.7, 294]].forEach(([at, freq]) => low(s, at, freq, at === 0.7 ? 1.6 : 0.4, 0.7))
    bell(s, 0.7, 0.5, 196, 2.2)
    bell(s, 1.1, 0.35, 294, 2)
  },
  defeat: (s) => { [0, 0.75, 1.6].forEach((at, i) => bell(s, at, 0.55, 98 - i * 8, 2.2)); low(s, 0, 49, 2.4, 0.6); scrape(s, 1.7, 0.6, 0.25, 200) },
}

/* ── Music steps back for the big ones ───────────────────── */
const LOUD = {
  heroHit: 500, fireHit: 600, powerStorm: 800, cryDamage: 500, legendary: 1000, powerDestroy: 800,
  matched: 900, invite: 900, victory: 3200, defeat: 3600,
}
const duckers = new Set()

export const sfx = {
  /** delay: seconds to wait, still counted as part of the same event. */
  play(name, { delay = 0, gain = 1 } = {}) {
    const voice = SOUNDS[name]
    if (!voice || !ctx || ctx.state !== 'running' || settings.muted || !settings.volume) return
    const now = performance.now() + delay * 1000
    if (Math.abs(now - (lastPlayed[name] ?? -Infinity)) < REPEAT_MS) return
    lastPlayed[name] = now
    try {
      const out = ctx.createGain()
      out.gain.value = gain * 0.9
      out.connect(master)
      out.connect(room)
      voice({ t: ctx.currentTime + 0.005 + delay, pitch: 0.95 + Math.random() * 0.1, out })
      setTimeout(() => out.disconnect(), (delay + 6) * 1000)
      if (LOUD[name]) setTimeout(() => duckers.forEach(duck => duck(LOUD[name])), delay * 1000)
    } catch (error) {
      console.error('Sound not played:', name, error)
    }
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
