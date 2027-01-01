import React from 'react'
import Card from './Card'
import Icon from './icons'
import { HeroBadge, HeroTitle } from './CosmeticBits'
import { CARD_OPTIONS } from '../utils/cards.js'
import { heroOf } from '../utils/constants.js'
import EmoteEmblem from './EmoteEmblem.jsx'
import { HoloSpot, holograms } from '../holograms/index.js'
import { DANCES } from '../holograms/dances.js'
import { SKIN_THEME } from '../holograms/themes.js'
import { WEAPONS } from '../holograms/weapons.js'
import '../styles/emotes.css'
import { useLanguage } from '../context/LanguageContext'

// A real card of the game, to show a frame on it
const SAMPLE_CARD = CARD_OPTIONS.P1.find(card => card.rarity === 'RARE') || CARD_OPTIONS.P1[0]

const EMOTE_HERO = 'emote-preview'
/** The drawing of the emote and, while it is being looked at, a hero doing it over and over. */
function EmotePreview({ id, live }) {
  const [standing, setStanding] = React.useState(false)
  React.useEffect(() => {
    if (!live) { setStanding(false); return }
    let again = 0
    const timer = setInterval(() => {
      if (!holograms.hasHero(EMOTE_HERO)) return
      setStanding(true)
      if (Date.now() >= again && holograms.dance(EMOTE_HERO, id)) again = Date.now() + (DANCES[id]?.ms || 3000) + 500
    }, 120)
    return () => clearInterval(timer)
  }, [id, live])
  return (
    <div className={`preview-emote ${standing ? 'is-shown' : ''}`}>
      <EmoteEmblem id={id} />
      {live && <HoloSpot portrait="guerreiro" name={EMOTE_HERO} z={120} />}
    </div>
  )
}

/** Where the strip of that weapon, skin or board is (scripts/arte/weapons.mjs); skin_guerreiro: the hero as they were made. */
export const stripUrl = (id) => `${import.meta.env.BASE_URL || '/'}holo/${{ skin: 'skins', board: 'boards' }[id.split('_')[0]] || 'weapons'}/${id}.webp`

/** What a strip is drawn in, and the strip once it is near the screen: it is downloaded only then. */
function useStrip(id) {
  const box = React.useRef(null)
  const [near, setNear] = React.useState(typeof IntersectionObserver === 'undefined')
  React.useEffect(() => {
    if (near || !box.current) return
    const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setNear(true) }, { rootMargin: '200px' })
    seen.observe(box.current)
    return () => seen.disconnect()
  }, [near])
  return [box, near ? { backgroundImage: `url(${stripUrl(id)})` } : undefined]
}

/** The hero from head to foot, in the skin or with the weapon. */
export function HeroStrip({ id }) {
  const [box, strip] = useStrip(id)
  return (
    <div ref={box} className="preview-weapon" style={{ '--weapon': WEAPONS[id]?.color || SKIN_THEME[id]?.tint || '#8a7a60' }} aria-hidden="true">
      <span className="weapon-strip" style={strip} />
    </div>
  )
}

/** The hall of a board with nobody in it, as the match draws it, and alive. */
export function BoardStrip({ id }) {
  const [box, strip] = useStrip(id)
  return <div ref={box} className="preview-board" data-board={id} aria-hidden="true"><span className="board-strip" style={strip} /></div>
}

/**
 * The item as it looks in a match, drawn by the same pieces the board uses. With no id (a frame, board, title
 * or seal): the place with nothing put on it. heroId: whose name a title goes under.
 */
export default function CosmeticPreview({ item, live = false, heroId = 'WARRIOR' }) {
  const { tr, language } = useLanguage()

  switch (item.type) {
    case 'CARD_FRAME':
      return (
        <div className="preview-frame" data-frame={item.id}>
          <Card card={{ ...SAMPLE_CARD, id: 'p1_preview' }} inert />
        </div>
      )
    case 'HERO_SKIN':
    case 'HERO_WEAPON':
      return <HeroStrip id={item.id} />
    case 'BOARD':
      return item.id ? <BoardStrip id={item.id} /> : <div className="preview-board" aria-hidden="true" />
    case 'TITLE':
      return (
        <div className="preview-title">
          <span className="hero-name">{tr(heroOf(heroId).name)}</span>
          <HeroTitle id={item.id}>{item.id && (item.name[language] || item.name.pt)}</HeroTitle>
        </div>
      )
    case 'BADGE':
      return <div className="preview-badge">{item.id ? <HeroBadge id={item.id} /> : <span className="hero-badge is-none" />}</div>
    case 'EMOTE':
      return <EmotePreview id={item.id} live={live} />
    case 'DECK_SLOTS': {
      // As many chests as places it opens (slots_deck_3, slots_deck_6)
      const count = Number(item.id.split('_').pop()) || 3
      return (
        <div className="preview-slots" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => <Icon key={i} name="chest" />)}
          <strong>+{count}</strong>
        </div>
      )
    }
    default:
      return null
  }
}
