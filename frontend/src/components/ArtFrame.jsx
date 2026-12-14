import React from 'react'
import { motion } from 'framer-motion'
import logo from '../images/background.jpg'
import '../styles/art-frame.css'

/** A picture stamped on the middle of the screen, with a word over it. art: drawn in place of the image. */
export default function ArtFrame({ className = '', image, alt = '', art, title, children }) {
  return (
    <motion.figure
      className={`art-frame panel ${className}`}
      initial={{ opacity: 0, scale: 1.7, rotate: -5 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 17 }}
    >
      {art || <img src={image} alt={alt} />}
      {children}
      <figcaption>{title}</figcaption>
    </motion.figure>
  )
}

/** For those who lose, be it the dice or the match. */
export const NeverLucky = () => (
  <ArtFrame className="neverlucky" image={logo} alt="Never Lucky" title="NEVERLUCKY" />
)
