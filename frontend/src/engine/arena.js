/*
 * The hall the match is fought in: the floor and the wall (stone.js), what stands in it (props.js), the
 * fire of the torches, the low fog and what floats in the air (motes.js). Each half is of whoever fights
 * from it, laid and lit by the board they wear (boards.js): the rival's goes on up the far wall and its
 * torches, mine reaches the braziers of the middle line. It knows nothing of the match but whose turn it is.
 */
import * as THREE from 'three'
import { BoardLife } from './boardLife.js'
import { boardOf, drawBoards, halvesOf } from './boards.js'
import { SLOTS, heroHeadOf, heroOfSide, rowsCentre, widthOf } from './layout.js'
import { LIGHT, TORCHES } from './light.js'
import { drawMarks } from './marks.js'
import { motes } from './motes.js'
import { relics, spotsOf } from './relics.js'
import { FLOOR, TILES, WALL, paint } from './stone.js'
import { CARRIED, WIND } from './wind.js'
import { flameOnBrazier, flameOnPillar, hall } from './props.js'

const TURN = 0.75 // seconds the light of a new turn takes to run along its half

const PLAIN = `
varying vec2 vUv;
varying vec3 vWorld;
void main() { vUv = uv; vec4 world = modelMatrix * vec4(position, 1.0); vWorld = world.xyz; gl_Position = projectionMatrix * viewMatrix * world; }`

const FLOOR_FRAG = `${LIGHT}
uniform sampler2D uStone, uLife;
uniform vec4 uField; // the middle of the rows, half their reach across and along, the middle line
uniform vec3 uGold, uBlood;
uniform vec2 uTurn; // how lit the metal of each half is: theirs, mine
uniform vec3 uSweep; // the light that runs along the half whose turn begins: how far it has got, which half, how bright its head is
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vec4 stone = texture2D(uStone, vUv);
  // The light falls on the rows; past them the hall goes dark, but never black
  vec2 off = (vWorld.xz - vec2(uField.x, uField.w)) / uField.yz;
  float pool = 1.0 - smoothstep(0.35, 1.7, length(off));
  vec3 c = stone.rgb * mix(NL_COLD * 0.55, NL_WARM * 1.12, pool);
  c += stone.rgb * nlSteps(nlTorches(vWorld, vec3(0.0, 1.0, 0.0)), 9.0) * 2.1;
  float mine = step(uField.w, vWorld.z);
  // From their hero to the other end of their rows: mine from the left, theirs from the right
  float own = 1.0 - abs(uSweep.y - mine), ran = mix(1.0, smoothstep(0.0, 0.8, (uSweep.x - vWorld.x) * (uSweep.y * 2.0 - 1.0)), own);
  float head = own * uSweep.z * exp(-abs(vWorld.x - uSweep.x) * 1.5);
  float lit = 0.34 + 0.5 * mix(uTurn.x, uTurn.y, mine) * ran + head * 1.5;
  c += stone.rgb * mix(uBlood, uGold, mine) * head * smoothstep(0.0, 0.7, abs(vWorld.z - uField.w)) * pool * 1.5; // and the stone under it answers
  // What is alive in each half, over its stone and under the metal; softer where the rows stand
  vec4 life = texture2D(uLife, vUv);
  c = c * (1.0 - life.a) + life.rgb * mix(1.0, 0.72, pool);
  c = mix(c, mix(uBlood, uGold, mine) * lit * (0.55 + 0.55 * pool), stone.a * 0.9);
  gl_FragColor = vec4(nlAir(c, vWorld, 0.5), 1.0);
}`

const WALL_FRAG = `${LIGHT}
uniform sampler2D uStone, uLife;
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vec3 stone = texture2D(uStone, vUv).rgb;
  vec3 c = stone * mix(NL_COLD * 0.75, NL_COLD * 0.4, smoothstep(0.8, 4.0, vWorld.y));
  c += stone * nlSteps(nlTorches(vWorld, vec3(0.0, 0.0, 1.0)), 9.0) * 2.4;
  vec4 life = texture2D(uLife, vUv);
  c = c * (1.0 - life.a) + life.rgb * 0.92;
  gl_FragColor = vec4(nlAir(c, vWorld, 0.3 * (1.0 - life.a)), 1.0);
}`

/* The flames: tongues of fire in four flat colours, redrawn twelve times a second like the sprites */
const FLAME_VERT = `${WIND}
attribute vec4 iFlame; // place, size
attribute vec2 iOwn; // its own beat; whose it is: 0 theirs, 1 mine
uniform vec3 uRight;
uniform float uTime;
varying vec2 vAt;
varying float vSeed;
varying float vWhose;
void main() {
  vAt = position.xy;
  vSeed = iOwn.x;
  vWhose = iOwn.y;
  vec3 world = iFlame.xyz + (uRight * position.x + vec3(0.0, position.y, 0.0)) * iFlame.w;
  // The wind of the hall lays it over: its foot stays, its tip goes, twelve times a second like the rest of it
  float tip = clamp(position.y, 0.0, 1.0), blown = nlWind(floor(uTime * 12.0) / 12.0, iFlame.xz);
  world.xz += NL_WAY * blown * tip * tip * 0.42 * iFlame.w;
  world.y -= blown * tip * tip * 0.1 * iFlame.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}`
const FLAME_FRAG = `
uniform float uTime;
uniform vec3 uFire[8]; // the four colours of theirs, from the heart to the edge, and of mine
varying vec2 vAt;
varying float vSeed;
varying float vWhose;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 p = floor(vAt * vec2(26.0, 26.0) + 0.5) / 26.0; // the size of the figures' pixels
  float t = floor(uTime * 12.0) / 12.0 + vSeed * 9.0;
  float y = clamp(p.y, 0.0, 1.0);
  float sway = (noise(vec2(vSeed * 20.0, t * 1.6)) - 0.5) * 0.35 * y;
  float wide = 0.36 * pow(1.0 - y, 0.75) * smoothstep(-0.02, 0.2, y);
  float edge = noise(vec2(p.x * 7.0 + vSeed * 5.0, p.y * 5.0 - t * 4.0));
  float body = wide * (0.72 + 0.55 * edge) - abs(p.x - sway);
  if (body < 0.0) discard;
  float heat = body / max(wide, 0.02) + (0.35 - y * 0.6);
  gl_FragColor = vec4(uFire[int(vWhose + 0.5) * 4 + (heat > 0.95 ? 0 : heat > 0.6 ? 1 : heat > 0.28 ? 2 : 3)], 1.0);
}`
const GLOW_FRAG = `
uniform vec3 uGlow[2]; // the light theirs gives, and mine
varying vec2 vAt;
varying float vWhose;
void main() {
  float r = length((vAt - vec2(0.0, 0.35)) / vec2(1.0, 1.0));
  float k = pow(max(0.0, 1.0 - r / 1.6), 2.4);
  gl_FragColor = vec4(uGlow[int(vWhose + 0.5)] * k * 0.36, 1.0);
}`

const FOG_FRAG = `${WIND}${CARRIED}
uniform sampler2D uMist;
uniform float uTime, uMuch, uFlat; // uFlat: 1 for the one that lies on the floor
uniform vec2 uTiles;
uniform vec3 uColor;
varying vec2 vUv;
void main() {
  float gone = nlCarried(uTime);
  float a = texture2D(uMist, vUv * uTiles - vec2(gone * 0.05, 0.0)).a * texture2D(uMist, vUv * uTiles * 0.6 - vec2(gone * 0.028, 0.3)).a;
  float in_ = uFlat > 0.5 ? smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x) * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.7, vUv.y) : smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x) * smoothstep(0.0, 0.18, vUv.y) * pow(1.0 - vUv.y, 1.4);
  if (uFlat > 0.5) a = smoothstep(0.14, 0.62, a) * 0.55; // in wisps, with the stone clear between them
  gl_FragColor = vec4(uColor, a * in_ * uMuch);
}`

const flames = (list, fragment, uniforms, quad, blending) => {
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(quad), 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('iFlame', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f => [f.x, f.y, f.z, f.size])), 4))
  geometry.setAttribute('iOwn', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((f, i) => [(i * 0.37) % 1, f.side === 'mine' ? 1 : 0])), 2))
  geometry.instanceCount = list.length
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    vertexShader: FLAME_VERT, fragmentShader: fragment, uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending,
  }))
  mesh.frustumCulled = false
  return mesh
}

/* A canvas laid over the floor, texel by texel; without one, nothing is */
const laid = (canvas) => {
  const t = canvas ? new THREE.CanvasTexture(canvas) : new THREE.DataTexture(new Uint8Array(4), 1, 1)
  t.flipY = t.generateMipmaps = false
  t.minFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

const NOTHING = new THREE.DataTexture(new Uint8Array(4), 1, 1) // of a hall where nobody wears a board
NOTHING.needsUpdate = true

/** The hall for an arrangement of the field. mist: the texture of the fog. */
export class Arena {
  /**
   * reach: { left, right }, how far across the floor is seen (layout.js, reachOf); eye: where the camera
   * is; boards: { mine, theirs }, what each one wears; pictures: what those are painted with (picturesOf).
   */
  constructor(renderer, { layout: a, light, budget, mist, reach, eye, boards = {}, pictures = {} }) {
    this.light = light
    const worn = { theirs: boardOf(boards.theirs), mine: boardOf(boards.mine) }
    const tint = { theirs: new THREE.Vector3(...worn.theirs.tint), mine: new THREE.Vector3(...worn.mine.tint) }
    this.group = new THREE.Group()
    const width = widthOf(a), middle = rowsCentre(a), half = (SLOTS * a.spacing) / 2
    const far = a.z['theirs.ranged'] - 1.15, near = a.z['mine.ranged'] + 2.2
    const left = -width / 2, right = width / 2
    const pillars = [left - 0.62, right + 0.72] // (the niche of their hero is by the right one)
    const braziers = [{ x: left - 0.62, z: a.middle }, { x: right + 0.52, z: a.middle }]
    this.time = { value: 0 }
    this.right = { value: new THREE.Vector3(1, 0, 0) }
    this.turn = new THREE.Vector2(0, 1)
    this.sweep = new THREE.Vector3(0, 1, 0)
    this.ends = { mine: [left - 1, right + 1.6], theirs: [right + 1, left - 1.6] } // from each hero to the last slot of their rows
    this.wall = far

    // The floor
    const region = { x: reach.left, y: far, width: reach.right - reach.left, height: near - far }
    const spots = spotsOf(a, far)
    const over = [drawMarks(a, region, budget.texels), drawBoards(a, region, budget.texels, boards, pictures, spots)].map(laid)
    this.floorStone = paint(renderer, FLOOR, region, budget.texels, {
      uMarks: { value: over[0] }, uArt: { value: over[1] }, uWall: { value: far }, uMiddle: { value: a.middle },
      uTile: { value: new THREE.Vector2(TILES.indexOf(worn.theirs.tile), TILES.indexOf(worn.mine.tile)) }, uTintT: { value: tint.theirs }, uTintM: { value: tint.mine },
    })
    over.forEach(t => t.dispose()) // they are in the stone now
    const face = { x: region.x, y: 0, width: region.width, height: 5 } // (the wall)
    this.life = new BoardLife(renderer, { halves: halvesOf(a, region), boards, region, face, texels: budget.life })
    const ground = new THREE.PlaneGeometry(region.width, region.height)
    ground.rotateX(-Math.PI / 2)
    // The texture's rows go from the far end to the near one
    const uv = ground.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
    ground.translate(region.x + region.width / 2, 0, region.y + region.height / 2)
    const floor = new THREE.Mesh(ground, new THREE.ShaderMaterial({
      vertexShader: PLAIN, fragmentShader: FLOOR_FRAG,
      uniforms: {
        ...light, uStone: { value: this.floorStone.texture }, uLife: { value: this.life.floorOf?.texture || NOTHING }, uField: { value: new THREE.Vector4(middle, half + 1, (near - far) / 2, a.middle) },
        uGold: { value: new THREE.Color('#e0b45a') }, uBlood: { value: new THREE.Color('#c4483a') }, uTurn: { value: this.turn }, uSweep: { value: this.sweep },
      },
    }))
    floor.renderOrder = 0

    // The wall
    const head = heroHeadOf(a, heroOfSide(a, 'theirs')), behind = (far - eye.z) / (head.z - eye.z) // the niche, right behind their head as it is seen
    this.wallStone = paint(renderer, WALL, face, budget.texels * 0.75, { uNiche: { value: new THREE.Vector4(eye.x + (head.x - eye.x) * behind, 0.98, 1.5, 0) }, uTint: { value: tint.theirs } })
    const plane = new THREE.PlaneGeometry(face.width, face.height)
    plane.translate(face.x + face.width / 2, face.height / 2, far)
    const wall = new THREE.Mesh(plane, new THREE.ShaderMaterial({ vertexShader: PLAIN, fragmentShader: WALL_FRAG, uniforms: { ...light, uStone: { value: this.wallStone.texture }, uLife: { value: this.life.wallOf?.texture || NOTHING } } }))
    wall.renderOrder = 0
    this.group.add(floor, wall, hall({ pillars, braziers, wall: far }, light))

    // The fire, and the light it gives
    this.fires = [...braziers.map(b => ({ ...flameOnBrazier(b), side: 'mine' })), ...pillars.map(x => ({ ...flameOnPillar(x, far), side: 'theirs' }))].slice(0, TORCHES)
    this.fires.forEach((f, i) => light.nlFlame.value[i].set(...worn[f.side].light))
    const colors = (list) => ({ value: list.map(c => new THREE.Color(c)) })
    const fire = { uTime: this.time, uRight: this.right, uFire: colors([...worn.theirs.flame, ...worn.mine.flame]), uGlow: { value: [new THREE.Color(...worn.theirs.light), new THREE.Color(...worn.mine.light)] } }
    // What stands on the boards brings its own flames; those only shine, and light nothing
    const stood = relics(spots, boards, light, this.time), burning = [...this.fires, ...(stood?.fires || [])]
    if (stood) this.group.add(stood.mesh)
    const glow = flames([...burning, ...(stood?.glows || [])], GLOW_FRAG, fire, [-1.6, -1.25, 0, 1.6, -1.25, 0, 1.6, 1.95, 0, -1.6, 1.95, 0], THREE.AdditiveBlending)
    const flame = flames(burning, FLAME_FRAG, fire, [-0.5, -0.04, 0, 0.5, -0.04, 0, 0.5, 1, 0, -0.5, 1, 0], THREE.NormalBlending)
    glow.renderOrder = 7
    flame.renderOrder = 8
    this.group.add(glow, flame)

    // The fog, low, by the wall and round the edges: never over the rows
    const air = (r, g, b) => [r * tint.theirs.x, g * tint.theirs.y, b * tint.theirs.z] // their half's own
    light.nlHaze.value.set(...air(0.075, 0.07, 0.09), a.z['theirs.melee'])
    light.nlHazeDepth.value = a.z['theirs.melee'] - far
    this.mists = []
    const sheets = mist ? [{ z: far + 0.5, tall: 1.2, much: 0.8 }, { z: far + 0.95, tall: 0.8, much: 0.65 }, { z: far + 0.25, tall: 1.9, much: 0.5 }] : []
    for (const sheet of sheets) {
      const g = new THREE.PlaneGeometry(region.width, sheet.tall)
      g.translate(region.x + region.width / 2, sheet.tall / 2, sheet.z)
      const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
        vertexShader: PLAIN, fragmentShader: FOG_FRAG, transparent: true, depthWrite: false,
        uniforms: { uMist: { value: mist }, uTime: this.time, uMuch: { value: sheet.much }, uFlat: { value: 0 }, uTiles: { value: new THREE.Vector2(3, 0.6) }, uColor: { value: new THREE.Color(...air(0.36, 0.35, 0.42)) } },
      }))
      mesh.renderOrder = 1
      this.mists.push(mesh)
      this.group.add(mesh)
    }

    // And a thin one on the floor itself, between the rows: under the figures, their marks and their numbers
    if (mist) {
      const from = a.z['theirs.ranged'] - 0.4, to = a.z['mine.ranged'] + 0.7, g = new THREE.PlaneGeometry(region.width, to - from)
      g.rotateX(-Math.PI / 2)
      g.translate(region.x + region.width / 2, 0.008, (from + to) / 2)
      const [r, green, b] = air(0.4, 0.38, 0.43)
      this.low = new THREE.Mesh(g, new THREE.ShaderMaterial({
        vertexShader: PLAIN, fragmentShader: FOG_FRAG, transparent: true, depthWrite: false,
        uniforms: { uMist: { value: mist }, uTime: this.time, uMuch: { value: 0.62 }, uFlat: { value: 1 }, uTiles: { value: new THREE.Vector2(1.1, 0.8) }, uColor: { value: new THREE.Color(r, green, b) } },
      }))
      this.low.renderOrder = 1
      this.group.add(this.low)
    }

    // What floats: the sparks of the fires, and the air of each board
    const halves = Object.values(halvesOf(a, region)).filter(h => worn[h.side].air).map(h => ({ ...h, air: worn[h.side].air }))
    this.air = motes(this.fires.map(f => ({ ...f, colors: worn[f.side].flame.slice(1, 3) })), halves, this.time, region)
    this.group.add(this.air)
    this.setLevel(budget, 1)
    this.update(0, true)
  }

  /** What it costs at each frame, by the level (budget.js). ratio: the canvas's real pixels per CSS px. */
  setLevel(budget, ratio) {
    this.lit = budget.torches
    this.much = budget.motes
    this.mists.forEach((mesh, i) => { mesh.visible = i < budget.fog })
    if (this.low) this.low.visible = budget.fog > 0
    this.air.userData.set(budget.motes, ratio)
  }

  /** Whose turn it is lights the metal of their half: the light runs along it from their hero, unless it is to be there `atOnce`. */
  setTurn(mine, atOnce = false) {
    if (mine === this.mine && !atOnce) return
    this.passed = atOnce || this.mine === undefined ? 1 : 0
    this.mine = mine
    this.shine(this.passed)
  }

  /** Whether the light is still on its way. */
  get turning() { return this.passed < 1 }

  shine(k) {
    const { mine } = this, [from, to] = this.ends[mine ? 'mine' : 'theirs'], fading = 1 - Math.min(1, k * 2)
    this.turn.set(mine ? fading : 1, mine ? 1 : fading)
    this.sweep.set(k < 1 ? from + (to - from) * k : Math.sign(to - from) * 1e3, mine ? 1 : 0, 0.9 * Math.sin(k * Math.PI))
  }

  /** time: in seconds; still: nothing moves (reduced motion, or the low level); seconds: since the last time. */
  update(time, still = false, seconds = 0) {
    if (this.turning) {
      this.passed = still ? 1 : Math.min(1, this.passed + seconds / TURN)
      this.shine(this.passed)
    }
    this.time.value = still ? 2.4 : time
    this.air.visible = !still && this.much > 0
    if (!still || this.stood !== true) this.life.paint(this.time.value) // (who wants nothing to move has it painted once)
    this.stood = still
    this.fires.forEach((f, i) => {
      const flicker = still ? 1 : 0.94 + 0.05 * Math.sin(time * 7.3 + i * 2.1) + 0.04 * Math.sin(time * 12.7 + i * 4.7)
      this.light.nlTorch.value[i].set(f.x, f.y + 0.35, f.z + 0.12, i < this.lit ? 0.92 * flicker : 0)
    })
  }

  dispose() {
    this.group.traverse(o => { o.geometry?.dispose(); o.material?.dispose() })
    this.floorStone.dispose()
    this.wallStone.dispose()
    this.life.dispose()
    this.group.removeFromParent()
  }
}
