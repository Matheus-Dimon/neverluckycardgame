import { useEffect, useRef } from 'react'
import { isNativeApp, exitApp } from './platform.js'

/*
 * The Android back button. Each screen that cares registers what back means to it; the most
 * important one that is on screen answers (a dialog before the board, the board before the
 * screen), and the newest wins between equals. A handler returns true when it dealt with the
 * press; when nobody does, the first press warns and a second one within two seconds closes the
 * app. A match is never left from here without the confirmation the surrender button asks for.
 */

export const BACK_PRIORITY = { SCREEN: 0, MATCH: 10, DIALOG: 20 }

const handlers = []
let order = 0
let exitArmedUntil = 0
const listeners = new Set()
let hint = false

const setHint = (value) => {
  hint = value
  listeners.forEach(listener => listener(value))
}

/** Subscribes to the "press again to exit" hint. */
export function onExitHint(listener) {
  listeners.add(listener)
  listener(hint)
  return () => listeners.delete(listener)
}

/** Runs one back press through the handlers. Exported for tests and for the web, which has none. */
export function handleBack() {
  const ordered = [...handlers].sort((a, b) => b.priority - a.priority || b.order - a.order)
  for (const entry of ordered) {
    if (entry.fn.current && entry.fn.current() === true) return 'handled'
  }
  const now = Date.now()
  if (now < exitArmedUntil) {
    setHint(false)
    exitApp()
    return 'exit'
  }
  exitArmedUntil = now + 2000
  setHint(true)
  setTimeout(() => { if (Date.now() >= exitArmedUntil) setHint(false) }, 2100)
  return 'armed'
}

/** Registers a handler; returns the function that removes it. */
export function addBackHandler(fnRef, priority = BACK_PRIORITY.SCREEN) {
  const entry = { fn: fnRef, priority, order: order++ }
  handlers.push(entry)
  return () => {
    const index = handlers.indexOf(entry)
    if (index >= 0) handlers.splice(index, 1)
  }
}

/** What back does while the component is on screen (and `active`). fn returns true when it acted. */
export function useBackHandler(fn, priority = BACK_PRIORITY.SCREEN, active = true) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => (active ? addBackHandler(ref, priority) : undefined), [priority, active])
}

let installed = false

/** Connects the Android back button to the handlers (no effect on the site). */
export async function installBackButton() {
  if (installed || !isNativeApp()) return
  installed = true
  const { App } = await import('@capacitor/app')
  App.addListener('backButton', () => { handleBack() })
}
