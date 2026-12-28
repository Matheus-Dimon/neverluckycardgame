import { presenter } from './presenter.js'
import { holograms } from '../holograms/index.js'

/*
 * Where things are on the page, in its pixels: what the effects are drawn over. On the page of cards
 * they are asked of its elements; the engine of the battlefield knows its own (presenter.js).
 * A place is { x, y, h }: the middle of what stands there, and its height.
 */
const middle = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, h: rect.height })
const rectOf = (el) => el?.getBoundingClientRect() || null
export const heroElement = (playerKey) => document.querySelector(`[data-hero="${playerKey}"]`)
/** Where a hero stands: their hologram on the altar, when it is there, or their portrait. */
export const heroSpot = (playerKey) => (holograms.hasHero(playerKey) && document.querySelector(`[data-hero-stage="${playerKey}"]`)) || heroElement(playerKey)
/** A unit's card in its lane. */
export const laneCard = (id) => document.querySelector(`.lane-cards [data-card-id="${CSS.escape(id)}"]`)

const onCards = {
  /** Where a unit rests, leaving out the lunge or the entrance its card may be in the middle of. */
  unit(id) {
    const el = laneCard(id)
    if (!el) return null
    const lane = el.parentElement?.closest('.lane-cards')
    if (!lane || el.offsetParent !== lane.offsetParent) return middle(rectOf(el))
    const box = rectOf(lane)
    return {
      x: box.left + el.offsetLeft - lane.offsetLeft + el.offsetWidth / 2,
      y: box.top + el.offsetTop - lane.offsetTop + el.offsetHeight / 2,
      h: el.offsetHeight,
    }
  },
  hero(key) {
    const rect = rectOf(heroSpot(key))
    return rect && middle(rect)
  },
  /** The part of the screen a lane takes, or (no lane) both lanes of a side: { x, y, w, h }. */
  lane(key, lane) {
    const rects = [...document.querySelectorAll(`.lane[data-player="${key}"]${lane ? `[data-lane="${lane}"]` : ''}`)].map(rectOf)
    if (!rects.length) return null
    const left = Math.min(...rects.map(r => r.left)), right = Math.max(...rects.map(r => r.right))
    const top = Math.min(...rects.map(r => r.top)), bottom = Math.max(...rects.map(r => r.bottom))
    return { x: (left + right) / 2, y: (top + bottom) / 2, w: right - left, h: bottom - top }
  },
  /** The middle of the field, between the two sides. */
  middle() {
    const rect = rectOf(document.querySelector('.board-divider'))
    return rect && middle(rect)
  },
  /** The box of what an element of the board stands for: a unit, or a hero (then, where they stand). */
  rect: (el) => rectOf(el.dataset?.hero ? heroSpot(el.dataset.hero) : el),
}
const now = () => presenter.current?.places || onCards

export const places = {
  /** Where a unit stands; null when it is not on the field. */
  unit: (id) => now().unit(id),
  /** Where the hero of a side stands ('player1' | 'player2'). */
  hero: (key) => now().hero(key),
  lane: (key, lane) => now().lane(key, lane),
  middle: () => now().middle(),
  rect: (el) => now().rect(el) || rectOf(el),
}
