import React from 'react'
import { moods, icons } from '../images/pixel/pixel.json'
import Icon from './icons'
import '../styles/pixel-art.css'

/* The pixel art of the game. The images are drawn by code: see scripts/pixel-art. */

// Lossless WebP, but the sheet of icons: icons stay PNG
const files = import.meta.glob(['../images/pixel/*.webp', '../images/pixel/icones.png'], { eager: true, query: '?url', import: 'default' })
const url = (name) => files[`../images/pixel/${name}.webp`] || files[`../images/pixel/${name}.png`]

/** The background of a place of the Story. */
export const sceneImage = (place) => url(`cena-${place}`)

/** One picture of a file that has several side by side. The inner svg hides the others. */
function Sprite({ image, count, index, width, height, viewBox, className }) {
  return (
    <svg className={`pixel-art ${className}`} viewBox={viewBox || `0 0 ${width} ${height}`} aria-hidden="true">
      <svg width={width} height={height} viewBox={`${index * width} 0 ${width} ${height}`}>
        <image href={image} width={width * count} height={height} />
      </svg>
    </svg>
  )
}

/**
 * who: a key of CAST in storyScenes.js or the portrait of a Challenge rival.
 * mood: calm, happy, sad, angry, surprised or smug. face: only the face, square, for small places.
 */
export function Portrait({ who, mood = 'calm', face, className = '' }) {
  const all = moods[who]
  return (
    <Sprite
      image={url(`retrato-${who}`)}
      count={all.length}
      index={Math.max(0, all.indexOf(mood))}
      width={96}
      height={112}
      viewBox={face && '10 10 76 76'}
      className={`portrait ${className}`}
    />
  )
}

export function PixelIcon({ art, className = '' }) {
  // 'emblem': the heroes' powers, round and shaded, which shrink smoothly (pixel-art.css)
  return <Sprite image={url('icones')} count={icons.length} index={icons.indexOf(art)} width={32} height={32} className={`pixel-icon ${art.startsWith('em_') ? 'emblem ' : ''}${className}`} />
}

/** The icon of a power or passive: the powers are drawn, the passives are engraved. */
export const AbilityIcon = ({ of: { art, icon } }) => art ? <PixelIcon art={art} /> : <Icon name={icon} />
