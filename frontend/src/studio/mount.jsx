import React from 'react'
import { createRoot } from 'react-dom/client'
import { ENGINE } from '../engine/flag.js'

/**
 * Puts the studio over the page, in a root of its own: the game's tree is not touched. With ?engine, the
 * proof scene of the battlefield engine; without it, the panel of the animation scores.
 */
export async function mountStudio() {
  const { default: Tool } = await (ENGINE ? import('./EngineProof.jsx') : import('./Studio.jsx'))
  const host = document.createElement('div')
  host.id = 'nl-studio'
  document.body.appendChild(host)
  createRoot(host).render(<Tool />)
}
