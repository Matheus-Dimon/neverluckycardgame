/*
 * How the figures are drawn: one program for all of them. The vertex shader turns each bone about its
 * joint with the pose the stage already writes (body.js, dances.js), pushes the ink out along the
 * smoothed normals and keeps the soles on the floor when the knees give. The fragment shader paints
 * the cards' own colour ramps in hard bands: seven tones, a torch from the top left, a cold dark side,
 * the figure's own pixel art (paint.js) and, on top, what the skins do.
 */
import * as THREE from 'three'
import { TONES } from './palette.js'
import { STRIDE } from '../body.js'
import { BONE } from './rig.js'
import { DOWN_GLSL, downUniforms } from './pose.js'
import { DRESS } from '../dress.js'
import { dyed } from './dye.js'
import { artImage, partsOf } from './sculpt.js'

/* What each look does to the figure itself, by what floats round it (themes.js); and what more on the hero who wears it */
const MODE = { snow: 1, void: 2, coins: 3, embers: 4, smoke: 5, flames: 6, rays: 7, stars: 8, leaves: 9 }
const OWN = { void: 10, stars: 11, leaves: 12 }
export const modeOf = (particles, hero = false) => (hero && OWN[particles]) || MODE[particles] || 0

const VERT = `
attribute vec4 aData;
uniform float uBend, uTwist, uSway, uBreath, uExtrude, uTop, uHip, uDrift, uLimp, uWag, uNeck, uOutline;
uniform vec3 uArmL, uArmR, uRestL, uRestR;
uniform vec2 uLegs, uWalk, uSquash, uPivot; // uPivot: the z the arms (x) and the legs (y) turn at
uniform float uFloat;
uniform vec4 uPose, uShoulder, uThigh;
uniform vec4 uWind; // the wind of the scene (engine/wind.js): which way it goes, in the figure's own x and z, how strong, and the hour of its waves
uniform vec4 uChest; // a breath: how far up the chest, the shoulders and the head are, and how much the chest has filled (engine/breath.js)
varying vec2 vUv;
varying vec3 vN;
varying vec3 vBindN;
varying vec3 vBind;
varying float vY;
varying float vShade;
flat varying vec3 vKind; // ramp, material (-1: the ink), bone
#ifdef NL_SCENE
uniform float uPxAtOne; // the size of a CSS px one unit away from the camera: the ink keeps its width in perspective
uniform vec4 uInk;
varying vec3 vWorld;
varying vec3 vWorldN;
#endif
#if defined(NL_SCENE) || defined(NL_SHADOW)
uniform float uDrawn; // 1: the sword is in the hand; 0: on the back
#endif
#ifdef NL_SHADOW
uniform vec3 uShadowDir; // where the light goes
uniform float uShadowFloor;
#endif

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
${DOWN_GLSL}
/*
 * How far the wind takes a point of a cloth: nothing where it is held (loose: 0) and the most at its free edge (1). The
 * waves run from the one to the other. back: it hangs behind a body, which it cannot go through, and fills away from it.
 */
vec3 blown(float loose, float along, float across, bool back) {
  float wave = 0.62 * sin(uWind.w * 4.3 - along * 8.0 + across * 4.0) + 0.38 * sin(uWind.w * 7.1 - along * 13.0 - across * 6.0);
  float much = uWind.z * loose * loose;
  vec2 go = uWind.xy * much * (0.75 + 0.42 * wave);
  if (back) go.y = min(go.y, 0.0) - much * (0.5 + 0.35 * wave);
  return vec3(go.x, 0.3 * much * loose * (0.8 + 0.2 * wave), go.y);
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
    vec4 rest = bone < 4 ? uDownArmL : uDownArmR;
    a = mix(a, rest.xyz, uDown);
    if (bone == 3 || bone == 5) rx(p, n, -a.z, vec3(side * uShoulder.z, uShoulder.w, uPivot.x));
    vec3 shoulder = vec3(side * uShoulder.x, uShoulder.y, uPivot.x);
    rz(p, n, side * a.y, shoulder);
    rx(p, n, -a.x, shoulder);
    if (bone == 3 || bone == 5) downPlant(p, n, a, side, rest.w, side < 0.0 ? uDownTwist.x : uDownTwist.y);
  } else if (bone >= 6 && bone <= 9) {
    float ph = uWalk.x + (side < 0.0 ? 3.14159 : 0.0);
    float lift = side < 0.0 ? uLegs.x : uLegs.y;
    float th = (side < 0.0 ? thL : thR) + beta;
    float kn = (0.1 + max(0.0, cos(ph))) * 1.15 * uWalk.y + lift * 1.75 + 2.0 * beta;
    th = th * (1.0 - uDown) + (side < 0.0 ? uDownLegs.x : uDownLegs.z);
    kn = kn * (1.0 - uDown) + (side < 0.0 ? uDownLegs.y : uDownLegs.w);
    // The foot stays flat on the ground while the shin leans
    float sole = 1.0 - smoothstep(uThigh.w - 0.02, uThigh.w + 0.05, position.y);
    rx(p, n, -beta * sole * (1.0 - uDown), vec3(side * uThigh.x, uThigh.w, uPivot.y));
    float squash = 1.0 - small_ / max(uHip, 0.1);
    p.y *= squash;
    if (bone == 7 || bone == 9) rx(p, n, kn, vec3(side * uThigh.x, uThigh.y * squash, uPivot.y));
    rx(p, n, -th, vec3(side * uThigh.x, uHip - small_, uPivot.y));
    p.y -= big * (1.0 - uDown) + uDownBody.x;
    p.z += uDownBody.y;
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
    if (uDownTwist.w > 0.0 && uDown > 0.0) downCloth(p, n);
    p += blown(smoothstep(0.08, 1.0, below / max(uHip, 0.1)), below, position.x, false) * vec3(0.17, 0.05, 0.1) * (1.0 - 0.7 * uDown);
  } else if (bone == 10) {
    // A cape billows out behind, more when running
    float below = max(uShoulder.y - position.y, 0.0);
    float billow = uWalk.y * 0.7 + 0.04 * sin(uDrift * 1.3 + below * 7.0) + uLimp * 4.0 * sin(uDrift + below * 5.0);
    rx(p, n, (billow + uDownMore.x) * smoothstep(0.0, 0.5, below), vec3(0.0, uShoulder.y, -0.06));
    p += blown(smoothstep(0.06, 0.95, below / max(uShoulder.y, 0.1)), below, position.x, true) * 0.34 * (1.0 - 0.6 * uDown);
  } else if (bone == 1) {
    rx(p, n, uPose.w * (1.0 - uDown) + uDownBody.w, vec3(0.0, uNeck, 0.0));
    rz(p, n, -uPose.z * 1.2, vec3(0.0, uNeck, 0.0));
  } else if (bone == 13) {
    float along = max(-position.z - 0.06, 0.0);
    p.x += sin(uDrift * 1.6 + along * 9.0) * (uWag + 0.015) * along * 2.5;
  } else if (bone >= 14) {
    vec3 root = vec3(side * 0.06, uShoulder.y - 0.05, -0.08);
    ry(p, n, side * (0.1 * sin(uDrift * 1.4) + uWalk.y * 0.25 + uDownMore.y * 0.5), root);
    rz(p, n, -side * uDownMore.y, root);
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
      // The hips stay; over them the chest, the shoulders and the head, each as far up as its own breath has got
      float up = clamp((refY - uHip) / max(uShoulder.y - uHip, 0.05), 0.0, 1.0);
      float rise = mix(uChest.x * smoothstep(0.0, 0.62, up), uChest.y, smoothstep(0.62, 1.0, up));
      p.y += bone == 1 ? uChest.z : mix(rise, uChest.z, smoothstep(uShoulder.y, max(uNeck, uShoulder.y) + 0.02, refY));
      if (bone == 0) p.xz *= 1.0 + uChest.w * vec2(0.35, 1.0) * sin(up * 3.14159);
    }
    vec3 hips = vec3(0.0, uHip, uPivot.y);
    rx(p, n, uBend * h, hips);
    ry(p, n, uTwist * h, hips);
    p.x += uSway * h * h;
    if (bone != 11) downTrunk(p, n);
  }
  // What stands on no legs hovers over its pedestal
  if (bone != 12) downFloor(p, bone);
  if (bone != 12) p.z *= mix(0.25, 1.0, uExtrude);
  else p /= vec3(uSquash.x, uSquash.y, uSquash.x); // the stone does not squash with the figure

  vUv = uv;
  vBind = position;
  vBindN = normal;
  vShade = aData.w;
  vKind = vec3(aData.y, aData.z, float(bone));
  vec4 world = modelMatrix * vec4(p, 1.0);
  vY = world.y;
#ifdef NL_SHADOW
  // The shadow the figure throws: laid flat on the floor along the light, the ink left out
  world.xyz += uShadowDir * ((world.y - uShadowFloor) / max(-uShadowDir.y, 0.05));
  world.y = uShadowFloor;
#endif
  vec3 facing = normalize(normalMatrix * n);
  vN = facing;
  vec4 view = viewMatrix * world;
#ifdef NL_SCENE
  vWorld = world.xyz;
  vWorldN = normalize(mat3(modelMatrix) * n);
  if (aData.z < -0.5) view.xyz += facing * uOutline * aData.w * uPxAtOne * -view.z;
#else
  if (aData.z < -0.5) view.xyz += facing * uOutline * aData.w;
#endif
  gl_Position = projectionMatrix * view;
#ifdef NL_SCENE
  if (aData.z < -0.5 && uInk.a > 0.0) {
    // An outline that says something is seen round the figure only, and not between its own parts
    vec4 behind = projectionMatrix * (view - vec4(0.0, 0.0, 0.3 * uInk.a, 0.0));
    gl_Position.z = behind.z / behind.w * gl_Position.w;
  }
#endif
  // In a scene the figure stands on the scene's own base, not on its plinth; and the ink throws no shadow
#ifdef NL_SCENE
  if (bone == 12) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#endif
#ifdef NL_SHADOW
  if (bone == 12 || aData.z < -0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#endif
#if defined(NL_SCENE) || defined(NL_SHADOW)
  // The same sword is made twice, in the hand (a quarter over its bone's number) and on the back (a quarter under): one is seen
  float worn = aData.x - float(bone);
  if (abs(worn) > 0.1 && (worn > 0.0) != (uDrawn > 0.5)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#endif
}`

const FRAG = `
#ifdef NL_SCENE
#define ART_BIAS -0.5
#else
#define ART_BIAS -1.0
#endif
uniform highp sampler2D uRamps;
uniform highp sampler2D uSkin; // the figure's own pixel art (paint.js)
uniform sampler2D uArt; // a sculpted figure's pictures (sculpt.js), once they arrive
uniform float uArtReady;
uniform vec3 uTint, uRing, uStoneTint;
uniform float uLive; // 0: nothing moves
uniform float uAlpha, uFlash, uCharge, uTime, uReveal, uDissolve, uBase, uHeight, uMode, uScan, uTop, uRune, uStone;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vBindN;
varying vec3 vBind;
varying float vY;
varying float vShade;
flat varying vec3 vKind;
#ifdef NL_SCENE
varying vec3 vWorld;
varying vec3 vWorldN;
uniform float uQuiet;
uniform vec4 uInk; // what the state of the match gives the outline: its colour, and how much of it
uniform float uDim; // how far it steps back while somebody else is being chosen
#endif

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 tone(float t) { return texelFetch(uRamps, ivec2(int(clamp(t, 0.0, ${(TONES - 1).toFixed(1)})), int(vKind.x + 0.5)), 0).rgb; }

void main() {
  float h = (vY - uBase) / uHeight;
  float cut = uReveal * 1.3 - 0.15;
  if (h > cut) discard;
  if (uDissolve > 0.0 && hash(floor(gl_FragCoord.xy / 3.0) + floor(uTime * 24.0)) < uDissolve) discard;
  int mat = int(floor(vKind.y + 0.5));
  if (mat < 0) {
    // The ink goes first when a figure fades; around a picture, only where it is painted
    if (uAlpha < 0.999 || uDissolve > 0.0) discard;
    if (mat == -2 && uArtReady > 0.5 && texture(uArt, vUv, -1.0).a < 0.5) discard;
#ifdef NL_SCENE
    gl_FragColor = vec4(mix(mix(tone(0.0) * 0.7, uInk.rgb, uInk.a), vec3(1.0), uFlash), uAlpha);
#else
    gl_FragColor = vec4(mix(tone(0.0) * 0.7, vec3(1.0), uFlash), uAlpha);
#endif
    return;
  }
  int bone = int(vKind.z + 0.5);
  vec3 n = normalize(vN);
#ifdef NL_SCENE
  // The light of the scene, the same that lights the floor (engine/light.js)
  vec3 nWorld = normalize(vWorldN);
  vec3 L = normalize(mat3(viewMatrix) * nlKeyDir());
  float light = clamp((dot(n, L) * 0.5 + 0.5) * vShade, 0.0, 1.0);
#else
  vec3 L = normalize(vec3(-0.5, 0.6, 0.62));
  float light = clamp((dot(n, L) * 0.5 + 0.5) * vShade, 0.0, 1.0);
#endif
  vec2 size = vec2(textureSize(uSkin, 0));
  ivec2 cell = ivec2(clamp(vUv * size, vec2(0.0), size - 1.0));
  // Hard bands, as the cards are drawn: a checker of the art's own pixels where two tones meet
  float lit = 5.4 * pow(light, 1.5) + 0.4;
  float t = floor(lit) + step(((cell.x + cell.y) & 1) == 1 ? 0.42 : 0.58, fract(lit));
  vec3 own = vec3(-1.0); // a colour that replaces the ramp (the painted face, the runes)
  float ramp = vKind.x;
  bool metal = mat == 4 || mat == 5;
  if (metal) {
    t = floor((t - 3.0) * 1.3 + 3.5);
    t += step(0.82, pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 8.0)) * 2.0;
  } else if (mat == 9) t = floor(3.5 + 2.4 * pow(max(n.z, 0.0), 3.0));
  else if (mat == 16) {
    // It beats as a heart does, slowly, and its light runs up what gives it
    float hour = uTime * uLive, runs = noise(vec2(vBind.x * 26.0 + vBind.z * 19.0, vBind.y * 15.0 - hour * 1.5));
    t = floor(2.7 + 0.75 * sin(hour * 1.9635) + 1.7 * runs + 1.5 * pow(max(n.z, 0.0), 2.0));
  }
  if (mat == 13) {
    // The rune ring on the plinth, in the colour of the side: a thin line and short glyphs outside it
    vec2 glyphs = floor(vec2(vUv.x * 30.0, vUv.y * 2.0));
    float glyph = step(0.3, hash(glyphs + 7.0)) * step(0.5, mod(glyphs.x, 4.0)) * step(vUv.y, 0.62);
    float line = step(0.7, vUv.y);
    own = tone(t * 0.6) * 0.8 + uRing * max(glyph, line) * uRune;
  } else if (mat == 15) {
    // A sculpted figure: the pixels as drawn, lit in three bands checkered where they meet
    if (uArtReady > 0.5) {
      vec4 art = texture(uArt, vUv, ART_BIAS);
      if (art.a < 0.5) discard;
      vec2 at = floor(vUv * vec2(textureSize(uArt, 0)));
      float turned = dot(n, L) * 0.5 + 0.5 + (mod(at.x + at.y, 2.0) - 0.5) * 0.06;
      own = art.a < 0.9 ? art.rgb * 1.15 : art.rgb * (turned > 0.6 ? 1.18 : turned > 0.36 ? 1.02 : 0.78);
      // The warm light on the far edge, so the figure comes off the dark table
      if (n.x > 0.75 && n.y > -0.5) own = own * 1.2 + vec3(0.055, 0.035, 0.015);
    }
  } else if (mat != 16 && (mat != 10 || vBindN.z > 0.2)) {
    vec4 paint = texelFetch(uSkin, cell, 0);
    if (paint.a > 0.75) own = paint.rgb; // eyes that give light
    else if (paint.a > 0.25) own = paint.rgb * (light > 0.68 ? 1.12 : light > 0.42 ? 0.86 : 0.56);
    else {
      if (paint.r < 0.999) ramp = floor(paint.r * 255.0 + 0.5);
      t += (paint.g * 255.0 - 128.0) / 32.0;
    }
  }
  // The warm light the cards catch on their far edge
  if (mat != 13 && mat != 10 && mat != 15 && mat != 16 && n.x > 0.8 && n.y > -0.5) t += 1.5;
  t = floor(clamp(t, 0.0, 6.0) + 0.5);
  vec3 c = own.x >= 0.0 ? own : texelFetch(uRamps, ivec2(int(t), int(ramp + 0.5)), 0).rgb;
#ifdef NL_SCENE
  if (mat != 13 && mat != 16) c = nlFigure(c, nWorld, vWorld, light);
#endif
  float lum = dot(c, vec3(0.3, 0.59, 0.11));
  // A narrow light of the side on the upper edge of the silhouette
  float edge = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.0);
  c += uTint * edge * smoothstep(0.05, 0.6, n.y) * 0.45;
#ifdef NL_SCENE
  // And a cold one from behind, all round it: who wears black comes off a dark floor
  c += vec3(0.150, 0.158, 0.190) * edge * (0.6 + 0.4 * n.y);
#endif
  c += uTint * uCharge * (0.12 + edge * 0.6);

#ifdef NL_SCENE
  vec2 sp = vBind.xy * 96.0; // the glints and the stars are the figure's own, and go where it goes
#else
  vec2 sp = gl_FragCoord.xy;
#endif
  vec2 q = vBind.xy;
  float rim = pow(1.0 - abs(n.z), 2.5);
  bool figure = bone != 12;
  int mode = figure ? int(uMode + 0.5) : 0;
#ifdef NL_SCENE
  vec3 plain = c;
#endif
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
  } else if (mode == 10) {
    // Zebedelfo of the shadows himself: as the void; besides, the hem comes undone in shadow, veins of light
    // climb the cloth and what is bright in the face beats slowly
    float e = noise(q * 42.0 + vec2(0.0, uTime * 1.6)), low = 1.0 - clamp(q.y / (uTop * 0.24), 0.0, 1.0);
    if (rim > 0.45 && e > 0.66) discard;
    if (noise(vec2(q.x * 26.0 + vBind.z * 9.0, q.y * 18.0 - uTime * 1.1)) < low * 0.62) discard;
    float vein = abs(noise(vec2(q.x * 13.0 + vBind.z * 7.0, q.y * 8.0 - uTime * 0.35)) - 0.5), runs = pow(0.5 + 0.5 * sin(q.y * 7.0 - uTime * 1.9), 3.0);
    bool face = bone == ${BONE.head} && vBind.z > 0.07;
    c = mix(c, c * vec3(0.72, 0.5, 1.22), 0.45);
    if (!face) c = mix(c, vec3(0.03, 0.008, 0.06), low * 0.75) + vec3(0.62, 0.26, 1.0) * (1.0 - smoothstep(0.012, 0.04, vein)) * (0.18 + 0.82 * runs) * (1.05 - lum);
    else c += vec3(0.62, 0.3, 1.0) * smoothstep(0.5, 0.8, lum) * (0.18 + 0.18 * sin(uTime * 1.9635));
    c += vec3(0.7, 0.36, 1.0) * rim * (0.55 + e);
  } else if (mode == 11) {
    // Zebedelfo of the stars himself: a sky inside the dark parts of him, with its clouds of cyan and violet that drift, stars of two
    // sizes and one that falls; none of it over the face
    vec2 cell = floor(sp / 2.0), wide = floor(sp / 7.0), in_ = fract(sp / 7.0) - 0.5;
    bool face = bone == ${BONE.head} && vBind.z > 0.07;
    float dark = face ? 0.0 : clamp(1.15 - lum * 1.7, 0.0, 1.0);
    float s = step(0.986, hash(cell)) * (0.5 + 0.5 * sin(uTime * 4.0 + hash(cell + 3.0) * 20.0));
    float big = step(0.965, hash(wide + 11.0)) * step(min(abs(in_.x), abs(in_.y)), 0.1) * pow(0.5 + 0.5 * sin(uTime * 2.2 + hash(wide) * 40.0), 3.0);
    float cloud = noise(vec2(q.x * 7.0 + vBind.z * 5.0 + uTime * 0.12, q.y * 6.0 - uTime * 0.2)), other = noise(vec2(q.x * 15.0 - uTime * 0.18, q.y * 12.0 + vBind.z * 9.0));
    vec3 sky = mix(vec3(0.05, 0.42, 0.78), vec3(0.55, 0.16, 0.85), smoothstep(0.25, 0.75, other)) * smoothstep(0.42, 0.85, cloud * 0.7 + other * 0.3);
    float falls = smoothstep(0.05, 0.0, abs(fract(q.y * 0.45 + q.x * 0.5 + uTime * 0.16) - 0.5));
    c = mix(c, c * vec3(0.7, 0.8, 1.35), 0.32) + sky * dark * 0.95 + (vec3(0.92, 0.88, 1.0) * s * 2.2 + vec3(1.0, 0.95, 0.8) * big * 1.4) * (face ? 0.0 : 1.1 - lum) + vec3(0.6, 0.85, 1.0) * falls * dark * 0.35;
    c += mix(vec3(0.35, 0.8, 1.0), vec3(0.8, 0.5, 1.0), 0.5 + 0.5 * sin(q.y * 6.0 - uTime * 1.3)) * rim * 0.6;
  } else if (mode == 12) {
    // The lord of the wood himself: sap climbs the cloth in veins that branch, the light that comes through the leaves goes
    // over him in spots, and dew shines on him; none of it over the face
    bool face = bone == ${BONE.head} && vBind.z > 0.07;
    float vein = abs(noise(vec2(q.x * 15.0 + vBind.z * 9.0, q.y * 9.0 - uTime * 0.12)) - 0.5), twig = abs(noise(vec2(q.x * 31.0 - vBind.z * 11.0, q.y * 23.0)) - 0.5), runs = pow(0.5 + 0.5 * sin(q.y * 6.0 - uTime * 1.7), 3.0);
    float spot = smoothstep(0.6, 0.78, noise(vec2(q.x * 8.0 + uTime * 0.22 + vBind.z * 4.0, q.y * 8.0 + uTime * 0.13))), dew = step(0.988, hash(floor(sp / 2.0))) * pow(0.5 + 0.5 * sin(uTime * 2.6 + hash(floor(sp / 2.0) + 4.0) * 40.0), 4.0);
    c = mix(c, c * vec3(0.8, 1.08, 0.86), 0.3);
    if (!face) c += (vec3(0.36, 1.0, 0.5) * (1.0 - smoothstep(0.01, 0.034, vein)) * (0.08 + 0.62 * runs) + vec3(0.85, 1.0, 0.45) * (1.0 - smoothstep(0.01, 0.03, twig)) * runs * 0.16) * max(0.0, 0.8 - lum) + c * vec3(1.0, 1.0, 0.6) * spot * 0.28 + vec3(0.9, 1.0, 0.85) * dew * 0.8;
    c += mix(vec3(0.3, 1.0, 0.5), vec3(0.95, 1.0, 0.5), 0.5 + 0.5 * sin(q.y * 7.0 - uTime * 1.5)) * rim * 0.34;
  }
#ifdef NL_SCENE
  c = mix(plain, c, uQuiet); // a look never speaks louder than the state of the match
#endif
  // The scan of the hologram's own frame only
  if (uScan > 1.5) c *= 0.975 + 0.025 * sin(vY * 0.8 * uScan - uTime * 5.0);
  float born = 1.0 - smoothstep(0.0, 0.05, abs(h - cut));
  c += uTint * born * step(uReveal, 0.999) * 1.6;
  c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * uStoneTint, uStone); // as it dies: stone, ice, ash... (DEATH_LOOK in stage.js)
#ifdef NL_SCENE
  c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * vec3(0.36, 0.38, 0.44), uDim);
#endif
  c = mix(c, vec3(1.0), uFlash);
  gl_FragColor = vec4(c, uAlpha);
}`

const nearest = (texture) => {
  texture.magFilter = texture.minFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
  return texture
}

/** The colour ramps (build.js, texturePixels), made once for the renderer. */
export function modelTextures({ ramps }) {
  return {
    ramps: nearest(new THREE.DataTexture(ramps, TONES, ramps.length / 4 / TONES)),
  }
}

/* The pictures of the sculpted figures, one texture each, filled when the image arrives */
const arts = new Map()

/* A picture in the paint of a skin (dye.js) */
function painted(image, key, skin) {
  const { naturalWidth: width, naturalHeight: height } = image, canvas = Object.assign(document.createElement('canvas'), { width, height })
  const g = canvas.getContext('2d', { willReadFrequently: true })
  g.drawImage(image, 0, 0)
  const picture = g.getImageData(0, 0, width, height)
  dyed(picture, partsOf(key), DRESS[skin].dye)
  return picture
}

function artOf({ art: key, dye }) {
  const id = dye ? `${key}|${dye}` : key
  let art = arts.get(id)
  if (art) return art
  const texture = new THREE.Texture()
  texture.flipY = false
  texture.magFilter = THREE.NearestFilter // crisp pixels up close, smooth when small
  texture.minFilter = THREE.LinearMipmapLinearFilter
  art = { texture: { value: texture }, ready: { value: 0 }, users: 0 }
  arts.set(id, art)
  const image = artImage(key)
  image?.decode().then(() => {
    texture.image = dye ? painted(image, key, dye) : image
    texture.needsUpdate = true
    art.ready.value = 1
    window.dispatchEvent(new Event('scroll')) // a still board draws again (the stage listens for it)
  }, () => {})
  return art
}

/** A figure's own pixel art, uploaded once and shared by every unit of its card. */
export const skinTexture = ({ data, width, height }) => nearest(new THREE.DataTexture(data, width, height))

export function modelGeometry(body) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(body.position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(body.normal, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(body.uv, 2))
  g.setAttribute('aData', new THREE.BufferAttribute(body.data, 4))
  if (body.prop) g.setAttribute('aProp', new THREE.BufferAttribute(body.prop, 1)) // what it holds (pose.js)
  g.setIndex(new THREE.BufferAttribute(body.index, 1))
  if (body.art) {
    // Its picture leaves the GPU with the last shape that wears it
    const art = artOf(body)
    art.users++
    g.addEventListener('dispose', () => { if (--art.users === 0) art.texture.value.dispose() })
  }
  return g
}

/**
 * The uniforms of one figure: those the stage writes for its entry (`shared`: the pose, the arms'
 * rest, the tint, the time...) over the defaults, and its own joints.
 */
export function modelUniforms(shared, textures, body, skin, ring) {
  const art = body.art && artOf(body)
  return {
    uArt: art ? art.texture : { value: null },
    uArtReady: art ? art.ready : { value: 0 },
    uRestL: { value: new THREE.Vector3(...body.rest.l) },
    uRestR: { value: new THREE.Vector3(...body.rest.r) },
    uSquash: { value: new THREE.Vector2(1, 1) },
    uRune: { value: 1 }, uStone: { value: 0 }, uStoneTint: { value: new THREE.Vector3(0.95, 0.9, 0.82) },
    uOutline: { value: 1.2 }, uDrawn: { value: 1 }, uLive: { value: 1 }, uChest: { value: new THREE.Vector4() }, uWind: { value: new THREE.Vector4() },
    ...downUniforms(),
    ...shared,
    uRamps: { value: textures.ramps },
    uSkin: { value: skin },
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

/**
 * The same figure as a miniature of the engine's scene (src/engine): solid, in perspective, lit by the
 * scene. `light`: GLSL with nlKeyDir() and nlFigure(colour, normal, place, light) (engine/light.js).
 */
export const sceneMaterial = (uniforms, light) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: light + FRAG, uniforms, defines: { NL_SCENE: '' }, transparent: false, depthWrite: true, side: THREE.FrontSide,
})

/** The shadow a miniature throws on the floor: its own shape laid flat. `parameters`: how it is blended (the stencil...). */
export const shadowMaterial = (uniforms, parameters = {}) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: 'uniform vec4 uShade; void main() { gl_FragColor = uShade; }', uniforms, defines: { NL_SHADOW: '' },
  transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, ...parameters,
})
