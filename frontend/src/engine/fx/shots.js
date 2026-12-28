/*
 * What flies and is an object: the arrow and the stone, solid, in the scene, pointing where they go.
 * An arrow stays for a moment in what it hit, still quivering.
 */
import * as THREE from 'three'
import { LIGHT } from '../light.js'

const VERT = `
attribute vec3 tint;
varying vec3 vColor, vFacing, vAt;
void main() {
  vec4 at = instanceMatrix * vec4(position, 1.0);
  vColor = tint;
  vFacing = normalize(mat3(instanceMatrix) * normal);
  vAt = at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
  vec4 near = projectionMatrix * (viewMatrix * at + vec4(0.0, 0.0, 0.35, 0.0));
  gl_Position.z = near.z / near.w * gl_Position.w; // in front of who it is about to hit
}`
const FRAG = `
${LIGHT}
varying vec3 vColor, vFacing, vAt;
void main() {
  float light = clamp(dot(normalize(vFacing), nlKeyDir()) * 0.5 + 0.5, 0.0, 1.0);
  vec3 c = vColor * mix(NL_COLD, NL_WARM, light) * (0.62 + 0.7 * light);
  gl_FragColor = vec4(c + vColor * nlUpTo(nlTorches(vAt, vFacing), 1.0) * 0.6, 1.0);
}`

/** Several shapes in one, each in its colour. parts: [[geometry, colour, matrix]]. */
function joined(parts) {
  const position = [], normal = [], tint = [], color = new THREE.Color()
  for (const [shape, own, matrix] of parts) {
    const flat = (shape.index ? shape.toNonIndexed() : shape).applyMatrix4(matrix)
    flat.computeVertexNormals()
    color.set(own)
    position.push(...flat.attributes.position.array)
    normal.push(...flat.attributes.normal.array)
    for (let i = 0; i < flat.attributes.position.count; i++) tint.push(color.r, color.g, color.b)
    shape.dispose()
    flat.dispose()
  }
  const geometry = new THREE.BufferGeometry()
  for (const [name, list] of Object.entries({ position, normal, tint })) geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), 3))
  return geometry
}
const placed = (x, turn = [0, 0, 0], scale = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...scale))
const QUARTER = Math.PI / 2

const SHAPES = {
  /** One unit long, its point at x = 0.5. */
  arrow: () => joined([
    [new THREE.CylinderGeometry(0.017, 0.017, 0.86, 5), '#b98d57', placed(-0.03, [0, 0, -QUARTER])],
    [new THREE.ConeGeometry(0.052, 0.17, 4), '#e6ecf2', placed(0.42, [0, 0, -QUARTER])],
    ...[0, 1, 2].map(i => [new THREE.BoxGeometry(0.2, 0.13, 0.008), i ? '#ece2cd' : '#b3382c', placed(-0.4, [(i * Math.PI) / 3, 0, 0])]),
  ]),
  /** One unit across. */
  stone: () => {
    const rock = new THREE.IcosahedronGeometry(0.5, 0), at = rock.attributes.position, own = new Map()
    for (let i = 0; i < at.count; i++) {
      const key = [at.getX(i), at.getY(i), at.getZ(i)].map(v => v.toFixed(3)).join()
      if (!own.has(key)) own.set(key, 0.78 + ((own.size * 37) % 11) * 0.04)
      at.setXYZ(i, at.getX(i) * own.get(key), at.getY(i) * own.get(key), at.getZ(i) * own.get(key))
    }
    return joined([[rock, '#8d867b', placed(0)]])
  },
}
const MOST = { arrow: 24, stone: 8 }
const QUIVER = 0.26, LEAVES = 0.4, SHRINKS = 0.14 // seconds: it trembles, starts to go, is gone
const FORWARD = new THREE.Vector3(1, 0, 0)

export class Shots {
  constructor(light) {
    this.material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...light }, side: THREE.DoubleSide })
    this.meshes = {}
    this.list = []
    this.group = new THREE.Group()
    for (const [kind, shape] of Object.entries(SHAPES)) {
      const mesh = new THREE.InstancedMesh(shape(), this.material, MOST[kind])
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.count = 0
      mesh.visible = false
      mesh.frustumCulled = false
      mesh.renderOrder = 5.6
      this.meshes[kind] = mesh
      this.group.add(mesh)
    }
    this.matrix = new THREE.Matrix4()
    this.turn = new THREE.Quaternion()
    this.spin = new THREE.Quaternion()
    this.scale = new THREE.Vector3()
    this.off = new THREE.Vector3()
  }

  get busy() { return this.list.length > 0 }

  /** One more in flight, unless there are too many. size: of the whole, in the world. */
  add(kind) {
    if (this.list.filter(s => s.kind === kind).length >= MOST[kind]) return null
    const shot = { kind, at: new THREE.Vector3(), way: new THREE.Vector3(1, 0, 0), size: 0, born: performance.now(), stuck: 0 }
    this.list.push(shot)
    return shot
  }

  drop(shot) { this.list = this.list.filter(s => s !== shot) }
  clear() { this.list = [] }

  step(now) {
    this.list = this.list.filter(shot => (shot.stuck ? now - shot.stuck < (LEAVES + SHRINKS) * 1000 : now - shot.born < 4000))
    for (const [kind, mesh] of Object.entries(this.meshes)) {
      let n = 0
      for (const shot of this.list) {
        if (shot.kind !== kind) continue
        const { at, way, size, born, stuck } = shot, age = (now - (stuck || born)) / 1000
        this.turn.setFromUnitVectors(FORWARD, way)
        this.off.set(0, 0, 0)
        let grown = size
        if (kind === 'stone') this.turn.premultiply(this.spin.setFromAxisAngle(this.off.set(0.5, 0.62, 0.6), age * 9)) && this.off.set(0, 0, 0)
        else if (stuck) {
          this.off.set(-way.y, way.x, 0).multiplyScalar(Math.sin(age * 115) * 0.05 * size * Math.max(0, 1 - age / QUIVER) ** 1.5)
          grown *= 1 - Math.max(0, Math.min(1, (age - LEAVES) / SHRINKS))
        }
        this.matrix.compose(this.off.add(at), this.turn, this.scale.setScalar(Math.max(0.0001, grown)))
        mesh.setMatrixAt(n++, this.matrix)
      }
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = true
    }
  }

  dispose() {
    this.group.removeFromParent()
    for (const mesh of Object.values(this.meshes)) { mesh.geometry.dispose(); mesh.dispose() }
    this.material.dispose()
  }
}
