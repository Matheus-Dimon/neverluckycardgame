import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import { paletteOf } from '../utils/cosmeticLook.js'
import '../styles/sets.css'

/** The name of an item, in the colours of the set it belongs to. */
export default function ItemName({ item }) {
  const { language } = useLanguage()
  const name = item.name[language] || item.name.pt
  const palette = paletteOf(item.id)
  return palette ? <span className="set-name" data-palette={palette}>{name}</span> : name
}
