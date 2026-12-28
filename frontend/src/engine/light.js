/*
 * The light of the scene: one warm light from the top left, as in the cards' drawings, a cold fill on
 * the side it does not reach (never pure black), and the torches, which only add their warmth near
 * them. One text of GLSL for everything that stands in the scene, and its uniforms.
 */
import * as THREE from 'three'

export const TORCHES = 4
const unit = (v) => { const l = Math.hypot(...v); return v.map(x => x / l) }
/** Toward the light that shades what stands on the floor. */
const KEY = unit([-0.5, 0.66, 0.68])
/** Where the shadows go: steeper than the light, so that a shadow stays by its own figure. */
export const SHADOW = unit([0.46, -1, -0.2])

const vec = (v) => `vec3(${v.map(x => x.toFixed(4)).join(', ')})`

export const lightUniforms = () => ({
  nlTorch: { value: Array.from({ length: TORCHES }, () => new THREE.Vector4(0, -100, 0, 0)) }, // place, strength
  nlHaze: { value: new THREE.Vector4(0.075, 0.07, 0.09, 0) }, // the colour of the far end; w: the z where it starts
  nlHazeDepth: { value: 6 },
})

export const LIGHT = `
uniform vec4 nlTorch[${TORCHES}];
uniform vec4 nlHaze;
uniform float nlHazeDepth;
vec3 nlKeyDir() { return ${vec(KEY)}; }
/* How much of the torches gets to a place, facing n */
float nlTorches(vec3 at, vec3 n) {
  float sum = 0.0;
  for (int i = 0; i < ${TORCHES}; i++) {
    vec3 to = nlTorch[i].xyz - at;
    float far = dot(to, to);
    sum += nlTorch[i].w * (0.4 + 0.6 * max(dot(to / sqrt(far + 0.01), n), 0.0)) / (1.0 + 0.32 * far);
  }
  return sum;
}
/* The air between: the far end of the hall goes toward the colour of its fog */
vec3 nlAir(vec3 c, vec3 at, float much) { return mix(c, nlHaze.rgb, much * clamp((nlHaze.w - at.z) / nlHazeDepth, 0.0, 1.0)); }
const vec3 NL_WARM = vec3(1.12, 1.03, 0.9);
const vec3 NL_COLD = vec3(0.74, 0.82, 1.02);
const vec3 NL_FIRE = vec3(1.0, 0.56, 0.22);
/* A miniature: its painted colour, warm where the light falls and cold where it does not */
vec3 nlFigure(vec3 c, vec3 n, vec3 at, float light) {
  vec3 lit = c * mix(NL_COLD, NL_WARM, smoothstep(0.34, 0.62, light));
  lit *= mix(0.6, 1.0, smoothstep(-0.05, 0.42, at.y)); // the dark of its own base at the feet
  lit += c * NL_FIRE * min(nlTorches(at, n), 1.2) * 0.85;
  return nlAir(lit, at, 0.22);
}
`
