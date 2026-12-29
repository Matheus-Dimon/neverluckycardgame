import React, { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { hologramSettings } from '../holograms/index.js'
import { quality } from '../utils/quality.js'

/*
 * Godofredo, Zebedelfo and Robinaldo in the hall of the menu. First their pictures (public/holo, those of the
 * field without 3D), breathing each at their own pace; then, where the device and the player's choice allow it,
 * the sculpted figures themselves (engine/menuStage.js) take their place.
 *
 * The menu comes first: nothing is asked of the graphics card, not even whether there is WebGL, before the page
 * draws without effort. Whoever comes back to the menu finds them there at once, as they first stood (a copy of
 * that picture), and the ones made meanwhile begin in that same pose.
 */
const HEROES = ['guerreiro', 'mago', 'arqueiro']
const EVEN = 12, EVEN_MS = 40 // that many frames in a row, none longer than this: without effort
const MOST_MS = 4000 // where that never happens they come all the same
const LEAVING = { transitionDelay: '0.4s' } // the pictures go once the others are there: the hall is never without them

const settled = (by) => new Promise(done => {
  let last = performance.now(), even = 0
  const step = (now) => {
    even = now - last < EVEN_MS ? even + 1 : 0
    last = now
    if (even >= EVEN || now > by) done()
    else requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
})

let last = null // { of, picture }: them as they first stood, in a hall of that size
const sizeOf = (hall) => `${hall.clientWidth}x${hall.clientHeight}@${quality.level}`
async function keep(stage, of) {
  if (last?.of === of) return
  try {
    const bitmap = await stage.picture(), picture = document.createElement('canvas')
    Object.assign(picture, { width: bitmap.width, height: bitmap.height })
    picture.style.cssText = 'position: absolute; inset: 0'
    picture.getContext('bitmaprenderer').transferFromImageBitmap(bitmap)
    last = { of, picture }
  } catch { /* a browser that does not copy it: their pictures again */ }
}

const wanted = () => hologramSettings.mode !== 'off'

const MenuHeroes = forwardRef(function MenuHeroes({ label }, box) {
  const canvas = useRef(null)
  const [on, setOn] = useState(wanted)
  const [ready, setReady] = useState(() => wanted() && !!last)
  useEffect(() => hologramSettings.subscribe(() => setOn(wanted())), [])

  useLayoutEffect(() => {
    if (!ready) return
    if (last.of === sizeOf(canvas.current.parentElement)) canvas.current.append(last.picture)
    else setReady(false)
  }, [])

  useEffect(() => {
    if (!on) return undefined
    let stage = null, gone = false
    const at = canvas.current.parentElement, calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // A context that was let go of does not come back to its canvas: each stage has one of its own
    const own = document.createElement('canvas')
    own.style.visibility = 'hidden'
    canvas.current.append(own)
    const fit = () => stage?.setView(at.clientWidth, at.clientHeight)
    const sizes = new ResizeObserver(fit), sight = new IntersectionObserver(([entry]) => stage?.see(entry.isIntersecting))
    const onReady = () => {
      last?.picture.remove()
      own.style.visibility = ''
      setReady(true)
      keep(stage, sizeOf(at))
    }
    const onFail = () => {
      last?.picture.remove()
      last = null
      setReady(false)
    }
    const raise = async () => {
      const by = performance.now() + MOST_MS
      await settled(by)
      const { MenuStage } = await import('../engine/menuStage.js')
      await settled(by)
      if (gone || !hologramSettings.on) return
      stage = new MenuStage({ canvas: own, calm, level: quality.level, onReady, onFail })
      fit()
      sizes.observe(at)
      sight.observe(at)
    }
    raise().catch(error => console.warn('Menu stage: the pictures stay,', error?.message || error))
    return () => {
      gone = true
      sizes.disconnect()
      sight.disconnect()
      stage?.dispose()
      own.remove()
      last?.picture.remove()
      setReady(false)
    }
  }, [on])

  return (
    <div ref={box} className={`menu-heroes ${ready ? 'is-sculpted' : ''}`} role="img" aria-label={label}>
      <div className="menu-pictures" style={ready ? LEAVING : undefined}>
        {HEROES.map(who => <i key={who} className={`menu-picture is-${who}`} style={{ backgroundImage: `url(${import.meta.env.BASE_URL || '/'}holo/hero-${who}.webp)` }} />)}
      </div>
      <div ref={canvas} className="menu-sculpted" />
    </div>
  )
})
export default MenuHeroes
