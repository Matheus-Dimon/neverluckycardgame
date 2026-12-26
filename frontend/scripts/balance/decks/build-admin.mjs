// The three decks saved in the admin account on 2026-12-25 (read from its screen), by card name.
import { writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { SOURCE } from '../match.mjs'
const { load } = await import('../../../tests/bundle.mjs')
await load(SOURCE)
const file = fileURLToPath(new URL('../../../node_modules/.cache/tests/', import.meta.url)) + createHash('sha1').update(SOURCE).digest('hex').slice(0, 12) + '.mjs'
const m = await import(pathToFileURL(file).href)
const times = (n, name) => Array(n).fill(name)
const decks = [
  { name: 'Deck 1', hero: 'WARRIOR', passives: ['Poder Divino', 'Maestria Arcana', 'Ímpeto Guerreiro'], powers: ['Armazenamento', 'Ímpeto', 'Ressurreição'],
    cards: [...times(3, 'Lâmina de Aluguel'), ...times(3, 'Escudeiro Afoito'), 'Ira Divina', 'Cavaleiro da Alvorada', 'Marechala de Ferro', 'Oráculo Implacável',
      ...times(2, 'Barão de Sangue'), ...times(3, 'Rei por Acaso'), ...times(2, 'Grão-Mestre'), ...times(3, 'Alta Sacerdotisa')] },
  { name: 'Deck 2', hero: 'MAGE', passives: ['Poder Divino', 'Maestria Arcana', 'Eficiência Tática'], powers: ['Armazenamento', 'Ressurreição', 'Concentração'],
    cards: [...times(3, 'Seta Abençoada'), ...times(3, 'Consagração'), 'Ira Divina', ...times(2, 'Sol do Juízo'), ...times(3, 'Oráculo Implacável'),
      'Juízo Final', ...times(3, 'Robina das Mil Setas'), ...times(3, 'Alta Sacerdotisa'), 'Milagre'] },
  { name: 'Deck 3', hero: 'ARCHER', passives: ['Maestria Arcana', 'Precisão Letal', 'Poder Divino'], powers: ['Cristal Arcano', 'Ressurreição', 'Fireblast'],
    cards: [...times(3, 'Batedora da Névoa'), ...times(2, 'Velho Broquel'), ...times(3, 'Fundeiro da Vila'), ...times(3, 'Arqueira da Ameia'),
      ...times(2, 'Marcha Real'), ...times(2, 'Ira Divina'), ...times(3, 'Robina das Mil Setas'), ...times(2, 'Alta Sacerdotisa')] },
]
const find = (list, name, what) => {
  const all = list.filter(x => x.name === name || x.name.startsWith(name))
  if (!all.length) throw new Error(`${what} not found: ${name}`)
  return all
}
const presets = decks.map((d, i) => {
  const used = new Set()
  const deckCards = d.cards.map(name => {
    const copy = find(m.CARD_OPTIONS.P1, name, 'card').find(c => !used.has(c.id))
    if (!copy) return find(m.CARD_OPTIONS.P1, name, 'card')[0].id
    used.add(copy.id); return copy.id
  })
  return { slot: i + 1, name: d.name, hero: d.hero, deckCards,
    passiveSkills: d.passives.map(n => find(m.HERO_PASSIVE_OPTIONS.P1, n, 'passive')[0].id),
    heroPowers: d.powers.map(n => find(m.HERO_POWER_OPTIONS.P1, n, 'power')[0].id) }
})
// The account's talents are not on that screen: each hero gets the ready-made build of 16 points
const talents = Object.fromEntries(decks.map(d => [d.hero, Object.entries(m.defaultBuild(d.hero)).map(([id, r]) => `${id}:${r}`)]))
writeFileSync(new URL('./admin.json', import.meta.url), JSON.stringify({ presets, talents }, null, 1))
console.log(presets.map(p => `${p.name} ${p.hero}: ${p.deckCards.length} cards ${p.deckCards.join(' ')} | ${p.passiveSkills} | ${p.heroPowers}`).join('\n'))
