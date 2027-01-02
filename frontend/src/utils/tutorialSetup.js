/*
 * The first half of the tutorial: making a deck on the saved decks page, on the very screens it is
 * done on in the game, saving it, and starting a match with it. Each 'do' step has its own done(state), true for as long as what it asks for is there,
 * so whoever is ahead of it is never made to wait. confirms: the steps in which the button that
 * ends the screen works; in the others it waits for the lesson (see SetupFooter).
 */
import { CARD_OPTIONS, CHOSEN_POWERS, DECK_MAX, DECK_MIN, HERO_PASSIVE_OPTIONS, HERO_POWER_OPTIONS } from './constants.js'
import { PATH_POINTS, TALENT_POINTS, TIER_GATE, TREES, spent } from './talents.js'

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
const points = (state) => spent(state.selectedHero, state.selectedTalents || {})
const atCrossroads = (state) => !!TREES[state.selectedHero]?.nodes.some(node => node.tier === 2 && state.selectedTalents?.[node.id])

export const DECK_CHAPTERS = [
  {
    icon: 'chest',
    title: { pt: 'Seus Decks', en: 'Your Decks' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Decks Salvos', en: 'Saved Decks' },
        text: {
          pt: 'Aqui ficam os seus decks. Cada espaço guarda um deck completo: herói e talentos, passivas, cartas, poderes e o visual. Com um deck salvo, você entra em qualquer modo sem montar tudo de novo.',
          en: 'Your decks live here. Each slot keeps a whole deck: hero and talents, passives, cards, powers and the look. With a saved deck, you go into any mode without putting it all together again.',
        },
      },
      {
        type: 'do',
        title: { pt: 'Crie um Deck', en: 'Create a Deck' },
        text: {
          pt: 'Vamos montar um deck do zero. Se todos os espaços estiverem ocupados, use "Editar" em um deles: o deck daquele espaço só é trocado quando você salvar no fim.',
          en: 'Let us build a deck from scratch. If every slot is taken, use "Edit" on one of them: the deck in that slot is only replaced when you save at the end.',
        },
        hint: { pt: 'Clique no botão de um espaço vazio', en: 'Click the button of an empty slot' },
        highlights: ['.preset-card.empty .btn'],
        done: (state) => !!state.presetEdit,
      },
    ],
  },
  {
    icon: 'helm',
    setup: true,
    title: { pt: 'Seu Herói e os Talentos', en: 'Your Hero and the Talents' },
    steps: [
      {
        type: 'read',
        title: { pt: 'As Seis Telas', en: 'The Six Screens' },
        text: {
          pt: 'Um deck é montado em seis telas, sempre nesta ordem: herói, talentos, passivas, cartas, poderes e visual. Na última, você dá um nome e salva.',
          en: 'A deck is put together on six screens, always in this order: hero, talents, passives, cards, powers and look. On the last one, you name it and save it.',
        },
      },
      {
        type: 'do',
        title: { pt: 'Escolha o Herói', en: 'Choose the Hero' },
        text: {
          pt: 'Cada herói traz uma passiva e um poder só dele. O guerreiro aguenta mais, o mago vive de magia e cura, o arqueiro bate de longe, a sacerdotisa cura mais que todos e a encantadora põe em campo unidades mais fortes.',
          en: 'Each hero brings a passive and a power of their own. The warrior takes more, the mage lives on magic and healing, the archer strikes from afar, the priestess heals more than anyone and the enchantress fields stronger units.',
        },
        hint: { pt: 'Clique em um dos cinco heróis', en: 'Click one of the five heroes' },
        done: (state) => !!state.selectedHero,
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
      {
        type: 'read',
        title: { pt: 'A Árvore de Talentos', en: 'The Talent Tree' },
        text: {
          pt: `Cada deck tem a sua árvore, com ${TALENT_POINTS} pontos. São eles que fazem o seu herói ser diferente do herói dos outros, e dois decks do mesmo herói podem ter árvores diferentes.`,
          en: `Each deck has its own tree, with ${TALENT_POINTS} points. They are what makes your hero different from everyone else's, and two decks of the same hero can have different trees.`,
        },
      },
      {
        type: 'do',
        title: { pt: 'Gaste os Primeiros Pontos', en: 'Spend the First Points' },
        text: {
          pt: `A árvore tem três caminhos: dano de poderes, magias e efeitos; ataque e vida das cartas; mana e custos menores. Um clique põe pontos; o sinal de menos tira. Cada etapa pede mais ${TIER_GATE} pontos no mesmo caminho para abrir.`,
          en: `The tree has three paths: damage of powers, spells and effects; attack and life of the cards; mana and lower costs. A click adds points; the minus sign takes them back. Each step asks for ${TIER_GATE} more points in the same path.`,
        },
        hint: { pt: `Ponha ${TIER_GATE} pontos na primeira etapa`, en: `Put ${TIER_GATE} points in the first step` },
        done: (state) => points(state) >= TIER_GATE,
      },
      {
        type: 'do',
        title: { pt: 'Desça um Caminho', en: 'Go Down a Path' },
        text: {
          pt: 'Em cada etapa de um caminho há três talentos, e só um pode ser seu. Escolher outro troca, sem custo. Gastos os pontos da primeira etapa, a segunda se abre.',
          en: 'At each step of a path there are three talents, and only one can be yours. Choosing another swaps them, at no cost. With the points of the first step spent, the second one opens.',
        },
        hint: { pt: 'Escolha um talento da segunda etapa do mesmo caminho', en: 'Choose a talent in the second step of the same path' },
        done: atCrossroads,
      },
      {
        type: 'read',
        title: { pt: 'Siga um Caminho', en: 'Follow a Path' },
        text: {
          pt: `Um caminho completo custa ${PATH_POINTS} pontos. Com ${TALENT_POINTS}, você completa um e desce três etapas de outro. Na quarta etapa há um talento que troca o poder do seu herói.`,
          en: `A whole path costs ${PATH_POINTS} points. With ${TALENT_POINTS}, you finish one and go three steps down another. In the fourth step one talent swaps your hero's power.`,
        },
      },
      {
        type: 'do',
        title: { pt: 'Termine a Árvore', en: 'Finish the Tree' },
        text: {
          pt: 'Distribua o resto como quiser. Trocar de ideia não custa nada.',
          en: 'Spend the rest as you like. Changing your mind costs nothing.',
        },
        hint: { pt: `Use os ${TALENT_POINTS} pontos`, en: `Use the ${TALENT_POINTS} points` },
        checklist: (state) => [{ label: { pt: 'Pontos usados', en: 'Points used' }, now: points(state), need: TALENT_POINTS }],
        done: (state) => points(state) >= TALENT_POINTS,
      },
      {
        type: 'do',
        confirms: true,
        title: { pt: 'Confirme os Talentos', en: 'Confirm the Talents' },
        text: {
          pt: 'A árvore fica guardada neste deck. Para mudar depois, abra Decks e use "Editar talentos".',
          en: 'The tree is kept in this deck. To change it later, open Decks and use "Edit talents".',
        },
        hint: { pt: 'Clique no botão dourado, embaixo', en: 'Click the golden button, at the bottom' },
        highlights: ['.setup-footer .btn-primary'],
        done: (state) => state.talentsChosen,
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
          pt: 'Você começa a partida com pouca mana. Sem cartas baratas, os primeiros turnos passam em branco. Cada clique põe uma cópia; o quarto clique tira uma. Na lista das escolhidas, arraste para mudar a ordem.',
          en: 'You start a match with little mana. Without cheap cards, the first turns go by empty. Each click adds a copy; the fourth click takes one out. In the list of chosen cards, drag to change the order.',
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
          pt: 'Faltam só duas telas.',
          en: 'Only two screens to go.',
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
    title: { pt: 'Poderes', en: 'Powers' },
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
        type: 'do',
        confirms: true,
        title: { pt: 'Confirme os Poderes', en: 'Confirm the Powers' },
        text: {
          pt: 'As regras do deck estão prontas. Agora só falta a aparência.',
          en: 'The rules of the deck are ready. Only its looks are left.',
        },
        hint: { pt: 'Clique no botão dourado, embaixo', en: 'Click the golden button, at the bottom' },
        highlights: ['.setup-footer .btn-primary'],
        done: (state) => state.gamePhase === 'DECK_LOOK',
      },
    ],
  },
  {
    icon: 'star',
    setup: true,
    title: { pt: 'Visual e Salvar', en: 'Look and Saving' },
    steps: [
      {
        type: 'read',
        title: { pt: 'O Visual e o Nome', en: 'The Look and the Name' },
        text: {
          pt: 'Aqui você escolhe o que o herói veste neste deck, e a prévia mostra como fica: skin, arma, moldura, tabuleiro, título e selo. Os que têm cadeado são só para ver. No fim da tela, dê um nome ao deck.',
          en: 'Here you choose what the hero wears in this deck, and the preview shows how it turns out: skin, weapon, frame, board, title and seal. Those with a padlock are only for looking. At the end of the screen, name the deck.',
        },
        highlights: ['.look-stage'],
      },
      {
        type: 'do',
        confirms: true,
        title: { pt: 'Salve o Deck', en: 'Save the Deck' },
        text: {
          pt: 'Pronto: o deck está completo. Salve para usá-lo em qualquer modo.',
          en: 'Done: the deck is complete. Save it to use it in any mode.',
        },
        hint: { pt: 'Clique no botão dourado, embaixo', en: 'Click the golden button, at the bottom' },
        highlights: ['.setup-footer .btn-primary'],
        done: (state) => !state.presetEdit && !!lesson(state).ready,
      },
    ],
  },
  {
    icon: 'swords',
    title: { pt: 'Para a Partida', en: 'Into the Match' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Comece uma Partida', en: 'Start a Match' },
        text: {
          pt: 'Em qualquer modo, o primeiro passo é escolher um deck salvo, ou montar um na hora. É esta tela que aparece quando você clica em "Iniciar Duelo" no menu.',
          en: 'In any mode, the first step is to pick a saved deck, or make one on the spot. This is the screen that shows up when you click "Start Duel" in the menu.',
        },
      },
      {
        type: 'do',
        title: { pt: 'Jogue com o Seu Deck', en: 'Play with Your Deck' },
        text: {
          pt: 'Escolha o deck que você acabou de salvar. A seguir vem um duelo de treino, e as regras são ensinadas conforme aparecem.',
          en: 'Choose the deck you have just saved. Next comes a training duel, and the rules are taught as they come up.',
        },
        hint: { pt: 'Clique em "Jogar com este" no seu deck', en: 'Click "Play with this one" on your deck' },
        highlights: ['.preset-card:not(.empty) .btn'],
        done: (state) => state.gamePhase !== 'PASSIVE_SKILLS',
      },
      {
        type: 'do',
        title: { pt: 'Quem Começa', en: 'Who Goes First' },
        text: {
          pt: 'Antes de cada partida, cada um escolhe jogar primeiro ou em segundo. Quem joga em segundo recebe uma carta a mais. Se os dois quiserem o mesmo, os dados decidem.',
          en: 'Before each match, each player chooses to go first or second. Whoever goes second gets one more card. If both want the same, dice decide.',
        },
        hint: { pt: 'Escolha uma das opções', en: 'Choose one of the options' },
        done: (state) => state.gamePhase === 'PLAYING' && !state.turnDecision,
      },
    ],
  },
]
