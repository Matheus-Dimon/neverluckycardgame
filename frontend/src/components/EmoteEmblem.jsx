import React, { useMemo } from 'react'
import { emblemPixels } from '../utils/emblems.js'

/** The pixel drawing of an emote. */
export default function EmoteEmblem({ id, className = '' }) {
  const pixels = useMemo(() => emblemPixels(id), [id])
  return (
    <svg className={`emote-emblem ${className}`} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {pixels.map(({ x, y, color }) => <rect key={y * 16 + x} x={x} y={y} width="1.02" height="1.02" fill={color} />)}
    </svg>
  )
}
