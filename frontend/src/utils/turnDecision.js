const rollDie = () => 1 + Math.floor(Math.random() * 6)

/** In the Story, the rival always wants the same as John and always wins the dice. */
export const unluckyTurn = (wantsFirst) => ({ playsFirst: !wantsFirst, dice: { mine: 1, theirs: 6 } })

/**
 * Who plays first against the AI, which wants to start half of the time. When both want the same,
 * each one rolls a die and the higher one gets their wish (the server does it in online matches).
 *
 * Random, so it must stay out of the reducer.
 */
export function decideTurn(wantsFirst) {
  const aiWantsFirst = Math.random() < 0.5
  if (aiWantsFirst !== wantsFirst) return { playsFirst: wantsFirst, dice: null }

  let mine, theirs
  do {
    mine = rollDie()
    theirs = rollDie()
  } while (mine === theirs)
  return { playsFirst: (mine > theirs) === wantsFirst, dice: { mine, theirs } }
}
