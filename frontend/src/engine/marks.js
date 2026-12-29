/*
 * What is cut into the floor: the frame of each row with its weapon at the end (the sword of the melee
 * row, the bow of the ranged one), and the line between the armies with its medallion. Drawn on a
 * canvas laid over the floor, in units of the world; stone.js cuts it. Red: cut; green: metal in the cut.
 */
import { GLYPHS } from '../components/icons.jsx'
import { ROWS, SLOTS, rowCentre, rowsCentre } from './layout.js'

const CUT = '#ff0000', METAL = '#ffff00' // metal lies in a cut
const DEPTH = 0.64 // half the depth of a row's frame, toward the front and the back

export function drawMarks(a, region, texels) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(region.width * texels)
  canvas.height = Math.round(region.height * texels)
  const g = canvas.getContext('2d')
  g.fillStyle = '#000'
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.scale(canvas.width / region.width, canvas.height / region.height)
  g.translate(-region.x, -region.y)
  g.lineJoin = 'miter'
  const stroke = (color, width, path) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); path(); g.stroke() }
  const glyph = (name, x, y, size, color) => {
    g.save()
    g.translate(x - size / 2, y - size / 2)
    g.scale(size / 24, size / 24)
    g.strokeStyle = color
    g.lineWidth = 2.4
    g.lineCap = g.lineJoin = 'round'
    g.stroke(new Path2D(GLYPHS[name]))
    g.restore()
  }
  const middle = rowsCentre(a), half = (SLOTS * a.spacing) / 2

  for (const row of ROWS) {
    const z = a.z[row], across = rowCentre(a, row), notch = 0.16
    const x0 = across - half - 0.04, x1 = across + half + 0.04, z0 = z - DEPTH + 0.06, z1 = z + DEPTH + 0.04
    // A frame with its corners cut, as the panels of the interface have
    const frame = () => {
      g.moveTo(x0 + notch, z0); g.lineTo(x1 - notch, z0); g.lineTo(x1, z0 + notch); g.lineTo(x1, z1 - notch)
      g.lineTo(x1 - notch, z1); g.lineTo(x0 + notch, z1); g.lineTo(x0, z1 - notch); g.lineTo(x0, z0 + notch); g.closePath()
    }
    stroke(CUT, 0.07, frame)
    stroke(METAL, 0.026, frame)
    glyph(row.endsWith('melee') ? 'swords' : 'bow', x0 + 0.42, z, 0.62, CUT)
    glyph(row.endsWith('melee') ? 'swords' : 'bow', x1 - 0.42, z, 0.62, CUT)
  }

  // The line between the armies: two cuts and a chain of lozenges, open at the medallion
  const z = a.middle, reach = [region.x, region.x + region.width], ring = 0.5
  for (const side of [-1, 1]) {
    const from = side < 0 ? reach[0] : middle + ring, to = side < 0 ? middle - ring : reach[1]
    for (const off of [-0.11, 0.11]) stroke(CUT, 0.04, () => { g.moveTo(from, z + off); g.lineTo(to, z + off) })
    for (let x = middle + side * (ring + 0.2); side < 0 ? x > reach[0] : x < reach[1]; x += side * 0.3) {
      g.fillStyle = METAL
      g.beginPath(); g.moveTo(x - 0.075, z); g.lineTo(x, z - 0.05); g.lineTo(x + 0.075, z); g.lineTo(x, z + 0.05); g.closePath(); g.fill()
    }
  }
  stroke(CUT, 0.08, () => g.arc(middle, z, ring, 0, Math.PI * 2))
  stroke(METAL, 0.04, () => g.arc(middle, z, ring, 0, Math.PI * 2))
  stroke(CUT, 0.03, () => g.arc(middle, z, ring - 0.09, 0, Math.PI * 2))
  glyph('swords', middle, z, 0.66, METAL)
  return canvas
}
