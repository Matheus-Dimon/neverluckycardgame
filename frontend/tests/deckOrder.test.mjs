import test from 'node:test'
import assert from 'node:assert/strict'
import { copyKeys, dropAt, dropOne, moveCard } from '../src/utils/deckOrder.js'

const deck = ['a', 'b', 'a', 'c', 'a']

test('a card changes place and the others keep their order', () => {
  assert.deepEqual(moveCard(deck, 3, 0), ['c', 'a', 'b', 'a', 'a'])
  assert.deepEqual(moveCard(deck, 0, 3), ['b', 'a', 'c', 'a', 'a'])
  assert.deepEqual(deck, ['a', 'b', 'a', 'c', 'a'], 'the list it came from is left alone')
})

test('a place that is not in the deck changes nothing', () => {
  for (const [from, to] of [[0, 0], [0, 5], [5, 0], [-1, 2]]) assert.equal(moveCard(deck, from, to), deck)
  assert.equal(dropAt(deck, 9), deck)
  assert.equal(dropOne(deck, 'z'), deck)
})

test('only one copy goes: that one, or the last to be drawn', () => {
  assert.deepEqual(dropAt(deck, 0), ['b', 'a', 'c', 'a'])
  assert.deepEqual(dropOne(deck, 'a'), ['a', 'b', 'a', 'c'])
})

test('each copy has a name of its own', () => {
  assert.deepEqual(copyKeys(deck), ['a#1', 'b#1', 'a#2', 'c#1', 'a#3'])
})
