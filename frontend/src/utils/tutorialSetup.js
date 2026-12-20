/*
 * The second half of the tutorial: putting a setup together, on the very screens it is done on in
 * the game. Each 'do' step has its own done(state), true for as long as what it asks for is there,
 * so whoever is ahead of it is never made to wait. confirms: the steps in which the button that
 * ends the screen works; in the others it waits for the lesson (see SetupFooter).
 * The screens tell what is not in the state (the open tree, its points) in state.tutorialSetup.
 */
import { CARD_OPTIONS, CHOSEN_POWERS, DECK_MAX, DECK_MIN, HERO_PASSIVE_OPTIONS, HERO_POWER_OPTIONS } from './constants.js'
import { PATH_GATE, TALENT_POINTS, TIER_GATE, TREES, spent } from './talents.js'

const manaOf = (id) => CARD_OPTIONS.P1.find(card => card.id === id)?.mana ?? 0

/** A curve that works for a first deck: [label, from this cost, to this one, how many at least]. */
export const CURVE = [
  [{ pt: 'Custo 1 e 2, para os primeiros turnos', en: 'Cost 1 and 2, for the first turns' }, 0, 2, 5],
  [{ pt: 'Custo 3 e 4, para o meio', en: 'Cost 3 and 4, for the middle' }, 3, 4, 5],
  [{ pt: 'Custo 5 ou mais, para decidir', en: 'Cost 5 or more, to settle it' }, 5, 99, 3],
]
const within = (deck, [, from, to]) => deck.filter(id => manaOf(id) >= from && manaOf(id) <= to)

/** What the deck still needs, as rows of { label, now, need }. */
export function deckChecklist(deck) {
  return [
    ...CURVE.map(band => ({ label: band[0], now: within(deck, band).length, need: band[3] })),
    { label: { pt: `Total, até ${DECK_MAX}`, en: `In all, up to ${DECK_MAX}` }, now: deck.length, need: DECK_MIN },
  ]
}
const deckReady = (deck) => deck.length <= DECK_MAX && deckChecklist(deck).every(({ now, need }) => now >= need)

/** The player's deck with what it lacks, in the order of the costs; only what does not fit leaves. */
export function completeDeck(chosen) {
  const deck = [...chosen]
  const lack = () => CURVE.reduce((sum, band) => sum + Math.max(0, band[3] - within(deck, band).length), 0)
  while (deck.length + lack() > DECK_MAX) {
    const [most] = [...CURVE].sort((a, b) => (within(deck, b).length - b[3]) - (within(deck, a).length - a[3]))
    deck.splice(deck.lastIndexOf(within(deck, most).at(-1)), 1)
  }
  const pool = CARD_OPTIONS.P1.filter(card => card.kind !== 'spell').sort((a, b) => a.mana - b.mana)
  const add = (cards) => {
    const card = cards.find(({ id }) => !deck.includes(id)) || cards.find(({ id }) => deck.filter(x => x === id).length < 3)
    deck.push(card.id)
  }
  for (const band of CURVE) while (within(deck, band).length < band[3]) add(pool.filter(card => within([card.id], band).length))
  while (deck.length < DECK_MIN) add(pool)
  return deck.sort((a, b) => manaOf(a) - manaOf(b))
}

const sorted = (deck) => deck.every((id, i) => !i || manaOf(deck[i - 1]) <= manaOf(id))
const lesson = (state) => state.tutorialSetup || {}
const points = (state) => spent(state.selectedHero, lesson(state).build || {})
const atCrossroads = (state) => !!TREES[state.selectedHero]?.nodes.some(node => node.fork && lesson(state).build?.[node.id])

export const SETUP_CHAPTERS = [
  {
    icon: 'helm',
    setup: true,
    title: { pt: 'Seu Herói e os Talentos', en: 'Your Hero and the Talents' },
    steps: [
      {
        type: 'read',
        title: { pt: 'O que é um Setup', en: 'What a Setup Is' },
        text: {
          pt: 'Antes de uma partida você monta o seu setup, sempre em quatro telas, nesta ordem: herói e talentos, passivas, deck e poderes. Agora você vai montar um de verdade.',
          en: 'Before a match you put your setup together, always on four screens, in this order: hero and talents, passives, deck and powers. Now you will make a real one.',
        },
      },
      {
        type: 'do',
        title: { pt: 'Escolha o Herói', en: 'Choose the Hero' },
        text: {
          pt: 'Cada herói traz uma passiva e um poder só dele. O guerreiro aguenta mais, o mago vive de magia e cura, o arqueiro bate de longe.',
          en: 'Each hero brings a passive and a power of their own. The warrior takes more, the mage lives on magic and healing, the archer strikes from afar.',
        },
        hint: { pt: 'Clique em um dos três heróis', en: 'Click one of the three heroes' },
        done: (state) => !!state.selectedHero,
      },
      {
        type: 'do',
        title: { pt: 'Abra a Árvore de Talentos', en: 'Open the Talent Tree' },
        text: {
          pt: `Cada herói tem ${TALENT_POINTS} pontos de talento. São eles que fazem o seu herói ser diferente do herói dos outros.`,
          en: `Each hero has ${TALENT_POINTS} talent points. They are what makes your hero different from everyone else's.`,
        },
        hint: { pt: 'Clique em "Talentos", no cartão do seu herói', en: 'Click "Talents", on the card of your hero' },
        highlights: ['.hero-card.selected .hero-card-talents'],
        done: (state) => !!lesson(state).tree,
      },
      {
        type: 'do',
        title: { pt: 'Gaste os Primeiros Pontos', en: 'Spend the First Points' },
        text: {
          pt: `A árvore tem três caminhos, cada um na sua faixa, com a sua cor e o que ele melhora escrito nela. Um clique põe um ponto; o sinal de menos tira. Cada etapa pede mais ${TIER_GATE} pontos nas anteriores para abrir.`,
          en: `The tree has three paths, each in its own lane, with its own colour and what it improves written on it. A click adds a point; the minus sign takes it back. Each step asks for ${TIER_GATE} more points in the ones before it.`,
        },
        hint: { pt: `Ponha ${TIER_GATE} pontos na primeira etapa`, en: `Put ${TIER_GATE} points in the first step` },
        done: (state) => points(state) >= TIER_GATE,
      },
      {
        type: 'do',
        title: { pt: 'Escolha numa Encruzilhada', en: 'Choose at a Crossroads' },
        text: {
          pt: 'Da segunda etapa em diante há encruzilhadas, de borda tracejada: de três talentos, um em cada faixa, só um pode ser seu. Escolher outro troca, sem custo.',
          en: 'From the second step on there are crossroads, with a dashed border: of three talents, one in each lane, only one can be yours. Choosing another one swaps them, at no cost.',
        },
        hint: { pt: 'Escolha um talento da encruzilhada da segunda etapa', en: 'Choose a talent at the crossroads of the second step' },
        done: atCrossroads,
      },
      {
        type: 'read',
        title: { pt: 'Siga um Caminho', en: 'Follow a Path' },
        text: {
          pt: `A encruzilhada da quarta etapa decide qual poder o seu herói usa. O talento da última etapa pede ${PATH_GATE} pontos no mesmo caminho. Quem espalha demais os pontos não chega lá: escolha um caminho principal e complete com outro.`,
          en: `The crossroads of the fourth step decides which power your hero uses. The talent of the last step asks for ${PATH_GATE} points in the same path. Whoever spreads the points too thin never gets there: choose a main path and fill in with another.`,
        },
      },
      {
        type: 'do',
        title: { pt: 'Termine a Árvore', en: 'Finish the Tree' },
        text: {
          pt: 'Distribua o resto como quiser. Você pode voltar aqui e mudar tudo antes de qualquer partida.',
          en: 'Spend the rest as you like. You can come back here and change everything before any match.',
        },
        hint: { pt: `Use os ${TALENT_POINTS} pontos e feche a árvore`, en: `Use the ${TALENT_POINTS} points and close the tree` },
        checklist: (state) => [{ label: { pt: 'Pontos usados', en: 'Points used' }, now: points(state), need: TALENT_POINTS }],
        done: (state) => points(state) >= TALENT_POINTS && !lesson(state).tree,
      },
      {
        type: 'do',
        confirms: true,
        title: { pt: 'Confirme o Herói', en: 'Confirm the Hero' },
        text: {
          pt: 'O botão na parte de baixo da tela leva à próxima etapa. É sempre ele que faz o setup andar.',
          en: 'The button at the bottom of the screen takes you to the next stage. It is always the one that moves the setup on.',
        },
        hint: { pt: 'Clique no botão dourado, embaixo', en: 'Click the golden button, at the bottom' },
        highlights: ['.setup-footer .btn-primary'],
        done: (state) => state.heroChosen,
      },
    ],
  },
  {
    icon: 'candle',
    setup: true,
    title: { pt: 'Passivas', en: 'Passives' },
    steps: [
      {
        type: 'do',
        confirms: true,
        title: { pt: 'Escolha 3 Passivas', en: 'Choose 3 Passives' },
        text: {
          pt: `São 3 de ${HERO_PASSIVE_OPTIONS.P1.length}, valem a partida inteira e não custam mana. Elas vêm antes do deck porque mudam as cartas: pense no que combina com o seu herói.`,
          en: `They are 3 out of ${HERO_PASSIVE_OPTIONS.P1.length}, last the whole match and cost no mana. They come before the deck because they change the cards: think of what suits your hero.`,
        },
        hint: { pt: 'Marque três e confirme embaixo', en: 'Pick three and confirm below' },
        highlights: ['.setup-footer .btn-primary'],
        checklist: (state) => [{ label: { pt: 'Passivas', en: 'Passives' }, now: state.selectedPassiveSkills.length, need: 3 }],
        done: (state) => state.gamePhase !== 'PASSIVE_SKILLS',
      },
    ],
  },
  {
    icon: 'cards',
    setup: true,
    title: { pt: 'O Seu Deck', en: 'Your Deck' },
    steps: [
      {
        type: 'read',
        title: { pt: 'As Regras do Deck', en: 'The Rules of the Deck' },
        text: {
          pt: `Um deck tem de ${DECK_MIN} a ${DECK_MAX} cartas, com até 3 cópias de cada. As abas separam guerreiros, arqueiros, clérigos e magias; o filtro de mana mostra um custo por vez.`,
          en: `A deck has from ${DECK_MIN} to ${DECK_MAX} cards, with up to 3 copies of each. The tabs set warriors, archers, clerics and spells apart; the mana filter shows one cost at a time.`,
        },
      },
      {
        type: 'do',
        title: { pt: 'Comece pelas Baratas', en: 'Start with the Cheap Ones' },
        text: {
          pt: 'Você começa a partida com pouca mana. Sem cartas baratas, os primeiros turnos passam em branco. Cada clique põe uma cópia; o quarto clique tira todas.',
          en: 'You start a match with little mana. Without cheap cards, the first turns go by empty. Each click adds a copy; the fourth click removes them all.',
        },
        hint: { pt: 'Ponha 3 cartas de custo 1 ou 2 no deck', en: 'Add 3 cards that cost 1 or 2 to the deck' },
        checklist: (state) => [{ label: CURVE[0][0], now: within(state.selectedDeckCards, CURVE[0]).length, need: 3 }],
        done: (state) => within(state.selectedDeckCards, CURVE[0]).length >= 3,
      },
      {
        type: 'do',
        title: { pt: 'Feche a Curva', en: 'Complete the Curve' },
        text: {
          pt: 'Um bom deck tem o que jogar em cada turno: muitas cartas baratas, algumas do meio, poucas caras. Misture guerreiros na frente, arqueiros atrás e um ou dois clérigos.',
          en: 'A good deck has something to play each turn: many cheap cards, some in the middle, a few expensive ones. Mix warriors at the front, archers behind and a cleric or two.',
        },
        hint: { pt: 'Escolha cartas até completar a lista', en: 'Choose cards until the list is complete' },
        checklist: (state) => deckChecklist(state.selectedDeckCards),
        helper: {
          label: { pt: 'Completar por mim', en: 'Complete it for me' },
          action: (state) => ({ type: 'SET_SELECTED_DECK_CARDS', payload: completeDeck(state.selectedDeckCards) }),
        },
        done: (state) => deckReady(state.selectedDeckCards),
      },
      {
        type: 'do',
        title: { pt: 'A Ordem é Sua', en: 'The Order Is Yours' },
        text: {
          pt: 'Aqui não há embaralhar: as cartas são compradas na ordem da lista das escolhidas. Com as baratas primeiro, você sempre tem o que jogar.',
          en: 'There is no shuffling here: the cards are drawn in the order of the list of chosen ones. With the cheap ones first, you always have something to play.',
        },
        hint: { pt: 'Ponha o deck em ordem com o botão "Ordenar por mana", na lista das escolhidas', en: 'Put the deck in order with the "Sort by mana" button, on the list of chosen cards' },
        highlights: ['.deck-sort-button'],
        // The one step that asks for the act itself: a deck may have been in order from the start
        done: (state, before) => state.gamePhase !== 'SETUP' || (state.selectedDeckCards !== before.selectedDeckCards && sorted(state.selectedDeckCards)),
      },
      {
        type: 'do',
        confirms: true,
        title: { pt: 'Confirme o Deck', en: 'Confirm the Deck' },
        text: {
          pt: 'Falta só uma tela.',
          en: 'Only one screen to go.',
        },
        hint: { pt: 'Clique no botão dourado, embaixo', en: 'Click the golden button, at the bottom' },
        highlights: ['.setup-footer .btn-primary'],
        done: (state) => state.gamePhase === 'HERO_POWER_OPTIONS',
      },
    ],
  },
  {
    icon: 'flame',
    setup: true,
    title: { pt: 'Poderes e Partida', en: 'Powers and the Match' },
    steps: [
      {
        type: 'do',
        title: { pt: `Escolha ${CHOSEN_POWERS} Poderes`, en: `Choose ${CHOSEN_POWERS} Powers` },
        text: {
          pt: `Eles se somam ao poder do herói: ${CHOSEN_POWERS} de ${HERO_POWER_OPTIONS.P1.length}, cada um uma vez por turno. Um de dano, um de proteção e um que traga cartas ou mana é um bom começo.`,
          en: `They come on top of the hero's own: ${CHOSEN_POWERS} out of ${HERO_POWER_OPTIONS.P1.length}, each once per turn. One for damage, one for protection and one that brings cards or mana is a good start.`,
        },
        hint: { pt: `Marque ${CHOSEN_POWERS} poderes`, en: `Pick ${CHOSEN_POWERS} powers` },
        checklist: (state) => [{ label: { pt: 'Poderes', en: 'Powers' }, now: state.selectedHeroPowers.length, need: CHOSEN_POWERS }],
        done: (state) => state.selectedHeroPowers.length === CHOSEN_POWERS,
      },
      {
        type: 'read',
        title: { pt: 'Guarde o que Funciona', en: 'Keep What Works' },
        text: {
          pt: 'Com uma conta, é nesta tela que você salva o setup em um dos 3 espaços. Na próxima partida basta escolher o deck salvo, sem passar pelas quatro telas.',
          en: 'With an account, this is the screen where you save the setup in one of 3 slots. In the next match you just pick the saved deck, without going through the four screens.',
        },
      },
      {
        type: 'do',
        confirms: true,
        title: { pt: 'Tudo Pronto', en: 'All Set' },
        text: {
          pt: 'Em uma partida de verdade, este botão começa o duelo.',
          en: 'In a real match, this button starts the duel.',
        },
        hint: { pt: 'Clique no botão dourado para concluir', en: 'Click the golden button to finish' },
        highlights: ['.setup-footer .btn-primary'],
        done: (state) => !!lesson(state).ready,
      },
    ],
  },
]
