/*
 * The stone of the hall, painted once on the GPU when the scene opens: no picture to download, and
 * each frame only reads it. In the cards' own way: hard tones of one ramp, a checker where two meet,
 * grain, chips and cracks at the size of the figures' pixels. All of it from fixed numbers: the hall is
 * the same in every match.
 */
import * as THREE from 'three'

const COMMON = `
precision highp float;
varying vec2 vUv;
uniform vec2 uSize; // in texels
uniform vec4 uRegion; // the corner and the size it covers, in units of the world
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float clouds(vec2 p) { return noise(p) * 0.5 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 1.7) * 0.2; }
/* The ramp of the stone: cold and never black at the bottom, warm at the top */
vec3 ramp(float t) {
  int i = int(clamp(t, 0.0, 7.0));
  if (i == 0) return vec3(0.066, 0.060, 0.074);
  if (i == 1) return vec3(0.104, 0.094, 0.104);
  if (i == 2) return vec3(0.150, 0.134, 0.134);
  if (i == 3) return vec3(0.202, 0.180, 0.168);
  if (i == 4) return vec3(0.258, 0.229, 0.205);
  if (i == 5) return vec3(0.325, 0.288, 0.248);
  if (i == 6) return vec3(0.408, 0.360, 0.300);
  return vec3(0.510, 0.450, 0.366);
}
/* A tone between two of the ramp is a checker of both */
float checker(float t, vec2 cell) { return floor(t) + step(mod(cell.x + cell.y, 2.0) < 0.5 ? 0.34 : 0.66, fract(t)); }
/* Slabs in courses: x, y the course's own; returns how far from the joint, and which one (id) */
float slab(vec2 p, float tall, float wide, float uneven, out vec2 id, out vec2 from) {
  float course = floor(p.y / tall);
  float shift = hash(vec2(course, 3.7)) * wide;
  float i = floor((p.x + shift) / wide);
  float left = i * wide + (hash(vec2(i, course)) - 0.5) * uneven * wide;
  float right = (i + 1.0) * wide + (hash(vec2(i + 1.0, course)) - 0.5) * uneven * wide;
  float x = p.x + shift;
  if (x < left) { i -= 1.0; right = left; left = i * wide + (hash(vec2(i, course)) - 0.5) * uneven * wide; }
  else if (x > right) { i += 1.0; left = right; right = (i + 1.0) * wide + (hash(vec2(i + 1.0, course)) - 0.5) * uneven * wide; }
  id = vec2(i, course);
  float y = p.y - course * tall;
  from = vec2(x - left, y); // from the corner the light comes from
  return min(min(x - left, right - x), min(y, tall - y));
}`

/** How a half of the floor can be laid (boards.js says which board lays it so); the hall's own is the first. */
export const TILES = ['slabs', 'flags', 'iron', 'long', 'ash', 'black', 'vault', 'marble', 'sky', 'moss']

/** The floor: slabs, the rows and the middle line cut into them (uMarks), the dark by the wall and the altars. */
export const FLOOR = `${COMMON}
uniform sampler2D uMarks; // r: cut into the stone; g: metal set in the cut
uniform sampler2D uArt; // what the boards of each side paint on their half
uniform vec4 uAltars; // x, z of theirs, z of mine, radius
uniform float uWall, uMiddle;
uniform vec2 uTile; // how each half is laid (TILES): theirs, mine
uniform vec3 uTintT, uTintM; // the colour of the stone of each half
/* Slabs all alike, each under the other */
float square(vec2 p, vec2 size, out vec2 id, out vec2 from) {
  id = floor(p / size);
  from = p - id * size;
  return min(min(from.x, size.x - from.x), min(from.y, size.y - from.y));
}
void main() {
  vec2 cell = floor(vUv * uSize);
  vec2 p = uRegion.xy + (cell + 0.5) / uSize * uRegion.zw;
  bool own = p.y > uMiddle;
  int tile = int((own ? uTile.y : uTile.x) + 0.5);
  vec2 id, from;
  // base: the tone of the stone; vary: from one slab to another; cloud: inside each; cracks: how many slabs have one
  float edge, base = 3.0, vary = 1.5, cloud = 2.2, cracks = 0.38, joint = 0.02;
  if (tile == 1) { edge = square(p, vec2(0.9), id, from); base = 2.9; vary = 1.1; cracks = 0.2; }
  else if (tile == 2) { edge = square(p + vec2(0.3, 0.0), vec2(1.64, 1.1), id, from); base = 2.3; vary = 0.7; cloud = 1.3; cracks = 0.0; joint = 0.03; }
  else if (tile == 3) { edge = slab(p.yx + vec2(40.0, 40.0), 0.62, 2.2, 0.4, id, from); base = 3.1; vary = 1.2; }
  else if (tile == 4) { edge = slab(p + vec2(0.0, 40.0), 0.74, 1.12, 0.45, id, from); base = 2.6; cracks = 0.75; }
  else if (tile == 5) { edge = square(p, vec2(1.3, 0.92), id, from); base = 1.5; vary = 0.5; cloud = 1.2; cracks = 0.12; }
  else if (tile == 6) { edge = square(p, vec2(0.56), id, from); base = 2.7; vary = 1.0; cloud = 1.5; cracks = 0.1; joint = 0.018; }
  else if (tile == 7) { edge = square(p, vec2(0.62), id, from); base = mod(id.x + id.y, 2.0) < 0.5 ? 4.6 : 3.2; vary = 0.5; cloud = 1.1; cracks = 0.0; joint = 0.012; }
  else if (tile == 8) { edge = 1.0; id = vec2(0.0); from = vec2(1.0); base = 1.0; cloud = 2.4; cracks = 0.0; }
  else if (tile == 9) { edge = slab(p + vec2(0.0, 40.0), 0.8, 1.05, 0.7, id, from); base = 2.3; cloud = 3.0; cracks = 0.2; joint = 0.05; }
  else edge = slab(p + vec2(0.0, 40.0), 0.74, 1.12, 0.45, id, from);
  if (tile != 2 && tile != 7) edge += (noise(p * 7.0) - 0.5) * 0.035; // worn edges
  float t = base + (hash(id + 11.0) - 0.5) * vary + (clouds(p * 1.7) - 0.5) * cloud;
  float grain = hash(cell + 0.5);
  t += grain > 0.955 ? 0.9 : grain < 0.07 ? -0.9 : 0.0;
  // A crack here and there, along the noise
  float crack = abs(noise(p * 3.1 + id * 5.0) - 0.5);
  if (hash(id + 4.0) > 1.0 - cracks && crack < 0.018) t -= 1.8;
  // The joint, and the light on the edges it reaches first
  if (edge < joint) t = 0.4;
  else if (edge < joint + 0.035) t += (min(from.x, from.y) < joint + 0.055) ? 1.1 : -1.0;
  vec3 set = vec3(-1.0); // a colour of its own: studs, veins, gold in the joints, stars, moss
  if (tile == 2) {
    // A stud in each corner of the plate
    vec2 corner = min(from, vec2(1.64, 1.1) - from);
    float stud = length(corner - 0.13);
    if (stud < 0.05) t = corner.y < 0.13 ? 4.6 : 3.2;
    else if (stud < 0.07) t = 0.8;
  } else if (tile == 4) {
    // Ash blown against the joints
    float drift = clouds(p * 1.3 + 3.0) + smoothstep(0.2, 0.02, edge) * 0.22;
    if (drift > 0.62 + 0.05 * step(0.5, fract((cell.x + cell.y) * 0.5))) t = 4.2 + (grain - 0.5);
  } else if (tile == 6) {
    if (edge < joint) set = vec3(0.36, 0.255, 0.1) * (0.6 + 0.7 * hash(id + 2.0));
  } else if (tile == 7) {
    t -= smoothstep(0.03, 0.0, abs(noise(p * 2.3 + id * 3.0) - 0.5)) * 0.9; // veins
  } else if (tile == 8) {
    if (grain > 0.9925) set = mix(vec3(0.5, 0.68, 1.0), vec3(1.0, 0.92, 1.0), hash(cell + 3.0)) * (0.55 + 0.6 * hash(cell + 8.0));
  } else if (tile == 9) {
    float moss = clouds(p * 1.5 + 5.0) + smoothstep(0.16, 0.0, edge) * 0.2;
    if (moss > 0.52) {
      float tuft = checker(clamp((noise(p * 9.0) * 0.6 + noise(p * 21.0) * 0.4 + (moss - 0.52) * 0.8) * 3.0, 0.0, 2.9), cell);
      set = tuft < 0.5 ? vec3(0.060, 0.082, 0.050) : tuft < 1.5 ? vec3(0.088, 0.120, 0.064) : vec3(0.128, 0.165, 0.082);
    }
  }
  // What is cut into it: dark in the cut, lit on its far lip
  vec2 one = 1.0 / uSize;
  vec4 mark = texture2D(uMarks, vUv);
  float lip = texture2D(uMarks, vUv - one * vec2(1.0, -1.0)).r - texture2D(uMarks, vUv + one * vec2(1.0, -1.0)).r;
  t += lip * 1.6;
  t = mix(t, min(t, 1.2), mark.r);
  // Darker by the wall and round the altars
  float wall = smoothstep(0.0, 1.5, p.y - uWall);
  float altar = min(length(p - uAltars.xy), length(p - uAltars.xz));
  t -= (1.0 - wall) * 2.2 + (1.0 - smoothstep(uAltars.w, uAltars.w + 0.55, altar)) * 1.8;
  vec3 c = ramp(checker(clamp(t, 0.0, 7.0), cell));
  // Damp in the low places, a little green; polished marble keeps none
  if (tile != 7) c = mix(c, c * vec3(0.82, 0.98, 0.84), smoothstep(0.55, 0.75, clouds(p * 0.6 + 9.0)));
  c *= own ? uTintM : uTintT;
  float low = 0.35 + 0.65 * wall * smoothstep(uAltars.w, uAltars.w + 0.4, altar); // the same dark, for what has a colour of its own
  if (set.r >= 0.0) c = mix(set * low, c, mark.r);
  // What a board paints: worn by the feet and by the joints, and under what is cut
  vec4 art = texture2D(uArt, vUv);
  float worn = (edge < joint ? 0.35 : 1.0) * (grain < 0.12 ? 0.55 : 1.0) * (1.0 - 0.8 * mark.r);
  c = mix(c, art.rgb * (0.5 + 0.09 * t) * low, art.a * 0.8 * worn);
  gl_FragColor = vec4(c, mark.g);
}`

/** The wall at the far end: blocks in courses, a niche behind the rival's hero, damp coming down. */
export const WALL = `${COMMON}
uniform vec3 uTint;
uniform vec4 uNiche; // x, half its width, where its arch springs, 0
void main() {
  vec2 cell = floor(vUv * uSize);
  vec2 p = uRegion.xy + (cell + 0.5) / uSize * uRegion.zw;
  vec2 q = vec2(p.x, 60.0 - p.y); // the light comes from above
  vec2 id, from;
  float edge = slab(q, 0.52, 1.0, 0.4, id, from);
  edge += (noise(p * 8.0) - 0.5) * 0.04;
  float t = 3.1 + (hash(id + 2.0) - 0.5) * 1.9 + (clouds(p * 2.0) - 0.5) * 2.0;
  float grain = hash(cell + 9.5);
  t += grain > 0.95 ? 0.9 : grain < 0.08 ? -0.9 : 0.0;
  if (edge < 0.024) t = 0.3;
  else if (edge < 0.07) t += (from.y < 0.09 || from.x < 0.07) ? 1.3 : -1.2;
  t -= smoothstep(0.5, 0.8, noise(vec2(p.x * 2.4, p.y * 0.35))) * 0.9; // damp, in streaks
  t -= (1.0 - smoothstep(0.0, 0.7, p.y)) * 1.6; // dark where it meets the floor
  // The niche: an arch cut deep, with its own stones around
  vec2 n = vec2(p.x - uNiche.x, p.y - uNiche.z);
  float arch = n.y > 0.0 ? length(n) : abs(n.x);
  if (arch < uNiche.y) t = 0.6 + (clouds(p * 3.0) - 0.5) * 1.4 + smoothstep(uNiche.y - 0.1, uNiche.y, arch) * -0.6;
  else if (arch < uNiche.y + 0.2) {
    float stones = n.y > 0.0 ? atan(n.y, n.x) * 6.5 : p.y * 3.2;
    t = fract(stones) < 0.09 ? 0.5 : 4.3 + (hash(vec2(floor(stones), 5.0)) - 0.5) * 1.6 + (arch < uNiche.y + 0.04 ? 1.2 : 0.0);
  }
  gl_FragColor = vec4(ramp(checker(clamp(t, 0.0, 7.0), cell)) * uTint, 0.0);
}`

const QUAD = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
/*
 * What each one is painted with, by renderer: kept, because the hall is painted again whenever the room it
 * has is another (a window, a panel), and compiling these two took most of that time.
 */
const brushes = new WeakMap()
function brushOf(renderer, fragment, uniforms) {
  if (!brushes.has(renderer)) brushes.set(renderer, new Map())
  const kept = brushes.get(renderer)
  if (!kept.has(fragment)) kept.set(fragment, new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: fragment, depthTest: false, depthWrite: false, uniforms: {} }))
  const material = kept.get(fragment)
  for (const [name, { value }] of Object.entries(uniforms)) (material.uniforms[name] ||= { value }).value = value
  return material
}

/** Has the graphics card compile both ahead, without holding the page: resolves when the hall can be painted at once. */
export function primed(renderer) {
  const scene = new THREE.Scene(), target = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), before = renderer.getRenderTarget()
  for (const fragment of [FLOOR, WALL]) scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), brushOf(renderer, fragment, {})))
  renderer.setRenderTarget(target) // (what it is painted into is part of what is compiled)
  const ready = renderer.compileAsync(scene, new THREE.Camera())
  renderer.setRenderTarget(before)
  return ready.then(() => { target.dispose(); scene.traverse(o => o.geometry?.dispose()) })
}

/** Paints one of them into a texture of its own. region: { x, y, width, height }, in units of the world. */
export function paint(renderer, fragment, region, texels, uniforms = {}) {
  const width = Math.round(region.width * texels), height = Math.round(region.height * texels)
  const target = new THREE.WebGLRenderTarget(width, height, {
    depthBuffer: false, stencilBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.NearestFilter,
    anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
  })
  const material = brushOf(renderer, fragment, { uSize: { value: new THREE.Vector2(width, height) }, uRegion: { value: new THREE.Vector4(region.x, region.y, region.width, region.height) }, ...uniforms })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(quad)
  const before = renderer.getRenderTarget()
  renderer.setRenderTarget(target)
  renderer.render(scene, new THREE.Camera())
  renderer.setRenderTarget(before)
  quad.geometry.dispose()
  return target
}
