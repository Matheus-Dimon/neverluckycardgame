/*
 * Draws the ornaments of the frames, the scenes of the boards and the emblems of the titles, as SVG,
 * into src/assets/cosmetics (used by styles/cosmetic-fx.css and styles/titles.css).
 *   node scripts/cosmetics/art.mjs
 *
 * Frames: a canvas of 162×216 with the card (122×176) at 20,20, so that a piece can grow past the
 * card. Each one has its own silhouette: that is what tells them apart on a small card.
 * Boards: a scene 240 high, repeated or centred by the CSS. The rows of cards cover the middle.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const out = fileURLToPath(new URL('../../src/assets/cosmetics/', import.meta.url))
mkdirSync(out, { recursive: true })
const n = (v) => +v.toFixed(1)
const rnd = (i, k = 1) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) }
const range = (count, f) => Array.from({ length: count }, (_, i) => f(i)).join('')
const save = (name, w, h, body, stretch = true) => writeFileSync(`${out}${name}.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${stretch ? ' preserveAspectRatio="none"' : ''}>${body}</svg>\n`)
const frame = (name, body) => save(`frame-${name}`, 162, 216, body)
const mirror = (body, w = 162) => `${body}<g transform="matrix(-1 0 0 1 ${w} 0)">${body}</g>`
const grad = (id, stops, dir = 'x2="0" y2="1"') => `<linearGradient id="${id}" ${dir}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`

/* ── Frames ──────────────────────────────────────────────── */

// Winter: crystals bursting out of the corners, icicles hanging inside from the top
const shard = (x, y, angle, len, w) => `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M${-w} 0L${n(-w * 0.8)} ${n(-len * 0.7)}L0 ${-len}V0z" fill="#f4fcff"/><path d="M${w} 0L${n(w * 0.8)} ${n(-len * 0.7)}L0 ${-len}V0z" fill="#6db8e6"/><path d="M${-w} 0L${n(-w * 0.8)} ${n(-len * 0.7)}L0 ${-len}L${n(w * 0.8)} ${n(-len * 0.7)}L${w} 0" fill="none" stroke="#17486e" stroke-width=".9"/></g>`
const cluster = shard(24, 192, -128, 17, 3) + shard(30, 193, -168, 16, 3.2) + shard(23, 186, -88, 15, 2.8) + shard(24, 189, -42, 30, 4) + shard(38, 193, -8, 21, 3.4) + shard(28, 191, -16, 40, 4.6)
const small = shard(140, 24, 38, 22, 3.6) + shard(140, 30, 74, 17, 3) + shard(132, 23, 8, 15, 2.8)
frame('inverno', mirror(cluster) + small
  + range(13, i => { const x = 46 + i * 7, l = 7 + rnd(i, 3) * 19; return `<path d="M${x - 3.2} 25h6.4L${x} ${n(25 + l)}z" fill="#dff5ff" stroke="#3f86b4" stroke-width=".6"/><path d="M${x - 1.4} 26L${x - 0.3} ${n(25 + l * 0.7)}" stroke="#fff" stroke-width=".9"/>` }))
save('flake', 60, 60, `<g transform="translate(30 30)" fill="none" stroke-linecap="round">${['#17486e;5.4', '#fff;2.6'].map(s => { const [c, w] = s.split(';'); return range(6, i => `<path transform="rotate(${i * 60})" d="M0 0V-26M0 -11l6 -6M0 -11l-6 -6M0 -18l5 -5M0 -18l-5 -5" stroke="${c}" stroke-width="${w}"/>`) }).join('')}<circle r="4" fill="#8fdcff" stroke="none"/></g>`, false)

// Old iron: spiked rail on top, chains down the sides, a padlock at the foot
const link = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="4.2" ry="6.6" fill="none" stroke="#0d0c0b" stroke-width="4.6"/><ellipse cx="${x}" cy="${y}" rx="4.2" ry="6.6" fill="none" stroke="#a39d92" stroke-width="2.6"/><path d="M${x - 4.2} ${y - 3}v5" stroke="#e8e2d6" stroke-width="1"/>`
const pin = (x, y) => `<rect x="${x - 1.9}" y="${y - 6}" width="3.8" height="12" rx="1.9" fill="#6f6a61" stroke="#0d0c0b" stroke-width="1"/>`
const chain = range(8, i => link(18, 46 + i * 19)) + range(7, i => pin(18, 55.5 + i * 19))
const corner = '<path d="M13 13h32l-7 11H26l-2 14-11 6z" fill="#7d766b" stroke="#0d0c0b" stroke-width="1.4"/><path d="M15 15h26M15 15v24" stroke="#cfc7b8" stroke-width="1.2" fill="none"/><circle cx="20" cy="20" r="2.8" fill="#2a2622"/><circle cx="19.4" cy="19.4" r="1.3" fill="#d8d0c2"/><circle cx="33" cy="19" r="2.2" fill="#2a2622"/><circle cx="19" cy="32" r="2.2" fill="#2a2622"/>'
frame('ferro', chain + `<g transform="translate(124 0)">${chain}</g>`
  + range(5, i => `<path d="M${53 + i * 14 - 5} 22L${53 + i * 14} ${i % 2 ? 6 : 1}L${53 + i * 14 + 5} 22z" fill="#8d867a" stroke="#0d0c0b" stroke-width="1.2"/><path d="M${53 + i * 14 - 3} 20L${53 + i * 14 - 0.4} ${i % 2 ? 10 : 6}" stroke="#ddd5c6" stroke-width="1"/>`)
  + '<path d="M44 19h74v7H44z" fill="#5b554c" stroke="#0d0c0b" stroke-width="1.2"/>'
  + mirror(corner) + `<g transform="matrix(1 0 0 -1 0 216)">${mirror(corner)}</g>`
  + '<path d="M71 190v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#0d0c0b" stroke-width="6.5"/><path d="M71 190v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#a8a195" stroke-width="3.8"/><rect x="65" y="187" width="32" height="25" rx="3" fill="#a0592c" stroke="#0d0c0b" stroke-width="1.5"/><path d="M67 189h28v5H67z" fill="#d48a50"/><circle cx="81" cy="198" r="3.6" fill="#120c08"/><path d="M79.4 199h3.2l1.4 8h-6z" fill="#120c08"/>')

// Smoldering: the card is on fire. Two layers of the same tongues, so the CSS can make them dance
const tongue = (x, y, w, h, lean) => `M${n(x - w)} ${y}C${n(x - w * 1.3)} ${n(y - h * 0.35)} ${n(x + lean * 0.2 - w * 0.2)} ${n(y - h * 0.5)} ${n(x + lean)} ${n(y - h)}C${n(x + lean * 0.7 + w * 0.5)} ${n(y - h * 0.6)} ${n(x + w * 1.5)} ${n(y - h * 0.4)} ${n(x + w)} ${y}z`
const fire = (scale, seed) => {
  const foot = range(11, i => tongue(24 + i * 11.4, 199, 7.5 * scale, (16 + rnd(i, seed) * 20) * scale, (rnd(i, seed + 2) - 0.5) * 10))
  // Up each side: rooted in the rim, they swell outwards and bend back up
  const lick = (y, h, w, side) => { const x = (v) => n(side < 0 ? 25 - v : 137 + v); return `M${x(0)} ${n(y)}C${x(w * 0.8)} ${n(y - 2)} ${x(w * 1.35)} ${n(y - h * 0.4)} ${x(w * 0.75)} ${n(y - h)}C${x(w * 0.7)} ${n(y - h * 0.62)} ${x(w * 0.2)} ${n(y - h * 0.6)} ${x(-1)} ${n(y - h * 0.42)}z` }
  const sides = range(12, i => { if (scale < 1 && i % 2) return ''; const y = 200 - i * 13.5; return lick(y, (30 + rnd(i, seed + 4) * 18) * scale, (11 + rnd(i, seed + 5) * 6) * scale, -1) + lick(y - 6, (30 + rnd(i, seed + 6) * 18) * scale, (11 + rnd(i, seed + 7) * 6) * scale, 1) })
  return foot + sides
}
frame('brasa', `<defs>${grad('g', [[0, '#d8260a'], [0.6, '#ff6a14'], [1, '#ffb640']])}</defs><path d="${fire(1, 1)}" fill="url(#g)" stroke="#5a0c02" stroke-width=".8"/>`)
frame('brasa-viva', `<path d="${fire(0.58, 7)}" fill="#ffe27a"/><path d="${fire(0.3, 7)}" fill="#fffbe6"/>`)

// Crown of ashes: a king's crown over a crimson mantle that opens to the sides
const mantle = '<path d="M81 17C58 15 34 12 13 16 8 40 10 74 14 104c3 3 8 2 11-2 1-22 4-40 15-54 9-11 24-16 41-20z" fill="url(#m)" stroke="#2a0408" stroke-width="1.3"/><path d="M20 20c-3 26-3 52-1 80M30 20c-6 14-8 34-8 58M44 20c-8 8-13 17-15 30M60 20c-8 4-14 9-19 17" stroke="#4a0610" stroke-width="1.5" fill="none"/><path d="M12 99c4 4 10 4 14-1l1 6c-4 5-11 6-15 1z" fill="#f0c458" stroke="#4a2e08" stroke-width=".9"/><path d="M15 106v12M19 107v14M23 106v11" stroke="#f0c458" stroke-width="2"/>'
frame('coroa', `<defs>${grad('m', [[0, '#d0203c'], [0.6, '#9a1024'], [1, '#5a0814']])}${grad('o', [[0, '#fff4c4'], [0.45, '#eab540'], [1, '#8a5a12']])}</defs>${mirror(mantle)}`
  + '<path d="M50 28L44 4l16 11L70 0l11 13L92 0l10 15 16-11-6 24z" fill="url(#o)" stroke="#3a2204" stroke-width="1.5" stroke-linejoin="round"/><path d="M50 22h62v8H50z" fill="#c08a26" stroke="#3a2204" stroke-width="1.2"/>'
  + '<g fill="#fff6d8" stroke="#3a2204" stroke-width=".8"><circle cx="44" cy="4.5" r="2.8"/><circle cx="70" cy="2.8" r="2.6"/><circle cx="92" cy="2.8" r="2.6"/><circle cx="118" cy="4.5" r="2.8"/></g><g fill="#3f86d8" stroke="#3a2204" stroke-width=".7"><circle cx="60" cy="26" r="2.4"/><circle cx="102" cy="26" r="2.4"/></g>'
  + '<path d="M52 196c10 8 20 11 29 11s19-3 29-11" fill="none" stroke="#3a2204" stroke-width="5"/><path d="M52 196c10 8 20 11 29 11s19-3 29-11" fill="none" stroke="#eab540" stroke-width="3"/>')

// Astral: the card at the centre of the orbits, a ringed planet on top, constellations on the rim
const star = (x, y, r, c = '#fff') => `<path d="M${x} ${y - r}L${n(x + r * 0.22)} ${n(y - r * 0.22)}L${x + r} ${y}L${n(x + r * 0.22)} ${n(y + r * 0.22)}L${x} ${y + r}L${n(x - r * 0.22)} ${n(y + r * 0.22)}L${x - r} ${y}L${n(x - r * 0.22)} ${n(y - r * 0.22)}z" fill="${c}"/>`
frame('orbitas', '<g fill="none"><ellipse cx="81" cy="108" rx="78" ry="99" stroke="#7fdcff" stroke-width="1.8"/><ellipse cx="81" cy="108" rx="73" ry="104" stroke="#c79aff" stroke-width="1.1" stroke-dasharray="7 4"/></g><circle cx="4" cy="92" r="5.5" fill="#ff9a6a" stroke="#4a1a10"/><circle cx="2.6" cy="90.4" r="1.8" fill="#ffe0c0"/><circle cx="158" cy="128" r="4.4" fill="#7ff0d0" stroke="#0a4038"/><circle cx="110" cy="205" r="4.6" fill="#ffd86a" stroke="#4a3208"/>')
frame('astral', '<g transform="rotate(-18 81 17)"><path d="M56 17a25 7 0 0 1 50 0" fill="none" stroke="#5a3a9a" stroke-width="4"/><circle cx="81" cy="17" r="13" fill="#7a5ae0" stroke="#120a3a" stroke-width="1.4"/><path d="M69.500 12h23M68 18h26M70 24h22" stroke="#b9a0ff" stroke-width="2.200"/><path d="M73 9a11 11 0 0 1 8-3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M56 17a25 7 0 0 0 50 0" fill="none" stroke="#120a3a" stroke-width="6"/><path d="M56 17a25 7 0 0 0 50 0" fill="none" stroke="#9ff0ff" stroke-width="3.400"/></g>'
  + '<g fill="none" stroke="#9fd0ff" stroke-width="1"><path d="M23 58l1 24-2 22 2 26-1 22M139 52l-1 28 2 20-2 30 1 24M50 193l24-1 20 2 22-2"/></g>'
  + [[23, 58, 5], [24, 82, 3.4], [22, 104, 6], [24, 130, 3.4], [23, 152, 5], [139, 52, 5.5], [138, 80, 3.4], [140, 100, 4.5], [138, 130, 6], [139, 154, 3.6], [50, 193, 4], [74, 192, 5.5], [94, 194, 3.6], [116, 192, 4.6]].map(([x, y, r]) => star(x, y, r)).join(''))

// Emerald: living wood that grows up the sides and ends in antlers, with the stone between them
const leaf = (x, y, a, s = 1, c = '#58c46a') => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 0C-5 -5 -5 -12 0 -17 5 -12 5 -5 0 0z" fill="${c}" stroke="#0d3a1c" stroke-width=".9"/><path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 -2V-13" stroke="#d8ffc0" stroke-width=".7"/>`
const wood = 'M24 200C14 170 28 150 19 122 12 96 27 80 20 54 17 40 24 28 40 23 52 20 62 24 72 22'
const antler = 'M66 21C56 18 46 12 44 1M56 17C46 17 36 13 31 5M45 13C38 13 33 16 26 13M62 19C60 12 62 6 59 1'
const branch = `<path d="${wood}" stroke="#24120a" stroke-width="9" fill="none" stroke-linecap="round"/><path d="${wood}" stroke="#7a4a26" stroke-width="6" fill="none" stroke-linecap="round"/><path d="${wood}" stroke="#b98450" stroke-width="1.300" fill="none" stroke-dasharray="14 7"/><path d="${antler}" stroke="#24120a" stroke-width="5.400" fill="none" stroke-linecap="round"/><path d="${antler}" stroke="#ecd9b0" stroke-width="3" fill="none" stroke-linecap="round"/>`
  + leaf(19, 122, -70) + leaf(21, 118, 40, 0.8, '#8fe07a') + leaf(20, 76, -50, 0.9, '#8fe07a') + leaf(22, 72, 60, 0.8) + leaf(22, 158, -80, 0.9) + leaf(24, 154, 50, 1, '#3fa85a') + leaf(28, 196, -40) + leaf(36, 198, 70, 1.1, '#8fe07a') + leaf(48, 199, 95, 0.9)
  + '<g fill="#fff" stroke="#7a9a6a" stroke-width=".5"><circle cx="20" cy="99" r="2"/><circle cx="24" cy="99" r="2"/><circle cx="22" cy="96.500" r="2"/><circle cx="22" cy="101.500" r="2"/></g><circle cx="22" cy="99" r="1.500" fill="#ffd84a"/>'
frame('esmeralda', mirror(branch) + '<path d="M81 6l11 8v12l-11 9-11-9V14z" fill="#12a050" stroke="#042a12" stroke-width="1.500"/><path d="M81 6l11 8-11 4-11-4z" fill="#a8ffc4"/><path d="M70 14l11 4v17l-11-9z" fill="#3fdc80"/><path d="M75 13l6-4" stroke="#fff" stroke-width="1.600"/>')

/* ── Boards ──────────────────────────────────────────────── */
const board = (name, w, body) => save(`board-${name}`, w, 240, body, false)

// Hall of Ashes: a burnt nave. Broken columns against the glow of the windows, a drift of ash on the floor
const column = (x, top, w = 30) => `<path d="M${x} 240V${top}l${w * 0.2} -9 ${w * 0.2} 6 ${w * 0.25} -12 ${w * 0.2} 9 ${w * 0.15} -4V240z" fill="#1b1816"/><path d="M${x + 5} 240V${top + 4}M${x + 13} 240V${top + 4}M${x + 21} 240V${top + 4}" stroke="#4d463f" stroke-width="2"/><path d="M${x + w - 2} 240V${top}" stroke="#ff8a3a" stroke-width="2.400" opacity=".75"/><path d="M${x - 6} 240v-16h${w + 12}v16z" fill="#2c2723"/>`
const arch = (x) => `<path d="M${x} 190V84a40 52 0 0 1 80 0v106z" fill="url(#w)"/><path d="M${x + 40} 34v156M${x} 96h80M${x} 144h80" stroke="#171412" stroke-width="5"/><path d="M${x} 190V84a40 52 0 0 1 80 0v106" fill="none" stroke="#3b342e" stroke-width="7"/>`
board('cinzas', 600, `<defs>${grad('w', [[0, '#6a1a06'], [0.55, '#d8521a'], [1, '#ffb050']])}${grad('f', [[0, '#8a8078'], [1, '#3a3430']])}</defs><g opacity=".85">${arch(60)}${arch(260)}${arch(460)}</g>${column(12, 30)}${column(170, 112)}${column(372, 54)}${column(560, 142)}`
  + '<path d="M206 240l60-70 12 8-50 62z" fill="#26211d" stroke="#4d463f"/><path d="M0 240v-14q50-26 110-8t120-6 110 10 120-16 140 22v14z" fill="url(#f)"/><path d="M0 228q50-24 110-10t120-6 110 10 120-16 140 22" stroke="#cfc4b6" stroke-width="2" fill="none" opacity=".7"/>')

// Temple of the Sun: the sun in mosaic, set in the floor
const ray = (i, count, r1, r2, w, c) => `<path transform="rotate(${n(i * 360 / count)})" d="M${-w} ${-r1}L0 ${-r2}L${w} ${-r1}z" fill="${c}"/>`
save('sun', 240, 240, `<g transform="translate(120 120)"><circle r="117" fill="none" stroke="#fff0b8" stroke-width="3"/><circle r="109" fill="none" stroke="#b9791c" stroke-width="7" stroke-dasharray="9 5.270"/>${range(16, i => ray(i + 0.5, 16, 50, 88, 8, '#d08a22'))}${range(16, i => ray(i, 16, 50, 102, 10, i % 2 ? '#ffd560' : '#fff3c4'))}<circle r="52" fill="#e09a24" stroke="#fff3c4" stroke-width="3"/><circle r="40" fill="#ffd560"/>${range(12, i => `<path transform="rotate(${i * 30})" d="M0 -8Q9 -20 0 -36Q-9 -20 0 -8" fill="${i % 2 ? '#e09a24' : '#b56e12'}" stroke="#6a3c06" stroke-width="1"/>`)}<circle r="10" fill="#fff6d0" stroke="#6a3c06" stroke-width="2"/></g>`, false)
const marble = (x) => `<path d="M${x} 28h44v184h-44z" fill="url(#c)"/>${range(4, i => `<path d="M${x + 7 + i * 10} 34v172" stroke="#a98a52" stroke-width="2.400"/>`)}<path d="M${x - 9} 8h62v9l-6 11h-50l-6-11z" fill="#fff4d6" stroke="#a87820" stroke-width="2"/><path d="M${x - 9} 17h62" stroke="#e0aa36" stroke-width="4"/><path d="M${x - 9} 232h62v-9l-6-11h-50l-6 11z" fill="#fff4d6" stroke="#a87820" stroke-width="2"/>`
save('columns', 150, 240, `<defs>${grad('c', [[0, '#b89c68'], [0.35, '#fff6de'], [1, '#a88850']], 'x2="1" y2="0"')}</defs>${marble(14)}${marble(92)}`, false)

// Astral Observatory: the arms of an orrery, each ring with its own planet, over a spiral of stars
save('orrery', 480, 480, `<g transform="translate(240 240)" fill="none">${[[70, 2, '#ffe6a0'], [122, 2, '#8fdcff'], [176, 1.6, '#c79aff'], [230, 2.4, '#8fa8ff']].map(([r, w, c]) => `<circle r="${r}" stroke="${c}" stroke-width="${w}"/>`).join('')}<circle r="204" stroke="#6a7ad8" stroke-width="13" stroke-dasharray="1.500 9.180" opacity=".8"/><circle cx="70" r="8" fill="#ffb07a"/><circle cx="-86" cy="86" r="13" fill="#5ac8ff"/><path d="M-94 80q8-5 17 2" stroke="#e0faff" stroke-width="3"/><circle cx="54" cy="-168" r="17" fill="#a070f0"/><path d="M28 -160q26 16 52 -14" stroke="#ffe0a8" stroke-width="4"/><circle cx="162" cy="163" r="10" fill="#7ff0c0"/><circle r="30" fill="#ffd86a"/><circle r="20" fill="#fff6d0"/></g>`, false)
board('astral', 600, `<g fill="none" stroke="#aac4ff" stroke-width="1.500" opacity=".85"><path d="M40 60l46 22 40-30 52 20-12 48M86 82l-10 52M420 170l48-26 36 30 50-24 20-54M468 144l-14-60"/></g>${[[40, 60, 6], [86, 82, 10], [126, 52, 7], [178, 72, 9], [166, 120, 6], [76, 134, 7], [420, 170, 7], [468, 144, 11], [504, 174, 6], [554, 150, 8], [574, 96, 7], [454, 84, 8]].map(([x, y, r]) => star(x, y, r)).join('')}${range(60, i => `<circle cx="${n(rnd(i, 1) * 600)}" cy="${n(rnd(i, 2) * 240)}" r="${n(0.6 + rnd(i, 3) * 1.3)}" fill="${['#fff', '#bfe0ff', '#e6c8ff'][i % 3]}"/>`)}`)

// Emerald Grove: a forest at dusk. Trunks near and far, ferns, and mushrooms that give light
const trunk = (x, w, c, edge) => `<path d="M${x - w * 1.7} 240Q${x - w * 0.5} 214 ${x - w / 2} 160Q${x - w * 0.35} 80 ${x - w * 0.7} 0H${x + w * 0.6}Q${x + w * 0.35} 90 ${x + w / 2} 160Q${x + w * 0.6} 214 ${x + w * 1.8} 240z" fill="${c}"/><path d="M${x + w * 0.42} 6Q${x + w * 0.2} 90 ${x + w * 0.36} 160T${x + w * 1.3} 238" stroke="${edge}" stroke-width="2.400" fill="none"/>`
const shroom = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="26" ry="16" fill="#7dffb0" opacity=".22"/><path d="M-3 0q1 10-1 18h9q-3-8-1-18z" fill="#e8ffdc"/><path d="M-14 1Q-11 -14 1 -14T16 1Q1 7 -14 1z" fill="#58f0a0" stroke="#0a4a2a" stroke-width="1.200"/><circle cx="-4" cy="-6" r="2.200" fill="#f0fff0"/><circle cx="5" cy="-4" r="1.700" fill="#f0fff0"/></g>`
const fern = (x, s) => `<g transform="translate(${x} 240) scale(${s})" fill="none" stroke="#3f9a4a" stroke-width="3" stroke-linecap="round">${range(5, i => `<path d="M0 0Q${(i - 2) * 12} -34 ${(i - 2) * 24} ${-46 + Math.abs(i - 2) * 13}"/>`)}</g>`
board('esmeralda', 600, `<defs>${grad('l', [[0, '#d8ffa0', 0.5], [1, '#d8ffa0', 0]])}</defs><path d="M150 0h70l-60 240h-110zM400 0h50l70 240h-90z" fill="url(#l)"/>${[96, 214, 330, 408, 536].map((x, i) => trunk(x, 15 + (i % 3) * 4, '#17442a', '#2f7a48')).join('')}${trunk(20, 44, '#0a1f12', '#5fc070')}${trunk(620, 44, '#0a1f12', '#5fc070')}${trunk(280, 34, '#0a1f12', '#5fc070')}${trunk(480, 50, '#0a1f12', '#5fc070')}`
  + `<path d="M0 0h600v16q-22 24-44 6t-50 10-52-8-46 12-56-14-50 14-48-10-54 10-50-14-52 12-48-12-50 8z" fill="#1c5a30"/><path d="M0 16q22 22 50 6t48 12 52-12 50 14 54-10 48 10 50-14 56 14 46-12 52 8 50-10 44-6" fill="none" stroke="#58b862" stroke-width="3"/><path d="M0 240v-12q60-16 130-4t140-4 150 4 180-6v22z" fill="#1c5a30"/>${fern(150, 1)}${fern(368, 1.200)}${fern(572, 0.900)}${shroom(76, 214, 1)}${shroom(100, 224, 0.700)}${shroom(338, 216, 1.100)}${shroom(424, 222, 0.800)}${shroom(560, 212, 0.900)}`)

/* ── Titles: the emblem at the ends of each plaque ───────── */
const emblem = (name, w, h, body) => save(`title-${name}`, w, h, body, false)
emblem('trevo', 40, 40, '<g transform="rotate(-14 20 20)" stroke="#12260c" stroke-width="1.600"><path d="M20 20Q22 32 30 37" fill="none" stroke-width="3"/><g fill="#6a9a48"><path d="M20 19C11 20 4 16 6 9 8 5 13 6 14 9 15 5 20 4 21 9 22 13 21 17 20 19z"/><path d="M20 19C20 28 14 33 8 30 4 27 7 23 10 22 5 20 7 15 11 16 15 17 18 18 20 19z"/><path d="M22 20C30 22 34 28 30 32 26 35 23 31 23 28 20 31 17 28 19 24z"/></g><path d="M27 15c4-7 9-7 10-3 0 3-3 4-4 4" fill="none" stroke="#6a9a48" stroke-dasharray="2.400 2"/></g>')
emblem('espada', 64, 28, '<path d="M2 14l9-5h36l0 10H11z" fill="#e8edf2" stroke="#1a0606" stroke-width="1.500"/><path d="M8 14h38" stroke="#8a97a6" stroke-width="2"/><path d="M46 3h5v22h-5z" fill="#b8892c" stroke="#1a0606" stroke-width="1.300"/><path d="M51 11h9v6h-9z" fill="#6a1410" stroke="#1a0606" stroke-width="1.300"/><circle cx="61" cy="14" r="2.800" fill="#e0b040" stroke="#1a0606"/>')
emblem('lanterna', 28, 44, '<path d="M14 0v8" stroke="#d8a050" stroke-width="2"/><path d="M7 14q0-7 7-7t7 7z" fill="#c08a3a" stroke="#2a1606" stroke-width="1.300"/><path d="M7 14h14l3 20H4z" fill="#0f5a42" stroke="#c08a3a" stroke-width="2.400"/><path d="M14 17c6 7 5 14 0 15-5-1-6-8 0-15z" fill="#7dffcb"/><path d="M14 23c3 4 2 8 0 8s-3-4 0-8z" fill="#fff"/><path d="M3 34h22v5H3z" fill="#c08a3a" stroke="#2a1606" stroke-width="1.300"/>')
emblem('pegada', 44, 30, '<g fill="#d8cfc2"><g transform="rotate(78 10 20)"><ellipse cx="10" cy="17" rx="4.400" ry="7"/><ellipse cx="10" cy="28" rx="3.200" ry="3.600"/></g><g transform="translate(20 -11) rotate(78 10 20)" opacity=".8"><ellipse cx="10" cy="17" rx="4.400" ry="7"/><ellipse cx="10" cy="28" rx="3.200" ry="3.600"/></g></g>')
emblem('aticador', 200, 20, `<defs>${grad('h', [[0, '#4a4540'], [0.62, '#7a746a'], [0.8, '#c8401a'], [0.93, '#ff9a2a'], [1, '#fff0b0']], 'x2="1" y2="0"')}</defs><circle cx="9" cy="10" r="6" fill="none" stroke="#8a8478" stroke-width="3.400"/><path d="M15 8h166l14-4-6 6 6 6-14-4H15z" fill="url(#h)" stroke="#0d0a08" stroke-width="1"/><path d="M172 11q3 8 11 7" stroke="#ff9a2a" stroke-width="3" fill="none"/><path d="M24 7v6M30 7v6M36 7v6" stroke="#1a1614" stroke-width="2"/>`)
emblem('asa', 60, 44, `<defs>${grad('a', [[0, '#fff0b8'], [0.5, '#e0a030'], [1, '#7a3008']])}</defs><path d="M58 24C46 22 34 14 28 1 27 9 30 15 34 20 25 17 17 11 12 4 13 13 18 20 25 25 17 24 9 21 3 16 7 25 15 30 24 32 18 33 13 33 8 31 18 42 40 42 58 34z" fill="url(#a)" stroke="#2a0c02" stroke-width="1.500" stroke-linejoin="round"/>`)
