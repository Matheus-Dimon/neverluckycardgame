import React from 'react'
import { createRoot } from 'react-dom/client'
import { ENGINE } from '../engine/flag.js'

/**
 * Puts the studio over the page, in a root of its own: the game's tree is not touched. With ?engine, the
 * proof scene of the battlefield engine; without it, the panel of the animation scores. ?strips: only what
 * draws the pictures of the shop, for scripts/arte/weapons.mjs.
 */
export async function mountStudio() {
  if (new URLSearchParams(window.location.search).has('strips')) { await import('./weaponStrips.js'); return }
  const { default: Tool } = await (ENGINE ? import('./EngineProof.jsx') : import('./Studio.jsx'))
  const host = document.createElement('div')
  host.id = 'nl-studio'
  document.body.appendChild(host)
  createRoot(host).render(<Tool />)
}
