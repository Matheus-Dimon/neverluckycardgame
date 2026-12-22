/*
 * Makes the pictures of the networks (docs/lancamento/artes) and of the site (public/favicon.png,
 * public/og-card.jpg) out of the game's own art: the heroes' full bodies (public/holo), the dungeon's
 * stone and the game's letters. Run it again when the art or the texts below change:
 *
 *   node scripts/social/build.mjs [part of a name]
 *
 * Each picture is a small HTML page photographed by a headless Edge or Chrome. The letters come from
 * Google Fonts, as in the game, so it needs internet.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const out = join(root, '../docs/lancamento/artes')
const site = join(root, 'public')
const DEBUG = 9341
const file = (path) => pathToFileURL(join(root, path)).href

const CSS = `
* { box-sizing: border-box; margin: 0 }
html, body { width: 100%; height: 100%; overflow: hidden; background: #0d0b0a }
body { position: relative; color: #dccda6; font-family: Spectral, serif }
.wall { position: absolute; inset: 0; background: url(${file('src/images/stone/muro.webp')}) 0 0 / 640px, #2c2621; background-blend-mode: overlay; image-rendering: pixelated }
.dark { position: absolute; inset: 0; background: radial-gradient(ellipse at var(--x, 50%) var(--y, 45%), rgba(0,0,0,.05), rgba(6,5,5,.72) 62%, rgba(6,5,5,.94)) }
.floor { position: absolute; inset: auto 0 0; height: 30%; background: linear-gradient(transparent, #060505 85%) }
.hero { position: absolute; width: 272px; height: 464px; background: 0 0 / 544px 464px no-repeat; image-rendering: pixelated; transform-origin: 50% 100%; filter: drop-shadow(0 0 1px #000) drop-shadow(0 6px 8px #000) }
.mark { display: flex; white-space: nowrap; font: 400 100px/1.1 MedievalSharp, serif; filter: drop-shadow(0 3px 0 #000) drop-shadow(0 8px 10px #000) }
.mark span { background: url(${file('src/images/stone/pedra.webp')}) 0 0 / 180px, var(--m); background-blend-mode: overlay; -webkit-background-clip: text; color: transparent }
.mark span:first-child { --m: linear-gradient(180deg, #f3e0ab 15%, #b98f3d 60%, #5d4519) }
.mark span:last-child { --m: linear-gradient(180deg, #d0685a 10%, #a52b23 55%, #5a1512) }
h1 { font: 900 84px/1.08 Cinzel, serif; color: #f0dfae; text-shadow: 0 4px 0 #000, 0 10px 22px #000; text-wrap: balance }
h1 b { color: #d4574a; font-weight: 900 }
p { font-size: 38px; line-height: 1.35; color: #dccda6; text-shadow: 0 2px 3px #000, 0 0 14px #000; text-wrap: balance }
.box { position: absolute }
.slab { position: absolute; border: 3px solid #000; background: url(${file('src/images/stone/pedra.webp')}) 0 0 / 512px, #26221f; background-blend-mode: overlay; image-rendering: pixelated; box-shadow: inset 0 0 0 3px #5d4519, 0 10px 26px #000 }
.card { position: absolute; width: 128px; height: 180px; image-rendering: pixelated; transform-origin: 0 0; border: 2px solid #000; box-shadow: 0 0 0 2px #5d4519, 0 5px 8px #000 }
.n { position: absolute; display: grid; place-items: center; width: 74px; height: 74px; border: 3px solid #000; background: #7a6234; box-shadow: inset 0 0 0 2px #e0c078; color: #fff3cd; font: 900 40px Cinzel, serif; text-shadow: 0 2px 0 #000 }
.tag { display: inline-block; padding: 10px 24px; border: 3px solid #000; background: #181513; box-shadow: inset 0 0 0 2px #5d4519; color: #e0c078; font: 700 30px Cinzel, serif; letter-spacing: .06em }
`
const box = (x, y, w, html, style = '') => `<div class="box" style="left:${x}px;top:${y}px;width:${w}px;${style}">${html}</div>`
const bg = (x = '50%', y = '45%') => `<div class="wall"></div><div class="dark" style="--x:${x};--y:${y}"></div>`
/** A hero standing with the feet at (x, y), `scale` times the size of the drawing. */
const hero = (name, x, y, scale, style = '') =>
  `<div class="hero" style="left:${x - 136}px;top:${y - 464}px;transform:scale(${scale});background-image:url(${file(`public/holo/hero-${name}.webp`)});${style}"></div>`
const mark = (size) => `<div class="mark" style="font-size:${size}px"><span>Never</span><span>Lucky</span></div>`
const card = (id, x, y, scale) => `<img class="card" src="${file(`src/images/cards/${id}.webp`)}" style="left:${x}px;top:${y}px;transform:scale(${scale})">`
const floor = '<div class="floor"></div>'

/** A post: portrait 4:5, the mark at the foot. */
const post = (html, x, y) => ({ w: 1080, h: 1350, html: bg(x, y) + html + box(0, 1240, 1080, mark(62), 'display:grid;place-items:center') })

/** The hero's face in the niche: what is left of it when the picture is 40 pixels wide. */
const face = (size) => `${bg('50%', '40%')}<div style="position:absolute;inset:0;transform:scale(${size / 1024});transform-origin:0 0;width:1024px;height:1024px">
  ${hero('guerreiro', 504, 2100, 4.4)}</div>`

const PICTURES = {
  'perfil': { w: 1024, h: 1024, html: face(1024) },
  'capa-youtube': { w: 2560, h: 1440, html: `${bg()}${hero('mago', 700, 1130, 1.35)}${hero('guerreiro', 1960, 1130, 1.35)}
    ${box(780, 560, 1060, `<div style="display:grid;justify-items:center;gap:14px;text-align:center">${mark(150)}<p style="font-size:44px">Quem perde foi superado, não azarado.</p></div>`)}${floor}` },
  'capa-x': { w: 1500, h: 500, html: `${bg('60%')}${hero('arqueiro', 1330, 486, 1)}${hero('guerreiro', 1150, 492, 1)}${hero('mago', 970, 486, 1)}
    ${box(330, 130, 560, `${mark(96)}<p style="font-size:30px;margin-top:8px">Quem perde foi superado, não azarado.</p>`)}` },
  'capa-discord': { w: 1920, h: 1080, html: `${bg()}${hero('mago', 420, 1030, 1.75)}${hero('arqueiro', 1500, 1030, 1.75)}${hero('guerreiro', 960, 1050, 2)}${floor}` },
  'og-card': { w: 1200, h: 630, dir: site, html: `${bg('70%')}${hero('arqueiro', 1060, 610, 1.05)}${hero('mago', 740, 610, 1.05)}${hero('guerreiro', 900, 622, 1.2)}
    ${box(60, 170, 560, `${mark(100)}<p style="font-size:36px;margin-top:16px">Card game sem sorteio na partida. Quem perde foi superado, não azarado.</p>`)}` },
  'favicon': { w: 64, h: 64, dir: site, html: face(64) },
  'destaque-como-jogar': { w: 1080, h: 1920, html: bg() + card('p1_010', 290, 608, 3.9) },
  'destaque-skins': { w: 1080, h: 1920, html: bg() + hero('guerreiro-solar', 540, 2120, 3) },
  'destaque-beta': { w: 1080, h: 1920, html: bg() + hero('mago', 540, 2050, 3) },

  'p01-superado': post(`${hero('guerreiro', 560, 1200, 1.75)}${floor}${box(70, 70, 940, '<h1>Quem perde foi <b>superado</b>, não azarado.</h1>', 'text-align:center')}`, '50%', '65%'),
  'p02-ordem-do-deck': post(`${box(70, 80, 940, '<h1>Sua próxima carta não é sorte. <b>Você</b> pôs ela ali.</h1>', 'text-align:center')}
    ${['p1_001', 'p1_007', 'p1_010', 'p1_016'].map((id, i) => card(id, 66 + i * 246, 560, 1.66) + `<span class="n" style="left:${134 + i * 246}px;top:820px">${i + 5}</span>`).join('')}
    ${box(90, 990, 900, '<p>O deck não é embaralhado. A ordem da lista é a ordem da compra.</p>', 'text-align:center')}`),
  'p03-skin-antes-depois': post(`${hero('guerreiro', 280, 1130, 1.6)}${hero('guerreiro-solar', 800, 1130, 1.6)}${floor}
    ${box(70, 70, 940, '<h1>Mesma luta.<br>Outra <b>presença</b>.</h1>', 'text-align:center')}
    ${box(90, 1160, 380, '<span class="tag">Godofredo</span>', 'text-align:center')}${box(610, 1160, 380, '<span class="tag">Paladino Solar</span>', 'text-align:center')}`, '50%', '65%'),
  'p04-o-dado': post(`<div class="slab" style="left:390px;top:500px;width:300px;height:300px;transform:rotate(-8deg)">
      ${[[60, 60], [186, 60], [60, 186], [186, 186], [123, 123]].map(([x, y]) => `<i style="position:absolute;left:${x}px;top:${y}px;width:48px;height:48px;background:#060505;box-shadow:0 3px 0 #544d46"></i>`).join('')}</div>
    ${box(70, 80, 940, '<h1>Existe <b>um</b> dado no NeverLucky.</h1>', 'text-align:center')}
    ${box(90, 900, 900, '<p>Se os dois pedirem a mesma posição, ele decide quem começa. Depois disso, mais nada é sorteado.</p>', 'text-align:center')}`),
  'p05-tres-herois': post(`${hero('mago', 225, 1150, 1.3)}${hero('arqueiro', 855, 1150, 1.3)}${hero('guerreiro', 540, 1190, 1.5)}${floor}
    ${box(70, 70, 940, '<h1>Força, magia ou <b>distância</b>?</h1><p style="margin-top:22px">Três heróis. Cada um ganha de um jeito.</p>', 'text-align:center')}`, '50%', '65%'),
  'p06-sem-vantagem': post(`${hero('mago-astral', 780, 1190, 1.75)}${floor}${box(70, 90, 940, '<h1>Dinheiro compra a capa. <b>Não a vitória.</b></h1>')}
    ${box(70, 560, 430, '<p>Nenhum item da loja muda dano, cura, mana ou cartas. E não existe caixa aleatória.</p>')}`, '70%', '65%'),
  'p07-voto-skin': post(`${hero('arqueiro', 280, 1110, 1.5)}${hero('arqueiro-esmeralda', 800, 1110, 1.5)}${floor}
    ${box(70, 70, 940, '<h1>Qual entra em <b>campo</b>?</h1><p style="margin-top:18px">Vote nos comentários.</p>', 'text-align:center')}
    ${box(90, 1140, 380, '<span class="tag">A</span>', 'text-align:center')}${box(610, 1140, 380, '<span class="tag">B</span>', 'text-align:center')}`, '50%', '65%'),
  'p08-calabouco': post(`${hero('dragao', 540, 1180, 1.65)}${floor}${box(70, 70, 940, '<h1>Uma vida. Um herói. <b>Até onde você desce?</b></h1>', 'text-align:center')}`, '50%', '65%'),
  'p09-lance-do-dia': post(`<div class="slab" style="left:90px;top:430px;width:900px;height:640px"></div>
    ${box(70, 80, 940, '<h1>O que <b>você</b> faria nesta rodada?</h1>', 'text-align:center')}
    ${box(140, 690, 800, '<p>Cole aqui a captura da sua partida</p>', 'text-align:center')}${box(90, 1110, 900, '<p>Responda antes de abrir os comentários.</p>', 'text-align:center')}`),
  'p10-beta-aberto': post(`${hero('arqueiro', 800, 1200, 1.7)}${floor}${box(70, 90, 940, '<h1>O beta está aberto. <b>Ache o que eu deixei passar.</b></h1>')}
    ${box(70, 640, 440, '<p>De graça, no navegador. Quem joga agora ajuda a decidir o que muda.</p>')}`, '70%', '65%'),
}

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium',
]
const browserPath = process.env.BROWSER || BROWSERS.find(existsSync)
if (!browserPath) throw new Error('No Edge or Chrome found (set BROWSER)')
const work = mkdtempSync(join(tmpdir(), 'nl-social-'))
mkdirSync(out, { recursive: true })

const browser = spawn(browserPath, ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${work}`,
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' })

async function until(fn) {
  for (let i = 0; i < 120; i++) { try { const v = await fn(); if (v) return v } catch { /* not yet */ } await new Promise(r => setTimeout(r, 250)) }
  throw new Error('The browser did not answer')
}

try {
  const page = await until(async () => (await (await fetch(`http://127.0.0.1:${DEBUG}/json/list`)).json()).find(t => t.type === 'page'))
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail })
  let id = 0
  const pending = new Map()
  let loaded = () => {}
  ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (msg.method === 'Page.loadEventFired') loaded(); const p = pending.get(msg.id); if (p) { pending.delete(msg.id); msg.error ? p.fail(new Error(msg.error.message)) : p.ok(msg.result) } }
  const send = (method, params = {}) => new Promise((ok, fail) => { 
    pending.set(++id, { ok, fail })
    setTimeout(() => fail(new Error(`${method}: no answer in 30 s`)), 30000).unref()
    ws.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value

  await send('Page.enable')
  for (const [name, { w, h, html, dir = out }] of Object.entries(PICTURES)) {
    if (process.argv[2] && !name.includes(process.argv[2])) continue
    const path = join(work, `${name}.html`)
    writeFileSync(path, `<!DOCTYPE html><meta charset="utf-8"><title>${name}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&family=MedievalSharp&family=Spectral&display=block"><style>${CSS}</style>${html}`)
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false })
    let letters = false
    for (let attempt = 0; attempt < 4 && !letters; attempt++) { // the fonts' server does not always answer at once
      const load = new Promise((ok, fail) => { loaded = ok; setTimeout(() => fail(new Error(`${name} did not load`)), 30000).unref() })
      await send('Page.navigate', { url: pathToFileURL(path).href })
      await load
      letters = await evaluate(`Promise.all(['900 20px Cinzel', '20px MedievalSharp', '20px Spectral'].map(f => document.fonts.load(f))).then(l => l.every(f => f.length), () => false)`)
    }
    if (!letters) throw new Error('The letters did not load: is there internet?')
    const jpeg = w > 1024 // the big ones: a third of the weight, and every network takes them
    const { data } = await send('Page.captureScreenshot', { ...(jpeg ? { format: 'jpeg', quality: 92 } : { format: 'png' }), clip: { x: 0, y: 0, width: w, height: h, scale: 1 } })
    writeFileSync(join(dir, `${name}.${jpeg ? 'jpg' : 'png'}`), Buffer.from(data, 'base64'))
    console.log(name, `${w}x${h}`)
  }
  await send('Browser.close').catch(() => {})
  ws.close()
} finally {
  // Edge's first process leaves at once: the one on the debugging port is this script's as well
  if (process.platform === 'win32') {
    const net = spawnSync('netstat', ['-ano'], { encoding: 'utf8' }).stdout || ''
    const pid = net.match(new RegExp(`:${DEBUG}\\s+\\S+\\s+LISTENING\\s+(\\d+)`))?.[1]
    if (pid) spawnSync('taskkill', ['/T', '/F', '/PID', pid], { stdio: 'ignore' })
  } else browser.kill()
  setTimeout(() => { try { rmSync(work, { recursive: true, force: true }) } catch { /* still locked: it is in the temp folder */ } process.exit() }, 1500)
}
