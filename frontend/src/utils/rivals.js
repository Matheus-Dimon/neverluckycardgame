import { rivalOf } from './challenge.js'
import { chapterRival } from './story.js'
import { rogueRival } from './rogue.js'

/** The rival of a match against the computer. challenge: { level, story, rogue } (see GameContext). */
export const rivalIn = ({ level, story, rogue }) => story ? chapterRival(level) : rogue ? rogueRival(level) : rivalOf(level)
