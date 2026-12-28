/*
 * The light of the scene: one warm light from the top left, as in the cards' drawings, a cold fill on
 * the side it does not reach (never pure black), and the torches, which only add their own light near
 * them, each in the colour of its flame. One text of GLSL for everything that stands in the scene, and
 * its uniforms. What bursts in a fight (engine/fx) gives its own light for a moment, falling to nothing
 * at its reach.
 */
import * as THREE from 'three'

export const TORCHES = 4
/** The most lights a fight adds at once (the strongest ones; budget.js says how many at each level). */
export const BLASTS = 3
/** The light a plain flame gives; its strongest part is 1 (so is that of the boards' own flames, boards.js). */
export const FIRE = [1, 0.56, 0.22]
const unit = (v) => { const l = Math.hypot(...v); return v.map(x => x / l) }
/** Toward the light that shades what stands on the floor. */
const KEY = unit([-0.5, 0.66, 0.68])
/** Where the shadows go: steeper than the light, so that a shadow stays by its own figure. */
export const SHADOW = unit([0.46, -1, -0.2])

const vec = (v) => `vec3(${v.map(x => x.toFixed(4)).join(', ')})`

export const lightUniforms = () => ({
  nlTorch: { value: Array.from({ length: TORCHES }, () => new THREE.Vector4(0, -100, 0, 0)) }, // place, strength
  nlFlame: { value: Array.from({ length: TORCHES }, () => new THREE.Vector3(...FIRE)) }, // colour
  nlBlast: { value: Array.from({ length: BLASTS }, () => new THREE.Vector4(0, -100, 0, 0)) }, // place, 1 / reach² (0: none)
  nlBlastLight: { value: Array.from({ length: BLASTS }, () => new THREE.Vector3()) },
  nlHaze: { value: new THREE.Vector4(0.075, 0.07, 0.09, 0) }, // the colour of the far end; w: the z where it starts
  nlHazeDepth: { value: 6 },
})

export const LIGHT = `
uniform vec4 nlTorch[${TORCHES}];
uniform vec3 nlFlame[${TORCHES}];
uniform vec4 nlBlast[${BLASTS}];
uniform vec3 nlBlastLight[${BLASTS}];
uniform vec4 nlHaze;
uniform float nlHazeDepth;
vec3 nlKeyDir() { return ${vec(KEY)}; }
/* The light of the torches, and of what bursts, that gets to a place, facing n */
vec3 nlTorches(vec3 at, vec3 n) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${TORCHES}; i++) {
    vec3 to = nlTorch[i].xyz - at;
    float far = dot(to, to);
    sum += nlFlame[i] * (nlTorch[i].w * (0.4 + 0.6 * max(dot(to / sqrt(far + 0.01), n), 0.0)) / (1.0 + 0.32 * far));
  }
  for (int i = 0; i < ${BLASTS}; i++) {
    if (nlBlast[i].w <= 0.0) continue;
    vec3 to = nlBlast[i].xyz - at;
    float far = dot(to, to), k = max(0.0, 1.0 - far * nlBlast[i].w);
    sum += nlBlastLight[i] * (k * k * (0.45 + 0.55 * max(dot(to / sqrt(far + 0.01), n), 0.0)));
  }
  return sum;
}
float nlMost(vec3 c) { return max(c.r, max(c.g, c.b)); }
/* The same, no stronger than most; and in steps, as the cards' shades are */
vec3 nlUpTo(vec3 fire, float most) { return fire * min(1.0, most / max(nlMost(fire), 0.001)); }
vec3 nlSteps(vec3 fire, float steps) { float much = max(nlMost(fire), 0.001); return fire * (floor(much * steps + 0.5) / steps / much); }
/* The air between: the far end of the hall goes toward the colour of its fog */
vec3 nlAir(vec3 c, vec3 at, float much) { return mix(c, nlHaze.rgb, much * clamp((nlHaze.w - at.z) / nlHazeDepth, 0.0, 1.0)); }
const vec3 NL_WARM = vec3(1.12, 1.03, 0.9);
const vec3 NL_COLD = vec3(0.74, 0.82, 1.02);
/* A miniature: its painted colour, warm where the light falls and cold where it does not */
vec3 nlFigure(vec3 c, vec3 n, vec3 at, float light) {
  vec3 lit = c * mix(NL_COLD, NL_WARM, smoothstep(0.34, 0.62, light));
  lit *= mix(0.6, 1.0, smoothstep(-0.05, 0.42, at.y)); // the dark of its own base at the feet
  lit += c * nlUpTo(nlTorches(at, n), 1.2) * 0.85;
  return nlAir(lit, at, 0.22);
}
`
