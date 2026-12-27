/*
 * Who is in the match being shown, for the voices: the hero of each side (MAGE, WARRIOR, ARCHER) and
 * the turn, which goes into what decides a take (the same on both screens). Set by Board as the
 * state changes; read by the voice op. It decides nothing about the match.
 */
export const match = {
  heroes: { player1: null, player2: null },
  turn: 0,
  set({ heroes, turn } = {}) {
    if (heroes) this.heroes = { ...this.heroes, ...heroes }
    if (turn !== undefined) this.turn = turn
  },
}
