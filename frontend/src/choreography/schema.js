/*
 * What a score must be, checked by the tests (tests/choreography.test.mjs) and by the studio before
 * it plays one that was edited. A score is data only:
 *   id        its name, '<kind>.<what>' (attack.crush, spell.fire.short, death.ice...)
 *   impactMs  when the blow lands: the duration AnimationLayer waits before the result is applied
 *   totalMs   when the last of it is gone (smoke, sparks, settling); nothing waits for this part
 *   tracks    for each of the tracks, the entries: { at, dur, ease, op, params } in ms
 *   params    numbers the code reads that are not an entry (when a shot leaves, the hold of a hit...)
 */
export const TRACKS = ['card', 'vfx', 'hologram', 'camera', 'sfx', 'voice', 'subtitle']
export const KINDS = ['attack', 'heal', 'power', 'spell', 'death', 'entry', 'hero', 'pace']

const isMs = (n) => Number.isFinite(n) && n >= 0

/** The problems of one score, as sentences; an empty list when it is sound. */
export function problemsOf(cue) {
  const problems = []
  if (!cue || typeof cue !== 'object') return ['not an object']
  const where = cue.id || '(no id)'
  if (typeof cue.id !== 'string' || !/^[a-z]+(\.[a-z0-9-]+)+$/.test(cue.id)) problems.push(`${where}: bad id`)
  else if (!KINDS.includes(cue.id.split('.')[0])) problems.push(`${where}: unknown kind`)
  if (!isMs(cue.impactMs)) problems.push(`${where}: impactMs`)
  if (!isMs(cue.totalMs)) problems.push(`${where}: totalMs`)
  if (isMs(cue.impactMs) && isMs(cue.totalMs) && cue.totalMs < cue.impactMs) problems.push(`${where}: totalMs before impactMs`)
  if (!cue.tracks || typeof cue.tracks !== 'object') return [...problems, `${where}: no tracks`]
  for (const [track, entries] of Object.entries(cue.tracks)) {
    if (!TRACKS.includes(track)) { problems.push(`${where}: unknown track ${track}`); continue }
    if (!Array.isArray(entries)) { problems.push(`${where}.${track}: not a list`); continue }
    entries.forEach((entry, i) => {
      const at = `${where}.${track}[${i}]`
      if (typeof entry?.op !== 'string') problems.push(`${at}: op`)
      if (!isMs(entry?.at)) problems.push(`${at}: at`)
      if (entry?.dur !== undefined && !isMs(entry.dur)) problems.push(`${at}: dur`)
      if (isMs(entry?.at) && entry.at + (entry.dur || 0) > cue.totalMs) problems.push(`${at}: ends after totalMs`)
      if (entry?.ease !== undefined && typeof entry.ease !== 'string') problems.push(`${at}: ease`)
      if (entry?.params !== undefined && (typeof entry.params !== 'object' || entry.params === null)) problems.push(`${at}: params`)
    })
  }
  if (cue.params !== undefined && (typeof cue.params !== 'object' || cue.params === null)) problems.push(`${where}: params`)
  return problems
}

/** The problems of every score of a table, keyed by id: the key must be the score's own id. */
export function problemsOfAll(cues) {
  return Object.entries(cues).flatMap(([key, cue]) => [...(cue?.id !== key ? [`${key}: id is ${cue?.id}`] : []), ...problemsOf(cue)])
}
