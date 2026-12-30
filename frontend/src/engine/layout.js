/*
 * Where everything of the battlefield stands, and the camera that frames it. Plain math (three only
 * for the camera), so that it can be checked in Node: tests/engine.test.mjs.
 *
 * The world: x to the right, y up, z toward the player. A slot is about one unit wide. Two rows a
 * side, melee in front (near the middle line), ranged behind: z < 0 is the rival's half, z > 0 mine.
 * My hero stands at the left of my two rows, beside their panel of the interface. The rival's stands across
 * from them, at the right and further back, as a lord behind a guard: beside their ranged row, with the
 * melee one before them, and whoever is on the field gathered on their side of it.
 */
import { PerspectiveCamera, Vector3 } from 'three'

export const SLOTS = 7
export const ROWS = ['theirs.ranged', 'theirs.melee', 'mine.melee', 'mine.ranged'] // from far to near

/*
 * The arrangement at some shapes of the free area (width / height), and between them in proportion: a
 * phone standing up, a small one, a tall monitor, a wide one and a phone lying down. The rows are as far apart as it
 * takes for no row to cover the numbers of the one behind it (the far ones need more floor for the same
 * room on the screen), and the wider it is the more room each unit gets, its numbers going from before
 * its base to its sides (plates, front). Found by trying: the biggest figures that keep that true.
 */
const STANDING = { aspect: 0.78, spacing: 1, theirRanged: 5.75, theirMelee: 2.1, myMelee: 1.3, myRanged: 4.5, heroColumn: 1.02, unit: 1.6, hero: 1.95, plates: 0.225, front: 0.34, pitch: 46, fov: 10 }
const SHORT = { aspect: 1.16, spacing: 1, theirRanged: 4.35, theirMelee: 1.6, myMelee: 1.06, myRanged: 3.75, heroColumn: 0.96, unit: 1.2, hero: 1.5, plates: 0.24, front: 0.34, pitch: 46, fov: 7 }
const TALL = { aspect: 1.11, spacing: 1.06, theirRanged: 5.4, theirMelee: 2, myMelee: 0.95, myRanged: 3.5, heroColumn: 1.6, unit: 1.42, hero: 2.2, plates: 0.3, front: 0.34, pitch: 46, fov: 24 }
const WIDE = { aspect: 1.5, spacing: 1.22, theirRanged: 4.9, theirMelee: 1.6, myMelee: 1.24, myRanged: 3.82, heroColumn: 1.95, unit: 1.38, hero: 1.8, plates: 0.34, front: 0.34, pitch: 46, fov: 24 }
const LYING = { aspect: 2.1, spacing: 1.72, theirRanged: 4.5, theirMelee: 1.5, myMelee: 1.2, myRanged: 3.75, heroColumn: 2.1, unit: 1.36, hero: 1.7, plates: 0.52, front: 0.12, pitch: 46, fov: 24 }
const SMALL = 480 // px across: under it, it is a small phone and not a tall monitor
/* The rival's hero: how far back, of the way to their ranged row, and how big beside mine (the distance makes them smaller still) */
const LORD = { back: 0.86, size: 0.9 }
/* How near to their hero the rival's rows gather while there is room to spare: a part of the way there */
const GUARD = { 'theirs.melee': 0.6, 'theirs.ranged': 0.4 }

/*
 * A phone: a free area this low, or this narrow (CSS px). There the life of a unit is the bigger of its two
 * numbers, that of a hero is seen at their feet too, and what is left over at the sides goes to the slots.
 */
const PHONE = { height: 360, width: 430, lying: 1.2, fov: 12 }

/** The arrangement for a free area of this size (CSS px). */
export function arrangement(width, height) {
  const a = shaped(width, height), low = height < PHONE.height
  a.phone = low || width < PHONE.width
  if (!low || width < height * PHONE.lying) return a // (standing up nothing is left over, and the empty column has the tab of the next draws: nookOf)
  // Seen from further away, so that the far rows are as wide as the near ones; and as much between the slots as there is room for beside them, with nobody any smaller for it
  a.fov = PHONE.fov
  const near = distanceOf(a, width, height), at = (spacing) => ({ ...a, spacing })
  let spacing = a.spacing, most = a.spacing * 1.6
  for (let i = 0; i < 12; i++) { const s = (spacing + most) / 2; if (distanceOf(at(s), width, height) <= near * 1.004) spacing = s; else most = s }
  return at(spacing)
}
const distanceOf = (a, width, height) => fitCamera(a, { width, height }).userData.distance

function shaped(width, height) {
  const shapes = [STANDING, width < SMALL ? SHORT : TALL, WIDE, LYING]
  const at = Math.max(shapes[0].aspect, Math.min(shapes.at(-1).aspect, width / height || 1))
  const i = Math.max(0, shapes.findIndex((s, n) => n > 0 && at <= s.aspect) - 1)
  const a = shapes[i], b = shapes[i + 1], k = (at - a.aspect) / (b.aspect - a.aspect)
  const s = {}
  for (const key of Object.keys(a)) s[key] = a[key] + (b[key] - a[key]) * k
  return {
    spacing: s.spacing,
    z: { 'theirs.ranged': -s.theirRanged, 'theirs.melee': -s.theirMelee, 'mine.melee': s.myMelee, 'mine.ranged': s.myRanged },
    middle: (s.myMelee - s.theirMelee) / 2, // the line between the armies
    heroColumn: s.heroColumn,
    unitScale: s.unit,
    heroScale: s.hero,
    plates: s.plates, // how far from the middle of the base each number sits, to its side
    front: s.front, // and to the front
    pitch: s.pitch, // degrees down from the horizon
    fov: s.fov,
  }
}

/** The whole width: a hero's column and the seven slots of a row, centred. */
export const widthOf = (a) => a.heroColumn + SLOTS * a.spacing
/** The middle of my rows, and of the line between the armies. */
export const rowsCentre = (a) => a.heroColumn / 2
/* Each in the column their own rows leave free: mine at the left, the rival's at the right */
const heroX = (a, side) => ((side === 'theirs' ? 1 : -1) * (widthOf(a) - a.heroColumn)) / 2

/**
 * The middle of a row of n units. Mine stay where they are, whoever comes or goes. The rival's have a hero to
 * guard: the fewer they are, the nearer to them they stand, never past where the last one of a full row does.
 */
export function rowCentre(a, row, n = SLOTS) {
  const full = row === 'theirs.ranged' ? -rowsCentre(a) : rowsCentre(a)
  return full + Math.min((GUARD[row] || 0) * (heroX(a, 'theirs') - full), (Math.max(0, SLOTS - n) / 2) * a.spacing)
}

/** The place of the index-th of n units of a row ('mine.melee'...): round its middle, and closer together while more than fit are seen (who is dying). */
export function slotOf(a, row, index, n) {
  return { x: rowCentre(a, row, n) + (index - (n - 1) / 2) * a.spacing * Math.min(1, SLOTS / n), y: 0, z: a.z[row] }
}

/**
 * Where who strikes in person stands to do it: beside its target and on its own side of it, so that both
 * are seen. plot: the target is a hero, on their own ground; hero: who strikes is one, who takes more room.
 */
export function strikeFrom(a, from, target, { plot = false, hero = false } = {}) {
  const along = Math.sign(from.z - target.z) || 1
  if (plot) return { x: target.x - Math.sign(target.x) * (PLOT.radius + 0.2), z: target.z + along * 0.3 } // (toward the middle of the field: there is floor there)
  const aside = from.x - target.x, side = Math.abs(aside) > a.spacing * 0.3 ? Math.sign(aside) : target.x > rowsCentre(a) ? -1 : 1
  return { x: target.x + side * a.spacing * (hero ? 0.62 : 0.5), z: target.z + along * (hero ? 0.6 : 0.42) }
}

/* Where a curve of four points is, `k` (0 to 1) of the way, and which way it goes there */
const curve = (p, k) => { const j = 1 - k; return j * j * j * p[0] + 3 * j * j * k * p[1] + 3 * j * k * k * p[2] + k * k * k * p[3] }
const slope = (p, k) => { const j = 1 - k; return j * j * (p[1] - p[0]) + 2 * j * k * (p[2] - p[1]) + k * k * (p[3] - p[2]) }

/** The way through a row nearest to `x`: between two of its units, who stand at `xs`, or past one of its ends. */
function gapNear(a, xs, x) {
  const all = [...xs].sort((p, q) => p - q), ways = [all[0] - a.spacing * 0.8, all.at(-1) + a.spacing * 0.8]
  for (let i = 1; i < all.length; i++) ways.push((all[i - 1] + all[i]) / 2)
  return ways.reduce((best, way) => (Math.abs(way - x) < Math.abs(best - x) ? way : best))
}

/**
 * The way somebody runs from one place to another: out of its row, along the floor between the two
 * armies and up to where it strikes from, so that it goes past the others and never through them.
 * plot: to a hero, on their own ground. through: the rows with somebody in them that it has to cross, a hero
 * coming out from behind their guard or going for who is behind another: [{ z, xs }], where their units stand.
 * Returns what tells, `k` (0 to 1) of the way there, where it is and which way it is heading: { x, z, dx, dz }.
 */
export function runBetween(a, from, to, { plot = false, through = [] } = {}) {
  const middle = (a.z['mine.melee'] + a.z['theirs.melee']) / 2, dx = to.x - from.x
  const x = [from.x, from.x + dx * 0.12, plot ? to.x : to.x - dx * 0.2, to.x], z = [from.z, middle, middle, to.z]
  const crossed = through.flatMap((row) => {
    const out = (row.z - middle) * (from.z - middle) > 0, end = out ? from.z : to.z // (on its own side, or on that of who it goes for)
    if (!row.xs.length || (row.z - end) * (row.z - middle) >= 0) return []
    // How much of its way is gone when it crosses that row, and what the point of the curve on that side weighs there
    let near = out ? 0 : 1, far = 0.5
    for (let i = 0; i < 20; i++) { const k = (near + far) / 2; if ((curve(z, k) - row.z) * (end - row.z) > 0) near = k; else far = k }
    return [{ xs: row.xs, k: near, point: out ? 1 : 2, weight: 3 * near * (1 - near) * (out ? 1 - near : near) }]
  })
  // That point takes it to the way through; and since each moves the other crossing a little, more than once
  for (let i = 0; i < crossed.length * 4; i++) {
    const { xs, k, point, weight } = crossed[i % crossed.length], now = curve(x, k)
    x[point] += (gapNear(a, xs, now) - now) / weight
  }
  return (k) => ({ x: curve(x, k), z: curve(z, k), dx: slope(x, k), dz: slope(z, k) })
}

/** Where the hero of a side stands, and how big: { x, y, z, scale }. */
export function heroOfSide(a, side) {
  const x = heroX(a, side), behind = a.z[`${side}.ranged`]
  return side === 'theirs' ? { x, y: 0, z: behind * LORD.back, scale: a.heroScale * LORD.size } : { x, y: 0, z: (a.z['mine.melee'] + behind) / 2, scale: a.heroScale }
}

/* The base of a unit, and the two numbers at its front: attack (or healing) and life */
export const BASE = { radius: 0.42, height: 0.1 }
export const plateAt = (a, place, which) => ({ x: place.x + (which === 'left' ? -1 : 1) * a.plates, y: 0.04, z: place.z + a.front })
/* The life of a hero, on a phone: at my hero's feet, on the edge of their ground; the rival's, on the hem of who stands behind the heads of their guard */
export const lifeAt = (side, place) => (side === 'theirs' ? { x: place.x, y: 0.5, z: place.z + 0.2 } : { x: place.x, y: 0.04, z: place.z + PLOT.radius * 0.72 })

/*
 * The figures lean back a little from their flat bases: seen from this high they would be squashed, and
 * their faces hidden by their own hats. Nobody sees the lean, the camera being always in front.
 */
export const LEAN = 0.3
/* The tallest a figure usually gets, in its own units, and where its feet stand */
const FIGURE_HEIGHT = 1.38
export const LIFT = BASE.height
/** tall: the figure's own height, when it is known. */
export const headOf = (a, place, tall = FIGURE_HEIGHT) => ({
  x: place.x, y: LIFT + tall * a.unitScale * Math.cos(LEAN), z: place.z - tall * a.unitScale * Math.sin(LEAN),
})

/* The ground a hero stands on (plots.js), flat on the floor: how far from them nobody else comes. And the top of their head */
export const PLOT = { radius: 0.78 }
const HERO_HEIGHT = 1.52
export const heroHeadOf = (a, { x, z, scale }) => ({ x, y: HERO_HEIGHT * scale * Math.cos(LEAN), z: z - HERO_HEIGHT * scale * Math.sin(LEAN) })

/** The points the camera must keep inside the free area. */
export function frame(a) {
  const points = []
  const half = (SLOTS * a.spacing) / 2
  for (const row of ROWS) {
    const z = a.z[row]
    for (const x of [rowCentre(a, row) - half, rowCentre(a, row) + half]) {
      const head = headOf(a, { x, z })
      points.push(new Vector3(head.x, head.y, head.z), new Vector3(x, 0, z + Math.max(a.front + 0.16, BASE.radius)))
    }
  }
  for (const side of ['theirs', 'mine']) {
    const hero = heroOfSide(a, side), head = heroHeadOf(a, hero), x = hero.x + (Math.sign(hero.x) * a.heroColumn) / 2
    points.push(new Vector3(x, head.y, head.z), new Vector3(x, 0, hero.z + PLOT.radius))
  }
  return points
}

const TARGET = new Vector3(0, 0.2, 0)

function place(camera, a, distance) {
  const p = (a.pitch * Math.PI) / 180
  camera.position.set(0, TARGET.y + Math.sin(p) * distance, TARGET.z + Math.cos(p) * distance)
  camera.lookAt(TARGET)
  camera.updateMatrixWorld()
}

function extent(camera, points) {
  const v = new Vector3()
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (const point of points) {
    v.copy(point).project(camera)
    minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x); minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y)
  }
  return { minX, maxX, minY, maxY }
}

/**
 * The camera that shows the whole battlefield inside the free area of a canvas (CSS px): as near as
 * the area allows. The rows rest on its bottom, the room left over goes above, to the wall and its
 * torches, and the scene goes on under the panels around the area.
 * area: { x, y, width, height } inside the canvas; margin: in px.
 */
export function fitCamera(a, { width, height, area = { x: 0, y: 0, width, height } }, margin = { x: 4, top: 8, bottom: 6 }, camera = new PerspectiveCamera()) {
  camera.fov = a.fov
  camera.aspect = area.width / area.height
  camera.near = 0.5
  camera.far = 200
  camera.clearViewOffset()
  camera.updateProjectionMatrix()
  const points = frame(a)
  const room = { x: 2 - (4 * margin.x) / area.width, y: 2 - (2 * (margin.top + margin.bottom)) / area.height }
  let near = 4, far = 160
  for (let i = 0; i < 40; i++) {
    const distance = (near + far) / 2
    place(camera, a, distance)
    const e = extent(camera, points)
    if (e.maxX - e.minX <= room.x && e.maxY - e.minY <= room.y) far = distance
    else near = distance
  }
  place(camera, a, far)
  const e = extent(camera, points)
  // From the middle of the frustum to where the content has to be, in px of the free area
  const right = ((e.minX + e.maxX) / 2) * (area.width / 2)
  const down = area.height / 2 - margin.bottom - (-e.minY * area.height) / 2
  camera.setViewOffset(area.width, area.height, right - area.x, -down - area.y, width, height)
  camera.userData.distance = far
  return camera
}

/** How far across the floor is seen from the canvas's own corners, at the wall and at the near edge. */
export function reachOf(camera, zs) {
  let left = 0, right = 0
  const v = new Vector3()
  for (const z of zs) for (const x of [-1, 1]) {
    // The ray through that edge of the canvas, where it crosses the floor at this z: tried by halves in the canvas's height
    let up = 1, down = -1
    for (let i = 0; i < 30; i++) {
      const y = (up + down) / 2
      v.set(x, y, 0.5).unproject(camera).sub(camera.position)
      const t = v.y < 0 ? -camera.position.y / v.y : Infinity
      if (camera.position.z + v.z * t < z) up = y
      else down = y
    }
    v.set(x, (up + down) / 2, 0.5).unproject(camera).sub(camera.position)
    const at = camera.position.x + v.x * (-camera.position.y / Math.min(v.y, -1e-4))
    left = Math.min(left, at); right = Math.max(right, at)
  }
  return { left: Math.floor(left - 0.5), right: Math.ceil(right + 0.5) }
}

/** A point of the world on the canvas, in CSS px from its top left corner. */
export function project(camera, point, width, height, into = new Vector3()) {
  into.set(point.x, point.y, point.z).project(camera)
  return { x: ((into.x + 1) / 2) * width, y: ((1 - into.y) / 2) * height }
}

/** How many CSS px one unit of the world takes across, at that point. */
export function pixelsPerUnit(camera, point, width, height) {
  const a = project(camera, point, width, height), b = project(camera, { x: point.x + 1, y: point.y, z: point.z }, width, height)
  return Math.hypot(b.x - a.x, b.y - a.y)
}

/** The size of a CSS px one unit away from the camera: what keeps an outline's width in perspective. */
export const pixelAtOne = (camera, areaHeight) => (2 * Math.tan((camera.fov * Math.PI) / 360)) / areaHeight

/* ── What lies where on the canvas ── */

/**
 * Where nobody ever stands: the column that the rival's rows leave empty at the left, under the numbers of the far
 * one and over the head of my hero. { x, y }, its left edge and its middle on the canvas (CSS px): there lies the
 * folded tab of the next draws on a screen with no room for it beside the rows (engine.css).
 */
export function nookOf(view) {
  const { width, height, area } = view, a = arrangement(area.width, area.height), camera = fitCamera(a, view)
  const first = slotOf(a, 'theirs.ranged', 0, SLOTS), at = (point) => project(camera, point, width, height).y
  const over = at(plateAt(a, first, 'left')) + plateHeight(pixelsPerUnit(camera, first, width, height)) / 2, under = at(heroHeadOf(a, heroOfSide(a, 'mine')))
  return { x: area.x, y: (over + under) / 2 }
}

const spread = (point, x, up, down) => ({ left: point.x - x, right: point.x + x, top: point.y - up, bottom: point.y + down })

/**
 * What each one takes of the canvas (CSS px), from the far row to the near one: `figure`, from its head
 * to its base and as wide as its slot, and `numbers`, the strip of its two plates (none for a hero).
 * places: where a unit is now, and how tall it is: ({ id }) => { x, y, z, tall }; nothing: in its slot.
 */
export function boxesOf(a, camera, { width, height }, { units, heroes }, places = () => null) {
  const at = (point) => project(camera, point, width, height)
  const list = heroes.map(hero => {
    const place = heroOfSide(a, hero.side), head = at(heroHeadOf(a, place)), front = at({ ...place, z: place.z + PLOT.radius })
    return { id: hero.id, z: place.z, figure: { ...spread(head, (pixelsPerUnit(camera, place, width, height) * a.heroColumn) / 2, 4, 0), bottom: front.y } }
  })
  for (const unit of units) {
    const slot = places(unit) || slotOf(a, unit.row, unit.index, unit.count), per = pixelsPerUnit(camera, slot, width, height), { attack, life } = platesOf(a, per)
    const lift = slot.y || 0, raised = (point) => at({ ...point, y: point.y + lift })
    const front = raised({ x: slot.x, y: 0.04, z: slot.z + a.front }), foot = raised({ x: slot.x, y: 0, z: slot.z + BASE.radius })
    list.push({
      id: unit.id, z: slot.z,
      figure: { ...spread(raised(headOf(a, slot, slot.tall)), (per * a.spacing) / 2, 4, 0), bottom: foot.y },
      numbers: { left: front.x + attack.x - attack.width / 2, right: front.x + life.x + life.width / 2, top: front.y - life.height / 2, bottom: front.y + life.height / 2 },
    })
  }
  return list.sort((p, q) => p.z - q.z)
}

const inside = (box, x, y) => !!box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
/** Who is under a point of the canvas: whose numbers it is on, since they are drawn over everybody; or else the nearest figure. */
export const pickAt = (boxes, x, y) => (boxes.find(b => inside(b.numbers, x, y)) || boxes.findLast(b => inside(b.figure, x, y)))?.id ?? null

/** A number plate in CSS px: by the room a slot gives, never under what reads at 1×. */
export const plateHeight = (perUnit) => Math.round(Math.max(18, Math.min(26, perUnit * 0.36)))
export const plateWidth = (height) => Math.round(height * 0.86)
const EDGE = 3 // px: the dark line round two plates side by side

/**
 * The two numbers of a unit, in CSS px: { attack, life }, each { x: how far from the middle of the base, width, height }.
 * perUnit: how many px a unit of the world takes there. They sit as far apart as the arrangement says, as long as neither
 * lies on the other nor on those of the slots beside them; with no room for all of that, what there is is shared out.
 */
export function platesOf(a, perUnit) {
  const height = plateHeight(perUnit), width = plateWidth(height), slot = perUnit * a.spacing
  const life = a.phone ? { width: width + 1, height: height + 2 } : { width, height }, attack = a.phone ? { width: width - 1, height: height - 1 } : { width, height }
  const both = (life.width + attack.width) / 2 + EDGE, most = slot - both
  const apart = both <= most ? Math.max(both, Math.min(most, 2 * a.plates * perUnit)) : slot / 2
  return { attack: { x: -apart / 2, ...attack }, life: { x: apart / 2, ...life } }
}
