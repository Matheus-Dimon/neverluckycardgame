import { rivalOf } from './challenge.js'
import { chapterRival } from './story.js'

/** The rival of a match against the computer. challenge: { level, story } (see GameContext). */
export const rivalIn = ({ level, story }) => story ? chapterRival(level) : rivalOf(level)
