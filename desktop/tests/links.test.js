const test = require('node:test')
const assert = require('node:assert/strict')
const { INSTALLER, SITE, isGame, isSafeOutside, isUpdate } = require('../links.js')

test('only the game opens inside the window', () => {
  assert.ok(isGame(`${SITE}/privacy`))
  for (const url of ['https://neverluckycardgame.vercel.app.evil.com/', 'http://neverluckycardgame.vercel.app/', 'https://example.com', 'file:///C:/', 'nope']) assert.equal(isGame(url), false, url)
})

test('nothing but web pages and e-mail is handed to the system', () => {
  assert.ok(isSafeOutside('https://example.com') && isSafeOutside('mailto:a@b.c'))
  for (const url of ['file:///C:/Windows/System32/calc.exe', 'ms-settings:', 'javascript:alert(1)', 'http://example.com', '']) assert.equal(isSafeOutside(url), false, url)
})

test('only the exact address of the site asks for an update, and the installer may be opened outside', () => {
  assert.ok(isUpdate(`${SITE}/desktop/update`))
  for (const url of [SITE, `${SITE}/desktop/update/x`, 'https://example.com/desktop/update', '']) assert.equal(isUpdate(url), false, url)
  assert.ok(isSafeOutside(INSTALLER))
})
