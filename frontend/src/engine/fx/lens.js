/*
 * Between the page and the scene. The effects are asked for in the page's pixels (vfx/kit.js), as if
 * they were drawn on glass; here each point of the page becomes a point of the scene, at the depth of
 * what it is about, so that it is drawn in front of what is behind it and behind what is in front. The
 * camera never turns: its right is the world's x.
 */
import { Vector3 } from 'three'

export class Lens {
  constructor() {
    this.eye = new Vector3()
    this.up = new Vector3(0, 1, 0)
    this.back = new Vector3(0, 0, 1) // toward the player
    this.zero = new Vector3() // the way to the page's (0, 0), one unit deep
    this.per = 0.001 // how much of the world a px takes, one unit deep
  }

  /** The camera as it is now, and where the canvas is on the page: { left, top, width, height }. */
  set(camera, page) {
    const m = camera.projectionMatrix.elements
    this.eye.copy(camera.position)
    this.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    this.back.set(0, 0, 1).applyQuaternion(camera.quaternion)
    this.per = 2 / (page.width * m[0])
    // (the camera looks through a window that is not the middle of its picture: m[8], m[9])
    const x = (-1 + m[8]) / m[0] - page.left * this.per, y = (1 + m[9]) / m[5] + page.top * this.per
    this.zero.copy(this.back).multiplyScalar(-1).addScaledVector(this.up, y)
    this.zero.x += x
    return this
  }

  /** The same, kept as it is now: what is drawn later stays where it was put. */
  copy() {
    const kept = new Lens()
    for (const name of ['eye', 'up', 'back', 'zero']) kept[name].copy(this[name])
    kept.per = this.per
    return kept
  }

  /** The point of the scene seen at (x, y) of the page, `depth` ahead. */
  lift(x, y, depth, out = new Vector3()) {
    const { eye, up, zero } = this, dx = x * this.per, dy = y * this.per
    return out.set(eye.x + (zero.x + dx) * depth, eye.y + (zero.y - up.y * dy) * depth, eye.z + (zero.z - up.z * dy) * depth)
  }

  /** How far to the right that point of the scene is. */
  across(x, depth) { return this.eye.x + (this.zero.x + x * this.per) * depth }

  /** How far ahead the floor (or a plane at that height) is seen at (x, y) of the page. */
  floorDepth(x, y, height = 0) {
    const down = this.zero.y - this.up.y * y * this.per
    return down < -0.05 ? (height - this.eye.y) / down : 60
  }

  depthOf(point) { return (this.eye.x - point.x) * this.back.x + (this.eye.y - point.y) * this.back.y + (this.eye.z - point.z) * this.back.z }

  /** Where a point of the scene is seen on the page: { x, y, depth }. */
  see(point) {
    const depth = this.depthOf(point), across = (point.x - this.eye.x) / depth
    const up = ((point.y - this.eye.y) * this.up.y + (point.z - this.eye.z) * this.up.z) / depth
    const zeroUp = this.zero.y * this.up.y + this.zero.z * this.up.z
    return { x: (across - this.zero.x) / this.per, y: (zeroUp - up) / this.per, depth }
  }
}
