import { CHOSEN_POWERS } from './constants.js'
import { DECK_CHAPTERS } from './tutorialSetup.js'

/*
 * The tutorial, opened from the main menu once logged in, chapter by chapter: the saved decks page,
 * the five screens where a deck is put together and saved (tutorialSetup.js), the screen that
 * starts a match with it, and then a duel with that deck, where the rules are taught as they come
 * up. A 'read' step is only an explanation; a 'do' one waits for the player: for the move in
 * watchFor, or for done(state, before) to be true. skippable: a lesson the cards in hand may not
 * allow right now, so it can be passed over. highlights: selectors of what the step talks about.
 * Every text is { pt, en }.
 */
const DUEL_CHAPTERS = [
  {
    icon: 'mana',
    duel: true,
    title: { pt: 'Mana e Cartas', en: 'Mana and Cards' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Cristais de Mana', en: 'Mana Crystals' },
        text: {
          pt: 'Mana é a moeda do jogo: com ela você joga cartas e usa poderes. A cada turno sua mana volta cheia e o máximo cresce 1, até chegar a 10.',
          en: 'Mana is the currency of the game: it pays for cards and powers. Every turn your mana is refilled and its maximum grows by 1, up to 10.',
        },
        highlights: ['[data-hero="player1"]'],
      },
      {
        type: 'read',
        title: { pt: 'Cartas na Mão', en: 'Cards in Hand' },
        text: {
          pt: 'A brasa no canto de cada carta é o custo. As cartas apagadas custam mais do que você tem agora. Como o deck foi ordenado por mana, as baratas chegam primeiro.',
          en: 'The ember in the corner of each card is its cost. The dimmed cards cost more than you have now. Since the deck was sorted by mana, the cheap ones come first.',
        },
        highlights: ['.hand'],
      },
      {
        type: 'do',
        skippable: true,
        title: { pt: 'Jogue uma Carta', en: 'Play a Card' },
        text: {
          pt: 'Clique numa carta acesa da sua mão: uma unidade vai sozinha para a fileira da classe dela.',
          en: 'Click a lit card in your hand: a unit goes by itself to the lane of its class.',
        },
        hint: { pt: 'Na sua vez, clique numa carta acesa', en: 'On your turn, click a lit card' },
        watchFor: 'PLAY_CARD',
      },
    ],
  },
  {
    icon: 'hourglass',
    duel: true,
    title: { pt: 'Turnos e Classes', en: 'Turns and Classes' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Três Classes', en: 'Three Classes' },
        text: {
          pt: 'Guerreiros lutam na fileira da frente. Arqueiros e Clérigos ficam atrás. O número vermelho é o ataque (em pergaminho, é cura) e o de ferro é a vida da unidade.',
          en: 'Warriors fight in the front lane. Archers and Clerics stay behind. The red number is the attack (on parchment, it is healing) and the iron one is the life of the unit.',
        },
        highlights: ['.lanes-vertical'],
      },
      {
        type: 'read',
        title: { pt: 'A Névoa das Unidades', en: 'The Mist of the Units' },
        text: {
          pt: 'Verde: a unidade pode atacar. Amarela: acabou de entrar e espera a próxima rodada. Vermelha: já atacou neste turno.',
          en: 'Green: the unit can attack. Yellow: it has just arrived and waits for the next round. Red: it has already attacked this turn.',
        },
      },
      {
        type: 'do',
        title: { pt: 'Passe a Vez', en: 'Pass the Turn' },
        text: {
          pt: 'Quando não houver mais o que fazer, encerre o turno. O rival joga, e na volta suas unidades já podem atacar.',
          en: 'When there is nothing left to do, end the turn. The rival plays, and when it comes back your units can attack.',
        },
        hint: { pt: 'Clique em "Finalizar Turno"', en: 'Click "End Turn"' },
        watchFor: 'END_TURN',
        highlights: ['[data-tutorial="end-turn"]'],
      },
    ],
  },
  {
    icon: 'burst',
    duel: true,
    title: { pt: 'Combate', en: 'Combat' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Quem Alcança Quem', en: 'Who Reaches Whom' },
        text: {
          pt: 'Enquanto houver inimigo na fileira da frente, seus Guerreiros só alcançam essa fileira. Arqueiros atacam qualquer alvo, até o herói. Clérigos não atacam: curam os aliados.',
          en: 'While there is an enemy in the front lane, your Warriors only reach that lane. Archers attack any target, even the hero. Clerics do not attack: they heal allies.',
        },
        highlights: ['.lane-melee, .lane-ranged'],
      },
      {
        type: 'do',
        skippable: true,
        title: { pt: 'Ataque', en: 'Attack' },
        text: {
          pt: 'Clique numa unidade sua com névoa verde e depois no alvo: uma unidade inimiga ou o herói.',
          en: 'Click one of your units in green mist and then the target: an enemy unit or the hero.',
        },
        hint: { pt: 'Unidade com névoa verde, depois o alvo', en: 'A unit in green mist, then the target' },
        watchFor: 'APPLY_ATTACK_DAMAGE',
        highlights: ['.unit-attackable'],
      },
      {
        type: 'read',
        title: { pt: 'Contra-Ataque', en: 'Striking Back' },
        text: {
          pt: 'Quando duas unidades corpo a corpo lutam, as duas se ferem. Quem ataca de longe não recebe dano de volta. Pense na troca antes de atacar.',
          en: 'When two melee units fight, both get hurt. Whoever attacks from a distance takes no damage back. Think about the trade before attacking.',
        },
      },
    ],
  },
  {
    icon: 'flame',
    duel: true,
    title: { pt: 'Poderes', en: 'Powers' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Poderes do Herói', en: 'Hero Powers' },
        text: {
          pt: `Ao lado do seu herói estão o poder dele e os ${CHOSEN_POWERS} que você escolheu no deck. Cada um custa mana e vale uma vez por turno.`,
          en: `Next to your hero are their own power and the ${CHOSEN_POWERS} you chose for the deck. Each one costs mana and works once per turn.`,
        },
        highlights: ['.hero-powers-container'],
      },
      {
        type: 'do',
        skippable: true,
        title: { pt: 'Use um Poder', en: 'Use a Power' },
        text: {
          pt: 'Clique num poder que caiba na sua mana e, se ele pedir, no alvo.',
          en: 'Click a power that fits your mana and, if it asks for one, the target.',
        },
        hint: { pt: 'Clique num poder do seu herói', en: "Click one of your hero's powers" },
        watchFor: 'USE_HERO_POWER',
        highlights: ['.hero-power'],
      },
    ],
  },
  {
    icon: 'ward',
    duel: true,
    title: { pt: 'Efeitos e Vitória', en: 'Effects and Victory' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Palavras nas Cartas', en: 'Words on the Cards' },
        text: {
          pt: 'Taunt: precisa ser atacada primeiro. Charge: ataca no turno em que entra. Lifesteal: o dano cura o seu herói. Battlecry: um efeito ao entrar. Deathrattle: um efeito ao morrer. Passe o dedo ou o mouse numa carta para ler o que ela faz.',
          en: 'Taunt: must be attacked first. Charge: attacks on the turn it arrives. Lifesteal: its damage heals your hero. Battlecry: an effect on arriving. Deathrattle: an effect on dying. Hover or hold a card to read what it does.',
        },
      },
      {
        type: 'read',
        title: { pt: 'Zero Sorte', en: 'Zero Luck' },
        text: {
          pt: 'Nenhuma regra depende da sorte: você compra as cartas na ordem do seu deck. Os dados só aparecem antes da partida, quando os dois querem começar do mesmo jeito.',
          en: 'No rule depends on luck: you draw the cards in the order of your deck. Dice only show up before the match, when both want to start the same way.',
        },
      },
      {
        type: 'do',
        title: { pt: 'Vença o Duelo', en: 'Win the Duel' },
        text: {
          pt: 'Leve a vida do herói inimigo a 0. O rival do treino é fraco e não ataca: jogue cartas, ataque e use poderes até o fim.',
          en: "Bring the enemy hero's life to 0. The training rival is weak and does not attack: play cards, attack and use powers until the end.",
        },
        hint: { pt: 'Ataque o herói inimigo até a vitória', en: 'Attack the enemy hero until you win' },
        done: (state) => !!state.gameOver,
      },
    ],
  },
]

export const CHAPTERS = [...DECK_CHAPTERS, ...DUEL_CHAPTERS]

/** Whether the tutorial was finished on this device: the menu points to it until then. */
export const TUTORIAL_DONE_KEY = 'tutorialDone'
