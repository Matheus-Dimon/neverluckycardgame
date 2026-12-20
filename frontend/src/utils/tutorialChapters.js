import { CHOSEN_POWERS, HERO_PASSIVE_OPTIONS, HERO_POWER_OPTIONS } from './constants.js'
import { SETUP_CHAPTERS } from './tutorialSetup.js'

/*
 * The tutorial, chapter by chapter: first a fight, then the setup (tutorialSetup.js). A 'read' step is only an explanation; a 'do' one waits for the
 * player to make the move in watchFor. highlights: selectors of what the step talks about.
 * Every text is { pt, en }.
 */
export const CHAPTERS = [
  {
    icon: 'mana',
    title: { pt: 'Mana e Cartas', en: 'Mana and Cards' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Cristais de Mana', en: 'Mana Crystals' },
        text: {
          pt: 'Mana é a moeda do jogo: com ela você joga cartas e ativa poderes do herói. A cada turno sua mana volta cheia e o máximo cresce 1, até chegar a 10.',
          en: 'Mana is the currency of the game: it pays for cards and hero powers. Every turn your mana is refilled and its maximum grows by 1, up to 10.',
        },
        highlights: ['[data-hero="player1"]'],
      },
      {
        type: 'read',
        title: { pt: 'Cartas na Mão', en: 'Cards in Hand' },
        text: {
          pt: 'A brasa no canto superior esquerdo de cada carta é o custo de mana. As cartas apagadas custam mais do que você tem; as outras podem ser jogadas agora.',
          en: 'The ember in the top left corner of each card is its mana cost. The dimmed cards cost more than you have; the others can be played now.',
        },
        highlights: ['.hand'],
      },
      {
        type: 'do',
        title: { pt: 'Jogue sua Primeira Carta', en: 'Play your First Card' },
        text: {
          pt: 'Clique em uma carta acesa da sua mão: ela vai sozinha para a fileira da classe dela.',
          en: 'Click a lit card in your hand: it goes by itself to the lane of its class.',
        },
        hint: { pt: 'Clique numa carta acesa da sua mão', en: 'Click a lit card in your hand' },
        watchFor: 'PLAY_CARD',
        highlights: [],
      },
    ],
  },
  {
    icon: 'swords',
    title: { pt: 'Unidades e Classes', en: 'Units and Classes' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Três Classes de Unidades', en: 'Three Classes of Units' },
        text: {
          pt: 'A classe da carta define a fileira dela. Guerreiros lutam corpo a corpo, na frente. Arqueiros e Clérigos ficam na fileira de longa distância, atrás.',
          en: 'The class of a card decides its lane. Warriors fight in the melee lane, at the front. Archers and Clerics stay in the ranged lane, behind it.',
        },
        highlights: ['.lanes-vertical'],
      },
      {
        type: 'read',
        title: { pt: 'Ataque e Defesa', en: 'Attack and Defense' },
        text: {
          pt: 'O número em vermelho-sangue, à esquerda, é o ataque (em pergaminho, é cura). O número em ferro, à direita, é a defesa, ou seja, a vida da unidade. Quando ela chega a 0, a unidade vai para o cemitério.',
          en: 'The blood-red number on the left is the attack (on parchment, it is healing). The iron number on the right is the defense, that is, the life of the unit. When it reaches 0, the unit goes to the graveyard.',
        },
        highlights: [],
      },
      {
        type: 'read',
        title: { pt: 'Quem Alcança Quem', en: 'Who Reaches Whom' },
        text: {
          pt: 'Enquanto houver um inimigo corpo a corpo em campo, os seus Guerreiros só alcançam a fileira da frente. Os Arqueiros atacam qualquer alvo, inclusive o herói. Os Clérigos não atacam: curam os aliados.',
          en: 'While there is an enemy melee unit on the field, your Warriors only reach the front lane. Archers attack any target, the hero included. Clerics do not attack: they heal allies.',
        },
        highlights: ['.lane-melee, .lane-ranged'],
      },
    ],
  },
  {
    icon: 'burst',
    title: { pt: 'Combate', en: 'Combat' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Como Atacar', en: 'How to Attack' },
        text: {
          pt: 'A névoa em volta das suas unidades diz o que elas podem fazer. Verde: pode atacar. Amarela: entrou agora e espera a próxima rodada. Vermelha: já atacou. Clique em uma unidade com névoa verde e depois no alvo.',
          en: 'The mist around your units tells what they can do. Green: it can attack. Yellow: it has just arrived and waits for the next round. Red: it has already attacked. Click a unit in green mist and then its target.',
        },
        highlights: ['.unit-attackable'],
      },
      {
        type: 'do',
        title: { pt: 'Execute um Ataque', en: 'Make an Attack' },
        text: {
          pt: 'Selecione uma das suas unidades com névoa verde e clique em um inimigo para atacar.',
          en: 'Select one of your units in green mist and click an enemy to attack it.',
        },
        hint: { pt: 'Unidade com névoa verde, depois o inimigo', en: 'A unit in green mist, then the enemy' },
        watchFor: 'APPLY_ATTACK_DAMAGE',
        highlights: ['.unit-attackable'],
      },
      {
        type: 'read',
        title: { pt: 'Contra-Ataque', en: 'Striking Back' },
        text: {
          pt: 'Quando duas unidades corpo a corpo lutam, as duas se ferem. Quem ataca de longe não recebe dano de volta. Pense na troca antes de cada ataque.',
          en: 'When two melee units fight, both get hurt. Whoever attacks from a distance takes no damage back. Think about the trade before each attack.',
        },
        highlights: [],
      },
    ],
  },
  {
    icon: 'ward',
    title: { pt: 'Efeitos Especiais', en: 'Special Effects' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Taunt: Provocação', en: 'Taunt' },
        text: {
          pt: 'Uma unidade com Taunt precisa ser atacada primeiro: enquanto ela estiver em campo, o herói e as outras unidades daquele lado ficam protegidos. Se ela estiver imune (primeira rodada), não protege ninguém: os outros alvos ficam livres. Só o duelo solo não aplica essa regra.',
          en: 'A unit with Taunt must be attacked first: while it is on the field, the hero and the other units on that side are protected. While it is immune (its first round) it protects nobody: the other targets are open. Only the solo duel does not enforce this rule.',
        },
        highlights: [],
      },
      {
        type: 'read',
        title: { pt: 'Charge e Lifesteal', en: 'Charge and Lifesteal' },
        text: {
          pt: 'Charge: a unidade pode atacar no mesmo turno em que é jogada. Lifesteal: o dano que ela causa cura o seu herói.',
          en: 'Charge: the unit can attack on the same turn it is played. Lifesteal: the damage it deals heals your hero.',
        },
        highlights: [],
      },
      {
        type: 'read',
        title: { pt: 'Deathrattle: Último Fôlego', en: 'Deathrattle: the Last Breath' },
        text: {
          pt: 'Quando uma unidade com Deathrattle morre, ela causa dano à unidade inimiga com menos vida (ou ao herói, se não houver nenhuma). Até a morte de uma unidade pode virar o jogo.',
          en: 'When a unit with Deathrattle dies, it deals damage to the enemy unit with the least life (or to the hero, if there is none). Even the death of a unit can turn the game around.',
        },
        highlights: [],
      },
      {
        type: 'read',
        title: { pt: 'Battlecry: Ao Entrar em Campo', en: 'Battlecry: Entering the Field' },
        text: {
          pt: 'Cartas com Battlecry têm um efeito no instante em que são jogadas: causar dano, curar, comprar cartas ou fortalecer os aliados.',
          en: 'Cards with Battlecry have an effect the instant they are played: dealing damage, healing, drawing cards or strengthening allies.',
        },
        highlights: [],
      },
    ],
  },
  {
    icon: 'flame',
    title: { pt: 'Heróis e Poderes', en: 'Heroes and Powers' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Poderes do Herói', en: 'Hero Powers' },
        text: {
          pt: `Ao montar o setup você escolhe um herói, que traz um poder só dele, e mais ${CHOSEN_POWERS} de ${HERO_POWER_OPTIONS.P1.length} poderes. Cada um custa mana e pode ser usado uma vez por turno. Neste treino você tem apenas um.`,
          en: `When making your setup you choose a hero, who brings a power of their own, and ${CHOSEN_POWERS} more out of ${HERO_POWER_OPTIONS.P1.length} powers. Each one costs mana and can be used once per turn. In this training you only have one.`,
        },
        highlights: ['.hero-powers-container'],
      },
      {
        type: 'do',
        title: { pt: 'Ative um Poder', en: 'Use a Power' },
        text: {
          pt: 'Clique no poder, na placa dourada ao lado do seu herói, e depois no alvo. O custo aparece ao lado da brasa.',
          en: 'Click the power, on the golden slab next to your hero, and then its target. The cost is shown beside the ember.',
        },
        hint: { pt: 'Clique no poder do seu herói, depois no alvo', en: "Click your hero's power, then the target" },
        watchFor: 'USE_HERO_POWER',
        highlights: ['.hero-power'],
      },
      {
        type: 'read',
        title: { pt: 'Tipos de Poderes', en: 'Kinds of Powers' },
        text: {
          pt: 'Há poderes de dano, cura, armadura, compra de cartas, mana extra e até de trazer uma unidade de volta do cemitério. Combine-os com o seu deck.',
          en: 'There are powers that deal damage, heal, give armor, draw cards, grant extra mana and even bring a unit back from the graveyard. Combine them with your deck.',
        },
        highlights: [],
      },
    ],
  },
  {
    icon: 'candle',
    title: { pt: 'Passivas e Estratégia', en: 'Passives and Strategy' },
    steps: [
      {
        type: 'read',
        title: { pt: 'Habilidades Passivas', en: 'Passive Skills' },
        text: {
          pt: `Antes de cada partida você escolhe 3 de ${HERO_PASSIVE_OPTIONS.P1.length} passivas, que valem o jogo inteiro: +1 de ataque para as suas unidades, +12 de vida para o herói, cartas caras mais baratas e outras.`,
          en: `Before each match you choose 3 out of ${HERO_PASSIVE_OPTIONS.P1.length} passives, which last the whole game: +1 attack for your units, +12 life for your hero, cheaper expensive cards and more.`,
        },
        highlights: [],
      },
      {
        type: 'read',
        title: { pt: 'NeverLucky = Zero Sorte', en: 'NeverLucky = Zero Luck' },
        text: {
          pt: 'Nenhuma regra depende da sorte: até a ordem do baralho é você quem escolhe. Os dados só aparecem antes da partida, quando os dois jogadores querem começar do mesmo jeito.',
          en: 'No rule depends on luck: even the order of the deck is up to you. Dice only show up before the match, when both players want to start the same way.',
        },
        highlights: [],
      },
      {
        type: 'do',
        title: { pt: 'Finalize o Turno', en: 'End the Turn' },
        text: {
          pt: 'Você já sabe lutar. Clique em "Finalizar Turno" para encerrar o treino: a seguir você monta o seu primeiro setup.',
          en: 'You know how to fight. Click "End Turn" to close the training: next you put your first setup together.',
        },
        hint: { pt: 'Clique em "Finalizar Turno"', en: 'Click "End Turn"' },
        watchFor: 'END_TURN',
        highlights: ['[data-tutorial="end-turn"]'],
      },
    ],
  },
  ...SETUP_CHAPTERS,
]

/** Where the fight ends and the setup begins. */
export const SETUP_CHAPTER = CHAPTERS.findIndex(chapter => chapter.setup)
