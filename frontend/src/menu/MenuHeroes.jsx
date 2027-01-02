import React, { forwardRef, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { hologramSettings } from '../holograms/index.js'
import { HEROES } from '../utils/constants.js'
import { cosmetics, useCosmetics } from '../utils/cosmetics.js'
import { skinPortrait } from '../utils/cosmeticLook.js'
import { emotesOf } from '../utils/emotes.js'
import { quality } from '../utils/quality.js'
import HeroPlate from './HeroPlate'
import { looksOf } from './wardrobe.js'
import '../styles/cosmetic-fx.css' // (the colours of a skin with no portrait of its own)

/*
 * Godofredo, Serafina, Zebedelfo, Lira and Robinaldo in the hall of the menu. First their pictures (public/holo, those of the
 * field without 3D), breathing each at their own pace; then, where the device and the player's choice allow it,
 * the sculpted figures themselves (engine/menuStage.js) take their place.
 *
 * The menu comes first: nothing is asked of the graphics card, not even whether there is WebGL, before the page
 * draws without effort. Whoever comes back to the menu finds them there at once, as they first stood (a copy of
 * that picture), and the ones made meanwhile begin in that same pose.
 *
 * They wear what the player has on them (menu/wardrobe.js), look at the pointer, and whoever is touched shows
 * what they can do and opens their plate, with what they wear and the way to change it (menu/HeroPlate.jsx).
 * They say nothing: heroes speak only in a match.
 */
const HEROES_IN_HALL = ['WARRIOR', 'PRIESTESS', 'MAGE', 'ENCHANTRESS', 'ARCHER'].map(id => HEROES.find(hero => hero.id === id)) // from left to right (engine/menuStage.js, CAST)
const EVEN = 12, EVEN_MS = 40 // that many frames in a row, none longer than this: without effort
const MOST_MS = 4000 // where that never happens they come all the same
const CLOTHES_MS = 4000 // what they wear is waited for that long, unless it is known from the last visit: making the five twice costs more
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

let last = null // { of, picture }: them as they first stood, in a hall of that size and in those clothes
const sizeOf = (hall, looks) => `${hall.clientWidth}x${hall.clientHeight}@${quality.level} ${JSON.stringify(looks)}`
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
const calmly = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const same = (text) => text
/* A picture has one gesture: it leaps to the front */
const LEAP = [{ transform: 'none' }, { transform: 'translateY(4%) scale(1.05, 0.94)', offset: 0.25 }, { transform: 'translateY(-7%) scale(0.97, 1.06)', offset: 0.55 }, { transform: 'none' }]

const MenuHeroes = forwardRef(function MenuHeroes({ label, t = same, tr = same, onDecks, onShop }, box) {
  const canvas = useRef(null), stage = useRef(null), pictures = useRef({}), touched = useRef(0)
  const worn = useCosmetics(), looks = useMemo(() => looksOf(worn.equipped), [worn.equipped])
  const wears = useRef(looks)
  const [open, setOpen] = useState(null) // the portrait of who was touched
  const [on, setOn] = useState(wanted)
  const [ready, setReady] = useState(() => wanted() && !!last)
  useEffect(() => hologramSettings.subscribe(() => setOn(wanted())), [])

  useLayoutEffect(() => {
    if (!ready) return
    if (last.of === sizeOf(canvas.current.parentElement, looks)) canvas.current.append(last.picture)
    else setReady(false)
  }, [])

  useEffect(() => { cosmetics.loadCatalog().catch(() => {}) }, [])
  // The clothes they have on, whoever changed them (a deck, another device)
  useEffect(() => { wears.current = looks; stage.current?.wear(looks) }, [looks])

  useEffect(() => {
    const dressed = cosmetics.dressed().catch(() => {}) // offline: as they were made
    if (!on) return undefined
    let gone = false
    const at = canvas.current.parentElement, calm = calmly()
    // A context that was let go of does not come back to its canvas: each stage has one of its own
    const own = document.createElement('canvas')
    own.style.visibility = 'hidden'
    canvas.current.append(own)
    const fit = () => {
      stage.current?.setView(at.clientWidth, at.clientHeight)
      if (stage.current) at.style.setProperty('--apart', `${stage.current.apart.toFixed(1)}px`)
    }
    const sizes = new ResizeObserver(fit), sight = new IntersectionObserver(([entry]) => stage.current?.see(entry.isIntersecting))
    const onReady = () => {
      last?.picture.remove()
      own.style.visibility = ''
      setReady(true)
      keep(stage.current, sizeOf(at, stage.current.looks))
    }
    const onFail = () => {
      last?.picture.remove()
      last = null
      stage.current = null
      at.style.removeProperty('--apart')
      setReady(false)
    }
    const raise = async () => {
      const by = performance.now() + MOST_MS
      await Promise.all([settled(by), !cosmetics.get().known && !cosmetics.get().mineLoaded && Promise.race([dressed, new Promise(done => setTimeout(done, CLOTHES_MS))])])
      const { MenuStage } = await import('../engine/menuStage.js')
      await settled(by)
      if (gone || !hologramSettings.on) return
      stage.current = new MenuStage({ canvas: own, looks: wears.current, calm, level: quality.level, onReady, onFail })
      fit()
      sizes.observe(at)
      sight.observe(at)
    }
    raise().catch(error => console.warn('Menu stage: the pictures stay,', error?.message || error))
    return () => {
      gone = true
      sizes.disconnect()
      sight.disconnect()
      stage.current?.dispose()
      stage.current = null
      own.remove()
      last?.picture.remove()
      setReady(false)
    }
  }, [on])

  /* A blow or a spell, then a dance, and again: the ones everyone has and those the player bought */
  const act = (portrait) => {
    const n = touched.current++, dances = emotesOf(worn.catalog, worn.owned)
    if (stage.current?.act(portrait, n % 2 ? dances[(n >> 1) % dances.length] : null)) return
    if (!ready && !calmly()) pictures.current[portrait]?.animate?.(LEAP, { duration: 520, easing: 'ease-out' })
  }
  const touch = (portrait) => { setOpen(portrait); act(portrait) }
  const over = (portrait) => stage.current?.over(portrait)
  const follow = (event) => {
    if (event.pointerType !== 'mouse') return
    const { left, width } = event.currentTarget.getBoundingClientRect()
    stage.current?.look(event.clientX - left - width / 2)
  }
  const shut = useCallback(() => setOpen(null), [])
  const hero = open && HEROES.find(({ portrait }) => portrait === open)

  return (
    <>
      <div ref={box} className={`menu-heroes ${ready ? 'is-sculpted' : ''}`} role="group" aria-label={label} onPointerMove={follow} onPointerLeave={() => stage.current?.look(null)}>
        <div className="menu-pictures" style={ready ? LEAVING : undefined}>
          {HEROES_IN_HALL.map(({ portrait }) => {
            const { skin } = looks[portrait]
            return (
              <span key={portrait} ref={(el) => { pictures.current[portrait] = el }} className={`menu-picture is-${portrait}`} data-skin={skin || undefined}>
                <i className="portrait-lit" style={{ backgroundImage: `url(${import.meta.env.BASE_URL || '/'}holo/hero-${skinPortrait(skin, portrait)}.webp)` }} />
              </span>
            )
          })}
        </div>
        <div ref={canvas} className="menu-sculpted" />
        {HEROES_IN_HALL.map(({ portrait, name, className }, n) => (
          <button
            key={portrait} type="button" className="menu-hero" style={{ '--n': n - 2 }} data-sfx="none" aria-expanded={open === portrait}
            aria-label={t('menu.hero.touch', { name: tr(name), class: tr(className) })} onClick={() => touch(portrait)}
            onPointerEnter={(event) => event.pointerType === 'mouse' && over(portrait)} onPointerLeave={() => over(null)} onFocus={() => over(portrait)} onBlur={() => over(null)}
          ><span>{tr(name)}</span></button>
        ))}
      </div>
      {hero && <HeroPlate key={open} hero={hero} look={looks[open]} catalog={worn.catalog} onDecks={onDecks} onShop={onShop} onClose={shut} t={t} tr={tr} />}
    </>
  )
})
export default MenuHeroes
