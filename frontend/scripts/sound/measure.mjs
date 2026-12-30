/*
 * What the game sounds like, in numbers: the real sfx.js and the sounds of useMatchSounds, rendered
 * by an OfflineAudioContext in a headless Edge (or Chrome). No ears needed, and nothing is heard.
 *
 *   node scripts/sound/measure.mjs [--src <folder with utils/ and hooks/>] [--sfx <its public/sfx>]
 *        [--only moments|events|cost|deaths] [--out <file.json>] [--wav <folder>]
 *
 * For the typical moments of a match and for every event alone: peak and true peak (dBFS), samples
 * that would clip, loudness (the loudest 400 ms, LUFS, ITU-R BS.1770), how long it rings, the music
 * under it at the default volumes, and what it costs (render time, nodes, sources at once, decoded
 * memory). --src measures another copy of the sound files, to compare before and after a change.
 * Each run is seeded: the takes and the variation are the same every time.
 *
 * --only deaths renders how units die, alone and many at once (SCENES), and writes each one three
 * times (three seeds) as a .wav in --wav, for whoever listens and for scripts/sound/analyse.py.
 */
import { spawn, spawnSync } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('../..', import.meta.url))
const args = Object.fromEntries(process.argv.slice(2).reduce((list, value, i, all) => {
  if (value.startsWith('--')) list.push([value.slice(2), all[i + 1]])
  return list
}, []))
const src = resolve(args.src || join(root, 'src')).replaceAll('\\', '/')
const recordings = resolve(args.sfx || join(root, 'public/sfx'))

/*
 * Who dies in --only deaths: [name, units (catalog ids), more]. One of each kind of creature, then the
 * ones that are heard differently: struck down in armour, and many at once, with and without the spell.
 */
const SCENES = [
  ['guerreiro', ['p1_010']], ['guerreira', ['p1_006']], ['guerreiro-de-ferro', ['p1_051']],
  ['cleriga', ['p1_053']], ['clerigo', ['p1_012']], ['santa', ['p1_021']],
  ['necromante', ['p2_009']], ['esqueleto', ['p2_051']], ['espectro', ['p2_054']],
  ['brutamontes', ['p2_006']], ['arqueira', ['p1_050']], ['arqueiro', ['p1_054']],
  ['maga', ['p2_029']], ['mago', ['p1_017']], ['fera', ['p2_052']], ['dragao', ['p2_023']], ['aranha', ['p2_050']],
  ['goblin', ['p2_031']], ['jovem', ['p1_t01']],
  ['constructo-de-ferro', ['p1_024']], ['constructo-de-pedra', ['p2_021']], ['lendaria', ['p2_027']],
  ['golpe-fatal-em-armadura', ['p1_051'], { blow: { by: 'p2_006', damage: 9 } }],
  ['area-so-as-mortes', ['p1_010', 'p1_053', 'p1_050', 'p1_051', 'p1_017', 'p1_t01']],
  ['area-com-a-magia', ['p1_010', 'p1_053', 'p1_050', 'p1_051', 'p1_017', 'p1_t01'], { spell: { cardId: 'p2_056', effects: ['SPELL_DAMAGE_EVERYONE'], mana: 5, player: 'player2' } }],
]

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
]
const browserPath = process.env.BROWSER || BROWSERS.find(existsSync)
if (!browserPath) throw new Error('No Edge or Chrome found (set BROWSER)')

/* ══ In the page ═══════════════════════════════════════════ */
function page() {
  const RATE = 48000
  const realNow = performance.now.bind(performance)
  const realTimeout = window.setTimeout.bind(window)
  const pause = (ms) => new Promise(done => realTimeout(done, ms))

  /** One render: `steps` are { at (s), run(api) }. Returns the buffer and what was counted. */
  async function render({ seconds, seed = 7, steps, load = true }) {
    let s = seed >>> 0
    Math.random = () => {
      s = (s + 0x6D2B79F5) >>> 0
      let t = Math.imul(s ^ (s >>> 15), s | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    const length = Math.ceil(seconds * RATE)
    const ctx = new OfflineAudioContext(2, length, RATE)
    Object.defineProperty(ctx, 'state', { get: () => 'running' })
    window.AudioContext = function () { return ctx }
    performance.now = () => ctx.currentTime * 1000 + 1e6

    // Timers and steps run on the audio clock, at render-quantum boundaries
    const timers = []
    const asked = new Set()
    let nextId = 1
    const want = (time) => {
      const frame = Math.max(1, Math.ceil(time * RATE / 128)) * 128
      if (frame >= length || frame / RATE <= ctx.currentTime || asked.has(frame)) return
      asked.add(frame)
      ctx.suspend(frame / RATE).then(() => { tick(); ctx.resume() })
    }
    const tick = () => {
      for (;;) {
        const i = timers.findIndex(t => t.due <= ctx.currentTime + 1e-9)
        if (i < 0) break
        timers.splice(i, 1)[0].fn()
      }
    }
    const later = (fn, ms) => {
      const timer = { id: nextId++, due: ctx.currentTime + Math.max(0, ms || 0) / 1000, fn }
      timers.push(timer)
      want(timer.due)
      return timer.id
    }
    window.setTimeout = later
    window.clearTimeout = (id) => { const i = timers.findIndex(t => t.id === id); if (i >= 0) timers.splice(i, 1) }

    // What the graph costs
    const counted = { nodes: {}, sources: [], decodedBytes: 0, takes: 0 }
    for (const kind of ['Gain', 'BiquadFilter', 'StereoPanner', 'BufferSource', 'Convolver', 'DynamicsCompressor', 'WaveShaper', 'Delay', 'ChannelSplitter', 'ChannelMerger', 'Analyser']) {
      const make = ctx[`create${kind}`]?.bind(ctx)
      if (!make) continue
      ctx[`create${kind}`] = (...a) => {
        const node = make(...a)
        counted.nodes[kind] = (counted.nodes[kind] || 0) + 1
        if (kind === 'BufferSource') {
          const begin = node.start.bind(node)
          node.start = (when = 0, from = 0, time) => {
            const span = time ?? (node.buffer ? node.buffer.duration - from : 0)
            counted.sources.push([when, when + span / (node.playbackRate.value || 1)])
            return time === undefined ? begin(when, from) : begin(when, from, time)
          }
        }
        return node
      }
    }
    let inflight = 0
    const realFetch = window.__realFetch || (window.__realFetch = window.fetch.bind(window))
    window.fetch = async (...a) => { inflight++; try { return await realFetch(...a) } finally { inflight-- } }
    const decode = ctx.decodeAudioData.bind(ctx)
    ctx.decodeAudioData = async (bytes) => {
      inflight++
      try {
        const buffer = await decode(bytes)
        counted.decodedBytes += buffer.length * buffer.numberOfChannels * 4
        counted.takes++
        return buffer
      } finally { inflight-- }
    }

    const { sfx, installInterfaceSounds } = window.__sfx
    const ducks = []
    sfx.onDuck((...a) => ducks.push({ at: ctx.currentTime, args: a }))
    if (load) {
      installInterfaceSounds()
      window.dispatchEvent(new Event('pointerdown'))
      sfx.load('ui', 'battle', 'magic', 'creature', 'reward')
      for (let quiet = 0; quiet < 6; quiet = inflight ? 0 : quiet + 1) await pause(100)
    }
    const api = window.__sfx
    for (const step of steps) later(() => step.run(api), step.at * 1000)
    tick()
    const began = realNow()
    const buffer = await ctx.startRendering()
    const renderMs = realNow() - began
    window.setTimeout = realTimeout
    performance.now = realNow
    return { buffer, counted, ducks, renderMs }
  }

  /* ── Analysis ── */
  const db = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity)
  const round = (v, d = 1) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null)
  function weighted(data) {
    // BS.1770 K-weighting at 48 kHz: a high shelf, then a high-pass
    const stage = (input, b, a) => {
      const out = new Float32Array(input.length)
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0
      for (let i = 0; i < input.length; i++) {
        const x = input[i]
        const y = b[0] * x + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2
        out[i] = y
        x2 = x1; x1 = x; y2 = y1; y1 = y
      }
      return out
    }
    return stage(stage(data, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585]),
      [1, -2, 1], [-1.99004745483398, 0.99007225036621])
  }
  /** Loudest 400 ms (LUFS) of the K-weighted channels between two samples. */
  function loudest(k, from, to, size = 0.4) {
    const window_ = Math.round(size * RATE), hop = RATE / 10
    let best = 0
    for (let start = from; start < to; start += hop) {
      let sum = 0
      for (const data of k) {
        let channel = 0
        for (let i = start; i < start + window_ && i < data.length; i++) channel += data[i] * data[i]
        sum += channel / window_
      }
      if (sum > best) best = sum
    }
    return best ? -0.691 + 10 * Math.log10(best) : -Infinity
  }
  /** Sample peak and, 4× oversampled around the high samples, the true peak. */
  function peaks(channels, from, to) {
    let sample = 0, over = 0
    for (const data of channels) {
      for (let i = from; i < to; i++) {
        const v = Math.abs(data[i])
        if (v > sample) sample = v
        if (v >= 1) over++
      }
    }
    let truest = sample
    const TAPS = 12
    const phases = [0.25, 0.5, 0.75].map(shift => Array.from({ length: TAPS }, (_, n) => {
      const x = n - TAPS / 2 + 1 - shift
      const sinc = Math.sin(Math.PI * x) / (Math.PI * x)
      return sinc * (0.5 + 0.5 * Math.cos(Math.PI * x / (TAPS / 2)))
    }))
    for (const data of channels) {
      for (let i = from; i < to; i++) {
        if (Math.abs(data[i]) < sample * 0.7) continue
        for (const taps of phases) {
          let v = 0
          for (let n = 0; n < TAPS; n++) v += taps[n] * (data[i - TAPS / 2 + 1 + n] || 0)
          if (Math.abs(v) > truest) truest = Math.abs(v)
        }
      }
    }
    return { sample: db(sample), truest: db(truest), over }
  }
  function measure(buffer, from, to) {
    const channels = [buffer.getChannelData(0), buffer.getChannelData(1)]
    const a = Math.round(from * RATE), b = Math.min(buffer.length, Math.round(to * RATE))
    const { sample, truest, over } = peaks(channels, a, b)
    let last = a, sum = 0, n = 0
    for (let i = a; i < b; i++) {
      const v = Math.max(Math.abs(channels[0][i]), Math.abs(channels[1][i]))
      if (v > 0.001) last = i
    }
    for (let i = a; i <= last; i++) { sum += (channels[0][i] ** 2 + channels[1][i] ** 2) / 2; n++ }
    const k = channels.map(data => weighted(data.subarray(a, b)))
    return {
      peak: round(sample), truePeak: round(truest), clipped: over,
      rms: round(db(Math.sqrt(sum / Math.max(1, n)))), lufs: round(loudest(k, 0, b - a)),
      seconds: round((last - a) / RATE, 2),
    }
  }
  const atOnce = (sources, from = 0, to = Infinity) => {
    const marks = sources.filter(([a]) => a >= from && a < to).flatMap(([a, b]) => [[a, 1], [b, -1]]).sort((x, y) => x[0] - y[0] || x[1] - y[1])
    let now = 0, most = 0
    for (const [, step] of marks) { now += step; most = Math.max(most, now) }
    return most
  }

  /* ── The music under it, as BackgroundMusic sets it at the default volumes ── */
  const MUSIC = 0.5 * 0.3
  /** The volume of the music at each moment, from the ducks the effects asked for. */
  function musicGain(ducks, seconds) {
    const duckLevel = window.__sfx.duckLevel
    if (duckLevel) {
      const list = ducks.map(({ at, args: [ms, level] }) => ({ at, ms, level }))
      return Float32Array.from({ length: Math.ceil(seconds * 100) }, (_, i) => MUSIC * duckLevel(list, i / 100))
    }
    // Before the envelope: straight down to a quarter, then back up in steps of 1/14 every 50 ms
    const out = new Float32Array(Math.ceil(seconds * 100)).fill(MUSIC)
    for (const { at, args: [ms] } of ducks) {
      const low = at + ms / 1000
      for (let i = Math.floor(at * 100); i < out.length; i++) {
        const t = i / 100
        const level = t < low ? 0.25 : Math.min(1, 0.25 + Math.floor((t - low) / 0.05 + 1) / 14)
        // The last duck asked for wins (its timer replaces the others)
        out[i] = MUSIC * level
      }
    }
    return out
  }

  /* ── The typical moments ── */
  const rect = (left, top) => ({ left, top, width: 80, height: 110 })
  const unit = (id, voice, extra = {}) => ({ id, voice, attack: 4, defense: 4, type: { name: 'Guerreiro' }, effects: [], turnPlayed: 0, ...extra })
  const side = (melee = [], extra = {}) => ({ hp: 30, armor: 0, hand: [], field: { melee, ranged: [] }, heroPowers: [], usedHeroPowers: [], ...extra })
  const table = (p1, p2, extra = {}) => ({ gameId: 'g', turn: 1, turnCount: 3, gameOver: false, winner: null, lastSpell: null, player1: p1, player2: p2, ...extra })
  const enemy = [unit('b1', 'iron'), unit('b2', 'bones'), unit('b3', 'goblin')]
  const mine = [unit('a1', 'man'), unit('a2', 'beast'), unit('a3', 'woman')]
  const hit = (api, at, anim) => [
    { at, run: () => api.strikeSounds.launch(anim) },
    { at: at + (anim.duration || 800) / 1000 * 0.45, run: () => api.strikeSounds.impact(anim) },
  ]
  function moments(api) {
    const base = table(side(mine), side(enemy))
    const set = { at: 0, run: () => api.hear(base, base) }
    const melee = { attackerId: 'a2', startRect: rect(300, 500), endRect: rect(320, 200), damage: 4, targets: ['card:b1'], duration: 800 }
    const kill = { ...melee, damage: 9, targets: ['card:b1'] }
    const arrow = { attackerId: 'a3', projectile: 'arrow', startRect: rect(600, 500), endRect: rect(700, 200), damage: 3, targets: ['card:b3'], duration: 800 }
    const bolt = { attackerId: 'a1', spellCardId: 'p1_045_1', heroPowerEffect: 'damage', projectile: 'spark', startRect: rect(500, 600), endRect: rect(520, 180), damage: 6, targets: ['card:b2'], duration: 800, caster: 'player1' }
    const change = (at, from, to) => ({ at, run: () => api.hear(from, to) })
    const after = (p1, p2, extra) => table(p1, p2, extra)
    return {
      'jogar carta': [set, change(0.1, base, after(side([...mine, unit('a4', 'man', { turnPlayed: 3 })]), side(enemy)))],
      'ataque corpo a corpo': [set, ...hit(api, 0.1, melee), change(0.47, base, after(side([mine[0], { ...mine[1], defense: 2 }, mine[2]]), side([{ ...enemy[0], defense: 1 }, enemy[1], enemy[2]])))],
      'golpe fatal em armadura': [set, ...hit(api, 0.1, kill), change(0.47, base, after(side(mine), side(enemy.slice(1))))],
      'tiro de arco': [set, ...hit(api, 0.1, arrow), change(0.47, base, after(side(mine), side([enemy[0], enemy[1], { ...enemy[2], defense: 1 }])))],
      'magia de raio': [set, ...hit(api, 0.1, bolt), change(0.47, base, after(side(mine), side([enemy[0], enemy[2]]), { lastSpell: { n: 1, cardId: 'p1_045', player: 'player1', effects: ['SPELL_DAMAGE'], mana: 4, targetCardId: 'b2' } }))],
      'magia em área (Apocalipse)': [set, change(0.1, base, after(side([mine[0]], { hp: 24 }), side([], { hp: 22 }), { lastSpell: { n: 1, cardId: 'p2_067', player: 'player2', effects: ['SPELL_DAMAGE_EVERYONE'], mana: 9 } }))],
      'campo limpo e herói ferido': [set, change(0.1, base, after(side([], { hp: 18 }), side([], { hp: 25 })))],
      'carta lendária': [set, change(0.1, base, after(side([...mine, unit('a9', 'dragon', { rarity: 'Legendary', turnPlayed: 3 })]), side(enemy)))],
      'morte de lendária': [set, change(0.1, after(side(mine), side([unit('b9', 'dragon', { rarity: 'Legendary' })])), after(side(mine), side([])))],
      'fim de turno': [set, change(0.1, base, after(side(mine), side(enemy), { turn: 2 }))],
      'vitória': [set, change(0.1, base, after(side(mine), side([], { hp: 0 }), { gameOver: true, winner: 'player1' }))],
      'derrota': [set, change(0.1, base, after(side([], { hp: 0 }), side(enemy), { gameOver: true, winner: 'player2' }))],
      'interface': ['hover', 'stone', 'select', 'back', 'error'].map((name, i) => ({ at: 0.1 + i * 0.45, run: () => api.sfx.play(name) })),
    }
  }

  window.suite = {
    async moments() {
      const SLOT = 8
      const names = Object.keys(moments(window.__sfx))
      const steps = []
      names.forEach((name, i) => {
        for (const step of moments(window.__sfx)[name]) steps.push({ at: i * SLOT + step.at, run: step.run })
      })
      const out = await render({ seconds: names.length * SLOT, steps })
      // The music, a passage of the battle theme, at the volume the player hears it
      const music = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await (await window.__realFetch('/music/battle.mp3')).arrayBuffer())
      const gain = musicGain(out.ducks, names.length * SLOT)
      const channels = [0, 1].map(c => {
        const data = new Float32Array(names.length * SLOT * RATE)
        const theme = music.getChannelData(Math.min(c, music.numberOfChannels - 1))
        for (let i = 0; i < data.length; i++) data[i] = theme[(i + 20 * RATE) % theme.length] * gain[Math.floor(i / RATE * 100)]
        return data
      })
      const musicK = channels.map(weighted)
      return {
        takes: out.counted.takes, decodedMB: round(out.counted.decodedBytes / 1048576, 1), nodes: out.counted.nodes,
        moments: Object.fromEntries(names.map((name, i) => {
          const from = i * SLOT, to = from + SLOT
          const fx = measure(out.buffer, from, to)
          const bed = loudest(musicK, from * RATE, (from + 3) * RATE)
          const mix = [0, 1].map(c => {
            const data = new Float32Array(SLOT * RATE)
            const own = out.buffer.getChannelData(c)
            for (let k = 0; k < data.length; k++) data[k] = own[from * RATE + k] + channels[c][from * RATE + k]
            return data
          })
          const total = peaks(mix, 0, mix[0].length)
          return [name, { ...fx, music: round(bed), overMusic: round(fx.lufs - bed), mixTruePeak: round(total.truest), mixClipped: total.over, voices: atOnce(out.counted.sources, from, to), ducks: out.ducks.filter(d => d.at >= from && d.at < to).length }]
        })),
      }
    },

    async events(from, count) {
      const SLOT = 5
      const extra = [
        ['meleeHit graze', 'meleeHit', { material: 'flesh', power: 0 }], ['meleeHit flesh', 'meleeHit', { material: 'flesh', power: 1 }],
        ['meleeHit armor heavy', 'meleeHit', { material: 'armor', power: 2 }], ['meleeHit kill', 'meleeHit', { material: 'bone', power: 3 }],
        ['heroHit heavy', 'heroHit', { power: 2 }],
      ]
      const all = [...window.__sfx.sfx.names.map(name => [name, name, {}]), ...extra]
      const list = all.slice(from, from + count)
      if (!list.length) return { total: all.length, events: {} }
      const steps = list.map(([, name, options], i) => ({ at: i * SLOT + 0.05, run: () => window.__sfx.sfx.play(name, options) }))
      const out = await render({ seconds: list.length * SLOT, steps })
      return {
        total: all.length,
        events: Object.fromEntries(list.map(([label], i) => [label, { ...measure(out.buffer, i * SLOT, (i + 1) * SLOT), voices: atOnce(out.counted.sources, i * SLOT, (i + 1) * SLOT) }])),
      }
    },

    /** The scenes, one every SLOT seconds: { name: its samples, 16-bit stereo, in base64 }. */
    async deaths(scenes, seed) {
      const SLOT = 6, api = window.__sfx
      const steps = scenes.flatMap(([name, ids, { blow, spell } = {}], i) => {
        // The same unit falls in more than one scene: each time it is another one of it
        const units = ids.map(id => ({ ...api.cardOf(id), id: `${id}_${seed}${i}`, turnPlayed: 0 }))
        const of = (list, letter) => side(list.filter(one => one.id.startsWith(letter)))
        const striker = blow ? [{ ...api.cardOf(blow.by), id: `${blow.by}_9${i}` }] : []
        const was = table(of(units, 'p1'), side([...units.filter(one => one.id.startsWith('p2')), ...striker]))
        const is = table(side(), side(striker), { gameId: 'g', ...(spell ? { lastSpell: { n: 1, ...spell } } : {}) })
        const at = i * SLOT + 0.1
        return [
          { at: i * SLOT, run: () => api.hear(was, was) },
          ...(blow ? [{ at, run: () => api.strikeSounds.impact({ attackerId: striker[0].id, startRect: rect(300, 200), endRect: rect(420, 520), damage: blow.damage, targets: [`card:${units[0].id}`], duration: 800 }) }] : []),
          { at: at + (blow ? 0.02 : 0), run: () => { if (spell) api.noteArea(spell); api.hear(was, is) } },
        ]
      })
      const { buffer } = await render({ seconds: scenes.length * SLOT, seed, steps })
      const [left, right] = [0, 1].map(c => buffer.getChannelData(c))
      return Object.fromEntries(scenes.map(([name], i) => {
        const from = i * SLOT * RATE, bytes = new Uint8Array(new Int16Array(SLOT * RATE * 2).buffer), view = new DataView(bytes.buffer)
        for (let k = 0; k < SLOT * RATE; k++) {
          view.setInt16(k * 4, Math.max(-1, Math.min(1, left[from + k])) * 32767, true)
          view.setInt16(k * 4 + 2, Math.max(-1, Math.min(1, right[from + k])) * 32767, true)
        }
        let text = ''
        for (let k = 0; k < bytes.length; k += 32768) text += String.fromCharCode(...bytes.subarray(k, k + 32768))
        return [name, btoa(text)]
      }))
    },

    /** A busy half minute, or half a minute of nothing: the time the engine takes to render it. */
    async cost(busy) {
      const SECONDS = 30
      const api = window.__sfx
      const steps = []
      for (let t = 0.1, i = 0; busy && t < SECONDS - 2; t += 0.35, i++) {
        steps.push({ at: t, run: () => api.sfx.play(['meleeHit', 'bowShot', 'voice.orc', 'spell.p2_067', 'death', 'heroHit', 'hit.fire', 'areaArrows'][i % 8], { material: 'armor', power: 2 }) })
      }
      const out = await render({ seconds: SECONDS, steps })
      return { msPerSecond: round(out.renderMs / SECONDS, 2), ...measure(out.buffer, 0, SECONDS), voices: atOnce(out.counted.sources), nodes: out.counted.nodes }
    },
  }
}

/* ══ Outside ═══════════════════════════════════════════════ */
const mixer = existsSync(join(src, 'utils/sfxMix.js'))
const { outputFiles } = await build({
  stdin: {
    contents: `
      import { sfx, installInterfaceSounds } from '${src}/utils/sfx.js'
      import { strikeSounds, soundChange } from '${src}/hooks/useMatchSounds.js'
      import { cardOf } from '${src}/vfx/traits.js'
      import { noteArea } from '${src}/choreography/causes.js'
      import { cueOf } from '${src}/choreography/cues/index.js'
      import { schoolOfSpell } from '${src}/utils/soundContext.js'
      ${mixer ? `import { duckLevel } from '${src}/utils/sfxMix.js'` : 'const duckLevel = null'}
      window.__sfx = {
        sfx, installInterfaceSounds, strikeSounds, hear: soundChange, duckLevel, cardOf,
        // As the board notes it (useMatchVoices): what falls to this spell falls when it lands
        noteArea: ({ cardId }) => noteArea(schoolOfSpell(cardId), cueOf('spell.area-everyone').impactMs || 0),
      }
    `,
    resolveDir: join(root, 'src'), loader: 'js',
  },
  bundle: true, write: false, format: 'iife', logLevel: 'error', nodePaths: [join(root, 'node_modules')],
  loader: { '.jpg': 'empty', '.png': 'empty', '.webp': 'empty', '.svg': 'empty' }, // (what comes along and nobody looks at)
  jsx: 'automatic', define: { 'import.meta.env': '{"BASE_URL":"/","DEV":false,"PROD":true}', 'import.meta.glob': 'window.__glob', 'process.env.NODE_ENV': '"production"' },
  banner: { js: 'window.__glob = () => ({});' }, // (the cards' pictures, which nobody looks at here)
})
const bundle = outputFiles[0].text

const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://x').pathname)
  const send = (type, body) => { response.writeHead(200, { 'content-type': type, 'cache-control': 'max-age=600' }); response.end(body) }
  if (path === '/') return send('text/html', `<!doctype html><meta charset="utf-8"><title>sound</title><script src="/bundle.js"></script><script>(${page})()</script>`)
  if (path === '/bundle.js') return send('text/javascript', bundle)
  if (path === '/music/battle.mp3') return send('audio/mpeg', readFileSync(join(root, 'src/SoundEffects/battle.mp3')))
  const file = /^\/sfx\/([\w-]+\.(ogg|mp3|json))$/.exec(path)
  if (file && existsSync(join(recordings, file[1]))) return send(file[2] === 'json' ? 'application/json' : `audio/${file[2] === 'ogg' ? 'ogg' : 'mpeg'}`, readFileSync(join(recordings, file[1])))
  response.writeHead(404); response.end()
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const url = `http://127.0.0.1:${server.address().port}/`

const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const userDir = mkdtempSync(join(tmpdir(), 'nl-sound-'))
const child = spawn(browserPath, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${userDir}`, '--no-first-run', '--no-default-browser-check',
  '--mute-audio', '--disable-extensions', '--disable-background-networking', '--disable-gpu',
  '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', 'about:blank',
], { stdio: 'ignore' })

let port = 0
function cleanup() {
  // Only what was started here: whoever listens on this browser's own debugging port, and the child
  if (process.platform === 'win32') {
    if (port) {
      const net = spawnSync('netstat', ['-ano'], { encoding: 'utf8' }).stdout || ''
      for (const line of net.split('\n')) {
        const m = line.match(new RegExp(`127\\.0\\.0\\.1:${port}\\s+\\S+\\s+LISTENING\\s+(\\d+)`))
        if (m) spawnSync('taskkill', ['/T', '/F', '/PID', m[1]], { stdio: 'ignore' })
      }
      port = 0
    }
    spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)], { stdio: 'ignore' })
  } else child.kill('SIGKILL')
  server.close()
}
process.on('exit', () => { cleanup(); try { rmSync(userDir, { recursive: true, force: true }) } catch { /* locked */ } })

async function connect() {
  const file = join(userDir, 'DevToolsActivePort')
  for (let i = 0; i < 80 && !existsSync(file); i++) await sleep(250)
  await sleep(200)
  port = Number(readFileSync(file, 'utf8').split('\n')[0])
  let list = []
  for (let i = 0; i < 80 && !list.some(t => t.type === 'page'); i++) { await sleep(250); try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json() } catch { /* not yet */ } }
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail })
  let id = 0
  const pending = new Map()
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data)
    if (msg.method === 'Runtime.exceptionThrown') console.error('page:', msg.params.exceptionDetails.exception?.description)
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') console.error('page:', msg.params.args.map(a => a.value || a.description).join(' '))
    if (msg.id && pending.has(msg.id)) { const { ok, fail } = pending.get(msg.id); pending.delete(msg.id); msg.error ? fail(new Error(msg.error.message)) : ok(msg.result) }
  }
  const send = (method, params = {}) => new Promise((ok, fail) => { const n = ++id; pending.set(n, { ok, fail }); ws.send(JSON.stringify({ id: n, method, params })) })
  return { send, ws }
}

/** 16-bit stereo samples at 48 kHz, as a file. */
function wav(samples) {
  const head = Buffer.alloc(44)
  head.write('RIFF', 0); head.writeUInt32LE(36 + samples.length, 4); head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(48000, 24)
  head.writeUInt32LE(192000, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(samples.length, 40)
  return Buffer.concat([head, samples])
}

const { send, ws } = await connect()
await send('Runtime.enable')
/** A fresh page (a fresh sfx.js) for each render, then the call. */
async function inPage(expression) {
  await send('Page.navigate', { url })
  for (let i = 0; i < 80; i++) {
    await sleep(100)
    const r = await send('Runtime.evaluate', { expression: '!!(window.suite && window.__sfx)', returnByValue: true })
    if (r.result.value) break
  }
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
  return r.result.value
}

const only = args.only
const result = { src }
if (!only || only === 'moments') Object.assign(result, await inPage('window.suite.moments()'))
if (!only || only === 'events') {
  result.events = {}
  for (let from = 0, total = 1; from < total; from += 40) {
    const chunk = await inPage(`window.suite.events(${from}, 40)`)
    total = chunk.total
    Object.assign(result.events, chunk.events)
  }
}
if (only === 'deaths') {
  if (!args.wav) throw new Error('--only deaths needs --wav <folder>')
  mkdirSync(args.wav, { recursive: true })
  for (const seed of [7, 8, 9]) {
    const heard = await inPage(`window.suite.deaths(${JSON.stringify(SCENES)}, ${seed})`)
    for (const [name, text] of Object.entries(heard)) writeFileSync(join(args.wav, `${name}-${seed - 6}.wav`), wav(Buffer.from(text, 'base64')))
  }
  console.log(`${SCENES.length} scenes, three times each, in ${args.wav}`)
}
if (!only || only === 'cost') {
  result.cost = {}
  for (const [name, busy] of [['busy', true], ['idle', false]]) {
    const runs = []
    for (let k = 0; k < 3; k++) runs.push(await inPage(`window.suite.cost(${busy})`))
    runs.sort((a, b) => a.msPerSecond - b.msPerSecond)
    result.cost[name] = runs[1]
  }
}
ws.close()
if (args.out) writeFileSync(args.out, JSON.stringify(result, null, 1) + '\n')

/* ── A short report ── */
const show = (v) => (v === null || v === undefined ? '—' : v)
if (result.moments) {
  console.log(`${result.takes} takes, ${result.decodedMB} MB decoded`)
  console.log('moment | LUFS | true peak | clipped | s | music | over music | mix peak | voices')
  for (const [name, m] of Object.entries(result.moments)) {
    console.log([name, m.lufs, m.truePeak, m.clipped, m.seconds, m.music, m.overMusic, m.mixTruePeak, m.voices].map(show).join(' | '))
  }
}
if (result.events) {
  const rows = Object.entries(result.events)
  const lufs = rows.map(([, v]) => v.lufs).filter(Number.isFinite).sort((a, b) => a - b)
  const top = rows.filter(([, v]) => Number.isFinite(v.truePeak)).sort((a, b) => b[1].truePeak - a[1].truePeak)[0]
  console.log(`events: ${rows.length}; LUFS ${lufs[0]} … median ${lufs[lufs.length >> 1]} … ${lufs.at(-1)}; highest true peak ${top[1].truePeak} dBFS (${top[0]}); silent: ${rows.filter(([, v]) => v.lufs === null).map(([k]) => k).join(', ') || 'none'}`)
}
if (result.cost) console.log('cost (busy)', result.cost.busy.msPerSecond, 'ms/s, peak', result.cost.busy.truePeak, 'clipped', result.cost.busy.clipped, 'voices', result.cost.busy.voices, '| idle', result.cost.idle.msPerSecond, 'ms/s')
process.exit(0)
