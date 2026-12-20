/*
 * What a hero does for each emote: the joints of body.js and the whole body, moment by moment. Looks
 * only: a dance stops the instant the hero has something to do in the match (stage.js), and nothing
 * here is read by the rules.
 *
 * Each one: ms (how long), look (its particles: a shape of the atlas in stage.js and two colours),
 * sigil (the mark that opens behind, see SCHOOLS), bursts ([ms, x, y] of the particles, in the figure's
 * height), and at(s, k, p, b): s seconds in, k 0 to 1; p the joints (left and right arm: [forward, out to
 * the side, elbow]; legs: how far each knee is raised; shift, dip, tilt, nod) and b the body (x, hop, yaw,
 * bend, twist, sx, sy, step: running, charge: the glow). The stage is seen from above: a bend over 0.45
 * turns the face out of sight.
 */
const { sin, cos, PI, abs, max, min } = Math
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
/** Rises over `a` seconds, holds, and is gone `z` seconds before the end. */
const held = (s, total, a = 0.3, z = 0.35) => ease(s / a) * ease((total - s) / z)
const between = (s, from, to) => ease((s - from) / (to - from))
const set = (arm, forward, out, elbow) => { arm[0] = forward; arm[1] = out; arm[2] = elbow }
const beats = (from, every, n, place) => Array.from({ length: n }, (_, i) => [from + i * every, ...place(i)])

export const DANCES = {
  /* ── Everyone's ── */
  emote_aceno: {
    ms: 2200, look: null, bursts: [],
    at(s, k, p, b) {
      const h = held(s, 2.2)
      set(p.right, 0.1 * h, (2.25 + 0.28 * sin(s * 11)) * h, 0.1)
      p.tilt += 0.16 * h; p.shift += 0.02 * h; b.twist = -0.12 * h
    },
  },
  emote_aplauso: {
    ms: 2100, look: null, bursts: [],
    at(s, k, p, b) {
      const h = held(s, 2.1), clap = abs(sin(max(0, s - 0.25) * PI / 0.5)) // together at 0.25, 0.75, 1.25, 1.75
      set(p.left, 1.2 * h, (-0.42 + 0.62 * clap) * h, 0.35 * h); set(p.right, 1.2 * h, (-0.42 + 0.62 * clap) * h, 0.35 * h)
      p.nod += 0.1 * (1 - clap) * h; b.hop = 0.015 * (1 - clap) * h
    },
  },
  emote_reverencia: {
    ms: 2600, look: null, bursts: [],
    at(s, k, p, b) {
      const h = held(s, 2.6, 0.7, 0.8)
      set(p.right, 0.95 * h, -0.35 * h, 1.3 * h); set(p.left, -0.5 * h, 0.75 * h, 0.1)
      b.bend = 0.42 * h; p.nod += 0.12 * h; p.dip += 0.1 * h; p.legs[0] = 0.12 * h
    },
  },

  /* ── The shop's ── */
  emote_marcha: {
    ms: 3800, look: { sprite: 'smoke', color: '#8a7a62', core: '#d8c9a6' },
    bursts: beats(380, 400, 8, i => [i % 2 ? 0.1 : -0.1, 0.02]),
    at(s, k, p, b) {
      const h = held(s, 3.8), q = (s * PI) / 0.4, left = max(0, sin(q)), right = max(0, -sin(q))
      p.legs[0] = 0.85 * left * h; p.legs[1] = 0.85 * right * h
      set(p.right, 0.95 * sin(q) * h, 0.12, 0.9 * h); set(p.left, -0.95 * sin(q) * h, 0.12, 0.9 * h)
      b.hop = 0.03 * abs(sin(q)) * h; b.bend = -0.06 * h; b.twist = 0.18 * sin(q) * h
      p.shift = 0.035 * -sin(q) * h; p.nod = 0.08 * cos(q * 2) * h; b.yaw = 0.5 * sin(s * 1.65) * h
    },
  },
  emote_gargalhada: {
    ms: 3200, look: { sprite: 'void', color: '#9a3aff', core: '#ffb0e0' },
    bursts: beats(700, 640, 4, i => [i % 2 ? 0.22 : -0.22, 0.75]),
    at(s, k, p, b) {
      const h = held(s, 3.2, 0.4, 0.5), shake = sin(s * 27), swell = 0.6 + 0.4 * sin(s * 4.4)
      set(p.left, 0.75 * h, -0.3 * h, 1.35 * h); set(p.right, 0.75 * h, -0.3 * h, 1.35 * h)
      b.bend = (-0.36 + 0.05 * shake) * h * swell; b.hop = 0.018 * abs(shake) * h
      p.nod = (-0.4 + 0.12 * shake) * h; p.tilt = 0.12 * sin(s * 4.4) * h; b.sy = 1 + 0.02 * shake * h; p.dip += 0.02 * h
    },
  },
  emote_provocacao: {
    ms: 3300, look: { sprite: 'shard', color: '#e2513d', core: '#ffd0a0' },
    bursts: [[1900, 0, 0.62], [2200, 0, 0.62], [2500, 0, 0.62], [2800, 0, 0.62]],
    at(s, k, p, b) {
      const call = held(s, 1.75, 0.3, 0.2), pound = s > 1.6 ? held(s - 1.6, 1.7, 0.2, 0.4) : 0
      const curl = 0.5 + 0.5 * sin(s * 11)
      const hit = sin((s * PI) / 0.3)
      for (const [arm, way] of [[p.left, 1], [p.right, -1]]) {
        arm[0] = 1.15 * call + (0.75 + 0.25 * max(0, way * hit)) * pound
        arm[1] = 0.35 * call + (-0.15 - 0.25 * max(0, way * hit)) * pound
        arm[2] = (0.15 + 1.4 * curl) * call + 1.5 * pound
      }
      b.bend = 0.14 * call - 0.2 * pound; p.nod = -0.12 * call - 0.15 * pound; p.dip += 0.04 * call
      p.shift = 0.04 * sin(s * 5.5) * call; b.hop = 0.02 * abs(hit) * pound; b.twist = 0.12 * hit * pound
    },
  },
  emote_moedas: {
    ms: 3000, look: { sprite: 'coin', color: '#d6a53c', core: '#fff2b0' },
    bursts: [[760, 0, 1.05], [880, -0.24, 1.15], [1000, 0.24, 1.15], [1200, 0, 1.25], [1500, -0.3, 0.95], [1700, 0.3, 0.95]],
    at(s, k, p, b) {
      const down = between(s, 0, 0.5) * (1 - between(s, 0.55, 0.75)), up = between(s, 0.55, 0.75) * between(3 - s, 0, 0.6)
      for (const arm of [p.left, p.right]) set(arm, 0.5 * down + 0.35 * up, 0.1 * down + (2.1 + 0.1 * sin(s * 7)) * up, 0.8 * down)
      p.dip += 0.12 * down; b.bend = 0.3 * down - 0.16 * up; p.nod = 0.2 * down - 0.35 * up
      b.hop = 0.16 * max(0, sin(min(1, max(0, (s - 0.6) / 0.5)) * PI)); b.yaw = 0.35 * sin(s * 2.6) * up
    },
  },
  emote_ossos: {
    ms: 4400, look: { sprite: 'shard', color: '#d8c9a6', core: '#ffffff' },
    bursts: beats(500, 550, 7, i => [i % 2 ? 0.28 : -0.28, 0.5]),
    at(s, k, p, b) {
      // Held poses that snap from one to the next: a puppet of bones
      const h = held(s, 4.4), beat = s / 0.275, n = Math.floor(beat), snap = ease(min(1, (beat - n) * 2.2))
      const pose = (i) => [[1, 1.5, 0.2, 1.4, 0.7, 0], [-1, 0.2, 1.5, 1.4, 0, 0.7], [1, 1.1, 1.1, 2, 0.35, 0], [-1, 1.1, 1.1, 2, 0, 0.35],
        [1, 2.2, 0.5, 0.3, 0, 0.8], [-1, 0.5, 2.2, 0.3, 0.8, 0]][((i % 6) + 6) % 6]
      const a = pose(n - 1), c = pose(n), v = a.map((x, i) => x + (c[i] - x) * snap)
      set(p.left, 0.3 * h, v[1] * h, v[3] * h); set(p.right, 0.3 * h, v[2] * h, v[3] * h)
      p.legs[0] = v[4] * h; p.legs[1] = v[5] * h
      p.shift = 0.06 * v[0] * h; p.tilt = -0.28 * v[0] * h; b.twist = 0.3 * v[0] * h; b.yaw = 0.3 * v[0] * h
      p.dip += 0.04 * (1 - snap) * h; b.hop = 0.03 * sin(snap * PI) * h
    },
  },
  emote_fogo: {
    ms: 4400, look: { sprite: 'flame', color: '#ff6a1a', core: '#ffe6a0' },
    bursts: beats(620, 360, 9, i => [i % 2 ? 0.24 : -0.24, 0.16]),
    at(s, k, p, b) {
      const h = held(s, 4.4, 0.45, 0.5), q = (max(0, s - 0.44) * PI) / 0.36, kick = sin(q)
      set(p.left, 0.95 * h, -0.35 * h, 1.4 * h); set(p.right, 0.95 * h, -0.35 * h, 1.4 * h) // arms crossed
      if (k > 0.72) { const open = between(k, 0.72, 0.8) * h; set(p.left, 0.95 * h * (1 - open), 1.9 * open, 1.4 * h * (1 - open)); set(p.right, 0.95 * h * (1 - open), 1.9 * open, 1.4 * h * (1 - open)) }
      p.dip = 0.13 * h; p.legs[0] = 0.95 * max(0, kick) * h; p.legs[1] = 0.95 * max(0, -kick) * h
      b.hop = 0.07 * abs(kick) * h; b.bend = -0.12 * h; b.twist = 0.2 * kick * h; p.shift = -0.04 * kick * h
      b.charge = 0.25 * h; p.tilt = 0.1 * kick * h
    },
  },
  emote_redemoinho: {
    ms: 3600, look: { sprite: 'smoke', color: '#9fc7c0', core: '#ffffff' },
    bursts: beats(500, 260, 10, i => [0.34 * cos(i * 2.1), 0.15 + i * 0.085]),
    at(s, k, p, b) {
      const h = held(s, 3.6, 0.45, 0.6)
      b.yaw = 6 * PI * ease(min(1, max(0, (s - 0.25) / 2.8)))
      const fast = max(0, sin(min(1, max(0, (s - 0.25) / 2.8)) * PI))
      set(p.left, 0.1, (0.6 + 1.0 * fast) * h, 0.1); set(p.right, 0.1, (0.6 + 1.0 * fast) * h, 0.1)
      b.hop = 0.16 * fast; b.sy = 1 + 0.06 * fast; b.sx = 1 - 0.04 * fast; p.legs[1] = 0.55 * fast
      p.dip += 0.08 * between(s, 0, 0.2) * (1 - between(s, 0.25, 0.45)); p.nod = -0.15 * fast
      b.bend = 0.1 * between(s, 3, 3.2) * h; b.twist = 0.5 * fast
    },
  },
  emote_gelo: {
    ms: 4400, look: { sprite: 'snow', color: '#6ac8ff', core: '#f0fbff' },
    bursts: beats(400, 500, 8, i => [i % 2 ? 0.2 : -0.2, 0.04]),
    at(s, k, p, b) {
      const h = held(s, 4.4, 0.5, 0.6), q = s * PI, side = sin(q), way = cos(q)
      b.x = 0.24 * side * h; b.yaw = 0.75 * way * h; b.twist = 0.15 * way * h
      p.tilt = -0.16 * way * h; p.shift = 0.04 * way * h; p.dip = (0.02 + 0.06 * abs(side)) * h
      p.legs[0] = 0.5 * max(0, way) * h; p.legs[1] = 0.5 * max(0, -way) * h // the foot that trails
      set(p.left, 0.35 * way * h, (0.9 - 0.45 * way) * h, 0.25); set(p.right, -0.35 * way * h, (0.9 + 0.45 * way) * h, 0.25)
      const spin = between(s, 3.0, 3.8); b.yaw += 2 * PI * spin; b.hop = 0.12 * sin(spin * PI)
    },
  },
  emote_ritual: {
    ms: 5200, sigil: 'shadow', look: { sprite: 'star', color: '#b48aff', core: '#ffffff' },
    bursts: beats(900, 420, 9, i => [0.42 * cos(i * 0.9 + 2), 0.55 + 0.42 * sin(i * 0.9 + 2)]),
    at(s, k, p, b) {
      const h = held(s, 5.2, 1.1, 1), sway = sin(s * 1.9)
      b.hop = (0.2 + 0.035 * sway) * h; p.legs[0] = 0.22 * h; p.legs[1] = 0.1 * h
      set(p.left, 0.25 * h, (1.55 + 0.35 * sin(s * 1.9 - 0.5)) * h, 0.35 * h); set(p.right, 0.25 * h, (1.55 - 0.35 * sin(s * 1.9 - 0.5)) * h, 0.35 * h)
      b.bend = -0.2 * h; p.nod = -0.32 * h; p.tilt = 0.12 * sway * h; b.twist = 0.16 * sway * h; p.shift = 0.03 * sway * h
      b.charge = (0.45 + 0.25 * sin(s * 3.8)) * h; b.yaw = 0.3 * sin(s * 0.95) * h
    },
  },
  emote_campeao: {
    ms: 5000, sigil: 'holy', look: { sprite: 'ray', color: '#ffd25a', core: '#fffbe8' },
    bursts: [[2250, 0, 0.04], [2250, -0.3, 0.06], [2250, 0.3, 0.06], [3300, 0, 1.1], [3500, -0.3, 0.95], [3700, 0.3, 0.95], [3950, 0, 1.2]],
    at(s, k, p, b) {
      const run = between(s, 0.05, 0.25) * (1 - between(s, 1.25, 1.4)), fly = between(s, 1.45, 1.65) * (1 - between(s, 2.15, 2.25))
      const low = between(s, 2.15, 2.25) * (1 - between(s, 3.0, 3.3)), up = between(s, 3.0, 3.3) * between(5 - s, 0, 0.7)
      b.step = run; b.x = -0.26 * sin(min(1, s / 1.4) * 2 * PI) * run
      b.yaw = 0.9 * cos(min(1, s / 1.4) * 2 * PI) * -run + 2 * PI * between(s, 1.45, 2.2) * (s < 3 ? 1 : 0)
      const c = between(s, 1.25, 1.4) * (1 - between(s, 1.45, 1.55))
      b.hop = 0.5 * max(0, sin(min(1, max(0, (s - 1.45) / 0.8)) * PI)) + 0.05 * abs(sin(s * 6)) * up
      p.dip += 0.1 * c + 0.15 * low; b.bend = 0.25 * c + 0.3 * low - 0.12 * up - 0.1 * fly
      if (run < 0.5) {
        set(p.right, 1.2 * fly + 0.55 * low + 0.1 * up, 1.3 * fly + 2.6 * up, 0.1)
        set(p.left, -0.4 * fly - 0.6 * low + 0.35 * up, 0.9 * fly + 0.7 * low + 0.3 * up, 0.2 + 0.9 * up)
        p.legs[0] = 0.5 * fly + 0.45 * low; p.legs[1] = 0.2 * fly
      }
      p.nod = 0.1 * low - 0.25 * up; b.charge = 0.75 * up; b.sy = 1 - 0.08 * c + 0.07 * fly - 0.1 * low * (1 - between(s, 2.25, 2.5))
    },
  },
}

export const danceOf = (id) => DANCES[id] || null
