/**
 * The two WebGL canvases of a match (the effects' Pixi and the holograms' three) take turns to start.
 *
 * The browser has one GPU process: while it compiles the holograms' shaders (seconds on Windows/D3D),
 * Pixi's getContext waited behind them with the page frozen (11.5 s of the arrival measured in
 * docs/perf-animacoes.md). The effects start first, compile their one shader, and say so; the
 * holograms wait for that, or for a few seconds at most (no effects canvas, or it failed).
 */
let release = null
let gate = null

const arm = () => { gate = new Promise(resolve => { release = resolve }) }
// Until the effects canvas has started, whoever asks waits: it is a lazy chunk, and may mount after
// the board has already asked for the holograms
arm()

/** The effects canvas has gone (left the match): the next one to start goes first again. */
export function fxGone() {
  if (!release) arm()
}

/** The effects canvas is ready (or gave up): the others can start. */
export function fxSettled() {
  release?.()
  release = null
}

/** Resolves when the effects canvas has started, or after `ms` (none on this screen, or it hangs). */
export function afterFx(ms = 5000) {
  return Promise.race([gate, new Promise(resolve => setTimeout(resolve, ms))])
}
