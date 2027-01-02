/*
 * The great shield of Sir Godofredo: half as tall as he is, and made of the same as what he fights with. Its
 * looks go with the giant weapons (weapons.js) and with his skins (dress.js). Made flat, its face to +z and
 * its middle at the origin, bent round the arm and then hung from it.
 */
import { ball, box, loft, move, prism, tube, turn, warp } from './loft.js'
import { MAT } from './palette.js'
import { flame } from './regalia.js'

const TAU = Math.PI * 2
const { cos, sin, PI } = Math
const alive = (ramp, line = 0) => ({ ramp, mat: MAT.pulse, line })
const GOLD = { ramp: 'gold', mat: MAT.gold }, SILVER = { ramp: 'silver', mat: MAT.metal }, IRON = { ramp: 'iron', mat: MAT.metal }
const spike = (r, h, seg = 5) => loft([{ y: 0, a: r, b: r, bk: r }, { y: h, a: 0, b: 0, bk: 0 }], { seg })
const hoop = (r, t, seg = 20) => tube(Array.from({ length: seg }, (_, i) => [cos((i / seg) * TAU) * r, sin((i / seg) * TAU) * r, 0]), t, { seg: 5, closed: true })
const times = (shape, k, dy = 0) => shape.map(([x, y]) => [x * k, y * k + dy])
const crack = (add, points, r, z, ramp = 'fire') => add(tube(points.map(([x, y]) => [x, y, z]), points.map((_, i) => r * (1 - 0.65 * (i / (points.length - 1)))), { seg: 4 }), alive(ramp))

/* A heater: straight at the top, round at the sides, one point below */
const HEATER = [[0, -0.35], [0.1, -0.265], [0.19, -0.135], [0.236, 0.02], [0.245, 0.235], [0.13, 0.262], [0, 0.25], [-0.13, 0.262], [-0.245, 0.235], [-0.236, 0.02], [-0.19, -0.135], [-0.1, -0.265]]
/* The same, broken by the fire */
const BROKEN = [[0.01, -0.34], [0.1, -0.265], [0.17, -0.16], [0.205, -0.12], [0.236, 0.02], [0.218, 0.08], [0.25, 0.14], [0.24, 0.25], [0.16, 0.225], [0.09, 0.27], [0.02, 0.215], [-0.07, 0.262], [-0.15, 0.25], [-0.245, 0.235], [-0.222, 0.1], [-0.24, 0.02], [-0.19, -0.135], [-0.12, -0.215], [-0.1, -0.275]]
const BLOCK = [[-0.13, -0.32], [0.13, -0.32], [0.235, -0.215], [0.235, 0.17], [0.15, 0.265], [-0.15, 0.265], [-0.235, 0.17], [-0.235, -0.215]]

/** The body of it: a plate, the field over it and the rim round both. */
function plate(add, shape, back, face, rim, thick = 0.018) {
  add(prism(shape, 0.036), back)
  add(prism(times(shape, 0.86, -0.004), 0.052), { line: 0, ...face })
  if (rim) add(tube(shape.map(([x, y]) => [x, y, 0.014]), thick, { seg: 6, closed: true }), rim)
}
const rivets = (add, shape, o, k = 0.93) => { for (const [x, y] of times(shape, k)) add(move(ball(0.013, 0.013, 0.012, { seg: 6, rows: 4 }), x, y, 0.028), { line: 0.4, ...o }) }

const LOOKS = {
  /* His own: the red field and the cross */
  plain(add) {
    plate(add, HEATER, { ramp: 'blood', mat: MAT.wood }, { ramp: 'blood', mat: MAT.cloth }, SILVER)
    rivets(add, HEATER, GOLD)
    add(move(box(0.062, 0.44, 0.02), 0, -0.028, 0.03), { ...GOLD, line: 0.7 })
    add(move(box(0.33, 0.062, 0.02), 0, 0.075, 0.032), { ...GOLD, line: 0.7 })
    add(move(ball(0.052, 0.052, 0.036, { seg: 12, rows: 6 }), 0, 0.075, 0.034), SILVER)
    for (const [x, y] of [[0, 0.185], [0, -0.23], [0.15, 0.075], [-0.15, 0.075]]) add(move(ball(0.03, 0.03, 0.016, { seg: 8, rows: 5 }), x, y, 0.036), { ...GOLD, line: 0.5 })
  },
  /* Lavaheart: a slab of the same stone, and the same heart in it */
  lava(add) {
    plate(add, BROKEN, { ramp: 'soot', mat: MAT.stone }, { ramp: 'night', mat: MAT.stone }, { ramp: 'soot', mat: MAT.stone }, 0.022)
    for (const path of [[[0.03, 0.05], [0.09, 0.1], [0.08, 0.17], [0.16, 0.23]], [[-0.03, 0.05], [-0.1, 0.07], [-0.13, 0.15], [-0.22, 0.19]], [[0.04, -0.01], [0.11, -0.03], [0.15, -0.09], [0.21, -0.07]], [[-0.03, -0.02], [-0.09, -0.07], [-0.1, -0.15], [-0.17, -0.17]], [[0, -0.05], [0.025, -0.13], [-0.015, -0.21], [0.01, -0.32]], [[0, 0.07], [-0.02, 0.13], [0.015, 0.18], [0, 0.22]], [[0.11, -0.03], [0.1, -0.12], [0.06, -0.2]], [[-0.1, 0.07], [-0.17, 0.05], [-0.22, 0.02]]]) crack(add, path, 0.017, 0.028)
    add(move(ball(0.07, 0.075, 0.045, { seg: 12, rows: 7 }), 0, 0.02, 0.026), alive('fire', 0.6))
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.4; add(tube([[cos(a) * 0.105, 0.02 + sin(a) * 0.11, 0.026], [cos(a + 0.35) * 0.08, 0.02 + sin(a + 0.35) * 0.085, 0.05], [cos(a + 0.7) * 0.03, 0.02 + sin(a + 0.7) * 0.03, 0.075]], [0.022, 0.017, 0.003], { seg: 5 }), { ramp: 'soot', mat: MAT.stone }) }
    for (const s of [-1, 1]) add(tube([[s * 0.2, 0.22, 0], [s * 0.27, 0.27, 0.02], [s * 0.27, 0.37, 0.03]], [0.036, 0.028, 0.002], { seg: 6 }), { ramp: 'soot', mat: MAT.stone })
  },
  /* Blackstone Judgement: a block of the dungeon, banded, with the fire shut in */
  judgement(add) {
    plate(add, BLOCK, { ramp: 'stone', mat: MAT.stone }, { ramp: 'soot', mat: MAT.stone }, { ramp: 'soot', mat: MAT.metal }, 0.024)
    for (const y of [-0.2, 0.165]) add(move(box(0.45, 0.05, 0.024), 0, y, 0.03), IRON)
    for (const y of [-0.2, 0.165]) for (const x of [-0.17, -0.06, 0.06, 0.17]) add(move(turn(spike(0.018, 0.045), 'x', PI / 2), x, y, 0.036), { ...GOLD, line: 0.5 })
    add(move(ball(0.082, 0.082, 0.046, { seg: 14, rows: 8 }), 0, -0.015, 0.024), alive('fire', 0.5))
    add(move(hoop(0.1, 0.021), 0, -0.015, 0.034), IRON)
    for (const a of [PI / 4, (3 * PI) / 4]) add(move(turn(box(0.024, 0.2, 0.02), 'z', a), 0, -0.015, 0.068), { ...IRON, line: 0.5 })
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5; crack(add, [[cos(a) * 0.115, -0.015 + sin(a) * 0.115], [cos(a + 0.2) * 0.15, -0.015 + sin(a + 0.2) * 0.14], [cos(a) * 0.2, -0.015 + sin(a) * 0.17]], 0.012, 0.028) }
    for (const [x, y, a] of [[-0.2, 0.235, PI / 4], [0.2, 0.235, -PI / 4], [-0.2, -0.285, (3 * PI) / 4], [0.2, -0.285, (-3 * PI) / 4]]) add(move(turn(spike(0.032, 0.095, 6), 'z', a), x, y, 0.006), IRON)
  },
  /* The Everlasting Dawn: the sun comes up on it, between two wings */
  dawn(add) {
    plate(add, HEATER, GOLD, { ramp: 'white', mat: MAT.metal }, GOLD, 0.02)
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, long = i % 2 ? 0.135 : 0.19; add(move(turn(prism([[-0.014, 0.07], [0.014, 0.07], [0, long]], 0.014), 'z', a), 0, 0.01, 0.03), i % 2 ? GOLD : alive('sun', 0.4)) }
    add(move(ball(0.07, 0.07, 0.046, { seg: 14, rows: 8 }), 0, 0.01, 0.028), alive('sun', 0.6))
    add(move(hoop(0.078, 0.011), 0, 0.01, 0.036), GOLD)
    for (const s of [-1, 1]) for (const [i, [long, a]] of [[0.24, 1.02], [0.22, 0.72], [0.18, 0.4], [0.13, 0.05]].entries()) {
      add(move(turn(prism([[0, -0.02], [long * 0.65, -0.026], [long, 0.004], [long * 0.6, 0.022], [0, 0.02]].map(([x, y]) => [s * x, y]), 0.02 - i * 0.002), 'z', s * a), s * 0.17, 0.2 - i * 0.045, 0.016), i % 2 ? { ...SILVER, line: 0.7 } : GOLD)
    }
    add(move(prism([[-0.02, -0.33], [0.02, -0.33], [0, -0.42]], 0.03), 0, 0, 0), GOLD)
  },
  /* The lid of the pan: round, blackened, with the handle he lifts to see how the siege is going */
  lid(add) {
    const round = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * TAU; return [cos(a) * 0.27, -0.02 + sin(a) * 0.3] })
    plate(add, round, { ramp: 'soot', mat: MAT.metal }, { ramp: 'iron', mat: MAT.metal }, { ramp: 'brass', mat: MAT.gold }, 0.02)
    for (const k of [0.66, 0.42]) add(tube(times(round, k).map(([x, y]) => [x, y, 0.03]), 0.008, { seg: 5, closed: true }), { ramp: 'soot', mat: MAT.metal, line: 0 })
    rivets(add, round, { ramp: 'brass', mat: MAT.gold }, 0.88)
    add(tube([[-0.085, -0.02, 0.03], [-0.075, -0.02, 0.085], [0, -0.02, 0.105], [0.075, -0.02, 0.085], [0.085, -0.02, 0.03]], [0.022, 0.018, 0.02, 0.018, 0.022], { seg: 7 }), { ramp: 'leather', mat: MAT.wood })
    // What is cooking under it gets out by the vents, and by where somebody hit it
    for (const [x, y] of [[-0.11, 0.14], [0, 0.18], [0.11, 0.14]]) add(move(ball(0.017, 0.026, 0.012, { seg: 7, rows: 4 }), x, y, 0.032), alive('fire', 0.4))
    for (const path of [[[0.1, -0.1], [0.14, -0.15], [0.12, -0.19], [0.17, -0.23]], [[-0.12, -0.12], [-0.17, -0.13], [-0.18, -0.19]]]) crack(add, path, 0.011, 0.03)
    for (const [x, y, r] of [[0.16, 0.04, 0.045], [-0.15, 0.03, 0.05], [0.02, -0.2, 0.042]]) add(move(ball(r, r * 0.8, 0.01, { seg: 8, rows: 3 }), x, y, 0.027), { ramp: 'night', mat: MAT.metal, line: 0.4 })
  },
  /* Winter: a pane of ice, with a flake that never melts */
  winter(add) {
    plate(add, HEATER, { ramp: 'blue', mat: MAT.metal }, { ramp: 'ice', mat: MAT.metal }, SILVER)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU, arm = (g) => move(turn(g, 'z', a), 0, 0.0, 0.032)
      add(arm(move(box(0.02, 0.17, 0.016), 0, 0.085, 0)), alive('frost', 0.4))
      for (const s of [-1, 1]) add(arm(move(turn(box(0.013, 0.068, 0.014), 'z', s * 0.85), -s * 0.026, 0.125, 0)), alive('frost', 0.3))
    }
    add(move(ball(0.034, 0.034, 0.026, { seg: 6, rows: 5 }), 0, 0, 0.036), { ramp: 'silver', mat: MAT.glow, line: 0.5 })
    // The cold has grown out of its edge
    for (const [x, y, a, long, r] of [[-0.23, 0.2, 0.75, 0.15, 0.03], [-0.15, 0.25, 0.25, 0.18, 0.034], [-0.05, 0.245, 0.05, 0.11, 0.026], [0.06, 0.245, -0.12, 0.14, 0.028], [0.16, 0.25, -0.3, 0.19, 0.034], [0.235, 0.2, -0.8, 0.14, 0.03], [0.235, 0.05, -1.5, 0.09, 0.024], [-0.235, 0.04, 1.5, 0.1, 0.024], [0.13, -0.23, -2.4, 0.1, 0.024], [-0.13, -0.23, 2.4, 0.11, 0.024], [0, -0.33, PI, 0.11, 0.028]]) add(move(turn(loft([{ y: -0.02, a: r * 0.6, b: r * 0.6, bk: r * 0.6 }, { y: long * 0.3, a: r, b: r, bk: r }, { y: long, a: 0, b: 0, bk: 0 }], { seg: 5 }), 'z', a), x, y, 0.004), r > 0.028 ? alive('frost', 0.5) : { ramp: 'ice', mat: MAT.glow, line: 0.5 })
  },
  /* The glacier's: slabs of it, frozen one over another, and something in the middle that was there before */
  glacier(add) {
    const slab = (x, y, a, w, h, z, ramp) => add(move(turn(prism([[0, -h], [w, -h * 0.55], [w * 0.9, h * 0.5], [w * 0.15, h], [-w * 0.85, h * 0.62], [-w, -h * 0.4]], 0.04), 'z', a), x, y, z), { ramp, mat: MAT.metal, line: 0.8 })
    slab(0, -0.06, 0, 0.2, 0.3, 0, 'blue')
    for (const s of [-1, 1]) { slab(s * 0.13, 0.05, s * -0.2, 0.12, 0.25, 0.014, 'ice'); slab(s * 0.1, -0.17, s * 0.3, 0.09, 0.15, 0.022, 'blue') }
    slab(0, 0.04, 0.04, 0.11, 0.24, 0.032, 'ice')
    add(move(ball(0.055, 0.075, 0.03, { seg: 6, rows: 5 }), 0, 0.02, 0.046), alive('frost', 0.6))
    for (const path of [[[0, 0.1], [0.03, 0.16], [0, 0.2], [0.02, 0.27]], [[0.06, 0], [0.12, -0.03], [0.14, -0.1], [0.19, -0.12]], [[-0.06, 0], [-0.11, 0.04], [-0.17, 0.02]], [[0, -0.07], [-0.03, -0.14], [0.01, -0.21], [-0.01, -0.3]]]) crack(add, path, 0.01, 0.052, 'frost')
    for (const [x, y, a, long, r] of [[-0.2, 0.25, 0.4, 0.2, 0.036], [-0.07, 0.27, 0.1, 0.15, 0.032], [0.07, 0.27, -0.14, 0.2, 0.036], [0.2, 0.25, -0.5, 0.15, 0.032], [-0.24, 0.02, 1.4, 0.12, 0.028], [0.24, 0.02, -1.4, 0.12, 0.028], [0.1, -0.3, -2.7, 0.14, 0.028], [-0.1, -0.3, 2.7, 0.14, 0.028]]) add(move(turn(spike(r, long, 5), 'z', a), x, y, 0.008), { ramp: 'frost', mat: MAT.metal, line: 0.6 })
  },
  /* The falling star's: the half that had already landed, chained so that it does not go on */
  comet(add) {
    const rock = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU, r = 0.25 + 0.022 * sin(i * 4.1); return [cos(a) * r, -0.02 + sin(a) * r * 1.12] })
    plate(add, rock, { ramp: 'soot', mat: MAT.stone }, { ramp: 'night', mat: MAT.stone }, { ramp: 'iron', mat: MAT.metal }, 0.02)
    add(move(ball(0.17, 0.18, 0.05, { seg: 9, rows: 4 }), 0, -0.02, 0.02), { ramp: 'soot', mat: MAT.stone })
    add(move(ball(0.065, 0.065, 0.04, { seg: 8, rows: 4 }), 0, -0.02, 0.05), alive('fire', 0.6))
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.3; crack(add, [[cos(a) * 0.06, -0.02 + sin(a) * 0.06], [cos(a + 0.25) * 0.12, -0.02 + sin(a + 0.25) * 0.12], [cos(a + 0.05) * 0.17, -0.02 + sin(a + 0.05) * 0.18], [cos(a + 0.2) * 0.23, -0.02 + sin(a + 0.2) * 0.24]], 0.015, 0.058) }
    // The chain goes round it twice
    for (const way of [-1, 1]) for (let i = 0; i < 4; i++) { const k = (i - 1.5) / 1.7; add(move(turn(hoop(0.036, 0.012, 5), 'z', way * 0.7), k * 0.235, -0.02 + way * k * 0.2, 0.072 - 0.035 * k * k), i % 2 ? IRON : { ramp: 'silver', mat: MAT.metal }) }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.2; add(move(turn(spike(0.034, 0.1, 4), 'z', a - PI / 2), cos(a) * 0.25, -0.02 + sin(a) * 0.275, 0.006), IRON) }
    for (const [x, tall, r] of [[-0.12, 0.13, 0.032], [0, 0.18, 0.038], [0.12, 0.14, 0.034]]) add(move(spike(r, tall, 4), x, 0.235, 0), alive('fire', 0.4))
  },
  /* The ashes: what is left of his own after the fire, which has not gone out */
  cinder(add) {
    plate(add, BROKEN, { ramp: 'soot', mat: MAT.metal }, { ramp: 'night', mat: MAT.wood }, { ramp: 'iron', mat: MAT.metal }, 0.016)
    // The cross he had is an iron red hot
    add(move(box(0.058, 0.42, 0.02), 0, -0.03, 0.03), alive('fire', 0.6))
    add(move(box(0.32, 0.058, 0.02), 0, 0.07, 0.03), alive('fire', 0.6))
    for (const path of [[[0.06, 0.02], [0.12, -0.03], [0.13, -0.1], [0.18, -0.13]], [[-0.06, 0.02], [-0.11, -0.04], [-0.1, -0.12], [-0.15, -0.17]], [[0.06, 0.13], [0.12, 0.16], [0.13, 0.22]], [[-0.06, 0.13], [-0.13, 0.15], [-0.15, 0.23]]]) crack(add, path, 0.01, 0.028)
    for (const [x, y, tall, r] of [[-0.2, 0.225, 0.13, 0.03], [-0.11, 0.24, 0.17, 0.036], [-0.02, 0.215, 0.13, 0.032], [0.08, 0.245, 0.19, 0.038], [0.17, 0.22, 0.14, 0.032], [0.235, 0.225, 0.1, 0.026]]) add(move(flame(tall, r, x * 0.12), x, y, 0.004), alive('fire', 0.4))
  },
  /* The solar paladin */
  solar(add) {
    plate(add, HEATER, GOLD, { ramp: 'white', mat: MAT.cloth }, GOLD, 0.02)
    rivets(add, HEATER, SILVER)
    for (let i = 0; i < 12; i++) add(move(turn(prism([[-0.024, 0.075], [0.024, 0.075], [0, i % 2 ? 0.125 : 0.175]], 0.016), 'z', (i / 12) * TAU), 0, 0.01, 0.028), i % 2 ? alive('sun', 0.4) : { ...GOLD, line: 0.6 })
    add(move(ball(0.082, 0.082, 0.04, { seg: 14, rows: 8 }), 0, 0.01, 0.026), alive('sun', 0.6))
    for (const s of [-1, 1]) add(move(ball(0.026, 0.026, 0.016, { seg: 8, rows: 5 }), s * 0.185, 0.19, 0.03), { ramp: 'sapphire', mat: MAT.glow, line: 0.6 })
  },
}
export const SHIELD_LOOKS = Object.keys(LOOKS)

const BENT = 0.9, YAW = 0.3
/** hang: adds a piece made where the hand is (gear.js, holder); hand: where that is. */
export function bulwark(hang, hand, side, look) {
  const put = (g) => move(turn(warp(g, (x, y, z) => [x, y, z - x * x * BENT]), 'y', side * YAW), hand[0] + side * 0.045, hand[1] + 0.02, hand[2] + 0.075)
  LOOKS[look]((g, o) => hang(put(g), o))
}
