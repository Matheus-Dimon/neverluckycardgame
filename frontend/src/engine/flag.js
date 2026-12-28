/*
 * The battlefield engine (src/engine) is being proved: it is on only by ?engine in the address, never
 * by default. Today only the studio reads it (?studio&engine, the proof scene); the board of a match
 * is the one of the components.
 */
export const ENGINE = typeof window !== 'undefined' && !!window.location && new URLSearchParams(window.location.search).has('engine')
