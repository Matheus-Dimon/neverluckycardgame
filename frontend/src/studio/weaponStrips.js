/*
 * The moving pictures of the giant weapons for the shop (public/holo/weapons, scripts/arte/weapons.mjs): each
 * hero holding it, as the engine draws them (miniature.js, plotScene.js), seen from the front, with nothing
 * behind. Only in the studio's build (?studio&strips): the shop shows the pictures, and loads no engine.
 */
import * as THREE from 'three'
import { heroCard } from '../holograms/figures.js'
import { buildBody, specOf, texturePixels } from '../holograms/model/build.js'
import { ROSTER } from '../holograms/model/roster.js'
import { WEAPONS } from '../holograms/weapons.js'
import { skinPortrait } from '../utils/cosmeticLook.js'
import { budgetOf } from '../engine/budget.js'
import { pixelAtOne } from '../engine/layout.js'
import { FIRE, lightUniforms } from '../engine/light.js'
import { Figures, Miniature } from '../engine/miniature.js'
import { PlotScene } from '../engine/plotScene.js'
import { wait } from '../engine/stances.js'
import { boardStrip } from './boardViews.js'

THREE.ColorManagement.enabled = false // as in engine/index.js

const WIDE = 176, HIGH = 208, FRAMES = 16, LOOP = 1.6 // (CosmeticPreview.jsx and cosmetics.css count on them)
const MELTS = 5 // how many frames the end takes to become the beginning
const BEGUN = 24 // seconds: what floats has been doing it for a while
const FINER = 2 // drawn this many times as big, and then brought down
const FOV = 20, PITCH = 0.1, SEEN = 2.16 // how much of the height of the hall
/* How each hero is turned (0: to who looks), how far to the side their middle goes, and the moment of their stance (s) */
const POSES = { guerreiro: { turn: 0.16, aside: -0.16, at: 0 }, mago: { turn: -0.2, aside: -0.1, at: 0 }, arqueiro: { turn: -0.62, aside: 0.24, at: 0 }, sacerdotisa: { turn: -0.2, aside: -0.12, at: 0 }, encantadora: { turn: -0.14, aside: -0.16, at: 0 } }

let shared = null

/** The strip of that weapon or of that skin: a canvas of FRAMES pictures side by side. how: over POSES; skin, weapon: what else they wear. */
export async function stripOf(id, how = {}) {
  const of = WEAPONS[id]?.of || id.split('_')[1], skin = WEAPONS[id] ? how.skin || null : id, weapon = WEAPONS[id] ? id : how.weapon || null
  const { turn, aside, at, frames = FRAMES, finer = 1 } = { ...POSES[of], ...how }, W = WIDE * finer, H = HIGH * finer // (finer: the bench looks at them closer)
  // One renderer for all of them, and what is drawn is never thrown away: its shaders are made once
  const renderer = shared ||= new THREE.WebGLRenderer({ antialias: true, alpha: true, stencil: true, preserveDrawingBuffer: true }), canvas = renderer.domElement
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  renderer.setSize(W * FINER, H * FINER, false)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, W / H, 0.5, 60), light = lightUniforms(), pixel = { value: 0.001 }
  light.nlHaze.value.w = -50 // no fog here
  ;[-1, 1].forEach((side, i) => { light.nlTorch.value[i].set(side * 1.7, 1.3, 1.1, 1.15); light.nlFlame.value[i].set(...FIRE) })
  const far = SEEN / (2 * Math.tan((FOV * Math.PI) / 360)), middle = SEEN / 2 - 0.2
  camera.position.set(0, middle + Math.sin(PITCH) * far, Math.cos(PITCH) * far)
  camera.lookAt(0, middle, 0)
  camera.updateMatrixWorld()
  pixel.value = pixelAtOne(camera, H * FINER)
  const figures = new Figures({ specOf, buildBody, texturePixels, ROSTER }), plots = new PlotScene(light)
  const unit = { id: `hero:strip-${of}`, side: 'mine', hero: true, skin, frame: null, weapon, card: heroCard(skinPortrait(skin, of)) }
  const mini = new Miniature(figures, unit, { light, pixel, budget: budgetOf(0) })
  mini.facing = turn
  mini.yaw.rotation.y = turn - (mini.shared.body.yaw || 0)
  mini.lean.rotation.x = 0
  mini.waited = at
  wait(mini.stance, at, mini.poise)
  mini.set(unit)
  mini.stand({ x: aside, z: 0 }, 1)
  plots.set([unit], () => ({ x: aside, z: 0, scale: 1 }))
  plots.setLevel(1)
  scene.add(mini.root, plots.group)
  await figures.picture(mini.shared)
  await new Promise(done => setTimeout(done, 80)) // (and painted again, if the skin does)
  /*
   * What is only light covers nothing: over a page it has to be told from what is solid. Each picture is taken
   * twice, all of it over black and then only the solid part of it, and what is left is as clear as it is dark.
   */
  const lights = []
  const paint = (solid) => {
    for (const light of lights) light.visible = !solid
    renderer.setClearColor(0, solid ? 0 : 1)
    renderer.render(scene, camera)
  }
  const shoot = () => {
    const shot = new OffscreenCanvas(W, H), g = shot.getContext('2d', { willReadFrequently: true }), taken = [false, true].map(solid => {
      paint(solid)
      g.clearRect(0, 0, W, H)
      g.imageSmoothingQuality = 'high'
      g.drawImage(canvas, 0, 0, W, H)
      return g.getImageData(0, 0, W, H)
    })
    const [{ data: all }, { data: solid }] = taken
    for (let i = 0; i < all.length; i += 4) {
      const a = Math.max(solid[i + 3], all[i], all[i + 1], all[i + 2])
      for (let k = 0; k < 3; k++) all[i + k] = a ? Math.min(255, (all[i + k] * 255) / a) : 0
      all[i + 3] = a
    }
    g.putImageData(taken[0], 0, 0)
    return shot
  }
  const pose = (time) => {
    mini.go(0, true)
    mini.update(time, false, 0, 0)
    const { hand, orb, staff, bolt } = mini.magic
    plots.magic('mine', hand, orb, staff, bolt)
    plots.stands('mine', mini.point(0, 0, 0))
    if (mini.weapon) plots.wields('mine', mini.blade, 1)
    if (mini.shield) plots.guards('mine', mini.guarded, 1)
    plots.update(time, false, camera)
  }
  for (let i = 0; i < 4; i++) { pose(BEGUN); paint(false); await new Promise(done => setTimeout(done, 60)) } // (its hands follow from the frame before)

  scene.traverse(part => { if (part.visible && part.material && part.material.blending !== THREE.NormalBlending) lights.push(part) })

  const strip = document.createElement('canvas'), g = strip.getContext('2d')
  strip.width = W * frames
  strip.height = H
  const shots = []
  for (let i = 0; i < frames + (frames > 1 ? MELTS : 0); i++) {
    pose(BEGUN + (i / frames) * LOOP)
    shots.push(shoot())
  }
  for (let i = 0; i < frames; i++) {
    const old = frames > 1 && i < MELTS ? 1 - (i + 1) / (MELTS + 1) : 0
    g.globalCompositeOperation = 'lighter' // (two halves of a picture are a whole one, also where nothing is)
    g.globalAlpha = 1 - old
    g.drawImage(shots[i], i * W, 0)
    if (old) { g.globalAlpha = old; g.drawImage(shots[frames + i], i * W, 0) }
  }
  scene.traverse(o => { o.geometry?.dispose() })
  return strip
}

/** For the script: the strip as a file, in base64. */
const any = (id, how) => (id.startsWith('board_') ? boardStrip : stripOf)(id, how)
window.__nlStripOf = any
// (as good as it can be under the 200 KB each may weigh: what has the most round it is the heaviest)
window.__nlStrip = async (id, how) => {
  const strip = await any(id, how)
  const under = (qualities) => { let data = ''; return qualities.some(quality => (data = strip.toDataURL('image/webp', quality).split(',')[1]).length * 0.75 < 195 * 1024) ? [data] : [] }
  const [data] = under([0.8, 0.72, 0.64, 0.56])
  if (data) return data
  // How clear each pixel is weighs the same at any quality: whoever has this much light round them gets it in steps
  const g = strip.getContext('2d'), all = g.getImageData(0, 0, strip.width, strip.height)
  for (let i = 3; i < all.data.length; i += 4) all.data[i] = Math.round(all.data[i] / 17) * 17
  g.putImageData(all, 0, 0)
  return under([0.72, 0.64, 0.56, 0.48, 0.4, 0.32])[0] || strip.toDataURL('image/webp', 0.3).split(',')[1]
}
