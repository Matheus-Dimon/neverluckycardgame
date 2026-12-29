import React, { useEffect, useRef } from 'react'
import { TEXEL, painting } from './stonework.js'

/*
 * The walls of the menu on a canvas (stonework.js): painted once for its size by a worker, so that the page
 * never waits for it, and then a still picture that costs nothing. The last one of each wall is kept: whoever
 * comes back to the menu finds it standing. Until it is ready, and while another size is painted, the one
 * before (or the plain stone of the CSS) is seen.
 */
const SLICE_MS = 7 // of each frame, at most, where there is no worker
const SETTLED_MS = 180 // a size that is still changing is not painted
const IDLE_MS = 3000 // then the worker goes home
const MOST = 1500 // texels each way: past it (a very long page) the wall is drawn larger

const standing = new Map() // wall -> { size, picture }: the last one painted

let mason = null, idle = 0, orders = 0
const waiting = new Map()
function letGo() {
  mason?.terminate()
  mason = null
  for (const { fail } of waiting.values()) fail(new Error('no mason'))
  waiting.clear()
}
/** The pixels of that scene, painted by the worker. */
function byTheMason(scene) {
  return new Promise((ok, fail) => {
    clearTimeout(idle)
    if (!mason) {
      mason = new Worker(new URL('./mason.worker.js', import.meta.url), { type: 'module' })
      mason.onmessage = ({ data: { id, pixels } }) => {
        waiting.get(id)?.ok(pixels)
        waiting.delete(id)
        if (!waiting.size) idle = setTimeout(letGo, IDLE_MS)
      }
      mason.onerror = letGo
    }
    waiting.set(++orders, { ok, fail })
    mason.postMessage({ id: orders, scene })
  })
}
/** The same, a few rows in each frame: for the browser that refuses the worker. */
function byHand(scene, wanted) {
  return new Promise(ok => {
    const pixels = new Uint8ClampedArray(scene.width * scene.height * 4), rows = painting(scene, pixels)
    const some = () => {
      if (!wanted()) return
      const until = performance.now() + SLICE_MS
      let row
      do row = rows.next(); while (!row.done && performance.now() < until)
      if (row.done) ok(pixels)
      else requestAnimationFrame(some)
    }
    some()
  })
}

/** name: which wall it is. sceneOf(width, height): the scene for a canvas of that many texels, but for its size. */
export default function Masonry({ name, sceneOf, className = '' }) {
  const canvas = useRef(null), of = useRef(sceneOf)
  of.current = sceneOf
  useEffect(() => {
    const at = canvas.current, g = at?.getContext('2d')
    if (!g) return undefined
    let timer = 0, asked = '', here = true
    const hang = ({ picture }) => {
      at.width = picture.width
      at.height = picture.height
      g.putImageData(picture, 0, 0)
      at.dataset.ready = 'true'
    }
    const paint = () => {
      const w = at.clientWidth, h = at.clientHeight, texel = Math.max(TEXEL, w / MOST, h / MOST)
      const width = Math.ceil(w / texel), height = Math.ceil(h / texel), size = `${width}x${height}`
      if (!width || !height || size === asked) return
      asked = size
      const last = standing.get(name)
      if (last?.size === size) { hang(last); return }
      const scene = { ...of.current(width, height), width, height }, wanted = () => here && asked === size
      byTheMason(scene).catch(() => (wanted() ? byHand(scene, wanted) : null)).then(pixels => {
        if (!pixels) return
        const wall = { size, picture: new ImageData(pixels, width, height) }
        standing.set(name, wall)
        if (wanted()) hang(wall)
      })
    }
    paint()
    const sizes = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(paint, SETTLED_MS) })
    sizes.observe(at)
    return () => { here = false; clearTimeout(timer); sizes.disconnect() }
  }, [name])
  return <canvas ref={canvas} className={`masonry ${className}`} aria-hidden="true" />
}
