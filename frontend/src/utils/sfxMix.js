/*
 * The mixing desk of the effects: everything goes into one bus, is darkened a little, held under
 * full scale by a limiter and only then set to the player's volume. Also the stone rooms and the
 * shape of the music's duck. No sounds here (sfxRecipes.js) and no loading (sfx.js).
 */

/* Above this the limiter holds (dBFS); hard knee, so its automatic make-up gain is known */
const THRESHOLD = -4
const RATIO = 12
/* The Web Audio compressor boosts by (1 / curve(1.0)) ^ 0.6 on its own: taken back after it */
const UNDO_MAKEUP = 10 ** (0.6 * THRESHOLD * (1 - 1 / RATIO) / 20)
const DRIVE = 1.45 // into the desk: as loud as the game was mixed
const CEILING = 0.89 // −1 dBFS: no sum of sounds, however large, passes it

/** Builds the desk into `ctx`; returns where the sounds go and where the volume is set. */
export function createDesk(ctx) {
  const filter = (type, frequency, gain) => {
    const node = ctx.createBiquadFilter()
    node.type = type
    node.frequency.value = frequency
    if (gain !== undefined) node.gain.value = gain
    else node.Q.value = 0.5
    return node
  }
  const bus = ctx.createGain()
  bus.gain.value = DRIVE
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = THRESHOLD
  limiter.knee.value = 0
  limiter.ratio.value = RATIO
  limiter.attack.value = 0.002
  limiter.release.value = 0.18
  const trim = ctx.createGain()
  trim.gain.value = UNDO_MAKEUP
  const volume = ctx.createGain()
  // The last guard: untouched up to −3 dBFS, then rounded off towards the ceiling
  const clip = ctx.createWaveShaper()
  const curve = new Float32Array(2049)
  for (let i = 0; i < curve.length; i++) {
    const x = i / 1024 - 1, size = Math.abs(x), knee = 0.7
    curve[i] = Math.sign(x) * (size <= knee ? size : knee + (CEILING - knee) * Math.tanh((size - knee) / (CEILING - knee)))
  }
  clip.curve = curve
  // A dungeon: nothing below hearing, more body, less shine
  const chain = [bus, filter('highpass', 38), filter('lowshelf', 160, 2), filter('highshelf', 6500, -3), limiter, trim, volume, clip]
  chain.reduce((from, to) => { from.connect(to); return to })
  clip.connect(ctx.destination)
  return { bus, volume }
}

/**
 * A stone room of `seconds`: a short silence before the first walls answer, then a tail that loses
 * its highs as it dies, as stone does. The lows stay out of it, or they would turn to mud.
 */
export function createRoom(ctx, out, seconds, fade, level) {
  const { sampleRate } = ctx
  const echo = ctx.createBuffer(2, Math.floor(sampleRate * seconds), sampleRate)
  const ahead = Math.floor(0.012 * sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const samples = echo.getChannelData(channel)
    let low = 0, floor = 0
    for (let i = ahead; i < samples.length; i++) {
      const t = i / samples.length
      low += ((Math.random() * 2 - 1) - low) * (0.5 - 0.4 * t)
      floor += (low - floor) * 0.025 // what is below about 200 Hz
      samples[i] = (low - floor) * (1 - t) ** fade * 0.8
    }
    for (const [ms, loud] of [[13, 0.7], [27, 0.5], [43, 0.34], [67, 0.22]]) {
      samples[Math.floor((ms + channel * 5) / 1000 * sampleRate)] += loud
    }
  }
  const reverb = ctx.createConvolver()
  reverb.buffer = echo
  const send = ctx.createGain()
  send.gain.value = level
  send.connect(reverb)
  reverb.connect(out)
  return send
}

const ATTACK = 0.07, RELEASE = 0.7

/**
 * How loud the music is (0 to 1) at time t (s), for the ducks asked: { at (s), ms, level }. It steps
 * back quickly, stays, and comes back slowly; of several at once, the deepest counts and none cuts
 * another short.
 */
export function duckLevel(ducks, t) {
  let gain = 1
  for (const { at, ms, level } of ducks) {
    const since = t - at, after = since - ms / 1000
    if (since <= 0 || after >= RELEASE) continue
    const depth = Math.min(1, since / ATTACK) * (after > 0 ? 1 - after / RELEASE : 1)
    gain = Math.min(gain, level ** depth) // even steps in decibels
  }
  return gain
}

/** Whether a duck is over at time t. */
export const duckEnded = ({ at, ms }, t) => t - at >= ms / 1000 + RELEASE
