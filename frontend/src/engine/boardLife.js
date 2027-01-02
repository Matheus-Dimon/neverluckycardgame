/*
 * What is alive in the boards on sale (boards.js): light, water and fire that move over the floor of whoever
 * wears one and, on the rival's, up the far wall. It is painted into two small pictures (TEXELS) whenever the
 * hall is drawn, and the floor and the wall lay them over their stone (arena.js): it costs the same on any
 * screen, it is made of the same big pixels as the rest and the metal of the rows stays over it. Who wants no
 * movement, or has a slow device, sees it painted once, standing still.
 *
 * Each board says it in two pieces of GLSL, compiled only when somebody wears it:
 *   floor: vec4 life(vec2 p)   p from the middle of its half; y grows toward its own end
 *   wall:  vec4 life(vec2 p)   p.x from the middle of the hall, p.y up from the floor
 * The colour is light already (premultiplied) and the fourth number how much of the stone it covers.
 */
import * as THREE from 'three'

const KIT = `
uniform float T;
uniform vec4 uPart; // where this piece is in the world: from (x, y), and how far
uniform vec4 uHalf; // the middle of the half (x, z), how wide its rows are, the way to its own end
varying vec2 vUv;
#define TAU 6.2831853
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float cloud(vec2 p) { return noise(p) * 0.6 + noise(p * 2.3 + 7.0) * 0.28 + noise(p * 5.1 + 3.0) * 0.12; }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float band(float v, float wide) { return smoothstep(wide, 0.0, abs(v)); }
float beat(float v, float hard) { return pow(0.5 + 0.5 * sin(v), hard); }
float line(vec2 p, vec2 a, vec2 b) { vec2 v = b - a; return length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0)); }
/* A point folded into the first of n equal slices of a turn */
vec2 slice(vec2 p, float n) { float k = TAU / n, a = mod(atan(p.y, p.x) + k * 0.5, k) - k * 0.5; return length(p) * vec2(cos(a), sin(a)); }
/* Broken ground: how far the nearest crack is, and the number of the piece */
vec2 pieces(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float one = 9.0, two = 9.0, who = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), c = i + g, d = g + 0.15 + 0.7 * vec2(hash(c), hash(c + 31.7)) - f;
    float r = dot(d, d);
    if (r < one) { two = one; one = r; who = hash(c + 5.3); } else if (r < two) two = r;
  }
  return vec2(sqrt(two) - sqrt(one), who);
}
/* A glint that is somewhere else each time */
float glints(vec2 p, float size, float few, float fast) {
  vec2 c = floor(p * size), f = fract(p * size) - 0.5;
  float n = hash(c), on = pow(max(0.0, sin(T * fast * (0.6 + n) + n * 90.0)), 8.0) * step(few, n);
  return on * step(min(abs(f.x), abs(f.y)), 0.17) * step(max(abs(f.x), abs(f.y)), 0.48);
}
/* A pointed window: below 0 inside */
float window(vec2 p, float wide, float from, float to) {
  float up = to - wide * 1.5, d = abs(p.x) - wide;
  if (p.y > up) { vec2 q = vec2(abs(p.x) + wide, p.y - up); d = length(q) - wide * 2.0; }
  return max(d, from - p.y);
}`

const MAIN = (wall) => `
void main() {
  vec2 at = uPart.xy + vUv * uPart.zw;
  vec4 c = life(${wall ? 'at' : 'vec2(at.x - uHalf.x, (at.y - uHalf.y) * uHalf.w)'});
  gl_FragColor = clamp(c, 0.0, 1.0);
}`
const VERT = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }'

export const LIFE = {
  /* A lake of black ice: the cracks run with light, the sky of the north goes by in it and a crystal the size of the hall turns. On the wall, the sky itself, behind the icicles */
  board_cripta: {
    floor: `vec4 life(vec2 p) {
      float r = length(p);
      vec2 v = pieces(p * 0.95 + 3.0), w = pieces(p * 2.6 + 9.0);
      float run = beat(r * 1.9 - T * 1.5 + v.y * 3.0, 5.0);
      vec3 c = vec3(0.42, 0.74, 1.0) * (band(v.x, 0.07) * (0.2 + 0.75 * run) + band(w.x, 0.05) * 0.1 * v.y);
      float a = 0.1 + 0.16 * v.y;
      c += vec3(0.05, 0.11, 0.2) * v.y;
      float drift = noise(vec2(p.x * 0.42 + T * 0.07, p.y * 0.2 - T * 0.04)), sky = band(p.y * 0.42 + (drift - 0.5) * 2.6, 0.42) * (0.55 + 0.45 * sin(p.x * 7.0 + noise(p * 2.0) * 5.0));
      c += mix(vec3(0.05, 0.85, 0.66), vec3(0.5, 0.34, 1.0), smoothstep(0.3, 0.7, noise(p * 0.5 - T * 0.09))) * sky * 0.3;
      vec2 q = slice(rot(T * 0.05) * p, 6.0);
      q.y = abs(q.y);
      float star = band(q.y, 0.035) * step(q.x, 2.35);
      for (int i = 0; i < 4; i++) { float from = 0.75 + 0.42 * float(i); star = max(star, band(q.y - (q.x - from) * 1.1, 0.045) * step(from, q.x) * step(q.x, from + 0.36)); }
      star = max(star, band(q.x - 1.62, 0.04) * 0.8);
      c += vec3(0.7, 0.92, 1.0) * star * (0.3 + 0.4 * beat(r * 2.6 - T * 1.3, 3.0));
      c += vec3(0.85, 0.97, 1.0) * glints(p, 6.0, 0.86, 1.5) * 0.9;
      return vec4(c, a);
    }`,
    wall: `vec4 life(vec2 p) {
      vec3 c = vec3(0.0);
      for (int i = 0; i < 3; i++) {
        float n = float(i), fold = noise(vec2(p.x * 0.55 + n * 7.0 + T * 0.1, T * 0.07 + n)), from = 0.75 + 0.55 * n + 0.9 * (fold - 0.5);
        float fall = smoothstep(from, from + 0.1, p.y) * exp(-(p.y - from) * 1.25) * (0.35 + 0.65 * noise(vec2(p.x * 7.0 + fold * 9.0, n * 3.0 + T * 0.4)));
        c += mix(vec3(0.08, 0.95, 0.66), vec3(0.45, 0.3, 1.0), clamp((p.y - from) * 0.75 + n * 0.2, 0.0, 1.0)) * fall * 0.62;
      }
      float a = 0.18;
      // Icicles, from a cornice of ice
      for (int i = 0; i < 2; i++) {
        float size = i == 0 ? 0.36 : 0.21, k = floor(p.x / size + float(i) * 0.5), x = abs(fract(p.x / size + float(i) * 0.5) - 0.5) * 2.0, tall = (0.3 + 0.85 * hash(vec2(k, float(i) + 2.0))) * (i == 0 ? 1.0 : 0.6), top = 2.2;
        float in_ = step(top - tall * (1.0 - x), p.y) * step(p.y, top + 0.7);
        if (in_ > 0.5) { c = mix(vec3(0.16, 0.36, 0.56), vec3(0.72, 0.93, 1.0), step(x, 0.3)) * (0.5 + 0.5 * beat(T * 0.9 + k, 2.0)); a = 0.92; }
      }
      c += vec3(0.8, 0.95, 1.0) * glints(p, 6.5, 0.88, 1.3);
      return vec4(c, a);
    }`,
  },

  /* A crust of iron over a river of lava that never stops, and a ring of sparks at each blow of a hammer nobody sees. On the wall, the mouths of the furnace and two falls of melted iron */
  board_forja: {
    floor: `vec4 life(vec2 p) {
      vec2 way = vec2(T * 0.06, sin(T * 0.1) * 0.2), bent = p + 0.35 * (vec2(noise(p * 0.9 + 4.0), noise(p * 0.9 + 17.0)) - 0.5);
      vec2 v = pieces(bent * 0.82);
      float where = smoothstep(0.34, 0.62, noise(p * 0.42 + 2.0)), wide = 0.05 + 0.17 * where, flow = cloud(bent * 2.4 - way * 9.0);
      float in_ = smoothstep(wide, wide * 0.35, v.x);
      vec3 hot = mix(vec3(0.62, 0.1, 0.01), vec3(1.0, 0.45, 0.06), smoothstep(0.3, 0.6, flow));
      hot = mix(hot, vec3(1.0, 0.86, 0.42), smoothstep(0.58, 0.76, flow));
      float warm = band(v.x, wide * 3.2) * (0.5 + 0.5 * noise(p * 1.4 - T * 0.25));
      vec3 c = hot * in_ * (0.5 + 0.42 * where) + vec3(0.7, 0.16, 0.02) * warm * 0.24;
      // The blow: a ring that runs out, twice and then a rest
      float hour = fract(T * 0.24) * 4.1667, r = length(p * vec2(1.0, 1.15));
      for (int i = 0; i < 2; i++) { float age = hour - 0.55 * float(i); if (age > 0.0 && age < 1.3) c += vec3(1.0, 0.56, 0.16) * band(r - age * 3.6, 0.13) * (1.0 - age / 1.3) * (0.35 + 0.65 * step(0.35, noise(vec2(atan(p.y, p.x) * 9.0, float(i) + floor(T * 0.24))))) * 0.6; }
      c += vec3(1.0, 0.7, 0.3) * glints(p + vec2(0.0, T * 0.3), 4.6, 0.86, 2.6) * 0.7;
      return vec4(c, in_ * 0.72);
    }`,
    wall: `vec4 life(vec2 p) {
      vec3 c = vec3(0.0);
      float a = 0.0, k = floor((p.x + 5.2) / 2.1), x = mod(p.x + 5.2, 2.1) - 1.05;
      // The mouths of the furnace, with the fire behind their bars
      float d = window(vec2(x, p.y), 0.62, 0.25, 2.25);
      if (p.x < 2.9 && d < 0.0) {
        float fire = cloud(vec2(x * 2.4 + k * 5.0, p.y * 1.5 - T * 1.6)) + 0.42 - p.y * 0.24;
        c = mix(vec3(0.3, 0.03, 0.0), vec3(0.95, 0.3, 0.03), smoothstep(0.35, 0.62, fire));
        c = mix(c, vec3(1.0, 0.82, 0.36), smoothstep(0.7, 0.92, fire));
        float bars = max(step(abs(mod(x + 0.155, 0.31) - 0.155), 0.032), step(abs(mod(p.y, 0.62) - 0.31), 0.035));
        c *= 1.0 - 0.9 * bars;
        a = 1.0;
      } else if (p.x < 2.9) {
        float rim = step(d, 0.13);
        c += vec3(1.0, 0.36, 0.06) * exp(-max(d - 0.1, 0.0) * 3.2) * (0.34 + 0.08 * sin(T * 5.0 + k * 2.0)) + vec3(0.3, 0.13, 0.07) * rim;
        a = rim * 0.85;
      }
      // Iron that falls between them
      for (int i = 0; i < 2; i++) {
        float at = i == 0 ? -3.1 : 1.1, wide = 0.085 + 0.02 * sin(p.y * 5.0 + T * 3.0), off = abs(p.x - at - 0.03 * sin(p.y * 3.0 - T * 2.0));
        if (off < wide && p.y < 3.4) { c = mix(vec3(1.0, 0.45, 0.06), vec3(1.0, 0.92, 0.55), step(0.55, noise(vec2(p.x * 22.0, p.y * 3.4 + T * 5.5)))); a = 1.0; }
        else c += vec3(1.0, 0.42, 0.08) * exp(-off * 3.6) * 0.42;
        c += vec3(1.0, 0.6, 0.2) * exp(-length((p - vec2(at, 0.05)) * vec2(1.0, 1.7)) * 3.0) * (0.7 + 0.3 * noise(vec2(T * 6.0, at)));
      }
      return vec4(c, a);
    }`,
  },

  /* Four lanterns of pierced brass swing over it: their stars go over the stone, and moths go round in the light. On the wall, lanterns on every rope */
  board_lanterna: {
    floor: `vec4 life(vec2 p) {
      vec3 c = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), swing = sin(T * 0.8 + n * 1.7);
        vec2 q = p - vec2((n - 1.5) * uHalf.z * 0.27 + swing * 0.28, 0.14 * cos(T * 0.63 + n * 2.1));
        float r = length(q), flick = 0.9 + 0.1 * sin(T * 9.0 + n * 3.0) * sin(T * 5.3 + n);
        c += vec3(1.0, 0.62, 0.22) * exp(-r * r * 0.7) * 0.5 * flick;
        // What is cut in its sides: stars in the first ring, petals in the next, rays in the last
        vec2 s = slice(rot(T * 0.16 * (i == 1 || i == 3 ? -1.0 : 1.0) + n) * q, 8.0), l = slice(rot(0.39 - T * 0.1) * q, 12.0), e = s - vec2(0.72, 0.0), m = l - vec2(1.22, 0.0);
        float cut = step(abs(e.x) + abs(e.y) * 1.3, 0.16) + step(length(m * vec2(1.0, 2.6)), 0.24) + step(abs(l.y), 0.035) * step(1.58, l.x) * step(l.x, 2.15) + step(r, 0.24);
        c += vec3(1.0, 0.78, 0.4) * min(cut, 1.0) * (0.95 - 0.24 * r) * flick;
        // A moth, and its shadow bigger than itself
        vec2 w = q - 0.75 * vec2(cos(T * 1.9 + n * 2.0), sin(T * 2.6 + n)) * (0.7 + 0.3 * sin(T * 0.7 + n));
        float wing = step(length(vec2(abs(w.x) - 0.1 * abs(sin(T * 16.0 + n)), w.y) * vec2(1.0, 1.5)), 0.1);
        c *= 1.0 - 0.7 * wing;
      }
      return vec4(c, 0.0);
    }`,
    wall: `vec4 life(vec2 p) {
      vec3 c = vec3(0.0);
      float a = 0.0;
      for (int j = 0; j < 2; j++) {
        float size = j == 0 ? 1.28 : 0.94, k = floor(p.x / size), x = (fract(p.x / size) - 0.5) * size, own = hash(vec2(k, float(j) + 3.0)), hang = (j == 0 ? 1.05 : 1.5) + 0.62 * own, big = j == 0 ? 0.24 : 0.16;
        float swing = 0.09 * sin(T * (0.9 + own * 0.5) + own * 20.0);
        vec2 q = vec2(x - swing * (3.9 - p.y) * 0.5, p.y - hang);
        float far = length(q), flick = 0.82 + 0.18 * sin(T * 7.0 + own * 40.0);
        vec3 glow = own > 0.7 ? vec3(1.0, 0.4, 0.2) : own > 0.45 ? vec3(1.0, 0.82, 0.42) : vec3(1.0, 0.62, 0.22);
        c += glow * exp(-far * far * (j == 0 ? 3.4 : 6.0)) * 0.46 * flick;
        if (abs(q.x) < 0.017 && q.y > big) { c = vec3(0.16, 0.1, 0.05); a = 0.9; }
        float d = max(abs(q.x) * 1.2, abs(q.y) * 0.86 + abs(q.x) * 0.45);
        if (d < big) {
          bool rib = abs(abs(q.x) - big * 0.38) < 0.016 || abs(abs(q.y) - big * 0.72) < 0.02 || d > big - 0.03;
          c = rib ? vec3(0.34, 0.19, 0.07) : mix(glow, vec3(1.0, 0.95, 0.72), smoothstep(big, 0.0, far)) * flick;
          a = 1.0;
        }
        if (abs(q.x) < 0.03 && q.y < -big && q.y > -big - 0.17) { c = vec3(0.72, 0.16, 0.1); a = 1.0; } // the tassel
      }
      return vec4(c, a);
    }`,
  },

  /* The hall still burns: the windows throw their fire on the floor, and a line of embers eats the carpet of ash and comes back. On the wall, the city in flames beyond the tracery */
  board_salao_cinzas: {
    floor: `vec4 life(vec2 p) {
      vec3 c = vec3(0.0);
      // The windows, leaning as the flames behind them do
      for (int i = -1; i <= 1; i++) {
        float n = float(i), lean = 0.1 * sin(T * 1.3 + n) + 0.04 * sin(T * 4.1 + n * 2.0);
        vec2 q = vec2(p.x - n * uHalf.z * 0.33 + lean * (p.y + 1.0), p.y * -uHalf.w);
        float d = window(vec2(q.x, q.y + 1.75), 0.74, 0.0, 3.1), bars = max(step(abs(q.x), 0.045), step(abs(mod(q.y + 1.75, 0.95) - 0.475), 0.045));
        float fire = 0.55 + 0.45 * noise(vec2(q.x * 2.2 + n * 3.0, q.y * 1.1 + T * 1.5));
        c += mix(vec3(0.95, 0.26, 0.05), vec3(1.0, 0.7, 0.3), fire) * step(d, 0.0) * (1.0 - bars * 0.85) * fire * 0.5 + vec3(0.8, 0.25, 0.06) * exp(-max(d, 0.0) * 3.5) * 0.11;
      }
      // What is left of the carpet, and the edge where it burns
      float n = cloud(p * 0.85 + 6.0) + 0.1 * sin(T * 0.23 + p.x * 0.4), edge = n - 0.52;
      float ash = smoothstep(0.0, 0.05, edge);
      c += vec3(1.0, 0.42, 0.08) * band(edge, 0.016) * (0.6 + 0.4 * noise(p * 6.0 + T * 1.6)) + vec3(0.85, 0.16, 0.02) * band(edge, 0.05) * 0.4;
      c += vec3(1.0, 0.5, 0.16) * step(0.78, noise(p * 7.0)) * ash * beat(T * 1.7 + hash(floor(p * 7.0)) * 30.0, 3.0) * 0.5;
      return vec4(c, ash * 0.36);
    }`,
    wall: `vec4 life(vec2 p) {
      vec3 c = vec3(0.0);
      float a = 0.0, k = floor((p.x + 5.3) / 2.05), x = mod(p.x + 5.3, 2.05) - 1.025, d = window(vec2(x, p.y), 0.78, 0.3, 2.45);
      if (p.x < 2.9) {
        if (d < 0.0) {
          // The sky, the towers, and the fire that goes up between them
          float smoke = cloud(vec2(p.x * 0.9 - T * 0.12, p.y * 0.9 - T * 0.22));
          c = mix(vec3(0.95, 0.42, 0.1), vec3(0.26, 0.05, 0.04), smoothstep(0.6, 2.9, p.y + smoke * 1.1));
          float t = floor(p.x * 3.4), tower = 0.72 + 1.05 * hash(vec2(t, 4.0)) + 0.1 * step(0.5, fract(p.x * 3.4 * 3.0));
          float fire = cloud(vec2(p.x * 2.6, p.y * 1.5 - T * 1.5)) + 0.52 - p.y * 0.32;
          c = mix(c, vec3(1.0, 0.72, 0.28), smoothstep(0.66, 0.84, fire));
          if (p.y < tower) c = vec3(0.1, 0.035, 0.03) + vec3(1.0, 0.5, 0.12) * step(0.8, hash(floor(p * vec2(10.0, 7.0)))) * (0.5 + 0.5 * sin(T * 3.0 + p.x * 20.0)) * step(0.5, p.y);
          float rose = abs(length(vec2(x, p.y - 1.78)) - 0.25);
          float lead = max(max(step(abs(x), 0.035) * step(p.y, 1.53), step(abs(mod(p.y, 0.56) - 0.28), 0.03) * step(p.y, 1.5)), max(step(rose, 0.035), step(abs(abs(x) - 0.39), 0.03) * step(p.y, 1.7)));
          c *= 1.0 - 0.92 * lead;
          a = 1.0;
        } else { c = vec3(1.0, 0.36, 0.08) * exp(-d * 3.6) * (0.3 + 0.06 * sin(T * 4.0 + k)) + vec3(0.2, 0.15, 0.13) * step(d, 0.11); a = step(d, 0.11) * 0.85; }
      }
      return vec4(c, a);
    }`,
  },

  /* A mouth of the night that turns under the rows, with two rings of runes that go against each other, and eyes that open in the dark. On the wall, the biggest of them, which looks round */
  board_sombras: {
    floor: `vec4 life(vec2 p) {
      float r = length(p), a = atan(p.y, p.x), arms = cloud(rot(T * 0.22 + 3.4 / (r + 0.55)) * p * 1.15 + 9.0);
      float night = smoothstep(4.6, 1.2, r), deep = smoothstep(0.42, 0.66, arms);
      vec3 c = vec3(0.34, 0.1, 0.72) * deep * night * 0.62 + vec3(0.72, 0.36, 1.0) * band(arms - 0.6, 0.03) * night * 0.6;
      float cover = night * 0.55 * (1.0 - deep * 0.5);
      for (int i = 0; i < 2; i++) {
        float R = i == 0 ? 1.95 : 2.62, n = i == 0 ? 14.0 : 22.0, turn = a + T * (i == 0 ? 0.16 : -0.1), k = floor(turn / TAU * n), lit = beat(T * 1.1 + hash(vec2(mod(k, n), float(i))) * 40.0, 2.0);
        vec2 q = vec2((fract(turn / TAU * n) - 0.5) * TAU * R / n, r - R);
        float own = hash(vec2(mod(k, n), 7.0 + float(i))), rune = step(abs(q.x), 0.03) * step(abs(q.y), 0.15);
        rune = max(rune, band(q.y - (own > 0.5 ? 1.0 : -1.0) * q.x - 0.05, 0.035) * step(abs(q.x), 0.11) * step(0.0, (own - 0.3) * q.x));
        rune = max(rune, band(q.y + q.x * (own > 0.3 ? 1.0 : 0.3) + 0.06, 0.035) * step(abs(q.x), 0.11));
        float ring = max(band(r - R - 0.24, 0.028), band(r - R + 0.24, 0.028));
        c += vec3(0.84, 0.58, 1.0) * (rune * (0.2 + 0.72 * lit) + ring * 0.42);
      }
      // Eyes: each opens, looks, and is not there any more
      vec2 g = p * vec2(0.62, 0.8), cell = floor(g), f = (fract(g) - 0.5) / vec2(0.62, 0.8);
      float own = hash(cell + 2.0), open = smoothstep(0.55, 0.8, sin(T * (0.35 + own * 0.3) + own * 50.0)) * step(0.5, own);
      vec2 e = f - 0.25 * vec2(hash(cell) - 0.5, hash(cell + 9.0) - 0.5);
      float lid = 0.17 * open * (1.0 - pow(abs(e.x) / 0.32, 2.0));
      if (abs(e.y) < lid && abs(e.x) < 0.32) { vec2 i = e - vec2(0.09 * sin(T * 0.9 + own * 9.0), 0.0); c = length(i) < 0.045 || abs(i.x) < 0.022 ? vec3(0.02, 0.0, 0.04) : length(i) < 0.13 ? vec3(0.9, 0.55, 1.0) : vec3(0.36, 0.12, 0.62); cover = 0.95; }
      return vec4(c, cover);
    }`,
    wall: `vec4 life(vec2 p) {
      vec2 q = (p - vec2(-1.0, 1.42)) * 1.25;
      float r = length(q), a = atan(q.y, q.x), smoke = cloud(vec2(a * 1.6 + 5.0, r * 1.3 - T * 0.34)), reach = 2.9 + 1.7 * smoke;
      float dark = smoothstep(reach, reach - 1.6, r);
      vec3 c = vec3(0.3, 0.08, 0.62) * band(r - reach + 1.0, 0.75) * 0.6;
      // Arms that grope along the stone
      float n = floor(p.x * 1.3), arm = 0.0;
      for (int i = -1; i <= 1; i++) { float k = n + float(i), own = hash(vec2(k, 3.0)), high = 1.2 + 1.6 * own, x = (k + 0.5) / 1.3 + 0.24 * sin(p.y * 2.6 + T * (0.7 + own) + own * 20.0) * p.y * 0.5; arm = max(arm, step(abs(p.x - x), 0.11 * (1.0 - p.y / high)) * step(p.y, high)); }
      // The eye
      float blink = smoothstep(0.0, 0.07, abs(fract(T * 0.11) - 0.5)), lid = 0.78 * blink * (1.0 - pow(min(abs(q.x) / 1.6, 1.0), 2.0));
      vec2 look = vec2(0.42 * sin(T * 0.5) * cos(T * 0.17), 0.1 * sin(T * 0.37)), i = q - look;
      float edge = abs(abs(q.y) - lid), in_ = step(abs(q.y), lid) * step(abs(q.x), 1.6);
      c += vec3(0.7, 0.34, 1.0) * exp(-max(edge, 0.0) * 5.0) * step(abs(q.x), 1.7) * 0.5;
      if (in_ > 0.5) {
        float s = length(i), fibre = noise(vec2(atan(i.y, i.x) * 9.0, s * 4.0 - T * 0.8));
        c = vec3(0.13, 0.03, 0.22) + vec3(0.3, 0.06, 0.4) * band(noise(vec2(q.x * 3.0, q.y * 9.0)) - 0.5, 0.06);
        if (s < 0.58) c = mix(vec3(0.46, 0.13, 0.9), vec3(1.0, 0.72, 1.0), fibre * (1.1 - s));
        if (length(i * vec2(3.6, 1.0)) < 0.5) c = vec3(0.01, 0.0, 0.03);
        if (length(i - vec2(-0.17, 0.2)) < 0.075) c = vec3(1.0);
        dark = 1.0;
      } else if (arm > 0.5) { c = vec3(0.035, 0.008, 0.07) + vec3(0.42, 0.16, 0.8) * 0.18; dark = 0.96; }
      // The small ones, all round
      vec2 g = p * vec2(1.1, 1.5), cell = floor(g), f = (fract(g) - 0.5) / vec2(1.1, 1.5);
      float own = hash(cell + 4.0), open = 0.075 * smoothstep(0.3, 0.7, sin(T * (0.5 + own) + own * 60.0)) * step(0.45, own) * step(1.75, abs(q.x));
      if (abs(f.y) < open * (1.0 - pow(abs(f.x) / 0.19, 2.0)) && abs(f.x) < 0.19) { c = abs(f.x - 0.05 * sin(T + own * 9.0)) < 0.022 ? vec3(0.0) : vec3(0.95, 0.66, 1.0); dark = 1.0; }
      return vec4(c, dark * 0.9);
    }`,
  },

  /* Coins under the light of lamps that are never still: a sea of glints, a compass of gold that turns and a beam that looks for what is missing. On the wall, the door of the vault, with its wheels going round */
  board_tesouro: {
    floor: `vec4 life(vec2 p) {
      float r = length(p), heap = smoothstep(0.34, 0.72, noise(p * vec2(0.55, 0.8) + 3.0) + 0.1 * abs(p.x) * 0.35);
      vec2 g = p * 5.2, cell = floor(g), f = fract(g) - 0.5 - 0.22 * (vec2(hash(cell), hash(cell + 7.0)) - 0.5);
      float coin = step(length(f * vec2(1.0, 1.15)), 0.4) * step(1.0 - heap * 0.85, hash(cell + 3.0)), shine = beat(T * 1.6 + hash(cell) * 40.0 - r, 6.0), kind = hash(cell + 11.0);
      vec3 metal = kind > 0.95 ? vec3(0.9, 0.16, 0.14) : kind > 0.91 ? vec3(0.2, 0.55, 1.0) : kind > 0.87 ? vec3(0.16, 0.85, 0.42) : vec3(0.94, 0.63, 0.16);
      vec3 c = metal * coin * ((f.y > 0.0 ? 0.42 : 0.66) + 0.5 * shine) * (length(f) > 0.3 ? 0.62 : 1.0);
      vec2 q = slice(rot(T * 0.07) * p, 8.0), s = slice(rot(-T * 0.11) * p, 32.0);
      float rose = step(abs(q.y), 0.2 * (1.0 - q.x / 2.3)) * step(0.62, q.x) * step(q.x, 2.3), ring = max(band(r - 2.5, 0.045), max(band(r - 0.62, 0.05), band(r - 2.2, 0.03))) + step(abs(s.y), 0.03) * step(2.26, r) * step(r, 2.46);
      c += (vec3(1.0, 0.74, 0.26) * rose * (q.y > 0.0 ? 0.6 : 0.3) + vec3(1.0, 0.82, 0.4) * min(ring, 1.0) * 0.62) * (1.0 - coin) * (0.72 + 0.28 * beat(r * 2.0 - T * 1.2, 3.0));
      float beam = band(p.x + p.y * 0.35 - (fract(T * 0.07) * 2.0 - 1.0) * uHalf.z * 0.95, 0.9);
      c *= 1.0 + 0.9 * beam;
      c += vec3(1.0, 0.95, 0.74) * glints(p, 6.2, 0.84, 1.7) + vec3(1.0, 0.78, 0.35) * beam * 0.07;
      return vec4(c, coin * 0.85);
    }`,
    wall: `vec4 life(vec2 p) {
      vec2 q = (p - vec2(-1.0, 1.2)) * 1.62;
      float r = length(q), a = 0.0, open = 0.5 + 0.5 * sin(T * 0.4);
      vec3 c = vec3(1.0, 0.72, 0.26) * exp(-max(r - 1.5, 0.0) * 1.5) * 0.28;
      // Light that gets out round the door
      float rays = beat(atan(q.y, q.x) * 9.0 + T * 0.35, 3.0) * smoothstep(3.6, 1.5, r) * step(1.5, r);
      c += vec3(1.0, 0.8, 0.38) * rays * (0.2 + 0.24 * open);
      if (r < 1.55) {
        float lit = 0.5 + 0.5 * dot(normalize(q), normalize(vec2(-0.6, 0.8))), bands = r > 1.36 ? 0.95 : r > 1.26 ? 0.3 : r > 0.95 ? 0.66 : r > 0.88 ? 0.28 : 0.5;
        c = mix(vec3(0.3, 0.16, 0.04), vec3(1.0, 0.75, 0.28), bands * (0.35 + 0.75 * lit));
        vec2 b = slice(q, 12.0), s = slice(rot(-T * 0.35) * q, 6.0), g = slice(rot(T * 0.5) * q, 16.0);
        if (length(b - vec2(1.45, 0.0)) < 0.062) c = vec3(1.0, 0.9, 0.6) * (0.5 + 0.5 * lit);
        if (r < 1.24 && r > 0.97 && abs(b.y) > 0.13) c *= 0.55;
        if (r < 0.86) { c = vec3(0.2, 0.1, 0.03); if (r > 0.6 && r < 0.68 + 0.13 * step(abs(g.y), 0.055)) c = vec3(0.86, 0.58, 0.2); if (abs(s.y) < 0.055 && r < 0.64) c = vec3(0.98, 0.76, 0.34) * (0.55 + 0.45 * lit); if (r < 0.22) c = r < 0.12 ? vec3(1.0, 0.24, 0.16) * (0.7 + 0.3 * open) : vec3(1.0, 0.84, 0.42); }
        a = 1.0;
      }
      // Gold up to the knees of the wall, and the small wheels that hold the bolts
      float heap = 0.3 + 0.62 * noise(vec2(p.x * 0.95, 2.0)) + 0.3 * smoothstep(1.4, 3.6, abs(q.x));
      for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0; vec2 w = q - vec2(s * 2.1, 0.45); vec2 g = slice(rot(s * T * 0.75) * w, 10.0); float d = length(w); if (d < 0.42 + 0.1 * step(abs(g.y), 0.075) && d > 0.16) { c = vec3(0.74, 0.48, 0.16) * (d > 0.36 || abs(g.y) < 0.04 ? 1.0 : 0.42); a = 1.0; } }
      if (p.y < heap) {
        vec2 g = p * vec2(8.0, 10.0), cell = floor(g), f = fract(g) - 0.5;
        float n = hash(cell), shine = beat(T * 1.5 + n * 50.0, 8.0);
        c = (n > 0.94 ? vec3(0.95, 0.2, 0.16) : n > 0.89 ? vec3(0.25, 0.62, 1.0) : mix(vec3(0.55, 0.3, 0.06), vec3(1.0, 0.76, 0.28), step(length(f), 0.4) * (0.45 + 0.55 * n))) * (0.72 + 0.28 * smoothstep(heap - 0.5, heap, p.y)) + vec3(1.0, 0.9, 0.6) * shine * 0.6;
        a = 1.0;
      }
      return vec4(c, a);
    }`,
  },

  /* The sun cut in the marble turns at last: two crowns of rays, one against the other, and the gold that runs out from it along the veins. On the wall, the great window, and the day that comes in by it */
  board_solar: {
    floor: `vec4 life(vec2 p) {
      float r = length(p), pulse = beat(r * 1.5 - T * 1.25, 4.0);
      vec2 q = slice(rot(T * 0.09) * p, 16.0), s = slice(rot(-T * 0.06) * p, 24.0), g = slice(rot(T * 0.03) * p, 8.0);
      float a = step(abs(q.y), 0.235 * (1.0 - (q.x - 1.0) / 1.5)) * step(1.0, q.x) * step(q.x, 2.5), b = step(abs(s.y), 0.1 * (1.0 - (s.x - 2.55) / 0.85)) * step(2.55, s.x) * step(s.x, 3.4);
      float rings = max(band(r - 0.95, 0.05), band(r - 2.5, 0.045)) + band(r - 3.5, 0.03);
      vec3 c = vec3(1.0, 0.72, 0.2) * a * (q.y > 0.0 ? 0.66 : 0.36) + vec3(1.0, 0.5, 0.12) * b * (s.y > 0.0 ? 0.62 : 0.34) + vec3(1.0, 0.88, 0.5) * min(rings, 1.0) * 0.52;
      c *= 0.7 + 0.55 * pulse;
      c += vec3(1.0, 0.9, 0.58) * smoothstep(0.92, 0.2, r) * (0.34 + 0.1 * sin(T * 1.6));
      // Gold in the veins of the marble, all the way to the walls
      float vein = band(noise(p * 0.9 + 0.6 * noise(p * 2.2)) - 0.5, 0.022);
      c += vec3(1.0, 0.78, 0.3) * vein * step(2.55, r) * (0.16 + 0.8 * pulse) * 0.7;
      // Beams that pass over it
      c += vec3(1.0, 0.86, 0.52) * (band(sin(p.x * 0.62 + p.y * 0.3 + T * 0.13), 0.3) + band(sin(p.x * 0.41 + p.y * 0.2 - T * 0.09 + 2.0), 0.2)) * 0.08;
      c += vec3(1.0, 0.97, 0.8) * glints(p, 6.0, 0.9, 1.2) * 0.8;
      return vec4(c, (a + b) * 0.3);
    }`,
    wall: `vec4 life(vec2 p) {
      vec2 q = (p - vec2(-1.0, 1.24)) * 1.72;
      float r = length(q), a = 0.0, t = atan(q.y, q.x);
      vec3 c = vec3(1.0, 0.8, 0.4) * (beat(t * 12.0 + T * 0.3, 2.5) * 0.3 + beat(t * 7.0 - T * 0.22, 3.0) * 0.2) * exp(-max(r - 1.4, 0.0) * 0.55);
      if (r < 1.5) {
        vec2 o = slice(q, 12.0), i = slice(rot(T * 0.12) * q, 12.0), m = slice(rot(-T * 0.18) * q, 8.0);
        float k = floor((t / TAU + 0.5) * 12.0);
        vec3 glass = hash(vec2(k, 2.0)) > 0.5 ? vec3(1.0, 0.5, 0.1) : vec3(1.0, 0.84, 0.3);
        c = glass * (0.62 + 0.2 * sin(T * 1.2 + k));
        if (r < 1.0) c = abs(i.y) < 0.17 * (1.05 - i.x) ? vec3(1.0, 0.92, 0.6) : vec3(0.92, 0.36, 0.08);
        if (r < 0.46) c = abs(m.y) < 0.1 && r > 0.3 ? vec3(1.0, 0.62, 0.16) : vec3(1.0, 0.99, 0.86);
        float lead = step(abs(o.y - 0.2 * step(1.0, r) * 0.0), 0.022) * step(1.0, r) + step(abs(r - 1.0), 0.032) + step(abs(r - 1.24), 0.02) + step(abs(r - 0.46), 0.022);
        c *= 1.0 - 0.75 * min(lead, 1.0);
        a = 1.0;
      } else if (r < 1.66) { c = mix(vec3(0.5, 0.3, 0.08), vec3(1.0, 0.82, 0.4), 0.5 + 0.5 * sin(t * 24.0)); a = 1.0; }
      // Two smaller ones at the sides
      float x = abs(p.x + 1.0) - 2.0, d = window(vec2(x, p.y), 0.36, 0.45, 2.1);
      if (p.x < 2.0 && d < 0.0) { float f = floor(p.y * 4.0 + x * 2.0); c = mix(vec3(1.0, 0.56, 0.14), vec3(1.0, 0.9, 0.5), hash(vec2(f, 3.0))) * (0.7 + 0.2 * sin(T + f)) * (1.0 - 0.8 * max(step(abs(x), 0.025), step(abs(fract(p.y * 2.0) - 0.5), 0.06))); a = 1.0; }
      else if (p.x < 2.0) c += vec3(1.0, 0.8, 0.4) * exp(-max(d, 0.0) * 4.0) * 0.3;
      return vec4(c, a);
    }`,
  },

  /* The floor is the sky: clouds that take a year to cross it, worlds that go round in their orbits, a shower of stars. And the wall is not there any more */
  board_astral: {
    floor: `vec4 life(vec2 p) {
      float n = cloud(p * 0.55 + vec2(T * 0.03, -T * 0.02)), m = cloud(p * 0.8 + 11.0 - vec2(T * 0.025, 0.0)), r = length(p);
      vec3 c = vec3(0.1, 0.34, 0.85) * smoothstep(0.42, 0.78, n) * 0.62 + vec3(0.66, 0.16, 0.78) * smoothstep(0.46, 0.8, m) * 0.58 + vec3(1.0, 0.55, 0.75) * smoothstep(0.62, 0.8, n * 0.5 + m * 0.5) * 0.4;
      vec2 s = floor(p * 14.0);
      float star = hash(s);
      c += vec3(0.85, 0.93, 1.0) * step(0.978, star) * (0.3 + 0.7 * beat(T * 2.0 + star * 900.0, 2.0));
      // The orbits, tilted, and who goes by on each
      for (int i = 0; i < 4; i++) {
        float k = float(i), R = 1.15 + 0.68 * k, turn = T * (0.42 - 0.085 * k) * (i == 2 ? -1.0 : 1.0) + k * 1.9;
        vec2 q = p * vec2(1.0, 1.12);
        float run = pow(fract((atan(q.y, q.x) - turn * (i == 2 ? 1.0 : 1.0)) / TAU * (i == 2 ? -1.0 : 1.0)), 3.0);
        c += vec3(1.0, 0.86, 0.55) * band(length(q) - R, 0.03) * (0.16 + 0.6 * run);
        vec2 w = q - R * vec2(cos(turn), sin(turn));
        float big = 0.13 + 0.055 * hash(vec2(k, 8.0)) + (i == 3 ? 0.06 : 0.0), d = length(w);
        vec3 world = i == 0 ? vec3(0.45, 0.9, 1.0) : i == 1 ? vec3(1.0, 0.7, 0.38) : i == 2 ? vec3(0.84, 0.55, 1.0) : vec3(0.5, 0.66, 1.0);
        c += world * exp(-d * 5.5) * 0.4;
        if (d < big) c = world * (dot(w / big, vec2(-0.6, -0.6)) > 0.1 ? 1.0 : 0.45);
        else if (i == 3) c += vec3(1.0, 0.88, 0.66) * band(length(w * rot(0.5) * vec2(1.0, 2.9)) - big * 1.75, 0.06) * 0.8;
      }
      // The sun in the middle of them, and the star that falls
      c += vec3(1.0, 0.9, 0.62) * (step(r, 0.26) + exp(-r * 3.2) * 0.5) * (0.85 + 0.15 * sin(T * 2.0));
      for (int i = 0; i < 2; i++) {
        float age = T * 0.19 + float(i) * 0.5, life_ = fract(age) * 3.2, own = hash(vec2(floor(age), float(i)));
        if (life_ < 1.0) { vec2 to = vec2(uHalf.z * (own - 0.1) - life_ * 5.5, -2.4 + 2.0 * own + life_ * 2.3); c += vec3(0.8, 0.94, 1.0) * band(line(p, to, to + vec2(1.5, -0.63)), 0.05) * smoothstep(1.7, 0.0, length(p - to)) * (1.0 - life_); }
      }
      return vec4(c, 0.42);
    }`,
    wall: `vec4 life(vec2 p) {
      float rip = p.y + 0.55 * (noise(vec2(p.x * 1.6, 4.0)) - 0.5) + 0.22 * (noise(vec2(p.x * 6.0, 9.0)) - 0.5), hole = step(0.42, rip);
      if (hole < 0.5) return vec4(vec3(0.3, 0.5, 1.0) * smoothstep(0.1, 0.42, rip) * 0.3, 0.0);
      float n = cloud(p * 0.75 + vec2(T * 0.035, 2.0)), m = cloud(p * vec2(1.1, 0.9) + 8.0 - vec2(T * 0.03, 0.0));
      vec3 c = vec3(0.015, 0.02, 0.075) + vec3(0.08, 0.3, 0.8) * smoothstep(0.4, 0.8, n) * 0.8 + vec3(0.72, 0.16, 0.74) * smoothstep(0.45, 0.8, m) * 0.75 + vec3(1.0, 0.66, 0.8) * smoothstep(0.6, 0.78, (n + m) * 0.5) * 0.5;
      float star = hash(floor(p * 15.0));
      c += vec3(0.9, 0.95, 1.0) * step(0.972, star) * (0.35 + 0.65 * beat(T * 1.7 + star * 700.0, 2.0)) + vec3(1.0) * glints(p + 3.0, 5.0, 0.88, 0.9);
      // A world with its rings, and its moon
      vec2 q = p - vec2(-3.5, 1.35);
      float d = length(q), ringed = length(rot(0.32) * q * vec2(1.0, 3.6));
      bool before = (rot(0.32) * q).y < 0.0;
      if (d < 0.66) { float l = dot(q / 0.66, vec2(-0.55, 0.6)); c = mix(vec3(0.13, 0.1, 0.4), mix(vec3(0.45, 0.72, 1.0), vec3(0.85, 0.66, 1.0), step(0.5, fract(q.y * 3.6 + 0.3 * noise(vec2(q.x * 2.0 + T * 0.1, q.y * 4.0))))), l > 0.3 ? 1.0 : l > -0.05 ? 0.62 : 0.22); }
      else c += vec3(0.4, 0.66, 1.0) * exp(-(d - 0.66) * 4.5) * 0.4;
      if (ringed > 0.92 && ringed < 1.35 && (before || d > 0.66)) c = mix(c, vec3(1.0, 0.88, 0.66), fract(ringed * 8.0) > 0.35 ? 0.85 : 0.35);
      vec2 o = q - 1.75 * vec2(cos(T * 0.13), 0.28 * sin(T * 0.13));
      if (length(o) < 0.15) c = vec3(0.95, 0.9, 0.82) * (o.x < 0.03 ? 1.0 : 0.5);
      // One galaxy far away
      vec2 g = rot(0.5) * (p - vec2(1.3, 1.6)) * vec2(1.0, 2.0);
      float gr = length(g);
      c += mix(vec3(1.0, 0.86, 0.6), vec3(0.5, 0.6, 1.0), smoothstep(0.0, 0.7, gr)) * exp(-gr * 3.0) * (0.5 + 0.7 * beat(2.0 * atan(g.y, g.x) + 6.0 * log(gr + 0.08) + T * 0.35, 1.5));
      float age = fract(T * 0.14) * 5.0;
      if (age < 1.0) { vec2 to = vec2(3.4 - age * 6.0, 2.5 - age * 1.9); c += vec3(0.85, 0.95, 1.0) * band(line(p, to, to + vec2(1.3, 0.41)), 0.05) * smoothstep(1.5, 0.0, length(p - to)) * (1.0 - age); }
      c += vec3(0.5, 0.75, 1.0) * band(rip - 0.42, 0.07) * 0.9; // the edge of what is left of the stone
      return vec4(c, 0.97);
    }`,
  },

  /* The heart of the wood: light that comes through leaves the wind moves, roots with the sap alight in them and rings where the mushrooms dance. On the wall, the oldest trunk of all, and the moon behind it */
  board_esmeralda: {
    floor: `vec4 life(vec2 p) {
      vec2 wind = vec2(0.3 * sin(T * 0.5), 0.14 * cos(T * 0.41));
      float leaves = cloud(p * 1.05 + wind) * 0.62 + noise(p * 2.7 - wind * 2.0) * 0.38, sun = smoothstep(0.52, 0.66, leaves);
      vec3 c = vec3(0.72, 0.95, 0.36) * sun * 0.24 + vec3(0.06, 0.3, 0.15) * (1.0 - sun) * 0.14;
      float a = 0.0;
      // The roots, and what runs in them
      float n = noise(p * 0.62 + 0.55 * noise(p * 1.5) + 4.0), root = band(n - 0.5, 0.032), twig = band(noise(p * 1.5 + 20.0) - 0.5, 0.022) * step(0.45, noise(p * 0.7 + 3.0));
      float run = beat(p.x * 1.1 + sin(p.y * 1.4) - T * 1.5, 6.0), back = beat(p.x * 1.6 - p.y + T * 1.2, 6.0);
      c += vec3(0.28, 1.0, 0.48) * root * (0.2 + 0.85 * run) + vec3(0.72, 1.0, 0.36) * twig * (0.07 + 0.5 * back);
      a += root * 0.3;
      // Three rings of mushrooms; one after the other, they wake
      for (int i = 0; i < 3; i++) {
        float k = float(i), awake = beat(T * 0.55 - k * 2.1, 3.0), R = i == 1 ? 1.15 : 0.78, count = i == 1 ? 14.0 : 9.0;
        vec2 q = p - vec2((k - 1.0) * uHalf.z * 0.36, i == 1 ? 0.0 : 0.25 * (k - 1.0)), s = slice(rot(0.3 * k) * q, count);
        float r = length(q), cap = length(s - vec2(R, 0.0));
        c += vec3(0.62, 1.0, 0.45) * (band(r - R, 0.3) * 0.22 * awake + smoothstep(R, 0.0, r) * 0.1 * awake);
        if (cap < 0.115) { c = cap < 0.045 ? vec3(1.0, 1.0, 0.84) : mix(vec3(0.16, 0.6, 0.36), vec3(0.8, 1.0, 0.52), 0.35 + 0.65 * awake); a = 0.95; }
        else c += vec3(0.7, 1.0, 0.45) * exp(-cap * 8.0) * (0.14 + 0.4 * awake);
      }
      c += vec3(0.95, 1.0, 0.72) * glints(p, 6.0, 0.89, 1.1) * 0.7;
      return vec4(c, a);
    }`,
    wall: `vec4 life(vec2 p) {
      vec2 q = p - vec2(-1.0, 0.0);
      float a = 0.35, moon = length(p - vec2(0.55, 1.62));
      vec3 c = vec3(0.02, 0.1, 0.06) + vec3(0.5, 0.95, 0.62) * exp(-max(moon - 0.55, 0.0) * 1.3) * 0.34;
      if (moon < 0.56) { c = vec3(0.86, 1.0, 0.82) * (0.84 + 0.16 * step(0.45, noise(p * 4.0))); a = 1.0; }
      // The trunk opens in roots below and in boughs above
      float wide = 0.44 + 0.95 * exp(-p.y * 2.4) + 0.62 * smoothstep(1.4, 2.6, p.y), bark = noise(vec2(q.x * 5.0 + sin(p.y * 1.7), p.y * 0.9));
      float trunk = step(abs(q.x + 0.09 * sin(p.y * 2.0)), wide * (0.9 + 0.2 * noise(vec2(p.y * 3.0, sign(q.x) * 4.0))));
      for (int i = 0; i < 4; i++) { float s = i < 2 ? -1.0 : 1.0, k = i == 0 || i == 2 ? 1.0 : 0.0; vec2 from = vec2(s * 0.25, 1.05 + 0.35 * k), to = vec2(s * (2.3 - 0.5 * k), 1.75 + 0.5 * k); float way = clamp((q.x * s - 0.25) / (2.05 - 0.5 * k), 0.0, 1.0); trunk = max(trunk, step(line(q, from, to) + 0.05 * sin(q.x * 5.0), 0.15 * (1.0 - 0.7 * way))); }
      if (trunk > 0.5) {
        float vein = band(bark - 0.5, 0.05), run = beat(p.y * 2.3 - T * 1.6 + q.x, 5.0);
        c = mix(vec3(0.1, 0.075, 0.045), vec3(0.3, 0.22, 0.12), step(0.52, bark)) + vec3(0.3, 1.0, 0.5) * vein * (0.14 + 0.86 * run);
        // Its heart, in the hollow
        float heart = length((q - vec2(0.0, 1.2)) * vec2(1.5, 1.0));
        if (heart < 0.42) c = mix(vec3(0.9, 1.0, 0.7), vec3(0.12, 0.62, 0.32), smoothstep(0.0, 0.42, heart + 0.05 * sin(T * 2.0))); else c += vec3(0.35, 1.0, 0.5) * exp(-(heart - 0.42) * 5.0) * 0.5;
        a = 1.0;
      }
      // Leaves over all of it, and the vines that hang
      float sway = 0.05 * sin(T * 0.9 + p.x), crown = cloud(vec2(p.x * 1.4 + sway, p.y * 1.5)) + (p.y - 2.1) * 0.55;
      if (crown > 0.5) { float l = hash(floor((p + vec2(sway, 0.0)) * 9.0)); c = mix(vec3(0.03, 0.19, 0.09), vec3(0.22, 0.66, 0.3), l * l) + vec3(0.8, 1.0, 0.5) * step(0.95, l) * beat(T * 1.4 + l * 300.0, 2.0); a = 1.0; }
      float k = floor(p.x * 1.9), own = hash(vec2(k, 6.0)), low = 0.8 + 1.15 * own, x = p.x - (k + 0.5) / 1.9 - 0.07 * sin(T * 0.8 + own * 9.0 + p.y) * (3.2 - p.y);
      if (own > 0.35 && p.y > low && trunk < 0.5) { if (abs(x) < 0.022 || (abs(abs(x) - 0.06) < 0.045 && fract(p.y * 4.2 + own) < 0.34)) { c = vec3(0.14, 0.5, 0.24); a = 1.0; } }
      if (own > 0.35) { float bulb = length(vec2(x, p.y - low + 0.05)); c += vec3(0.82, 1.0, 0.46) * (step(bulb, 0.07) + exp(-bulb * 7.0) * 0.5) * (0.6 + 0.4 * sin(T * 1.8 + own * 30.0)); }
      return vec4(c, a);
    }`,
  },

  /* The garden that took the convent: three roses as wide as a table open one after the other, grass comes up between the flags and the petals cross it with the wind. On the wall, the rose window, lit from the other side, and what climbs up to it */
  board_rosas: {
    floor: `vec4 life(vec2 p) {
      vec2 v = pieces(p * 1.25 + 2.0);
      vec3 c = vec3(0.02, 0.1, 0.04) * noise(p * 1.4) + vec3(0.12, 0.42, 0.16) * band(v.x, 0.1) * 0.5;
      float cover = 0.12 + band(v.x, 0.06) * 0.3;
      // The brambles that join them, and what runs in them
      float n = noise(p * 0.7 + 0.5 * noise(p * 1.6) + 11.0), briar = band(n - 0.5, 0.03);
      c = mix(c, vec3(0.05, 0.2, 0.08) + vec3(1.0, 0.3, 0.4) * beat(p.x * 1.3 + p.y - T * 1.4, 6.0) * 0.8, briar);
      cover = max(cover, briar * 0.8);
      for (int i = 0; i < 3; i++) {
        float k = float(i), R = i == 1 ? 1.6 : 1.02, open = 0.86 + 0.14 * sin(T * 0.5 - k * 2.1);
        vec2 q = p - vec2((k - 1.0) * uHalf.z * 0.36, i == 1 ? 0.0 : 0.3 * (k - 1.0));
        float r = length(q) / (R * open);
        if (r < 1.0) {
          float ring_ = floor(r * 5.0), turn = atan(q.y, q.x) * 5.0 / TAU + ring_ * 0.5 + 0.12 * sin(T * 0.4 + ring_ * 1.7), petal = abs(fract(turn) - 0.5) * 2.0;
          float edge = fract(r * 5.0) + 0.42 * petal * petal;
          vec3 red = mix(vec3(0.34, 0.02, 0.08), vec3(0.98, 0.36, 0.46), smoothstep(0.2, 1.05, edge));
          if (edge > 1.04) red *= 0.3;
          c = red * (0.5 + 0.4 * beat(T * 0.6 - k * 2.1 + r * 3.0, 2.0));
          if (r < 0.14) c = vec3(1.0, 0.86, 0.5);
          cover = 0.92;
        } else c += vec3(1.0, 0.34, 0.44) * exp(-(r - 1.0) * 5.0) * 0.28;
      }
      c += vec3(1.0, 0.74, 0.78) * glints(p - vec2(T * 0.14, T * 0.05), 5.0, 0.86, 1.2) * 0.8;
      return vec4(c, cover);
    }`,
    wall: `vec4 life(vec2 p) {
      vec3 c = vec3(0.04, 0.03, 0.04);
      float a = 0.4;
      vec2 q = p - vec2(0.0, 1.42);
      float r = length(q);
      if (r < 1.12) {
        // The rose window: twelve petals of glass, six of leaf, and its heart
        float turn = T * 0.035;
        vec2 o = rot(turn) * q, s = slice(o, 12.0), l = slice(rot(0.5236) * o, 6.0);
        float petal = length((s - vec2(0.74, 0.0)) * vec2(1.0, 2.0)) - 0.3, inner = length((l - vec2(0.29, 0.0)) * vec2(1.0, 1.5)) - 0.13, n = floor(atan(o.y, o.x) * 12.0 / TAU + 0.5);
        c = vec3(0.07, 0.05, 0.06);
        float lit = 0.62 + 0.38 * beat(T * 0.8 - r * 3.0, 2.0);
        if (petal < 0.0) c = mix(vec3(0.95, 0.12, 0.26), vec3(1.0, 0.6, 0.4), step(0.5, fract(n * 0.5))) * lit * (0.75 + 0.5 * noise(o * 9.0));
        if (inner < 0.0) c = vec3(0.3, 0.86, 0.42) * lit;
        if (r < 0.13) c = vec3(1.0, 0.95, 0.7);
        if (r > 1.02) c = vec3(0.34, 0.28, 0.26);
        a = 1.0;
      } else {
        c += vec3(1.0, 0.4, 0.46) * exp(-(r - 1.12) * 2.2) * 0.42;
        vec2 w = vec2(abs(p.x) - 2.35, p.y);
        float glass = window(w, 0.4, 0.45, 2.15);
        if (glass < 0.0) {
          vec2 pane = vec2(w.x * 5.0 + 0.5, p.y * 4.0);
          float n = hash(floor(pane) + step(0.0, p.x) * 9.0);
          c = mix(vec3(0.72, 0.08, 0.2), n > 0.7 ? vec3(1.0, 0.72, 0.36) : vec3(0.16, 0.52, 0.28), step(0.45, n)) * (0.5 + 0.45 * beat(T * 0.7 + n * 9.0, 2.0));
          if (abs(fract(pane.x) - 0.5) > 0.42 || abs(fract(pane.y) - 0.5) > 0.44) c *= 0.12;
          a = 1.0;
        } else c += vec3(1.0, 0.4, 0.4) * exp(-glass * 7.0) * 0.2;
      }
      // What climbs, from both ends and from the floor, and is in flower
      float sway = 0.04 * sin(T * 0.8 + p.y * 2.0), climb = cloud(vec2(p.x * 1.5 + sway, p.y * 1.7) + 3.0) + (abs(p.x) - 3.1) * 0.24 + max(0.0, 0.7 - p.y) * 0.34;
      if (climb > 0.62 && r > 1.14) {
        vec2 cell = floor((p + vec2(sway, 0.0)) * 8.0);
        float l = hash(cell), d = length(fract((p + vec2(sway, 0.0)) * 8.0) - 0.5);
        c = mix(vec3(0.03, 0.12, 0.05), vec3(0.16, 0.42, 0.18), l * l);
        if (l > 0.82 && d < 0.46) c = d < 0.18 ? vec3(0.4, 0.02, 0.1) : mix(vec3(0.78, 0.1, 0.22), vec3(1.0, 0.62, 0.66), beat(T + l * 99.0, 2.0));
        a = 1.0;
      }
      return vec4(c, a);
    }`,
  },

  /* The ball goes on: a floor of two woods, a sun of brass turning in it, six couples of light that waltz round it and two spotlights that look for somebody. On the wall, the curtain, open just enough, and a house full of masks that do not blink */
  board_baile: {
    floor: `vec4 life(vec2 p) {
      vec2 g = rot(0.7854) * p * 1.35, i_ = floor(g);
      float dark = mod(i_.x + i_.y, 2.0), r = length(p), grain = noise(vec2(g.x * (dark > 0.5 ? 2.0 : 12.0), g.y * (dark > 0.5 ? 12.0 : 2.0)));
      vec3 c = mix(vec3(0.1, 0.02, 0.05), vec3(0.36, 0.22, 0.09), dark) * (0.35 + 0.25 * grain);
      float cover = 0.5;
      // The brass in the middle
      vec2 s = slice(rot(T * 0.07) * p, 16.0);
      float brass = max(band(r - 2.02, 0.05), band(r - 1.82, 0.025)), tip = (1.72 - s.x) * 0.15;
      brass = max(brass, step(abs(s.y), tip) * step(0.5, s.x) * step(s.x, 1.72) * 0.75);
      brass = max(brass, band(r - 0.42, 0.05));
      c += vec3(1.0, 0.76, 0.36) * brass * (0.24 + 0.5 * beat(r * 2.2 - T * 1.1, 3.0));
      // The couples: two lights that turn round each other, and the skirt
      for (int i = 0; i < 6; i++) {
        float k = float(i), way = T * 0.3 + k * TAU / 6.0, spin = T * 2.1 + k * 1.9;
        vec2 at = vec2(cos(way) * uHalf.z * 0.44, sin(way) * 1.45), o = p - at, d = 0.17 * vec2(cos(spin), sin(spin));
        vec3 who = i < 2 ? vec3(0.25, 1.0, 0.82) : i < 4 ? vec3(1.0, 0.8, 0.36) : vec3(1.0, 0.4, 0.72);
        c += who * (exp(-length(o - d) * 9.0) + exp(-length(o + d) * 9.0)) * 0.7;
        c += who * band(length(o) - 0.3 - 0.03 * sin(atan(o.y, o.x) * 7.0 + spin * 2.0), 0.05) * 0.4;
      }
      for (int i = 0; i < 2; i++) {
        float k = float(i) * 2.0 - 1.0;
        float d = length((p - vec2(k * uHalf.z * (0.3 + 0.16 * sin(T * 0.37 + k)), 0.9 * sin(T * 0.53 + k * 2.0))) * vec2(1.0, 1.3));
        c += vec3(1.0, 0.9, 0.66) * (smoothstep(1.02, 0.94, d) * 0.15 + band(d - 0.98, 0.05) * 0.14);
      }
      return vec4(c, cover);
    }`,
    wall: `vec4 life(vec2 p) {
      float x = abs(p.x), open = 2.75 - 1.15 * smoothstep(0.7, 2.5, p.y) + 0.06 * sin(T * 0.5 + p.y * 2.0);
      vec3 c = vec3(0.035, 0.015, 0.04) + vec3(0.5, 0.26, 0.12) * exp(-length((p - vec2(0.0, 2.5)) * vec2(0.5, 1.0)) * 1.3) * 0.5;
      // The house: three rows of masks, each a little to one side as who listens
      for (int i = 0; i < 3; i++) {
        float row = 2.0 - float(i), size = 0.72 - 0.08 * row, y = 0.42 + row * 0.56, cell = floor(p.x / size + row * 0.5), h = hash(vec2(cell, row + 3.0));
        vec2 q = vec2((fract(p.x / size + row * 0.5) - 0.5) * size, p.y - y - 0.03 * sin(T * 0.9 + h * 20.0));
        q = rot(0.18 * sin(T * 0.4 + h * 30.0)) * q / (0.9 - 0.1 * row);
        float body = length((q + vec2(0.0, 0.34)) * vec2(1.0, 0.9)) - 0.24, face_ = length(q * vec2(1.2, 1.0)) - 0.19;
        if (body < 0.0) c = vec3(0.07, 0.03, 0.08) * (1.2 - 0.3 * row);
        if (h > 0.5) { float fan = length(q - vec2(0.0, 0.06)); if (fan < 0.34 && q.y > 0.04) c = mix(vec3(0.03, 0.26, 0.24), vec3(0.2, 0.9, 0.72), step(0.75, fract(atan(q.y, q.x) * 3.0))) * (0.7 - 0.15 * row); }
        if (face_ < 0.0) {
          vec3 paint = h < 0.35 ? vec3(0.92, 0.88, 0.8) : h < 0.7 ? vec3(0.95, 0.68, 0.24) : vec3(0.72, 0.16, 0.3);
          c = paint * (q.x < 0.02 ? 1.0 : 0.62) * (1.0 - 0.2 * row) * (q.y < -0.06 && h < 0.7 ? 0.55 : 1.0);
          vec2 e = vec2(abs(q.x) - 0.072, q.y - 0.02);
          if (length(e * vec2(1.0, 1.7)) < 0.05) c = vec3(0.03, 0.01, 0.03) + vec3(1.0, 0.92, 0.6) * step(length(e - vec2(0.016 * sin(T * 0.37), 0.0)), 0.018);
          if (h < 0.35 && abs(length(q - vec2(0.0, -0.02)) - 0.1) < 0.012 && q.y < -0.07) c = vec3(0.3, 0.05, 0.1);
        }
      }
      // The lamps, over them
      for (int i = 0; i < 3; i++) { float k = float(i) - 1.0; vec2 q = p - vec2(k * 1.05, 2.3 - 0.2 * (1.0 - abs(k)) + 0.015 * sin(T * 0.8 + k)); float bulbs = length(slice(q * vec2(1.0, 2.2), 7.0) - vec2(0.24, 0.0)); c += vec3(1.0, 0.8, 0.44) * (step(bulbs, 0.045) + exp(-bulbs * 7.0) * 0.4) * (0.85 + 0.15 * sin(T * 6.0 + k * 9.0)); if (abs(q.x) < 0.012 && q.y > 0.0) c += vec3(0.4, 0.26, 0.1); }
      if (x > open) {
        // The curtain
        float fold = sin(x * 15.0 + 1.4 * sin(p.y * 1.3) + 0.5 * sin(T * 0.5 + p.y)), hem = smoothstep(open + 0.12, open, x);
        c = mix(vec3(0.16, 0.01, 0.05), vec3(0.72, 0.08, 0.17), smoothstep(-0.7, 0.9, fold)) + vec3(1.0, 0.72, 0.3) * hem * 0.7;
        if (abs(p.y - 0.95) < 0.07) c = vec3(0.95, 0.68, 0.26) * (0.7 + 0.3 * sin(x * 30.0));
      }
      float low = 2.42 + 0.15 * abs(sin(p.x * 2.1));
      if (p.y > low) c = (p.y < low + 0.07 ? vec3(1.0, 0.74, 0.3) : vec3(0.5, 0.05, 0.12) * (0.7 + 0.3 * sin(p.x * 17.0)));
      return vec4(c, 1.0);
    }`,
  },

  /* A nave with the sea in it: the light comes down through the water and breaks on the floor, a shoal goes over and the waves of the mosaic go on turning. On the wall, the columns the coral has taken, and the largest thing that ever heard mass, on its way past */
  board_mares: {
    floor: `vec4 life(vec2 p) {
      vec2 w = p + 0.14 * vec2(sin(p.y * 3.0 + T), cos(p.x * 2.6 - T * 0.8));
      vec2 v = pieces(w * 1.25 + vec2(T * 0.1, 0.0)), u = pieces(w * 2.1 + vec2(7.0, 7.0 - T * 0.12));
      float net = band(v.x, 0.13) * 0.75 + band(u.x, 0.1) * 0.35, r = length(p), deep = noise(p * 0.55 + T * 0.07);
      vec3 c = vec3(0.01, 0.13, 0.17) * (0.5 + deep) + vec3(0.34, 0.98, 0.9) * net * (0.14 + 0.5 * deep);
      float cover = 0.42;
      // The mosaic: three rings of waves, and the pearl
      for (int i = 0; i < 3; i++) { float k = float(i), R = 0.75 + 0.58 * k; c += vec3(0.86, 0.96, 0.9) * band(r - R - 0.1 * sin(atan(p.y, p.x) * (8.0 + 4.0 * k) + T * (i == 1 ? -0.7 : 0.6)), 0.05) * (0.3 + 0.35 * beat(T * 0.9 - k * 1.3, 2.0)); }
      if (r < 0.3) { c = mix(vec3(0.98, 1.0, 0.96), vec3(0.36, 0.66, 0.74), smoothstep(0.0, 0.3, length(p - vec2(-0.08, -0.1)))); cover = 0.95; }
      else c += vec3(0.6, 1.0, 0.95) * exp(-(r - 0.3) * 4.0) * (0.2 + 0.15 * sin(T * 1.4));
      // The shoal: its shadows, and the side each one shows when it turns
      for (int i = 0; i < 8; i++) {
        float k = float(i), wide = uHalf.z * 1.5, x = mod(k * 1.37 + T * (0.42 + 0.03 * k), wide) - wide * 0.5;
        vec2 d = p - vec2(x, (k - 3.5) * 0.34 + 0.5 * sin(T * 0.5 + k * 0.6));
        d.y += 0.03 * sin(d.x * 9.0 - T * 7.0);
        float body = length(d * vec2(1.0, 2.7)) - 0.17, tail = max(abs(d.x + 0.22) - 0.07, abs(d.y) - 0.1 * clamp(-(d.x + 0.13) * 5.0, 0.0, 1.0));
        if (min(body, tail) < 0.0) { c = mix(vec3(0.01, 0.06, 0.1), vec3(0.95, 0.55, 0.36), step(0.4, hash(vec2(k, 2.0))) * 0.75) + vec3(0.5, 0.9, 0.9) * beat(T * 1.3 + k * 2.0, 8.0) * 0.6; cover = 0.9; }
      }
      c += vec3(0.85, 1.0, 1.0) * glints(p - vec2(0.0, T * 0.2), 6.0, 0.88, 1.6) * 0.8;
      return vec4(c, cover);
    }`,
    wall: `vec4 life(vec2 p) {
      vec3 c = mix(vec3(0.0, 0.05, 0.11), vec3(0.04, 0.42, 0.5), smoothstep(0.0, 2.7, p.y));
      float slant = p.x + (p.y - 2.8) * 0.35;
      c += vec3(0.5, 1.0, 0.92) * pow(max(0.0, 0.5 + 0.5 * sin(slant * 2.3 + sin(T * 0.3) * 1.5) * sin(slant * 3.7 - T * 0.24)), 3.0) * smoothstep(0.3, 2.8, p.y) * 0.5;
      // Who goes past
      float x = mod(T * 0.32 + 5.5, 13.0) - 6.5, flap = sin(T * 1.1);
      vec2 d = p - vec2(x, 1.5 + 0.1 * sin(T * 0.45));
      d.y += 0.05 * d.x * flap * smoothstep(0.0, -2.0, d.x);
      float body = length(vec2(d.x * (d.x > 0.0 ? 1.0 : 0.58), d.y * 2.1)) - 0.98;
      float tail = line(d, vec2(-1.55, 0.0), vec2(-2.2, 0.34 + 0.1 * flap)) - 0.09, fork = line(d, vec2(-1.55, 0.0), vec2(-2.25, -0.2 + 0.1 * flap)) - 0.08, fin = line(d, vec2(0.2, -0.25), vec2(-0.35, -0.75 + 0.12 * flap)) - 0.1;
      if (min(min(body, tail), min(fork, fin)) < 0.0) {
        c = mix(vec3(0.02, 0.1, 0.17), vec3(0.34, 0.56, 0.6), smoothstep(-0.06, -0.22, d.y) * step(body, 0.0) * (0.6 + 0.4 * step(0.4, fract(d.x * 7.0)))) + vec3(0.1, 0.34, 0.36) * smoothstep(0.2, 0.46, d.y);
        float eye = length(d - vec2(0.6, 0.03));
        if (eye < 0.055) c = eye < 0.025 ? vec3(0.02) : vec3(1.0, 0.9, 0.56);
      }
      // The columns, each broken where it was, and the coral on them
      for (int i = 0; i < 4; i++) {
        float k = float(i), at = (k - 1.5) * 1.72 + (i == 1 ? 0.2 : 0.0), tall = 1.0 + 1.5 * hash(vec2(k, 8.0)) + 0.12 * noise(vec2(p.x * 9.0, k)), dx = p.x - at, wide = 0.25 + 0.06 * step(p.y, 0.24);
        if (abs(dx) < wide && p.y < tall) c = mix(vec3(0.05, 0.16, 0.2), vec3(0.5, 0.72, 0.7), step(0.35, fract(dx * 9.0)) * (dx < 0.0 ? 0.85 : 0.45)) * (0.5 + 0.5 * smoothstep(0.0, 2.0, p.y));
        vec2 q = vec2(dx, p.y - tall * (0.55 + 0.45 * step(0.5, hash(vec2(k, 4.0)))));
        float twig = abs(sin(atan(q.y, q.x) * 4.5 + k + 0.1 * sin(T * 0.9))) * 0.5 + length(q) * 1.25;
        if (twig < 0.56) c = mix(vec3(0.6, 0.12, 0.14), vec3(1.0, 0.56, 0.4), step(length(q), 0.3) * 0.5 + 0.5 * beat(T * 0.8 + k, 2.0));
      }
      // Weed from the floor, and the air that goes up
      float n = floor(p.x * 2.6), own = hash(vec2(n, 3.0)), lean = (fract(p.x * 2.6) - 0.5) / 2.6 - 0.1 * sin(T * 0.8 + p.y * 2.4 + own * 9.0) * p.y;
      if (own > 0.42 && abs(lean) < 0.05 * (1.0 - p.y / (0.5 + own)) && p.y < 0.5 + own) c = mix(vec3(0.02, 0.2, 0.14), vec3(0.2, 0.66, 0.4), step(0.0, lean));
      for (int i = 0; i < 5; i++) { float k = float(i), rise = fract(T * (0.11 + 0.02 * k) + k * 0.37); float b = length(p - vec2((k - 2.0) * 1.3 + 0.1 * sin(T * 2.0 + k), rise * 3.0)) - 0.05 - 0.02 * k * rise; c += vec3(0.7, 1.0, 1.0) * band(b, 0.02) * 0.9; }
      return vec4(c, 0.96);
    }`,
  },

  /* A lake that rings: the strings of a harp as wide as the hall lie under the ice, somebody plucks them and the note goes out in rings. On the wall, the mountains, and the light of the north hung over them as strings */
  board_aurora: {
    floor: `vec4 life(vec2 p) {
      vec2 v = pieces(p * 0.85 + 5.0);
      float r = length(p), sky = noise(vec2(p.x * 0.4 - T * 0.06, p.y * 0.25 + T * 0.05));
      vec3 c = vec3(0.02, 0.07, 0.13) * (0.6 + v.y) + vec3(0.6, 0.9, 1.0) * band(v.x, 0.03) * 0.3;
      float cover = 0.4;
      c += mix(vec3(0.05, 0.9, 0.52), vec3(0.56, 0.26, 1.0), smoothstep(0.35, 0.7, sky + 0.2 * sin(p.x * 0.9 + T * 0.2))) * band(p.y * 0.4 + (sky - 0.5) * 2.4, 0.6) * (0.5 + 0.5 * sin(p.x * 8.0 + 4.0 * noise(p * 2.0))) * 0.24;
      // Eleven strings; each is plucked at its own time and shakes until it stops
      for (int i = 0; i < 11; i++) {
        float k = float(i) - 5.0, hour = fract(T * 0.23 + hash(vec2(k, 5.0))) * 4.3, alive_ = exp(-hour * 1.5), x = k * uHalf.z * 0.105;
        float shake = 0.085 * alive_ * sin(hour * 38.0) * cos(p.y * 0.62), tall = 2.5 - 0.14 * abs(k);
        vec3 tone = mix(vec3(0.3, 1.0, 0.62), vec3(0.72, 0.5, 1.0), (k + 5.0) / 10.0);
        float string_ = band(p.x - x - shake, 0.045) * step(abs(p.y), tall);
        c += tone * string_ * (0.3 + 1.1 * alive_) + tone * exp(-abs(p.x - x) * 6.0) * step(abs(p.y), tall) * alive_ * 0.3;
        // And its note, going out over the ice
        float away = length(p - vec2(x, 0.0)) - hour * 1.9;
        if (hour < 1.9) c += tone * band(away, 0.07) * (1.0 - hour / 1.9) * 0.5;
      }
      c += vec3(0.9, 1.0, 1.0) * glints(p, 6.0, 0.87, 1.4) * 0.8;
      return vec4(c, cover);
    }`,
    wall: `vec4 life(vec2 p) {
      vec3 c = mix(vec3(0.02, 0.05, 0.11), vec3(0.01, 0.015, 0.05), smoothstep(0.5, 2.8, p.y));
      float star = hash(floor(p * 14.0));
      c += vec3(0.9, 0.96, 1.0) * step(0.975, star) * (0.3 + 0.7 * beat(T * 1.5 + star * 600.0, 2.0));
      // Three veils of it, and in each the strings
      for (int i = 0; i < 3; i++) {
        float n = float(i), fold = noise(vec2(p.x * 0.5 + n * 5.0 - T * 0.09, n + T * 0.06)), from = 0.95 + 0.42 * n + 0.8 * (fold - 0.5), up = p.y - from;
        float cord = pow(0.5 + 0.5 * sin(p.x * 15.0 + fold * 16.0 + n * 2.0), 5.0), pluck = beat(p.x * 0.9 - T * 1.3 + n * 2.0, 6.0);
        float veil = smoothstep(0.0, 0.08, up) * exp(-max(up, 0.0) * 1.15);
        vec3 tone = mix(vec3(0.1, 1.0, 0.56), vec3(0.6, 0.26, 1.0), clamp(up * 0.7 + n * 0.16, 0.0, 1.0));
        c += tone * veil * (0.24 + 0.5 * cord + 0.7 * cord * pluck) + vec3(0.8, 1.0, 0.9) * band(up, 0.05) * 0.4;
      }
      // The mountains, far and near, with the snow they keep
      for (int i = 0; i < 2; i++) {
        float n = float(i), s = i == 0 ? 0.62 : 0.95, top = 0.0;
        float a_ = abs(fract(p.x * s * 0.5 + n * 0.37) - 0.5) * 2.0, b_ = abs(fract(p.x * s * 0.83 + 0.2 + n * 0.6) - 0.5) * 2.0;
        top = (i == 0 ? 0.55 : 0.18) + (i == 0 ? 0.95 : 0.66) * max(a_, b_ * 0.82) + 0.05 * noise(vec2(p.x * 9.0, n));
        if (p.y < top) { float snow = step(top - 0.26 - 0.14 * noise(vec2(p.x * 7.0, 3.0 + n)), p.y); c = mix(i == 0 ? vec3(0.06, 0.12, 0.2) : vec3(0.025, 0.05, 0.1), i == 0 ? vec3(0.5, 0.78, 0.84) : vec3(0.78, 0.94, 0.98), snow) * (step(0.5, fract(p.x * s * 0.5 + n * 0.37)) * 0.4 + 0.6) + vec3(0.05, 0.4, 0.24) * snow * (0.5 + 0.5 * sin(T * 0.7 + p.x)) * 0.5; }
      }
      // The last of the lights of the fjord
      float shore = length((p - vec2(1.15, 0.22)) * vec2(1.0, 1.3)); c += vec3(1.0, 0.72, 0.34) * (step(shore, 0.05) + exp(-shore * 6.0) * 0.45) * (0.85 + 0.15 * sin(T * 5.0));
      return vec4(c, 0.97);
    }`,
  },
}

const quadOf = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g }

/** The two living pictures of a hall. */
export class BoardLife {
  /**
   * halves: boards.js, halvesOf; boards: { mine, theirs }; region: the floor; face: the wall; texels: of each, per unit.
   * floor and wall are its textures; has: which of the two there is anything in.
   */
  constructor(renderer, { halves, boards, region, face, texels }) {
    this.renderer = renderer
    this.time = { value: 0 }
    this.camera = new THREE.Camera()
    const made = ({ width, height }) => new THREE.WebGLRenderTarget(Math.round(width * texels), Math.round(height * texels), { depthBuffer: false, stencilBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.LinearFilter })
    this.parts = []
    const part = (target, source, wall, at, box, half) => {
      const material = new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: `${KIT}\n${source}\n${MAIN(wall)}`, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
        uniforms: { T: this.time, uPart: { value: new THREE.Vector4(...at) }, uHalf: { value: new THREE.Vector4(half.x, half.z, half.wide, half.out) } },
      })
      const mesh = new THREE.Mesh(quadOf(), material), scene = new THREE.Scene()
      mesh.frustumCulled = false
      scene.add(mesh)
      this.parts.push({ target, scene, mesh, box })
    }
    const worn = Object.values(halves).filter(h => LIFE[boards[h.side]])
    this.floorOf = worn.length ? made(region) : null
    for (const h of worn) {
      // Its piece of the floor, in pixels of the picture, whose first row is the far end
      const { width, height } = this.floorOf, top = Math.round(((h.z0 - region.y) / region.height) * height), end = Math.round(((h.z1 - region.y) / region.height) * height)
      part(this.floorOf, LIFE[boards[h.side]].floor, false, [region.x, h.z0, region.width, h.z1 - h.z0], [0, top, width, end - top], h)
    }
    this.wallOf = LIFE[boards.theirs] ? made(face) : null
    if (this.wallOf) part(this.wallOf, LIFE[boards.theirs].wall, true, [face.x, face.y, face.width, face.height], [0, 0, this.wallOf.width, this.wallOf.height], halves.theirs)
  }

  get any() { return this.parts.length > 0 }

  /** Paints both as they are at that time (seconds). */
  paint(time) {
    const { renderer } = this
    if (!this.any) return
    this.time.value = time % 3600
    const before = renderer.getRenderTarget(), clear = renderer.autoClear
    renderer.autoClear = false
    for (const { target, scene, box } of this.parts) {
      target.viewport.set(...box)
      target.scissor.set(...box)
      target.scissorTest = true
      renderer.setRenderTarget(target)
      renderer.render(scene, this.camera)
    }
    renderer.setRenderTarget(before)
    renderer.autoClear = clear
  }

  dispose() {
    for (const { mesh } of this.parts) { mesh.geometry.dispose(); mesh.material.dispose() }
    this.floorOf?.dispose()
    this.wallOf?.dispose()
  }
}
