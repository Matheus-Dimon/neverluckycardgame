/*
 * The game's pictures are lossless WebP: every pixel exactly as drawn, the hidden ones too (exact),
 * about a third smaller than the PNGs they replaced. The coder is libwebp in WebAssembly
 * (@jsquash/webp, a dev dependency). At its best compression it takes seconds per picture, so a
 * run queues its pictures (later) and encodes them at the end on every core (writeAll).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { availableParallelism } from 'node:os'
import { Worker, isMainThread, parentPort } from 'node:worker_threads'

/** What every picture of the game was made with: other settings give other files. */
export const OPTIONS = { lossless: 1, exact: 1, quality: 100, method: 6 }

const require = createRequire(import.meta.url)
const wasm = (file) => WebAssembly.compile(readFileSync(require.resolve(`@jsquash/webp/codec/${file}`)))

let encoder
function encode(rgba, width, height) {
  encoder ??= (async () => {
    const codec = await import('@jsquash/webp/encode.js')
    await codec.init(await wasm('enc/webp_enc_simd.wasm'))
    return codec.default
  })()
  const data = new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength)
  return encoder.then(go => go({ data, width, height }, OPTIONS))
}

const queue = []

/** rgba: 4 bytes a pixel, row after row. Written by writeAll. */
export function later(path, rgba, width, height) {
  queue.push({ path, rgba, width, height })
}

/** Encodes and writes what was queued, one worker per core. */
export async function writeAll() {
  const jobs = queue.splice(0)
  const workers = Math.min(jobs.length, availableParallelism())
  await Promise.all(Array.from({ length: workers }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url))
    const next = () => {
      const job = jobs.shift()
      if (job) worker.postMessage(job)
      else worker.terminate().then(resolve, reject)
    }
    worker.on('message', next)
    worker.once('error', reject)
    next()
  })))
}

if (!isMainThread) {
  parentPort.on('message', async ({ path, rgba, width, height }) => {
    writeFileSync(path, Buffer.from(await encode(rgba, width, height)))
    parentPort.postMessage(path)
  })
}

let decoder
/** The pixels of a picture as { w, h, px }, px RGBA. */
export async function readWebp(path) {
  decoder ??= (async () => {
    // The decoder hands back an ImageData, which only browsers have
    globalThis.ImageData ??= class ImageData {
      constructor(data, width, height) { Object.assign(this, { data, width, height }) }
    }
    const codec = await import('@jsquash/webp/decode.js')
    await codec.init(await wasm('dec/webp_dec.wasm'))
    return codec.default
  })()
  const image = await (await decoder)(readFileSync(path))
  return { w: image.width, h: image.height, px: Buffer.from(image.data.buffer, image.data.byteOffset, image.data.byteLength) }
}
