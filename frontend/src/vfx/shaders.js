/*
 * The particles move in the vertex shader: each instance carries where and when it was born and the
 * forces on it, and its place is computed from its age (closed form: drag and gravity, or a fall
 * with two bounces on a floor; turbulence as a divergence-free swirl). The CPU only writes new
 * particles; nothing is stepped per frame.
 */
export const PARTICLE_VERTEX = `#version 300 es
precision highp float;
in vec2 aPosition;
in vec4 aMove;   // x, y, vx, vy
in vec4 aLife;   // birth, life, size at birth, size at death
in vec4 aForce;  // drag, gravity, turbulence, turbulence frequency
in vec4 aShape;  // sprite, ramp row, stretch, spin
in vec4 aLook;   // alpha, additive, erosion, seed
in vec4 aTint;   // ramp u at birth, at death, rotation, floor
in vec4 aMore;   // swirl, twinkle, aspect, fade in
uniform float uNow;
uniform vec2 uRes;
out vec2 vUv;
out vec3 vLook;  // alpha, additive, erosion
out vec2 vRamp;

void main() {
  float age = uNow - aLife.x;
  if (age < 0.0 || age >= aLife.y) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0); vUv = vec2(0.0); vLook = vec3(0.0); vRamp = vec2(0.0);
    return;
  }
  float t = age / aLife.y;
  vec2 p0 = aMove.xy, v0 = aMove.zw, p, v;
  float g = aForce.y, floorY = aTint.w, moving = 1.0;
  if (floorY != 0.0) {
    // debris: falls, bounces twice, rests
    float y0 = min(p0.y, floorY - 0.5), gg = max(g, 1.0);
    float t1 = (-v0.y + sqrt(max(v0.y * v0.y + 2.0 * gg * (floorY - y0), 0.0))) / gg;
    if (age < t1) {
      p = vec2(p0.x + v0.x * age, y0 + v0.y * age + 0.5 * gg * age * age);
      v = vec2(v0.x, v0.y + gg * age);
    } else {
      float v1 = -(v0.y + gg * t1) * 0.42, a1 = age - t1, t2 = -2.0 * v1 / gg;
      if (a1 < t2) {
        p = vec2(p0.x + v0.x * (t1 + 0.55 * a1), floorY + v1 * a1 + 0.5 * gg * a1 * a1);
        v = vec2(v0.x * 0.55, v1 + gg * a1);
      } else {
        float v2 = v1 * 0.42, a2 = a1 - t2, t3 = -2.0 * v2 / gg, r = min(a2, t3);
        p = vec2(p0.x + v0.x * (t1 + 0.55 * t2 + 0.25 * r), floorY + v2 * r + 0.5 * gg * r * r);
        v = a2 < t3 ? vec2(v0.x * 0.25, v2 + gg * a2) : vec2(0.0);
        moving = a2 < t3 ? 1.0 : 0.0;
      }
    }
  } else {
    float k = max(aForce.x, 0.001), e = exp(-k * age);
    vec2 end = vec2(0.0, g / k);
    p = p0 + end * age + (v0 - end) * (1.0 - e) / k;
    v = end + (v0 - end) * e;
  }
  if (aMore.x != 0.0) {
    float a = aMore.x * age, c = cos(a), s = sin(a);
    mat2 turn = mat2(c, s, -s, c);
    p = p0 + turn * (p - p0);
    v = turn * v;
  }
  if (aForce.z != 0.0) {
    vec2 q = p * aForce.w;
    float s = aLook.w * 6.2831853, clock = uNow * 1.4;
    float a = s + clock, b = s * 1.7 - clock * 0.8, w = 2.1 * q.x - 1.7 * q.y + s * 2.9 + clock * 1.6;
    vec2 curl = vec2(sin(q.x + a) * cos(q.y + b) - 0.85 * cos(w), -cos(q.x + a) * sin(q.y + b) - 1.05 * cos(w));
    p += curl * aForce.z * smoothstep(0.0, 0.45, t);
  }

  float size = mix(aLife.z, aLife.w, 1.0 - (1.0 - t) * (1.0 - t));
  bool lies = aMore.z < 0.0; // flat on the floor: it turns in its plane, and only then is seen from above
  vec2 scale = vec2(size, lies ? size : size * aMore.z);
  float angle = aTint.z + aShape.w * (moving > 0.5 ? age : 0.0);
  if (aShape.z > 0.0) {
    float speed = length(v);
    if (speed > 2.0) angle = atan(v.y, v.x);
    scale.x *= 1.0 + speed * aShape.z * 0.001;
  }
  vec2 corner = aPosition * scale;
  float c = cos(angle), s = sin(angle);
  vec2 turned = vec2(c * corner.x - s * corner.y, s * corner.x + c * corner.y);
  if (lies) turned.y *= -aMore.z;
  p += turned;
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);

  float sprite = floor(aShape.x + 0.5);
  vUv = (vec2(mod(sprite, 8.0), floor(sprite / 8.0)) + aPosition * 0.97 + 0.5) / vec2(8.0, 4.0);
  float alpha = aLook.x * (aMore.w > 0.0 ? min(1.0, t / aMore.w) : 1.0) * (1.0 - smoothstep(0.62, 1.0, t));
  if (aMore.y > 0.0) alpha *= 0.62 + 0.38 * sin(age * aMore.y + aLook.w * 40.0);
  vLook = vec3(alpha, aLook.y, aLook.z * t);
  vRamp = vec2(mix(aTint.x, aTint.y, t), aShape.y);
}
`

export const PARTICLE_FRAGMENT = `#version 300 es
precision highp float; // the atlas is 1024 px: a phone's mediump would blur and shimmer
in vec2 vUv;
in vec3 vLook;
in vec2 vRamp;
uniform sampler2D uAtlas;
uniform sampler2D uRamps;
out vec4 fragColor;
void main() {
  vec4 tex = texture(uAtlas, vUv);
  float a = tex.a;
  // erosion: the shape is eaten from its faint edges, unevenly (green noise)
  if (vLook.z > 0.0) a = clamp((a - vLook.z * (0.3 + 1.35 * tex.g)) / max(0.22, 1.0 - vLook.z), 0.0, 1.0);
  a *= vLook.x;
  // premultiplied: an additive particle adds its light and covers nothing
  fragColor = vec4(texture(uRamps, vRamp).rgb * tex.r * a, a * (1.0 - vLook.y));
}
`

/* Ribbons: blade arcs, wakes, bolts, pillars of light — strips built on the CPU each frame. */
export const RIBBON_VERTEX = `#version 300 es
precision highp float;
in vec2 aPosition;
in vec4 aUvc;  // along, across (-1..1), ramp u, alpha
in vec4 aFx;   // ramp row, additive, erosion, noise offset
uniform vec2 uRes;
out vec4 vUvc;
out vec4 vFx;
void main() {
  gl_Position = vec4(aPosition.x / uRes.x * 2.0 - 1.0, 1.0 - aPosition.y / uRes.y * 2.0, 0.0, 1.0);
  vUvc = aUvc;
  vFx = aFx;
}
`

export const RIBBON_FRAGMENT = `#version 300 es
precision highp float; // the noise offset grows with time
in vec4 vUvc;
in vec4 vFx;
uniform sampler2D uRamps;
uniform sampler2D uNoise;
out vec4 fragColor;
void main() {
  float core = clamp(1.0 - vUvc.y * vUvc.y, 0.0, 1.0);
  float n = texture(uNoise, vec2(vUvc.x * 1.7 + vFx.w, vUvc.y * 0.22 + vFx.w * 0.37)).r;
  float a = core * core;
  a = clamp((a * (0.55 + 0.95 * n) - vFx.z) / max(0.2, 1.0 - vFx.z), 0.0, 1.0) * vUvc.w;
  // hot along the middle, cooler at the edges
  vec3 rgb = texture(uRamps, vec2(vUvc.z + (1.0 - core) * 0.45, vFx.x)).rgb;
  fragColor = vec4(rgb * a, a * (1.0 - vFx.y));
}
`
