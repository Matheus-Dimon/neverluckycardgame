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
import { budgetOf } from '../engine/budget.js'
import { pixelAtOne } from '../engine/layout.js'
import { FIRE, lightUniforms } from '../engine/light.js'
import { Figures, Miniature } from '../engine/miniature.js'
import { PlotScene } from '../engine/plotScene.js'
import { wait } from '../engine/stances.js'

THREE.ColorManagement.enabled = false // as in engine/index.js

const W = 176, H = 208, FRAMES = 16, LOOP = 1.6 // (CosmeticPreview.jsx and cosmetics.css count on them)
const MELTS = 5 // how many frames the end takes to become the beginning
const BEGUN = 24 // seconds: what floats has been doing it for a while
const FINER = 2 // drawn this many times as big, and then brought down
const FOV = 20, PITCH = 0.1, SEEN = 2.16 // how much of the height of the hall
/* How each hero is turned (0: to who looks), how far to the side their middle goes, and the moment of their stance (s) */
const POSES = { guerreiro: { turn: 0.16, aside: -0.16, at: 0 }, mago: { turn: -0.2, aside: -0.1, at: 0 }, arqueiro: { turn: -0.62, aside: 0.24, at: 0 } }

/** The strip of that weapon: a canvas of FRAMES pictures side by side. */
export async function stripOf(id, how = {}) {
  const { of } = WEAPONS[id], { turn, aside, at } = { ...POSES[of], ...how }
  const canvas = document.createElement('canvas'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, preserveDrawingBuffer: true })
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
  const unit = { id: `hero:strip-${of}`, side: 'mine', hero: true, skin: null, frame: null, weapon: id, card: heroCard(of) }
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
    plots.wields('mine', mini.blade, 1)
    plots.update(time, false, camera)
  }
  for (let i = 0; i < 4; i++) { pose(BEGUN); paint(false); await new Promise(done => setTimeout(done, 60)) } // (its hands follow from the frame before)

  scene.traverse(part => { if (part.visible && part.material && part.material.blending !== THREE.NormalBlending) lights.push(part) })

  const strip = document.createElement('canvas'), g = strip.getContext('2d')
  strip.width = W * FRAMES
  strip.height = H
  const shots = []
  for (let i = 0; i < FRAMES + MELTS; i++) {
    pose(BEGUN + (i / FRAMES) * LOOP)
    shots.push(shoot())
  }
  for (let i = 0; i < FRAMES; i++) {
    const old = i < MELTS ? 1 - (i + 1) / (MELTS + 1) : 0
    g.globalCompositeOperation = 'lighter' // (two halves of a picture are a whole one, also where nothing is)
    g.globalAlpha = 1 - old
    g.drawImage(shots[i], i * W, 0)
    if (old) { g.globalAlpha = old; g.drawImage(shots[FRAMES + i], i * W, 0) }
  }
  mini.dispose()
  figures.dispose()
  scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.() })
  renderer.dispose()
  renderer.forceContextLoss()
  return strip
}

/** For the script: the strip as a file, in base64. */
window.__nlStrip = async (id, how) => (await stripOf(id, how)).toDataURL('image/webp', 0.8).split(',')[1]
