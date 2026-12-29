import React, { useEffect, useRef } from 'react'
import { TEXEL, painting } from './stonework.js'

/*
 * The walls of the menu on a canvas (stonework.js): painted once for its size, a few rows at a time so that
 * the page never waits for it, and then a still picture that costs nothing. Until it is ready, and while
 * another size is painted, the one before (or the plain stone of the CSS) is seen.
 */
const SLICE_MS = 7 // of each frame, at most
const SETTLED_MS = 180 // a size that is still changing is not painted
const MOST = 1500 // texels each way: past it (a very long page) the wall is drawn larger

/** sceneOf(width, height): the scene for a canvas of that many texels, but for its size. */
export default function Masonry({ sceneOf, className = '' }) {
  const canvas = useRef(null), of = useRef(sceneOf)
  of.current = sceneOf
  useEffect(() => {
    const at = canvas.current, g = at?.getContext('2d')
    if (!g) return undefined
    let frame = 0, timer = 0, done = ''
    const paint = () => {
      cancelAnimationFrame(frame)
      const w = at.clientWidth, h = at.clientHeight, texel = Math.max(TEXEL, w / MOST, h / MOST)
      const width = Math.ceil(w / texel), height = Math.ceil(h / texel), size = `${width}x${height}`
      if (!width || !height || size === done) return
      const picture = new ImageData(width, height), rows = painting({ ...of.current(width, height), width, height }, picture.data)
      const some = () => {
        const until = performance.now() + SLICE_MS
        let row
        do row = rows.next(); while (!row.done && performance.now() < until)
        if (!row.done) { frame = requestAnimationFrame(some); return }
        at.width = width
        at.height = height
        g.putImageData(picture, 0, 0)
        at.dataset.ready = 'true'
        done = size
      }
      some()
    }
    paint()
    const sizes = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(paint, SETTLED_MS) })
    sizes.observe(at)
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); sizes.disconnect() }
  }, [])
  return <canvas ref={canvas} className={`masonry ${className}`} aria-hidden="true" />
}
