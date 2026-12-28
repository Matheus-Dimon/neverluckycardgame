/*
 * The camera's own movement, round the place the layout gives it (layout.js, fitCamera). It slides a
 * little to the side the pointer is on, the middle of the field staying where it is on the screen: the
 * wall, the rows and the altars pass over each other by their depth, and the rows stay level, since the
 * camera never turns. With no pointer it rests, and the picture is the one the layout worked out. A blow
 * pushes it along its way, and it comes back.
 */
import { Vector3 } from 'three'

/* How far it slides, for its distance to the field: some 8 px at the wall, and as many the other way at the near row */
const MOST = { across: 0.028, along: 0.01 }
const EASE = 0.14 // seconds: how soon it is most of the way there
const NEAR = 0.004 // of the way: too little to be seen
/* A blow: along it, back past where it was, and so on, dying out (as the board of cards, components/CombatFX.jsx) */
const PUSH = [0, 1, -0.65, 0.4, -0.2, 0]
const PUSH_MS = 240

export class Rig {
  constructor(camera) {
    this.camera = camera
    this.position = new Vector3()
    this.right = new Vector3()
    this.up = new Vector3()
    this.offset = { x: 0, y: 0 }
    this.aim = { x: 0, y: 0 }
    this.at = { x: 0, y: 0 }
    this.blow = null
    this.give = { x: 0, y: 0 } // px the picture is off by now
  }

  /** The layout has just placed the camera: from now on this is where it rests. middle: what stays still on the screen. */
  settle(middle) {
    const { camera } = this
    this.position.copy(camera.position)
    this.right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    this.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    this.offset = { x: camera.view.offsetX, y: camera.view.offsetY }
    // How far the middle is, straight ahead, and how many px a unit takes there
    this.depth = new Vector3().copy(middle).sub(camera.position).dot(new Vector3(0, 0, -1).applyQuaternion(camera.quaternion))
    this.per = camera.view.fullHeight / (2 * Math.tan((camera.fov * Math.PI) / 360) * this.depth)
  }

  /** Where the pointer is, from -1 to 1 each way (right and down); 0, 0 without one. */
  look(x, y) {
    this.aim.x = Math.max(-1, Math.min(1, x || 0))
    this.aim.y = Math.max(-1, Math.min(1, y || 0))
  }

  /** A blow: the picture of the field gives way `px` along `angle`. */
  push(px, angle) { this.blow = { x: Math.cos(angle) * px, y: Math.sin(angle) * px * 0.7, start: performance.now() } }

  get pushed() { return !!this.blow }

  get moving() { return Math.abs(this.aim.x - this.at.x) > NEAR || Math.abs(this.aim.y - this.at.y) > NEAR }

  /** The camera where it rests, for whoever works something out of it; lean() puts it back. */
  rest() { this.put(0, 0, { x: 0, y: 0 }) }
  lean() { this.put(this.at.x, this.at.y, this.give) }

  put(x, y, give) {
    const { camera } = this, across = x * MOST.across * this.depth, up = -y * MOST.along * this.depth
    camera.position.copy(this.position).addScaledVector(this.right, across - give.x / this.per).addScaledVector(this.up, up + give.y / this.per)
    camera.view.offsetX = this.offset.x - across * this.per
    camera.view.offsetY = this.offset.y + up * this.per
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  /** `seconds` later. still: it does not slide (reduced motion, the low level). Returns whether the camera moved. */
  update(seconds, still = false) {
    const slid = this.slide(seconds, still), pushed = this.sway()
    if (slid || pushed) this.lean()
    return slid || pushed
  }

  sway() {
    const { blow, give } = this
    if (!blow) return false
    const at = Math.max(0, (performance.now() - blow.start) / PUSH_MS) * (PUSH.length - 1), i = Math.floor(at)
    if (i >= PUSH.length - 1) this.blow = null
    const k = this.blow ? PUSH[i] + (PUSH[i + 1] - PUSH[i]) * (0.5 - 0.5 * Math.cos((at - i) * Math.PI)) : 0
    give.x = blow.x * k
    give.y = blow.y * k
    return true
  }

  slide(seconds, still) {
    if (still) {
      if (!this.at.x && !this.at.y) return false
      this.at.x = this.at.y = 0
    } else {
      if (!this.moving) return false
      const k = 1 - Math.exp(-Math.min(0.1, seconds) / EASE)
      for (const axis of ['x', 'y']) {
        this.at[axis] += (this.aim[axis] - this.at[axis]) * k
        if (Math.abs(this.aim[axis] - this.at[axis]) <= NEAR) this.at[axis] = this.aim[axis]
      }
    }
    return true
  }
}
