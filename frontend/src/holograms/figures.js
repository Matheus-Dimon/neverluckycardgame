import * as THREE from 'three'
import { CARD_OPTIONS, TOKENS } from '../utils/cards.js'

/*
 * The bodies of the holograms. Each unit is built from a handful of shared shapes (box, sphere,
 * cylinder, cone, octahedron), scaled and coloured: nothing is downloaded and a body is a few
 * dozen triangles. Units are about 1 tall, feet at y = 0, facing +z (towards the player).
 *
 * The rig a builder returns is what the stage animates:
 *   body (bobs), head, armR / armL (pivots at the shoulder, -x raises them forward), legs (pivots at
 *   the hip), wings, tail, tip (where a spell or a breath leaves), style ('melee' | 'bow' | 'cast').
 */

/* ── The card behind a unit ─────────────────────────────────── */
const BY_ID = new Map()
for (const card of [...CARD_OPTIONS.P1, ...(CARD_OPTIONS.P2 || []), TOKENS.P1, TOKENS.P2]) BY_ID.set(card.id, card)
export const cardById = (id) => (id ? BY_ID.get(String(id).slice(0, 6)) || BY_ID.get(String(id)) || null : null)

/* ── Colours from the card's own pixel art (already in the browser's cache) ── */
const palettes = new Map() // url → { main, second, accent } (THREE.Color), filled when the picture is read
const DEFAULT = () => ({ main: new THREE.Color('#8aa0b8'), second: new THREE.Color('#4a5868'), accent: new THREE.Color('#e0e8f0') })

/**
 * The colours of a card, as THREE.Colors that are filled in place once its picture is read
 * (the figure is coloured at once with the defaults, then takes the picture's colours).
 */
export function paletteOf(url) {
  if (!url) return DEFAULT()
  let palette = palettes.get(url)
  if (palette) return palette
  palette = DEFAULT()
  palettes.set(url, palette)
  const img = new Image()
  img.decoding = 'async'
  img.onload = () => {
    try {
      const size = 16
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(img, 0, 0, size, size)
      const data = ctx.getImageData(0, 0, size, size).data
      const pixels = []
      for (let i = 0; i < data.length; i += 4) {
        const x = (i / 4) % size, y = Math.floor(i / 4 / size)
        if (data[i + 3] < 128) continue
        // The middle of the picture is the unit; the edges are mostly the background
        const centre = 1 - Math.hypot(x - size / 2, y - size / 2) / (size * 0.72)
        const c = new THREE.Color(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255)
        const hsl = c.getHSL({})
        if (hsl.l < 0.08) continue
        pixels.push({ c, score: (hsl.s * 0.7 + hsl.l * 0.3) * (0.4 + centre), l: hsl.l })
      }
      if (pixels.length < 4) return
      pixels.sort((a, b) => b.score - a.score)
      const avg = (list) => list.reduce((acc, p) => acc.add(p.c), new THREE.Color(0, 0, 0)).multiplyScalar(1 / list.length)
      const third = Math.max(1, Math.floor(pixels.length / 3))
      palette.main.copy(avg(pixels.slice(0, third)))
      palette.second.copy(avg(pixels.slice(third, third * 2)))
      palette.accent.copy(avg([...pixels].sort((a, b) => b.l - a.l).slice(0, Math.max(1, Math.floor(pixels.length / 8)))))
    } catch { /* a picture from elsewhere that cannot be read: the defaults stay */ }
  }
  img.src = url
  return palette
}

/* ── Shared shapes ─────────────────────────────────────────── */
let shapes = null
export function sharedShapes() {
  if (shapes) return shapes
  shapes = {
    box: new THREE.BoxGeometry(1, 1, 1),
    sphere: new THREE.SphereGeometry(0.5, 10, 7),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 7),
    cone: new THREE.ConeGeometry(0.5, 1, 7),
    octa: new THREE.OctahedronGeometry(0.5, 0),
    bow: new THREE.TorusGeometry(0.5, 0.06, 4, 10, Math.PI),
    torus: new THREE.TorusGeometry(0.5, 0.08, 5, 16),
  }
  return shapes
}
export function disposeShapes() {
  if (!shapes) return
  Object.values(shapes).forEach(g => g.dispose())
  shapes = null
}

/* ── What a card becomes ───────────────────────────────────── */
const CASTER_VOICES = new Set(['magic', 'thunder', 'fire', 'choir'])
const SHOT = { // the colour of what each ranged style throws
  arrow: '#e8f4ff', fire: '#ff8a2a', thunder: '#a8d8ff', magic: '#c08aff', heal: '#7affa0',
  web: '#f0f0f0', goo: '#8aff6a', breath: '#ff6a2a', feather: '#ffe08a', bone: '#f0ead8', curse: '#9a6aff',
}

/** The shape of a unit, how it fights and what it throws, from its card. */
export function plan(card) {
  const voice = card?.voice || 'man'
  const type = card?.type?.name
  const isWarrior = type === 'Guerreiro'
  const isCleric = type === 'Clérigo'
  const effects = (card?.effects || []).map(e => e?.effect || e?.type)
  const taunt = effects.includes('TAUNT') || (card?.effects || []).some(e => e?.type === 'TAUNT')
  let shape = 'humanoid'
  if (voice === 'bones') shape = 'skeleton'
  else if (voice === 'undead') shape = 'zombie'
  else if (voice === 'beast') shape = 'beast'
  else if (voice === 'horse') shape = 'rider'
  else if (voice === 'bug') shape = 'spider'
  else if (voice === 'dragon') shape = 'dragon'
  else if (voice === 'bird') shape = 'bird'
  else if (voice === 'slime') shape = 'slime'
  else if (voice === 'rock') shape = 'golem'

  let style = isWarrior ? 'melee' : 'cast'
  let shot = isCleric ? 'heal' : 'magic'
  if (!isWarrior && !isCleric) {
    if (CASTER_VOICES.has(voice)) shot = voice === 'choir' ? 'magic' : voice
    else if (shape === 'dragon') shot = 'breath'
    else if (shape === 'bird') shot = 'feather'
    else if (shape === 'spider') shot = 'web'
    else if (shape === 'slime') shot = 'goo'
    else if (shape === 'skeleton') { style = 'bow'; shot = 'bone' }
    else if (shape === 'zombie') shot = 'curse'
    else if (shape === 'humanoid') { style = 'bow'; shot = 'arrow' }
  }
  // Clerics fight with the light of their staff (their own blow, when the rules make them hit)
  const weapon = style === 'melee' ? 'sword' : style === 'bow' ? 'bow' : isCleric || CASTER_VOICES.has(voice) || shape === 'zombie' ? 'staff' : null
  return { shape, voice, style, shot, shotColor: SHOT[shot] || SHOT.magic, weapon, shield: isWarrior && taunt, cleric: isCleric }
}

/* ── Builders ──────────────────────────────────────────────── */
/**
 * part(material, shape, size [x,y,z], position [x,y,z], parent, rotation?) — a mesh of a shared
 * shape. The stage gives `mats`: { main, second, accent, metal, glow } (materials of this figure).
 */
function kit(mats) {
  const s = sharedShapes()
  const part = (mat, shape, size, pos, parent, rot) => {
    const mesh = new THREE.Mesh(s[shape], mats[mat])
    mesh.scale.set(size[0], size[1], size[2])
    mesh.position.set(pos[0], pos[1], pos[2])
    if (rot) mesh.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0)
    mesh.matrixAutoUpdate = true
    parent.add(mesh)
    return mesh
  }
  const pivot = (parent, x, y, z) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  return { part, pivot }
}

const HUMAN_LOOK = {
  kid: { h: 0.78, bulk: 0.9 }, goblin: { h: 0.74, bulk: 0.95, ears: true },
  orc: { h: 1.08, bulk: 1.4, tusks: true }, troll: { h: 1.12, bulk: 1.5, tusks: true },
  iron: { h: 1.0, bulk: 1.25, helmet: true }, old: { h: 0.94, bulk: 1.0, beard: true, hunch: 0.12 },
  horn: { h: 1.0, bulk: 1.1, helmet: true, horns: true }, woman: { h: 0.96, bulk: 0.92, hair: true },
  magic: { h: 1.0, bulk: 1.0, robe: true, hood: true }, choir: { h: 1.0, bulk: 1.0, robe: true, hood: true },
  thunder: { h: 1.0, bulk: 1.0, robe: true, hat: true }, fire: { h: 1.0, bulk: 1.05, robe: true, hat: true },
  man: { h: 1.0, bulk: 1.0 },
}

function humanoid(k, root, p, extra = {}) {
  const look = { ...(HUMAN_LOOK[p.voice] || HUMAN_LOOK.man), ...extra }
  if (p.cleric) look.robe = true
  const thin = look.bones ? 0.45 : 1
  const b = look.bulk
  const body = k.pivot(root, 0, 0, 0)
  const scale = look.h
  body.scale.setScalar(scale)
  const hipY = 0.46
  const legs = []
  for (const side of [-1, 1]) {
    const leg = k.pivot(body, side * 0.09 * b, hipY, 0)
    k.part('second', look.bones ? 'cyl' : 'box', [0.11 * b * thin, 0.44, 0.12 * thin], [0, -0.22, 0], leg)
    k.part('second', 'box', [0.12 * b, 0.05, 0.17], [0, -0.43, 0.03], leg)
    legs.push(leg)
  }
  const torso = k.pivot(body, 0, hipY, 0)
  if (look.hunch) torso.rotation.x = look.hunch
  if (look.bones) {
    for (let i = 0; i < 3; i++) k.part('accent', 'box', [0.28 - i * 0.03, 0.035, 0.16], [0, 0.12 + i * 0.07, 0], torso)
    k.part('accent', 'cyl', [0.04, 0.34, 0.04], [0, 0.17, -0.04], torso)
  } else {
    k.part('main', 'box', [0.34 * b, 0.34, 0.2 * Math.min(b, 1.2)], [0, 0.17, 0], torso)
    k.part('second', 'box', [0.36 * b, 0.05, 0.22 * Math.min(b, 1.2)], [0, 0.02, 0], torso) // belt
  }
  if (look.robe) k.part('main', 'cone', [0.42 * b, 0.5, 0.34], [0, -0.2, 0], torso)
  const head = k.pivot(torso, 0, 0.42, 0)
  k.part(look.bones ? 'accent' : 'accent', 'sphere', [0.22, 0.22, 0.21], [0, 0, 0], head)
  if (look.bones) k.part('second', 'box', [0.12, 0.04, 0.08], [0, -0.1, 0.04], head) // jaw
  if (look.helmet) k.part('metal', 'cyl', [0.25, 0.12, 0.25], [0, 0.07, 0], head)
  if (look.horns) for (const s of [-1, 1]) k.part('accent', 'cone', [0.05, 0.16, 0.05], [s * 0.14, 0.16, 0], head, [0, 0, -s * 0.6])
  if (look.hood) k.part('main', 'cone', [0.28, 0.26, 0.28], [0, 0.1, -0.01], head)
  if (look.hat) k.part('main', 'cone', [0.3, 0.34, 0.3], [0, 0.2, 0], head)
  if (look.beard) k.part('metal', 'box', [0.14, 0.13, 0.06], [0, -0.1, 0.1], head)
  if (look.hair) k.part('second', 'box', [0.24, 0.24, 0.08], [0, -0.05, -0.09], head)
  if (look.ears) for (const s of [-1, 1]) k.part('accent', 'cone', [0.05, 0.14, 0.04], [s * 0.13, 0.03, 0], head, [0, 0, -s * 1.3])
  if (look.tusks) for (const s of [-1, 1]) k.part('metal', 'cone', [0.025, 0.06, 0.025], [s * 0.05, -0.08, 0.1], head)

  const arms = {}
  for (const side of [-1, 1]) {
    const arm = k.pivot(torso, side * 0.22 * b, 0.32, 0)
    k.part(look.bones ? 'accent' : 'main', look.bones ? 'cyl' : 'box', [0.09 * thin * Math.sqrt(b), 0.34, 0.1 * thin], [0, -0.17, 0], arm)
    k.part('accent', 'sphere', [0.08, 0.08, 0.08], [0, -0.35, 0], arm)
    arms[side > 0 ? 'R' : 'L'] = arm
  }
  // The arm of the weapon is the right one (x > 0 is the unit's left, seen from the front, as a mirror)
  const armR = arms.R, armL = arms.L
  let tip = null, bowString = null, nocked = null
  if (p.weapon === 'sword') {
    const grip = k.pivot(armR, 0, -0.36, 0.02)
    grip.rotation.x = Math.PI / 2 // the blade goes along the forearm's front
    k.part('metal', 'box', [0.045, 0.52, 0.018], [0, 0.3, 0], grip)
    k.part('second', 'box', [0.16, 0.03, 0.04], [0, 0.04, 0], grip)
  } else if (p.weapon === 'staff') {
    const grip = k.pivot(armR, 0, -0.36, 0.03)
    k.part('second', 'cyl', [0.03, 0.95, 0.03], [0, 0.18, 0], grip)
    tip = k.part('glow', 'sphere', [0.11, 0.11, 0.11], [0, 0.68, 0], grip)
  } else if (p.weapon === 'bow') {
    const grip = k.pivot(armL, 0, -0.36, 0.02)
    const bow = k.part('second', 'bow', [0.5, 0.5, 0.5], [0, 0, 0], grip, [0, Math.PI / 2, Math.PI / 2])
    bowString = k.part('metal', 'box', [0.008, 0.5, 0.008], [0, 0, -0.03], grip)
    nocked = k.part('metal', 'box', [0.012, 0.012, 0.36], [0, 0, 0.1], grip)
    nocked.visible = false
    bow.userData.isBow = true
    tip = grip
  }
  if (p.shield) {
    const grip = k.pivot(armL, 0, -0.26, 0.07)
    k.part('metal', 'box', [0.27, 0.32, 0.035], [0, 0, 0], grip)
    k.part('accent', 'sphere', [0.07, 0.07, 0.03], [0, 0, 0.02], grip)
  }
  const orb = p.weapon === 'staff' ? tip : null
  if (!tip) tip = armR
  return { body, torso, head, legs, armR, armL, tip, orb, bowString, nocked, height: scale * 1.0 }
}

function skeleton(k, root, p) {
  return humanoid(k, root, { ...p, voice: 'man' }, { bones: true, h: 0.98, bulk: 0.92 })
}

function zombie(k, root, p) {
  const rig = humanoid(k, root, { ...p, voice: 'man' }, { hunch: 0.32, h: 0.95, bulk: 1.05, robe: p.cleric })
  rig.armR.rotation.x = rig.armL.rotation.x = -1.2 // the arms out in front
  rig.restArms = -1.2
  return rig
}

function beast(k, root, p, big = 1) {
  const body = k.pivot(root, 0, 0, 0)
  const hipY = 0.34 * big
  k.part('main', 'box', [0.26 * big, 0.24 * big, 0.62 * big], [0, hipY + 0.1 * big, 0], body)
  const head = k.pivot(body, 0, hipY + 0.22 * big, 0.34 * big)
  k.part('main', 'box', [0.22 * big, 0.2 * big, 0.22 * big], [0, 0, 0], head)
  k.part('second', 'box', [0.13 * big, 0.1 * big, 0.17 * big], [0, -0.04 * big, 0.16 * big], head)
  for (const s of [-1, 1]) k.part('second', 'cone', [0.06 * big, 0.12 * big, 0.05 * big], [s * 0.07 * big, 0.14 * big, -0.02], head)
  for (const s of [-1, 1]) k.part('glow', 'sphere', [0.035, 0.035, 0.02], [s * 0.06 * big, 0.03 * big, 0.11 * big], head)
  const legs = []
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const leg = k.pivot(body, x * 0.09 * big, hipY, z * 0.22 * big)
    k.part('second', 'box', [0.08 * big, hipY, 0.09 * big], [0, -hipY / 2, 0], leg)
    legs.push(leg)
  }
  const tail = k.pivot(body, 0, hipY + 0.16 * big, -0.31 * big)
  k.part('second', 'cyl', [0.05, 0.3 * big, 0.05], [0, 0.1, -0.1], tail, [-0.9, 0, 0])
  return { body, head, legs, tail, quad: true, tip: head, height: hipY + 0.34 * big }
}

function rider(k, root, p) {
  const horse = beast(k, root, p, 1.25)
  const seat = k.pivot(horse.body, 0, 0.62, 0.02)
  const man = humanoid(k, seat, { ...p, voice: 'iron' }, { h: 0.72 })
  // Sitting: the legs out to the sides of the horse
  man.legs.forEach((leg, i) => { leg.rotation.x = -1.3; leg.rotation.z = (i ? 1 : -1) * 0.35 })
  man.body.position.y = -0.3
  return { ...man, legs: horse.legs, quad: true, mount: horse, height: 1.18 }
}

function spider(k, root) {
  const body = k.pivot(root, 0, 0, 0)
  k.part('main', 'sphere', [0.42, 0.3, 0.5], [0, 0.26, -0.2], body)
  const head = k.pivot(body, 0, 0.24, 0.14)
  k.part('second', 'sphere', [0.26, 0.2, 0.24], [0, 0, 0], head)
  for (let i = 0; i < 4; i++) k.part('glow', 'sphere', [0.035, 0.035, 0.02], [(i - 1.5) * 0.05, 0.05, 0.11], head)
  const legs = []
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1, n = i % 4
    const leg = k.pivot(body, side * 0.1, 0.24, 0.12 - n * 0.09)
    leg.rotation.y = side * (0.2 + n * 0.25)
    const up = k.part('second', 'box', [0.28, 0.025, 0.025], [side * 0.14, 0.06, 0], leg, [0, 0, side * 0.45])
    k.part('second', 'box', [0.025, 0.3, 0.025], [side * 0.29, -0.07, 0], leg, [0, 0, side * 0.35])
    up.userData.n = n
    legs.push(leg)
  }
  return { body, head, legs, spider: true, tip: head, height: 0.5 }
}

function winged(k, root, p, bird = false) {
  const body = k.pivot(root, 0, 0.38, 0)
  const big = bird ? 0.75 : 1
  k.part('main', 'sphere', [0.3 * big, 0.28 * big, 0.5 * big], [0, 0, 0], body)
  const neck = k.pivot(body, 0, 0.08 * big, 0.2 * big)
  if (!bird) k.part('main', 'cyl', [0.1, 0.26, 0.1], [0, 0.1, 0.06], neck, [0.6, 0, 0])
  const head = k.pivot(neck, 0, bird ? 0.08 : 0.24, bird ? 0.06 : 0.16)
  k.part('accent', bird ? 'sphere' : 'box', bird ? [0.18, 0.18, 0.18] : [0.16, 0.13, 0.24], [0, 0, 0], head)
  k.part('metal', 'cone', [0.06, 0.14, 0.06], [0, -0.01, bird ? 0.13 : 0.16], head, [Math.PI / 2, 0, 0])
  for (const s of [-1, 1]) k.part('glow', 'sphere', [0.03, 0.03, 0.02], [s * 0.06, 0.03, bird ? 0.07 : 0.1], head)
  if (!bird) for (const s of [-1, 1]) k.part('second', 'cone', [0.04, 0.14, 0.04], [s * 0.05, 0.1, -0.08], head, [-0.7, 0, 0])
  const wings = []
  for (const s of [-1, 1]) {
    const wing = k.pivot(body, s * 0.12 * big, 0.08 * big, 0)
    k.part('second', 'box', [0.5 * big, 0.025, 0.3 * big], [s * 0.26 * big, 0, -0.04], wing)
    k.part('main', 'box', [0.3 * big, 0.02, 0.18 * big], [s * 0.6 * big, 0, -0.1], wing, [0, s * 0.3, 0])
    wings.push(wing)
  }
  const tail = k.pivot(body, 0, 0, -0.24 * big)
  k.part(bird ? 'second' : 'main', bird ? 'box' : 'cone', bird ? [0.18, 0.02, 0.22] : [0.1, 0.4, 0.1], bird ? [0, 0, -0.1] : [0, 0, -0.18], tail, bird ? null : [-Math.PI / 2, 0, 0])
  const legs = []
  for (const s of [-1, 1]) {
    const leg = k.pivot(body, s * 0.08, -0.1, 0.02)
    k.part('second', 'box', [0.05, 0.22, 0.05], [0, -0.1, 0], leg)
    legs.push(leg)
  }
  return { body, head, wings, tail, legs, flyer: true, tip: head, height: 0.8 * (bird ? 0.85 : 1) }
}

function slime(k, root) {
  const body = k.pivot(root, 0, 0, 0)
  k.part('main', 'sphere', [0.6, 0.5, 0.55], [0, 0.24, 0], body)
  k.part('second', 'sphere', [0.3, 0.18, 0.3], [0, 0.06, 0], body)
  const head = k.pivot(body, 0, 0.32, 0.22)
  for (const s of [-1, 1]) k.part('glow', 'sphere', [0.08, 0.1, 0.04], [s * 0.1, 0, 0.02], head)
  return { body, head, legs: [], slime: true, tip: head, height: 0.5 }
}

function golem(k, root, p) {
  const rig = humanoid(k, root, { ...p, voice: 'man' }, { h: 1.05, bulk: 1.55 })
  k.part('second', 'box', [0.4, 0.2, 0.26], [0, 0.3, 0], rig.torso) // shoulders of rock
  k.part('glow', 'octa', [0.12, 0.12, 0.12], [0, 0.18, 0.12], rig.torso) // the core
  return rig
}

/** Builds the body of a card's unit under `root`. */
export function buildBody(root, mats, p) {
  const k = kit(mats)
  switch (p.shape) {
    case 'skeleton': return skeleton(k, root, p)
    case 'zombie': return zombie(k, root, p)
    case 'beast': return beast(k, root, p)
    case 'rider': return rider(k, root, p)
    case 'spider': return spider(k, root, p)
    case 'dragon': return winged(k, root, p, false)
    case 'bird': return winged(k, root, p, true)
    case 'slime': return slime(k, root, p)
    case 'golem': return golem(k, root, p)
    default: return humanoid(k, root, p)
  }
}
