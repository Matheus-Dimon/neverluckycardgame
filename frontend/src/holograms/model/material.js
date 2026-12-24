/*
 * How the figures are drawn: one program for all of them. The vertex shader turns each bone about its
 * joint with the pose the stage already writes (body.js, dances.js), pushes the ink out along the
 * smoothed normals and keeps the soles on the floor when the knees give. The fragment shader paints
 * the cards' own colour ramps by light: seven tones, a torch from the top left, a cold dark side, the
 * grain of each material, the face from its atlas and, on top, what the skins do.
 */
import * as THREE from 'three'
import { TONES } from './palette.js'
import { STRIDE } from '../body.js'

const VERT = `
attribute vec4 aData;
uniform float uBend, uTwist, uSway, uBreath, uExtrude, uTop, uHip, uDrift, uLimp, uWag, uNeck, uOutline;
uniform vec3 uArmL, uArmR, uRestL, uRestR;
uniform vec2 uLegs, uWalk, uSquash, uPivot; // uPivot: the z the arms (x) and the legs (y) turn at
uniform float uFloat;
uniform vec4 uPose, uShoulder, uThigh;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vBindN;
varying vec3 vBind;
varying float vY;
varying float vShade;
flat varying vec3 vKind; // ramp, material (-1: the ink), bone

/* Turns about x, y or z through o, the same as rig.js */
void rx(inout vec3 p, inout vec3 n, float a, vec3 o) {
  float c = cos(a), s = sin(a);
  vec3 d = p - o;
  p = o + vec3(d.x, d.y * c - d.z * s, d.y * s + d.z * c);
  n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c);
}
void ry(inout vec3 p, inout vec3 n, float a, vec3 o) {
  float c = cos(a), s = sin(a);
  vec3 d = p - o;
  p = o + vec3(d.x * c + d.z * s, d.y, -d.x * s + d.z * c);
  n = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
}
void rz(inout vec3 p, inout vec3 n, float a, vec3 o) {
  float c = cos(a), s = sin(a);
  vec3 d = p - o;
  p = o + vec3(d.x * c - d.y * s, d.x * s + d.y * c, d.z);
  n = vec3(n.x * c - n.y * s, n.x * s + n.y * c, n.z);
}

void main() {
  vec3 p = position;
  vec3 n = normal;
  int bone = int(aData.x + 0.5);
  float side = (bone == 2 || bone == 3 || bone == 6 || bone == 7 || bone == 14) ? -1.0 : 1.0;
  // A dip: the knees give and the hips come down (a breath only shortens the legs a hair)
  float small_ = min(uPose.y, 0.012);
  float big = uPose.y - small_;
  float beta = acos(clamp(1.0 - big / max(uHip - uThigh.w, 0.05), -1.0, 1.0));
  float thL = sin(uWalk.x + 3.14159) * ${STRIDE.toFixed(2)} * uWalk.y + uLegs.x * 1.15;
  float thR = sin(uWalk.x) * ${STRIDE.toFixed(2)} * uWalk.y + uLegs.y * 1.15;

  if (bone >= 2 && bone <= 5) {
    vec3 a = bone < 4 ? uRestL + uArmL : uRestR + uArmR;
    a = vec3(clamp(a.x, -1.2, 2.9), clamp(a.y, -0.6, 2.5), clamp(a.z, 0.0, 2.5));
    if (bone == 3 || bone == 5) rx(p, n, -a.z, vec3(side * uShoulder.z, uShoulder.w, uPivot.x));
    vec3 shoulder = vec3(side * uShoulder.x, uShoulder.y, uPivot.x);
    rz(p, n, side * a.y, shoulder);
    rx(p, n, -a.x, shoulder);
  } else if (bone >= 6 && bone <= 9) {
    float ph = uWalk.x + (side < 0.0 ? 3.14159 : 0.0);
    float lift = side < 0.0 ? uLegs.x : uLegs.y;
    float th = (side < 0.0 ? thL : thR) + beta;
    float kn = (0.1 + max(0.0, cos(ph))) * 1.15 * uWalk.y + lift * 1.75 + 2.0 * beta;
    // The foot stays flat on the ground while the shin leans
    float sole = 1.0 - smoothstep(uThigh.w - 0.02, uThigh.w + 0.05, position.y);
    rx(p, n, -beta * sole, vec3(side * uThigh.x, uThigh.w, uPivot.y));
    float squash = 1.0 - small_ / max(uHip, 0.1);
    p.y *= squash;
    if (bone == 7 || bone == 9) rx(p, n, kn, vec3(side * uThigh.x, uThigh.y * squash, uPivot.y));
    rx(p, n, -th, vec3(side * uThigh.x, uHip - small_, uPivot.y));
    p.y -= big;
    p.x += uPose.x * clamp(position.y / uHip, 0.0, 1.0);
  } else if (bone == 11) {
    // A skirt or a robe: the front goes with the leg that steps forward, the back with the other
    float th = mix(thL, thR, smoothstep(-0.07, 0.07, p.x)) + beta;
    float front = smoothstep(-0.04, 0.05, p.z);
    float go = th > 0.0 ? mix(0.25, 1.0, front) : mix(1.0, 0.25, front);
    float below = max(uHip - p.y, 0.0);
    rx(p, n, -th * go * smoothstep(0.0, 0.12, below), vec3(0.0, uHip, 0.0));
    p.x += sin(uDrift + below * 6.0) * uLimp * below * 4.0 + uPose.x * clamp(position.y / uHip, 0.0, 1.0);
    p.z += cos(uDrift * 0.8 + below * 5.0) * uLimp * below * 3.0;
    p.y -= uPose.y * smoothstep(0.0, uHip, position.y);
  } else if (bone == 10) {
    // A cape billows out behind, more when running
    float below = max(uShoulder.y - position.y, 0.0);
    float billow = uWalk.y * 0.7 + 0.04 * sin(uDrift * 1.3 + below * 7.0) + uLimp * 4.0 * sin(uDrift + below * 5.0);
    rx(p, n, billow * smoothstep(0.0, 0.5, below), vec3(0.0, uShoulder.y, -0.06));
  } else if (bone == 1) {
    rx(p, n, uPose.w, vec3(0.0, uNeck, 0.0));
    rz(p, n, -uPose.z * 1.2, vec3(0.0, uNeck, 0.0));
  } else if (bone == 13) {
    float along = max(-position.z - 0.06, 0.0);
    p.x += sin(uDrift * 1.6 + along * 9.0) * (uWag + 0.015) * along * 2.5;
  } else if (bone >= 14) {
    ry(p, n, side * (0.1 * sin(uDrift * 1.4) + uWalk.y * 0.25), vec3(side * 0.06, uShoulder.y - 0.05, -0.08));
  }

  // The trunk bends, twists and sways over the hips; what hangs on it goes with it
  if (bone != 12 && (bone < 6 || bone > 9)) {
    float refY = bone == 1 ? uNeck : ((bone >= 2 && bone <= 5) || bone >= 14) ? uShoulder.y : bone == 13 ? uHip : position.y;
    float h = clamp((refY - uHip) / max(uTop - uHip, 0.1), 0.0, 1.0);
    if (bone != 11) {
      p.y -= uPose.y;
      p.x += uPose.x * (1.0 - 1.3 * h);
      p.y += uPose.x * 1.4 * p.x * (1.0 - h);
      p.x *= 1.0 + uBreath * sin(h * 3.14159);
    }
    vec3 hips = vec3(0.0, uHip, uPivot.y);
    rx(p, n, uBend * h, hips);
    ry(p, n, uTwist * h, hips);
    p.x += uSway * h * h;
  }
  // What stands on no legs hovers over its pedestal
  if (bone != 12) p.y += uFloat * (0.8 + 0.2 * sin(uDrift * 1.06));
  if (bone != 12) p.z *= mix(0.25, 1.0, uExtrude);
  else p /= vec3(uSquash.x, uSquash.y, uSquash.x); // the stone does not squash with the figure

  vUv = uv;
  vBind = position;
  vBindN = normal;
  vShade = aData.w;
  vKind = vec3(aData.y, aData.z, aData.x);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vY = world.y;
  vec3 facing = normalize(normalMatrix * n);
  vN = facing;
  vec4 view = viewMatrix * world;
  if (aData.z < -0.5) view.xyz += facing * uOutline * aData.w;
  gl_Position = projectionMatrix * view;
}`

const FRAG = `
uniform highp sampler2D uRamps;
uniform sampler2D uFaces;
uniform vec3 uTint, uRing;
uniform float uAlpha, uFlash, uCharge, uTime, uReveal, uDissolve, uBase, uHeight, uMode, uScan, uTop, uRune, uGrain, uStone;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vBindN;
varying vec3 vBind;
varying float vY;
varying float vShade;
flat varying vec3 vKind;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 tone(float t) { return texelFetch(uRamps, ivec2(int(clamp(t, 0.0, ${(TONES - 1).toFixed(1)})), int(vKind.x + 0.5)), 0).rgb; }
/* A tone from the ramp, blended where two tones meet (a dithered step was tried: it read as noise) */
vec3 shade(float t) { return mix(tone(floor(t)), tone(floor(t) + 1.0), smoothstep(0.3, 0.7, fract(t))); }

void main() {
  float h = (vY - uBase) / uHeight;
  float cut = uReveal * 1.3 - 0.15;
  if (h > cut) discard;
  if (uDissolve > 0.0 && hash(floor(gl_FragCoord.xy / 3.0) + floor(uTime * 24.0)) < uDissolve) discard;
  int mat = int(floor(vKind.y + 0.5));
  if (mat < 0) {
    // The ink goes first when a figure fades
    if (uAlpha < 0.999 || uDissolve > 0.0) discard;
    gl_FragColor = vec4(mix(tone(0.0) * 0.7, vec3(1.0), uFlash), uAlpha);
    return;
  }
  int bone = int(vKind.z + 0.5);
  vec3 n = normalize(vN);
  vec3 L = normalize(vec3(-0.5, 0.6, 0.62));
  float light = clamp((dot(n, L) * 0.5 + 0.5) * vShade, 0.0, 1.0);
  float t = 5.6 * pow(light, 1.55) + 0.35;
  vec3 own = vec3(-1.0); // a colour that replaces the ramp (the painted face, the runes)
  float spec = 0.0;
  // The grain of each material, fainter on a small figure (there it only speckles)
  if (mat == 2) t += uGrain * 0.32 * sin(vUv.x * 62.0 + 2.0 * sin(vUv.y * 17.0));
  else if (mat == 3) t += uGrain * (0.55 * hash(floor(vUv * 110.0)) - 0.28);
  else if (mat == 4 || mat == 5) {
    t = (t - 3.0) * 1.3 + 3.0;
    spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 14.0) * 1.9;
    t += spec - uGrain * step(0.95, noise(vec2(vBind.x * 190.0 + vBind.y * 60.0, vBind.y * 14.0))) * 0.9;
  } else if (mat == 6) t -= uGrain * step(abs(noise(vBind.xy * 46.0) - 0.5), 0.025) * 1.2;
  else if (mat == 7) t += uGrain * (0.7 * noise(vBind.xy * 56.0 + vBind.z * 31.0) - 0.35);
  else if (mat == 9) t = 3.3 + 2.4 * pow(max(n.z, 0.0), 3.0);
  else if (mat == 11) t += uGrain * 0.33 * sin(vBind.x * 260.0 + sin(vBind.y * 70.0) * 2.0);
  else if (mat == 12) t += uGrain * 0.45 * sin(vBind.x * 310.0 + noise(vBind.xy * 24.0) * 4.0);
  else if (mat == 14) t += uGrain * (1.2 * noise(vec2(vBind.x * 140.0, vBind.y * 46.0)) - 0.6);
  else if (mat == 13) {
    // The rune ring on the plinth, in the colour of the side: a thin line and short glyphs outside it
    vec2 cell = floor(vec2(vUv.x * 30.0, vUv.y * 2.0));
    float glyph = step(0.3, hash(cell + 7.0)) * step(0.5, mod(cell.x, 4.0)) * step(vUv.y, 0.62);
    float line = step(0.7, vUv.y);
    own = tone(t * 0.6) * 0.8 + uRing * max(glyph, line) * uRune;
  }
  if (mat == 10 && vBindN.z > 0.2) {
    vec4 f = texture2D(uFaces, vUv);
    float a = f.a * 255.0;
    if (a > 200.0) own = f.rgb; // eyes that give light
    else if (a > 120.0) own = f.rgb * (0.35 + 0.8 * light);
    else if (a > 40.0) t *= f.r;
  }
  vec3 c = own.x >= 0.0 ? own : shade(clamp(t, 0.0, 6.0));
  float lum = dot(c, vec3(0.3, 0.59, 0.11));
  // A narrow light of the side on the upper edge of the silhouette
  float edge = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.0);
  c += uTint * edge * smoothstep(0.05, 0.6, n.y) * 0.45;
  c += uTint * uCharge * (0.12 + edge * 0.6);

  vec2 sp = gl_FragCoord.xy;
  vec2 q = vBind.xy;
  float rim = pow(1.0 - abs(n.z), 2.5);
  bool figure = bone != 12;
  int mode = figure ? int(uMode + 0.5) : 0;
  if (mode == 1) {
    // Frost: the colours go cold, ice glints come and go
    c = mix(c, c * vec3(0.72, 0.95, 1.3) + 0.07, 0.55);
    c += vec3(0.8, 0.95, 1.0) * step(0.986, hash(floor(sp / 2.0) + floor(uTime * 3.0))) * 0.9;
    c += vec3(0.7, 0.9, 1.0) * rim * 0.5;
  } else if (mode == 2) {
    // Void: the outline is eaten away, violet light in the gaps
    float e = noise(q * 42.0 + vec2(0.0, uTime * 1.6));
    if (rim > 0.45 && e > 0.66) discard;
    c = mix(c, c * vec3(0.75, 0.55, 1.2), 0.45) + vec3(0.7, 0.4, 1.0) * rim * (0.4 + e);
  } else if (mode == 3) {
    // Gold: a metallic shine runs across
    float b = fract((q.x + q.y) * 1.3 - uTime * 0.3);
    c = mix(c, c * vec3(1.25, 1.0, 0.55), 0.4) + vec3(1.0, 0.86, 0.45) * smoothstep(0.07, 0.0, abs(b - 0.5)) * (0.35 + lum) * 0.8;
  } else if (mode == 4) {
    // Embers: glowing cracks in the darker parts, breathing
    float k = noise(q * 52.0);
    float crack = smoothstep(0.05, 0.0, abs(k - 0.5));
    c = c * 0.82 + vec3(1.0, 0.42, 0.08) * crack * (0.6 + 0.4 * sin(uTime * 3.0 + k * 9.0)) * (1.2 - lum) * 1.5;
  } else if (mode == 5) {
    // Smoke: the lower part frays into smoke that rises
    float f = noise(vec2(q.x * 24.0, q.y * 24.0 - uTime * 1.3));
    float low = 1.0 - clamp(q.y / (uTop * 0.3), 0.0, 1.0);
    if (f < low * 0.8) discard;
    c = mix(c, vec3(0.62, 0.55, 0.72), low * 0.6) + vec3(1.0, 0.55, 0.2) * rim * 0.35;
  } else if (mode == 6) {
    // Flames lick up the silhouette
    float f = noise(vec2(q.x * 30.0, q.y * 16.0 - uTime * 3.2));
    c += vec3(1.0, 0.35, 0.08) * rim * (0.6 + f) * 1.3 + vec3(1.0, 0.6, 0.2) * smoothstep(0.62, 1.0, f) * 0.3;
  } else if (mode == 7) {
    // Sun: radiance from the edges, warm bands rising
    float b = fract(q.y * 1.4 - uTime * 0.25);
    c = c * 1.08 + vec3(1.0, 0.85, 0.45) * (rim * 0.95 + smoothstep(0.1, 0.0, abs(b - 0.5)) * 0.28);
  } else if (mode == 8) {
    // Astral: a sky of stars inside the dark parts of the figure
    vec2 cell = floor(sp / 2.0);
    float s = step(0.991, hash(cell)) * (0.5 + 0.5 * sin(uTime * 4.0 + hash(cell + 3.0) * 20.0));
    c = mix(c, c * vec3(0.7, 0.8, 1.35), 0.32) + vec3(0.92, 0.88, 1.0) * s * (1.1 - lum) * 2.2 + vec3(0.5, 0.6, 1.0) * rim * 0.4;
  } else if (mode == 9) {
    // Emerald: a green shimmer, like light through leaves
    float b = sin(q.x * 30.0 + q.y * 24.0 - uTime * 2.0) * 0.5 + 0.5;
    c = mix(c, c * vec3(0.85, 1.22, 0.85), 0.35) + vec3(0.5, 1.0, 0.6) * (b * rim * 0.6 + b * 0.06);
  }
  // The scan of the hologram's own frame only
  if (uScan > 1.5) c *= 0.975 + 0.025 * sin(vY * 0.8 * uScan - uTime * 5.0);
  float born = 1.0 - smoothstep(0.0, 0.05, abs(h - cut));
  c += uTint * born * step(uReveal, 0.999) * 1.6;
  c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * vec3(0.95, 0.9, 0.82), uStone); // turned to stone as it dies
  c = mix(c, vec3(1.0), uFlash);
  gl_FragColor = vec4(c, uAlpha);
}`

const nearest = (texture) => {
  texture.magFilter = texture.minFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
  return texture
}

/** The colour ramps and the faces (build.js, texturePixels), made once for the renderer. */
export function modelTextures({ ramps, faces }) {
  return {
    ramps: nearest(new THREE.DataTexture(ramps, TONES, ramps.length / 4 / TONES)),
    faces: nearest(new THREE.DataTexture(faces.data, faces.width, faces.height)),
  }
}

export function modelGeometry(body) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(body.position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(body.normal, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(body.uv, 2))
  g.setAttribute('aData', new THREE.BufferAttribute(body.data, 4))
  g.setIndex(new THREE.BufferAttribute(body.index, 1))
  return g
}

/**
 * The uniforms of one figure: those the stage writes for its entry (`shared`: the pose, the arms'
 * rest, the tint, the time...) over the defaults, and its own joints.
 */
export function modelUniforms(shared, textures, body, ring) {
  return {
    uRestL: { value: new THREE.Vector3(...body.rest.l) },
    uRestR: { value: new THREE.Vector3(...body.rest.r) },
    uSquash: { value: new THREE.Vector2(1, 1) },
    uRune: { value: 1 }, uStone: { value: 0 },
    uOutline: { value: 1.2 },
    uGrain: { value: 1 },
    ...shared,
    uRamps: { value: textures.ramps },
    uFaces: { value: textures.faces },
    uShoulder: { value: new THREE.Vector4(...body.shoulder) },
    uThigh: { value: new THREE.Vector4(...body.thigh) },
    uNeck: { value: body.neck },
    uPivot: { value: new THREE.Vector2(...body.pivot) },
    uFloat: { value: body.float },
    uRing: { value: new THREE.Color(ring) },
  }
}

export const modelMaterial = (uniforms) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: true, side: THREE.FrontSide,
})
