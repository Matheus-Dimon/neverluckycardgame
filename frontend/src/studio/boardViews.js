/*
 * The moving pictures of the boards for the shop (public/holo/boards, scripts/arte/weapons.mjs): the hall of each
 * one with nobody in it, as the engine draws it (engine/arena.js), from a little lower than in a match, so that
 * its wall, its floor and what stands on it are seen at once. Only in the studio's build, as weaponStrips.js.
 */
import * as THREE from 'three'
import { Arena } from '../engine/arena.js'
import { budgetOf } from '../engine/budget.js'
import { picturesOf } from '../engine/boards.js'
import { arrangement } from '../engine/layout.js'
import { lightUniforms } from '../engine/light.js'

THREE.ColorManagement.enabled = false // as in engine/index.js

const WIDE = 320, HIGH = 176, FRAMES = 12, LOOP = 2 // (CosmeticPreview.jsx and cosmetics.css count on them)
const MELTS = 4, FINER = 2, BEGUN = 21.3
const FOV = 24, PITCH = 0.5, AWAY = 13.6

let shared = null

/** The strip of that board: a canvas of FRAMES pictures side by side. */
export async function boardStrip(id, { frames = FRAMES, finer = 1 } = {}) {
  const W = WIDE * finer, H = HIGH * finer
  const renderer = shared ||= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), canvas = renderer.domElement
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  renderer.setSize(W * FINER, H * FINER, false)
  renderer.setClearColor(0x120e0c, 1)
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.5, 80), scene = new THREE.Scene(), target = new THREE.Vector3(0.9, 0.5, -3.7)
  camera.position.set(target.x, target.y + Math.sin(PITCH) * AWAY, target.z + Math.cos(PITCH) * AWAY)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  // A hall narrower than that of a match, for both ends of it to be in the picture
  const layout = { ...arrangement(1500, 1000), spacing: 0.5 }, boards = { mine: id, theirs: id }
  const arena = new Arena(renderer, { layout, light: lightUniforms(), budget: budgetOf(0), mist: null, reach: { left: -11, right: 12 }, eye: camera.position, boards, pictures: await picturesOf(boards) })
  arena.setLevel(budgetOf(0), 1.6 * finer)
  arena.setTurn(false, true)
  arena.right.value.set(1, 0, 0)
  scene.add(arena.group)
  const shoot = (time) => {
    const shot = new OffscreenCanvas(W, H), g = shot.getContext('2d')
    arena.update(time)
    renderer.render(scene, camera)
    g.imageSmoothingQuality = 'high'
    g.drawImage(canvas, 0, 0, W, H)
    return shot
  }
  const shots = Array.from({ length: frames + (frames > 1 ? MELTS : 0) }, (_, i) => shoot(BEGUN + (i / frames) * LOOP))
  const strip = document.createElement('canvas'), g = strip.getContext('2d')
  strip.width = W * frames
  strip.height = H
  for (let i = 0; i < frames; i++) {
    g.globalAlpha = 1
    g.drawImage(shots[i], i * W, 0)
    // The end becomes the beginning little by little
    if (frames > 1 && i < MELTS) { g.globalAlpha = 1 - (i + 1) / (MELTS + 1); g.drawImage(shots[frames + i], i * W, 0) }
  }
  arena.dispose()
  return strip
}
