import React from 'react'
import { createRoot } from 'react-dom/client'
import Studio from './Studio.jsx'

/** Puts the studio's panel over the page, in a root of its own: the game's tree is not touched. */
export function mountStudio() {
  const host = document.createElement('div')
  host.id = 'nl-studio'
  document.body.appendChild(host)
  createRoot(host).render(<Studio />)
}
