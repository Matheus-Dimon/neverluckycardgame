/*
 * Builds src/sounds/sons.mp3: the recordings the game uses, cut, evened out and put one after the
 * other, and sons.json, where each one starts and how long it lasts (seconds).
 *
 *   node scripts/sound/build.mjs <folder with the packs> <ffmpeg>
 *
 * The packs (all CC0; see AUDIO_CREDITS.md) are not in the repository. Each one in its own
 * folder, with these names:
 *   100  100 CC0 SFX            https://opengameart.org/content/100-cc0-sfx
 *   v2   100 CC0 SFX #2         https://opengameart.org/content/100-cc0-sfx-2
 *   rpg  80 CC0 RPG SFX         https://opengameart.org/content/80-cc0-rpg-sfx
 *   crt  80 CC0 creature SFX    https://opengameart.org/content/80-cc0-creature-sfx
 *   ken  Kenney, RPG Audio      https://opengameart.org/content/50-rpg-sound-effects
 *   cas  Kenney, Casino Audio   https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips
 * The files are looked for by name anywhere inside each folder.
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const [, , packs, ffmpeg] = process.argv
if (!packs || !ffmpeg) throw new Error('usage: node scripts/sound/build.mjs <packs> <ffmpeg>')
const RATE = 44100

// name: [pack/file, longest it can be (s), loudness (1 = as loud as the others), start (s)]
const CLIPS = {
  // Interface
  click1: ['rpg/item_stone_02', 0.25, 0.7], click2: ['rpg/item_stone_04', 0.25, 0.7], click3: ['v2/stones_03', 0.3, 0.6],
  latch1: ['ken/metalClick', 0.3, 0.6], latch2: ['ken/metalLatch', 0.25, 0.6],
  belt: ['ken/beltHandle1', 0.3, 0.5],
  page1: ['ken/bookFlip2', 0.4, 0.6], page2: ['ken/bookFlip3', 0.25, 0.6], page3: ['100/paper_01', 0.4, 0.5],
  blade1: ['ken/drawKnife1', 0.4, 0.55], blade2: ['ken/drawKnife2', 0.45, 0.55], blade3: ['ken/drawKnife3', 0.45, 0.55],
  gong1: ['100/gong_01', 1.4, 0.8], gong2: ['100/gong_02', 1.2, 0.8],
  bellSmall: ['100/bell_02', 0.55, 0.6], bellBig: ['100/bell_01', 1.3, 0.7],
  // Dice and luck
  diceShake: ['cas/dice-shake-1', 1.2, 0.7], diceThrow1: ['cas/dice-throw-1', 0.65, 0.8], diceThrow2: ['cas/dice-throw-3', 0.6, 0.8],
  die1: ['cas/die-throw-1', 0.55, 0.8], die2: ['cas/die-throw-3', 0.75, 0.8],
  coins: ['rpg/item_coins_04', 1.6, 0.7], coinsShort: ['rpg/item_coins_01', 0.45, 0.6],
  // Cards
  slide1: ['cas/card-slide-1', 0.5, 0.55], slide2: ['cas/card-slide-3', 0.5, 0.55], slide3: ['cas/card-slide-5', 0.5, 0.55], slide4: ['cas/card-slide-7', 0.5, 0.55],
  place1: ['cas/card-place-1', 0.5, 0.75], place2: ['cas/card-place-2', 0.45, 0.75], place3: ['cas/card-place-4', 0.5, 0.75],
  shuffle: ['cas/card-shuffle', 1.3, 0.6], fan: ['cas/card-fan-1', 0.7, 0.6], takeOut: ['cas/cards-pack-take-out-1', 0.5, 0.6],
  shove: ['cas/card-shove-1', 0.6, 0.6],
  // Materials
  chain1: ['rpg/chain_01', 0.5, 0.6], chain2: ['rpg/chain_02', 0.5, 0.6], chain3: ['rpg/chain_03', 0.9, 0.6],
  cloth1: ['ken/cloth2', 0.4, 0.5], cloth2: ['ken/cloth4', 0.38, 0.5], leather: ['ken/dropLeather', 0.42, 0.7],
  step1: ['ken/footstep00', 0.25, 0.6], step2: ['ken/footstep03', 0.27, 0.6], step3: ['ken/footstep05', 0.28, 0.6], step4: ['ken/footstep08', 0.26, 0.6],
  wood1: ['rpg/item_wood_02', 0.26, 0.6], wood2: ['rpg/item_wood_03', 0.33, 0.6], wood3: ['rpg/wood_02', 0.19, 0.6],
  woodHit1: ['v2/wood_hit_01', 0.35, 0.8], woodHit2: ['v2/wood_hit_02', 0.35, 0.8], woodHit3: ['v2/wood_hit_03', 0.47, 0.8],
  stoneHit1: ['rpg/item_stone_01', 0.6, 0.8], stoneHit2: ['rpg/stones_04', 0.38, 0.8], stoneHit3: ['v2/stones_02', 0.5, 0.8],
  stones: ['rpg/stones_02', 0.78, 0.7], creak1: ['ken/creak1', 0.66, 0.6], creak2: ['ken/creak2', 0.83, 0.6], creak3: ['ken/creak3', 0.34, 0.6],
  // Blows
  swish1: ['v2/air_03', 0.28, 0.6], swish2: ['ken/knifeSlice', 0.5, 0.55], swish3: ['ken/knifeSlice2', 0.5, 0.55],
  hit1: ['100/hit_01', 0.27, 0.9], hit2: ['100/hit_02', 0.33, 0.9], hit3: ['100/hit_03', 0.43, 0.9], hit4: ['100/hit_04', 0.45, 0.9],
  slam1: ['100/slam_01', 0.47, 0.9], slam2: ['100/slam_03', 0.56, 0.9], slam3: ['100/slam_06', 0.45, 0.9],
  clang1: ['rpg/metal_01', 0.58, 0.7], clang2: ['rpg/metal_02', 0.56, 0.7], clang3: ['rpg/metal_03', 0.43, 0.7],
  shieldBang1: ['v2/metal_hit_01', 0.8, 0.8], shieldBang2: ['v2/metal_hit_02', 0.21, 0.8],
  pot: ['ken/metalPot2', 0.9, 0.6],
  explosion: ['100/explosion', 0.56, 1],
  fire1: ['rpg/spell_fire_07', 0.65, 0.8], fire2: ['rpg/spell_fire_01', 1.06, 0.8], fire3: ['rpg/spell_fire_06', 1, 0.8],
  spell1: ['rpg/spell_01', 0.63, 0.7], spell2: ['rpg/spell_02', 0.55, 0.7],
  gem1: ['rpg/item_gem_01', 0.25, 0.6], gem2: ['rpg/item_gem_02', 0.2, 0.6], gem3: ['rpg/item_gem_03', 0.29, 0.6], gem4: ['rpg/item_gem_04', 0.59, 0.6],
  glass: ['v2/glass_01', 0.36, 0.6],
  thunder: ['v2/thunder_01', 1.8, 0.9],
  // Voices
  cough1: ['crt/cough_01', 0.43, 0.6], cough2: ['crt/cough_02', 0.35, 0.6],
  cute1: ['crt/cute_03', 0.61, 0.5], cute2: ['crt/cute_07', 0.29, 0.5],
  grunt1: ['crt/grunt_02', 0.53, 0.6], grunt2: ['crt/grunt_04', 0.61, 0.6], grunt3: ['crt/grunt_01', 0.93, 0.6],
  ooh: ['crt/ooh', 0.74, 0.5], snort: ['crt/nose', 0.35, 0.6], snore: ['crt/snore', 0.44, 0.5],
  hurt1: ['crt/hurt_01', 0.49, 0.6], hurt2: ['crt/hurt_03', 0.46, 0.6],
  roar1: ['rpg/creature_roar_01', 0.64, 0.8], roar2: ['rpg/creature_roar_02', 1.04, 0.8],
  monster1: ['crt/monster_05', 0.43, 0.6], monster2: ['rpg/creature_monster_01', 0.26, 0.6], monster3: ['crt/monster_02', 0.58, 0.6],
  bug1: ['crt/bug_01', 0.58, 0.5], bug2: ['crt/bug_03', 0.35, 0.5],
  slime1: ['rpg/creature_slime_02', 0.74, 0.6], slime2: ['crt/burble_01', 0.9, 0.5], slurp: ['rpg/creature_slime_03', 0.48, 0.6],
  troll1: ['crt/troll_01', 0.57, 0.6], troll2: ['crt/troll_03', 0.42, 0.6],
  goblin1: ['crt/weird_04', 0.3, 0.5], goblin2: ['rpg/creature_misc_07', 0.35, 0.5],
  orc: ['crt/roar_01', 0.37, 0.7], die: ['rpg/creature_die_01', 1.06, 0.7],
}

// Every file of the packs, by pack and name
const index = {}
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])
for (const pack of ['100', 'v2', 'rpg', 'crt', 'ken', 'cas']) {
  index[pack] = {}
  for (const file of walk(join(packs, pack))) {
    const name = file.replace(/\\/g, '/').split('/').pop().replace(/\.(ogg|wav|mp3|flac)$/i, '').replace(/^sfx100v2_/, '')
    index[pack][name] = file
  }
}

const decode = (file) => {
  const raw = execFileSync(ffmpeg, ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 })
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4)
}

/** Without the silence around it, not longer than `longest`, at the same loudness as the others. */
function cut(samples, longest, loudness, from = 0) {
  let peak = 0
  for (const v of samples) peak = Math.max(peak, Math.abs(v))
  const loud = (i) => Math.abs(samples[i]) > peak * 0.02
  let start = Math.floor(from * RATE), end = samples.length - 1
  while (start < end && !loud(start)) start++
  while (end > start && !loud(end)) end--
  start = Math.max(0, start - Math.floor(RATE * 0.004))
  end = Math.min(samples.length, end + Math.floor(RATE * 0.03), start + Math.floor(longest * RATE))
  const out = samples.slice(start, end)
  // What is loud: the root mean square of its loudest 50 ms
  const window = Math.floor(RATE * 0.05)
  let best = 0
  for (let i = 0; i + window <= out.length || i === 0; i += window >> 1) {
    let sum = 0
    for (let k = i; k < Math.min(out.length, i + window); k++) sum += out[k] * out[k]
    best = Math.max(best, Math.sqrt(sum / window))
  }
  const gain = Math.min(0.89 / peak, (0.22 * loudness) / (best || 1))
  const fade = Math.min(out.length >> 2, Math.floor(RATE * 0.04))
  for (let i = 0; i < out.length; i++) {
    const tail = out.length - i < fade ? (out.length - i) / fade : 1
    const head = i < 32 ? i / 32 : 1
    out[i] *= gain * tail * head
  }
  return out
}

// A click at the very start (one cycle at 1 kHz, which the encoder keeps): the game finds it to
// know where the file really begins; sync is when it first goes past 0.4
const click = Float32Array.from({ length: 44 }, (_, i) => 0.9 * Math.sin((2 * Math.PI * i) / 44))
const gap = new Float32Array(Math.floor(RATE * 0.08))
const parts = [click, gap]
let at = click.length + gap.length
const map = { sync: +(click.findIndex(v => Math.abs(v) > 0.4) / RATE).toFixed(5) }
for (const [name, [path, longest, loudness, from]] of Object.entries(CLIPS)) {
  const [pack, file] = path.split('/')
  if (!index[pack][file]) throw new Error(`not found: ${path}`)
  const clip = cut(decode(index[pack][file]), longest, loudness, from)
  map[name] = [+(at / RATE).toFixed(4), +(clip.length / RATE).toFixed(4)]
  parts.push(clip, gap)
  at += clip.length + gap.length
}
const all = new Float32Array(at)
let offset = 0
for (const part of parts) { all.set(part, offset); offset += part.length }

const out = fileURLToPath(new URL('../../src/sounds/', import.meta.url))
mkdirSync(out, { recursive: true })
execFileSync(ffmpeg, ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', `${out}sons.mp3`], { input: Buffer.from(all.buffer) })
writeFileSync(`${out}sons.json`, JSON.stringify(map) + '\n')
console.log(Object.keys(map).length, 'sounds,', (at / RATE).toFixed(1), 's')
