import test from 'node:test'
import assert from 'node:assert/strict'
import { BACK_PRIORITY, addBackHandler, handleBack, onExitHint } from '../src/native/backButton.js'

const ref = (fn) => ({ current: fn })

test('a dialog answers before the match, and the match before the screen', () => {
  const calls = []
  const removeScreen = addBackHandler(ref(() => { calls.push('screen'); return true }), BACK_PRIORITY.SCREEN)
  const removeMatch = addBackHandler(ref(() => { calls.push('match'); return false }), BACK_PRIORITY.MATCH)
  const removeDialog = addBackHandler(ref(() => { calls.push('dialog'); return true }), BACK_PRIORITY.DIALOG)

  assert.equal(handleBack(), 'handled')
  assert.deepEqual(calls, ['dialog'])

  removeDialog()
  assert.equal(handleBack(), 'handled')
  assert.deepEqual(calls, ['dialog', 'match', 'screen']) // the match had nothing open: the screen decides

  removeMatch()
  removeScreen()
})

test('between equals, the newest screen answers', () => {
  const calls = []
  const removeOld = addBackHandler(ref(() => { calls.push('old'); return true }))
  const removeNew = addBackHandler(ref(() => { calls.push('new'); return true }))
  handleBack()
  assert.deepEqual(calls, ['new'])
  removeNew()
  removeOld()
})

test('with nobody answering, the first press only warns; the app never closes on a single press', () => {
  const hints = []
  const stop = onExitHint(value => hints.push(value))
  assert.equal(handleBack(), 'armed')
  assert.equal(hints.at(-1), true)
  assert.equal(handleBack(), 'exit') // second press within two seconds (exitApp does nothing outside the app)
  assert.equal(hints.at(-1), false)
  stop()
})
