import heroiP1 from '../images/herói p1.jpg'
import heroiP2 from '../images/herói p2.jpg'

export { CARD_EFFECTS, CARD_OPTIONS, EVERY_CARD, UNIT_TYPES } from './cards.js'

export const STARTING_HP = 40
export const STARTING_MANA = 1
export const STARTING_MANAP2 = 3
export const MAX_MANA = 10
// A deck has from DECK_MIN to DECK_MAX cards, at most 3 of each (PresetService and GameService on the server)
export const DECK_MIN = 15
export const DECK_MAX = 20

export const HERO_IMAGES = {
  PLAYER1: heroiP1,
  PLAYER2: heroiP2,
}

export const HERO_POWER_OPTIONS = {
  P1: [
    {
      id: "p1_fireblast",
      name: "Fireblast",
      cost: 2,
      requiresTarget: true,
      effect: "damage",
      amount: 4,
      icon: 'flame',
      description: "Causa 4 de dano a um alvo"
    },
    {
      id: "p1_divine_healing",
      name: "Cura Divina",
      cost: 1,
      requiresTarget: true,
      effect: "heal_target",
      amount: 4,
      icon: 'chalice',
      description: "Cura 4 de vida a um aliado (herói ou unidade)"
    },
    {
      id: "p1_armor",
      name: "Fortificar",
      cost: 1,
      requiresTarget: false,
      effect: "armor",
      amount: 5,
      icon: 'shield',
      description: "Ganha 5 de armadura"
    },
    {
      id: "p1_draw",
      name: "Concentração",
      cost: 1,
      requiresTarget: false,
      effect: "draw",
      amount: 1,
      icon: 'cards',
      description: "Compra 1 carta"
    },
    {
      id: "p1_charge",
      name: "Ímpeto",
      cost: 3,
      requiresTarget: false,
      effect: "charge_melee",
      amount: 1,
      icon: 'lance',
      description: "Suas unidades corpo a corpo podem atacar (de novo) neste turno"
    },
    {
      id: "p1_damage_all",
      name: "Tempestade",
      cost: 1,
      requiresTarget: false,
      effect: "damage_all_enemies",
      amount: 1,
      icon: 'burst',
      description: "Causa 1 de dano a todas as unidades inimigas"
    },
    {
      id: "p1_mana_boost",
      name: "Cristal Arcano",
      cost: 0,
      requiresTarget: false,
      effect: "mana_boost",
      amount: 1,
      icon: 'mana',
      description: "Ganha 1 de mana temporária neste turno"
    },
    {
      id: "p1_resurrect",
      name: "Ressurreição",
      cost: 1,
      requiresTarget: false,
      effect: "revive_last",
      amount: 1,
      icon: 'tomb',
      description: "Ressuscita no campo a sua última unidade morta"
    },
    {
      id: "p1_storage",
      name: "Armazenamento",
      cost: 3,
      requiresTarget: false,
      effect: "max_mana",
      amount: 1,
      icon: 'chest',
      description: "Ganha 1 de mana máxima (até 10)"
    },
    // 18 December 2026: no luck in any of them, like every power a player can choose
    {
      id: "p1_call",
      name: "Chamado às Armas",
      cost: 2,
      requiresTarget: false,
      effect: "summon",
      unit: "p1_t01",
      amount: 1,
      icon: 'helm',
      description: "Invoca um Recruta da Milícia 2/2"
    },
    {
      id: "p1_siphon",
      name: "Sifão de Alma",
      cost: 2,
      requiresTarget: false,
      effect: "drain",
      amount: 2,
      icon: 'drop',
      description: "Causa 2 de dano ao herói inimigo e cura 2 do seu"
    },
    {
      id: "p1_empower",
      name: "Bênção de Batalha",
      cost: 2,
      requiresTarget: true,
      side: 'ally',
      unitsOnly: true,
      effect: "empower",
      amount: 2,
      icon: 'chevrons',
      description: "Uma unidade aliada ganha +2/+2 (um clérigo cura 2 a mais)"
    },
  ],

  P2: [
    {
      id: "p2_fireblast",
      name: "Fireblast",
      cost: 2,
      requiresTarget: true,
      effect: "damage",
      amount: 4,
      icon: 'flame',
      description: "Causa 4 de dano a um alvo"
    },
    {
      id: "p2_divine_healing",
      name: "Cura Divina",
      cost: 1,
      requiresTarget: true,
      effect: "heal_target",
      amount: 4,
      icon: 'chalice',
      description: "Cura 4 de vida a um aliado (herói ou unidade)"
    },
    {
      id: "p2_armor",
      name: "Fortificar",
      cost: 1,
      requiresTarget: false,
      effect: "armor",
      amount: 5,
      icon: 'shield',
      description: "Ganha 5 de armadura"
    },
    {
      id: "p2_draw",
      name: "Concentração",
      cost: 1,
      requiresTarget: false,
      effect: "draw",
      amount: 1,
      icon: 'cards',
      description: "Compra 1 carta"
    },
    {
      id: "p2_charge",
      name: "Ímpeto",
      cost: 3,
      requiresTarget: false,
      effect: "charge_melee",
      amount: 1,
      icon: 'lance',
      description: "Suas unidades corpo a corpo podem atacar (de novo) neste turno"
    },
    {
      id: "p2_damage_all",
      name: "Tempestade",
      cost: 1,
      requiresTarget: false,
      effect: "damage_all_enemies",
      amount: 1,
      icon: 'burst',
      description: "Causa 1 de dano a todas as unidades inimigas"
    },
    {
      id: "p2_mana_boost",
      name: "Cristal Arcano",
      cost: 0,
      requiresTarget: false,
      effect: "mana_boost",
      amount: 1,
      icon: 'mana',
      description: "Ganha 1 de mana temporária neste turno"
    },
    {
      id: "p2_resurrect",
      name: "Ressurreição",
      cost: 1,
      requiresTarget: false,
      effect: "revive_last",
      amount: 1,
      icon: 'tomb',
      description: "Ressuscita no campo a sua última unidade morta"
    },
    {
      id: "p2_storage",
      name: "Armazenamento",
      cost: 3,
      requiresTarget: false,
      effect: "max_mana",
      amount: 1,
      icon: 'chest',
      description: "Ganha 1 de mana máxima (até 10)"
    },
    // 18 December 2026: no luck in any of them, like every power a player can choose
    {
      id: "p2_call",
      name: "Chamado às Armas",
      cost: 2,
      requiresTarget: false,
      effect: "summon",
      unit: "p2_t01",
      amount: 1,
      icon: 'helm',
      description: "Invoca um Carniçal Erguido 2/2"
    },
    {
      id: "p2_siphon",
      name: "Sifão de Alma",
      cost: 2,
      requiresTarget: false,
      effect: "drain",
      amount: 2,
      icon: 'drop',
      description: "Causa 2 de dano ao herói inimigo e cura 2 do seu"
    },
    {
      id: "p2_empower",
      name: "Bênção de Batalha",
      cost: 2,
      requiresTarget: true,
      side: 'ally',
      unitsOnly: true,
      effect: "empower",
      amount: 2,
      icon: 'chevrons',
      description: "Uma unidade aliada ganha +2/+2 (um clérigo cura 2 a mais)"
    },
  ]
}

/*
 * Os heróis. O poder de cada um se soma aos 3 escolhidos na montagem; a quarta fileira da árvore de
 * talentos (talents.js) o troca por altPower. As mesmas regras estão no GameService do backend. portrait: o desenho em scripts/pixel-art/heroes.mjs.
 *
 * strike: só em unidades; a corpo a corpo revida no herói. double_shot: dois alvos diferentes.
 * specials: os poderes do fim de cada trilha. effect é o que se mira e se vê; then, o que vem junto
 * (smite: dano a uma unidade, sem revide; charm: tira ataque de uma e o dá à sua mais fraca). O HeroPower do backend tem os mesmos.
 */
export const HEROES = [
  {
    id: 'WARRIOR',
    portrait: 'guerreiro',
    className: 'Guerreiro',
    name: 'Sir Godofredo',
    title: 'Sir Godofredo Quebra-Queixo de Pancadópolis, o Terror das Portas Trancadas',
    story: 'Usa uma panela como elmo desde que a taverna lhe negou o segundo prato. Nunca perdeu uma briga, embora várias tenham discordado.',
    quote: 'Plano? O plano é a minha testa!',
    passive: { kind: 'toughness', name: 'Couro Curtido', description: 'Suas unidades entram em campo com +1 de vida' },
    power: {
      id: 'hero_warrior', name: 'Cabeçada Diplomática', cost: 2, requiresTarget: true, unitsOnly: true,
      effect: 'strike', amount: 6, icon: 'fist',
      description: 'Causa 6 de dano a uma unidade. Se ela for corpo a corpo, revida: você perde vida igual ao ataque dela'
    },
    altPower: {
      id: 'hero_warrior_cry', name: 'Brado de Guerra', cost: 3, requiresTarget: false,
      effect: 'buff_all', amount: 1, icon: 'horn',
      description: 'Suas unidades ganham +1/+1'
    },
    // The end of each path of the talent tree: one of its three, instead of the hero's power (talents.js)
    specials: [
      { id: 'hero_warrior_avalanche', path: 'magic', name: 'Avalanche de Aço', cost: 4, icon: 'burst', effect: 'damage_all_enemies', amount: 2,
        requiresTarget: false, then: [{ effect: 'armor', amount: 4 }],
        description: 'Causa 2 de dano a todas as unidades inimigas e ganha 4 de armadura' },
      { id: 'hero_warrior_headsman', path: 'magic', name: 'Machado do Carrasco', cost: 3, icon: 'skull', effect: 'smite', amount: 8,
        requiresTarget: true, unitsOnly: true, then: [{ effect: 'draw', amount: 1 }],
        description: 'Causa 8 de dano a uma unidade inimiga e compra 1 carta' },
      { id: 'hero_warrior_shout', path: 'magic', name: 'Grito Demolidor', cost: 3, icon: 'horn', effect: 'face', amount: 4,
        requiresTarget: false, then: [{ effect: 'damage_all_enemies', amount: 1 }],
        description: 'Causa 4 de dano ao herói inimigo e 1 de dano a todas as unidades inimigas' },
      { id: 'hero_warrior_guard', path: 'army', name: 'Guarda de Honra', cost: 4, icon: 'helm', effect: 'summon', amount: 2,
        requiresTarget: false, then: [{ effect: 'armor', amount: 3 }],
        description: 'Invoca 2 soldados 2/2 e ganha 3 de armadura' },
      { id: 'hero_warrior_line', path: 'army', name: 'Linha de Ferro', cost: 3, icon: 'ward', effect: 'fortify', amount: 2,
        requiresTarget: false, then: [{ effect: 'armor', amount: 3 }],
        description: 'Suas unidades ganham +2 de vida e você ganha 3 de armadura' },
      { id: 'hero_warrior_banner', path: 'army', name: 'Estandarte Real', cost: 5, icon: 'flag', effect: 'buff_all', amount: 1,
        requiresTarget: false, then: [{ effect: 'ready', amount: 1 }],
        description: 'Suas unidades ganham +1/+1 e podem atacar (de novo) neste turno' },
      { id: 'hero_warrior_march', path: 'mana', name: 'Marcha Relâmpago', cost: 2, icon: 'lance', effect: 'ready', amount: 1,
        requiresTarget: false, then: [{ effect: 'armor', amount: 2 }],
        description: 'Suas unidades podem atacar (de novo) neste turno e você ganha 2 de armadura' },
      { id: 'hero_warrior_spoils', path: 'mana', name: 'Espólios de Guerra', cost: 2, icon: 'coins', effect: 'draw', amount: 2,
        requiresTarget: false, then: [{ effect: 'mana_boost', amount: 1 }],
        description: 'Compra 2 cartas e ganha 1 de mana temporária neste turno' },
      { id: 'hero_warrior_reserves', path: 'mana', name: 'Reservas do Reino', cost: 3, icon: 'chest', effect: 'heal', amount: 3,
        requiresTarget: false, then: [{ effect: 'draw', amount: 2 }],
        description: 'Cura 3 de vida do seu herói e compra 2 cartas' },
    ]
  },
  {
    id: 'MAGE',
    portrait: 'mago',
    className: 'Mago',
    name: 'Zebedelfo',
    title: 'Arquimago Zebedelfo Barbachama von Fumaceira, o Quase Sempre Intencional',
    story: 'Estuda o fogo há duzentos anos e a barba ainda não se apagou. Três torres já levaram o seu nome; nenhuma continua de pé.',
    quote: 'Calma, era exatamente isso que devia explodir.',
    passive: { kind: 'arcana', name: 'Mente Ardente', description: 'Seus poderes, magias e efeitos de cartas causam +1 de dano' },
    power: {
      id: 'hero_mage', name: 'Espirro Arcano', cost: 4, requiresTarget: false,
      effect: 'damage_all_enemies', amount: 3, icon: 'burst',
      description: 'Causa 3 de dano a todas as unidades inimigas'
    },
    altPower: {
      id: 'hero_mage_frost', name: 'Lança de Gelo', cost: 3, requiresTarget: true, unitsOnly: true,
      effect: 'frost', amount: 3, icon: 'snow',
      description: 'Causa 3 de dano a uma unidade inimiga e a congela: ela não age no próximo turno'
    },
    // The end of each path of the talent tree: one of its three, instead of the hero's power (talents.js)
    specials: [
      { id: 'hero_mage_meteor', path: 'magic', name: 'Meteoro', cost: 6, icon: 'star', effect: 'damage_all_enemies', amount: 4,
        requiresTarget: false,
        description: 'Causa 4 de dano a todas as unidades inimigas' },
      { id: 'hero_mage_sunray', path: 'magic', name: 'Raio Solar', cost: 5, icon: 'sun', effect: 'damage', amount: 6,
        requiresTarget: true,
        description: 'Causa 6 de dano a um alvo' },
      { id: 'hero_mage_firerain', path: 'magic', name: 'Chuva Ígnea', cost: 5, icon: 'flame', effect: 'damage_all_enemies', amount: 2,
        requiresTarget: false, then: [{ effect: 'face', amount: 3 }],
        description: 'Causa 2 de dano a todas as unidades inimigas e 3 de dano ao herói inimigo' },
      { id: 'hero_mage_servants', path: 'army', name: 'Conjurar Servos', cost: 6, icon: 'hand', effect: 'summon', amount: 2,
        requiresTarget: false, then: [{ effect: 'buff_all', amount: 1 }],
        description: 'Invoca 2 soldados 2/2 e suas unidades ganham +1/+1' },
      { id: 'hero_mage_blessing', path: 'army', name: 'Bênção do Conclave', cost: 5, icon: 'chalice', effect: 'buff_all', amount: 1,
        requiresTarget: false, then: [{ effect: 'heal', amount: 4 }],
        description: 'Suas unidades ganham +1/+1 e seu herói cura 4 de vida' },
      { id: 'hero_mage_aegis', path: 'army', name: 'Égide Arcana', cost: 4, icon: 'ward', effect: 'fortify', amount: 2,
        requiresTarget: false, then: [{ effect: 'draw', amount: 1 }],
        description: 'Suas unidades ganham +2 de vida e você compra 1 carta' },
      { id: 'hero_mage_prism', path: 'mana', name: 'Prisma Arcano', cost: 3, icon: 'rune', effect: 'damage', amount: 3,
        requiresTarget: true, then: [{ effect: 'draw', amount: 1 }],
        description: 'Causa 3 de dano a um alvo e compra 1 carta' },
      { id: 'hero_mage_winter', path: 'mana', name: 'Inverno Eterno', cost: 4, icon: 'snow', effect: 'frost', amount: 2,
        requiresTarget: true, unitsOnly: true, then: [{ effect: 'draw', amount: 1 }],
        description: 'Causa 2 de dano a uma unidade inimiga, congela e compra 1 carta' },
      { id: 'hero_mage_flux', path: 'mana', name: 'Fluxo Arcano', cost: 3, icon: 'cards', effect: 'draw', amount: 2,
        requiresTarget: false,
        description: 'Compra 2 cartas' },
    ]
  },
  {
    id: 'ARCHER',
    portrait: 'arqueiro',
    className: 'Arqueiro',
    name: 'Dom Robinaldo',
    title: 'Dom Robinaldo Flechadupla de Miralonge e Arredores, Aquele Que Mirava no Outro',
    story: 'Sempre acerta o alvo, desde que lhe contem depois qual era. A flecha no chapéu é dele mesmo, e ele prefere não falar disso.',
    quote: 'Duas flechas: uma é talento, a outra é garantia.',
    passive: { kind: 'aim', name: 'Olho de Falcão', description: 'Suas unidades à distância que atacam têm +1 de ataque' },
    power: {
      id: 'hero_archer', name: 'Duas Pelo Preço de Uma', cost: 2, requiresTarget: true, targets: 2,
      effect: 'double_shot', amount: 3, icon: 'bow',
      description: 'Causa 3 de dano a dois alvos diferentes, o herói inimigo incluído'
    },
    altPower: {
      id: 'hero_archer_pierce', name: 'Disparo Perfurante', cost: 2, requiresTarget: true, unitsOnly: true,
      effect: 'pierce', amount: 4, icon: 'target',
      description: 'Causa 4 de dano a uma unidade inimiga; o que passar da vida dela atinge o herói inimigo'
    },
    // The end of each path of the talent tree: one of its three, instead of the hero's power (talents.js)
    specials: [
      { id: 'hero_archer_volley', path: 'magic', name: 'Saraivada', cost: 4, icon: 'rain', effect: 'double_shot', amount: 5,
        requiresTarget: true, targets: 2,
        description: 'Causa 5 de dano a dois alvos diferentes, o herói inimigo incluído' },
      { id: 'hero_archer_fate', path: 'magic', name: 'Flecha do Destino', cost: 5, icon: 'target', effect: 'destroy', amount: 1,
        requiresTarget: true, unitsOnly: true,
        description: 'Destrói uma unidade inimiga' },
      { id: 'hero_archer_bloodarrow', path: 'magic', name: 'Flecha Sanguínea', cost: 3, icon: 'drop', effect: 'drain', amount: 4,
        requiresTarget: false,
        description: 'Causa 4 de dano ao herói inimigo e cura 4 do seu' },
      { id: 'hero_archer_pack', path: 'army', name: 'Matilha', cost: 5, icon: 'swords', effect: 'summon', amount: 2,
        requiresTarget: false, then: [{ effect: 'ready', amount: 1 }],
        description: 'Invoca 2 soldados 2/2 e suas unidades podem atacar (de novo) neste turno' },
      { id: 'hero_archer_aim', path: 'army', name: 'Mira Perfeita', cost: 4, icon: 'eye', effect: 'ready', amount: 1,
        requiresTarget: false, then: [{ effect: 'draw', amount: 1 }],
        description: 'Suas unidades podem atacar (de novo) neste turno e você compra 1 carta' },
      { id: 'hero_archer_shelter', path: 'army', name: 'Abrigo na Mata', cost: 3, icon: 'moon', effect: 'fortify', amount: 2,
        requiresTarget: false, then: [{ effect: 'heal', amount: 4 }],
        description: 'Suas unidades ganham +2 de vida e seu herói cura 4' },
      { id: 'hero_archer_trap', path: 'mana', name: 'Armadilha de Inverno', cost: 3, icon: 'snow', effect: 'freeze_strongest', amount: 1,
        requiresTarget: false, then: [{ effect: 'damage_all_enemies', amount: 1 }],
        description: 'Congela a unidade inimiga mais forte e causa 1 de dano a todas as unidades inimigas' },
      { id: 'hero_archer_supplies', path: 'mana', name: 'Provisões', cost: 3, icon: 'candle', effect: 'heal', amount: 6,
        requiresTarget: false, then: [{ effect: 'draw', amount: 1 }],
        description: 'Cura 6 de vida do seu herói e compra 1 carta' },
      { id: 'hero_archer_ambush', path: 'mana', name: 'Emboscada', cost: 3, icon: 'chain', effect: 'smite', amount: 3,
        requiresTarget: true, unitsOnly: true, then: [{ effect: 'summon', amount: 1 }],
        description: 'Causa 3 de dano a uma unidade inimiga e invoca 1 soldado 2/2' },
    ]
  },
  // 1 January 2027
  {
    id: 'PRIESTESS',
    portrait: 'sacerdotisa',
    className: 'Sacerdotisa',
    name: 'Irmã Serafina',
    title: 'Irmã Serafina Águabenta das Mil Velas, a Que Cura Até Quem Não Pediu',
    story: 'Entrou no convento pelo silêncio e foi posta no sino. Já benzeu exércitos, pontes e uma galinha que hoje se recusa a morrer.',
    quote: 'Fique quieto. Milagre também arde.',
    passive: { kind: 'grace', name: 'Mãos Abençoadas', description: 'Todas as suas curas curam 1 a mais' },
    power: {
      id: 'hero_priestess', name: 'Bênção Insistente', cost: 2, requiresTarget: true, side: 'ally',
      effect: 'heal_target', amount: 6, icon: 'chalice',
      description: 'Cura 6 de vida a um aliado (herói ou unidade)'
    },
    altPower: {
      id: 'hero_priestess_light', name: 'Luz da Manhã', cost: 3, requiresTarget: false,
      effect: 'heal_all', amount: 2, icon: 'sun',
      description: 'Cura 2 de vida do seu herói e de todas as suas unidades'
    },
    // The end of each path of the talent tree: one of its three, instead of the hero's power (talents.js)
    specials: [
      { id: 'hero_priestess_judgment', path: 'magic', name: 'Luz do Juízo', cost: 5, icon: 'sun', effect: 'damage_all_enemies', amount: 2,
        requiresTarget: false, then: [{ effect: 'heal', amount: 4 }],
        description: 'Causa 2 de dano a todas as unidades inimigas e cura 4 de vida do seu herói' },
      { id: 'hero_priestess_penance', path: 'magic', name: 'Penitência', cost: 4, icon: 'cross', effect: 'damage', amount: 5,
        requiresTarget: true, then: [{ effect: 'heal', amount: 2 }],
        description: 'Causa 5 de dano a um alvo e cura 2 de vida do seu herói' },
      { id: 'hero_priestess_tithe', path: 'magic', name: 'Dízimo', cost: 3, icon: 'coins', effect: 'face', amount: 3,
        requiresTarget: false, then: [{ effect: 'draw', amount: 1 }],
        description: 'Causa 3 de dano ao herói inimigo e compra 1 carta' },
      { id: 'hero_priestess_choir', path: 'army', name: 'Coro Celestial', cost: 5, icon: 'helm', effect: 'summon', amount: 2,
        requiresTarget: false, then: [{ effect: 'heal_all', amount: 1 }],
        description: 'Invoca 2 soldados 2/2 e cura 1 de vida do seu herói e de todas as suas unidades' },
      { id: 'hero_priestess_sanctuary', path: 'army', name: 'Santuário', cost: 4, icon: 'ward', effect: 'buff_all', amount: 1,
        requiresTarget: false, then: [{ effect: 'heal_all', amount: 1 }],
        description: 'Dá +1/+1 às suas unidades e cura 1 de vida do seu herói e de todas elas' },
      { id: 'hero_priestess_anoint', path: 'army', name: 'Unção', cost: 3, icon: 'chevrons', effect: 'empower', amount: 3,
        requiresTarget: true, side: 'ally', unitsOnly: true, then: [{ effect: 'heal', amount: 2 }],
        description: 'Uma unidade aliada ganha +3/+3 (um clérigo cura 3 a mais) e seu herói cura 2' },
      { id: 'hero_priestess_vigil', path: 'mana', name: 'Vigília das Velas', cost: 3, icon: 'candle', effect: 'heal', amount: 5,
        requiresTarget: false, then: [{ effect: 'draw', amount: 1 }],
        description: 'Cura 5 de vida do seu herói e compra 1 carta' },
      { id: 'hero_priestess_rising', path: 'mana', name: 'Terceiro Dia', cost: 6, icon: 'tomb', effect: 'raise', amount: 1,
        requiresTarget: false, then: [{ effect: 'heal', amount: 2 }],
        description: 'Traz de volta ao campo a sua unidade caída de maior custo e cura 2 de vida do seu herói' },
      { id: 'hero_priestess_well', path: 'mana', name: 'Poço Bento', cost: 2, icon: 'mana', effect: 'heal_all', amount: 1,
        requiresTarget: false, then: [{ effect: 'mana_boost', amount: 1 }],
        description: 'Cura 1 de vida do seu herói e de todas as suas unidades e ganha 1 de mana temporária neste turno' },
    ]
  },
  {
    id: 'ENCHANTRESS',
    portrait: 'encantadora',
    className: 'Encantadora',
    name: 'Lira Semitom',
    title: 'Dama Lira Semitom de Dó Maior, a Que Nunca Parou no Bis',
    story: 'Afina a harpa com o grito dos inimigos, porque a nota é sempre a mesma. Foi expulsa de onze cortes; nove ainda cantam o refrão.',
    quote: 'Essa é nova. Vocês vão morrer de ouvir.',
    passive: { kind: 'harmony', name: 'Todos no Tom', description: 'Suas unidades entram em campo com +1/+1' },
    power: {
      id: 'hero_enchantress', name: 'Serenata Hipnótica', cost: 2, requiresTarget: true, unitsOnly: true,
      effect: 'charm', amount: 3, icon: 'lute',
      description: 'Uma unidade inimiga perde 3 de ataque, e a sua unidade com menos ataque ganha o que ela perder'
    },
    altPower: {
      id: 'hero_enchantress_lullaby', name: 'Canção de Ninar', cost: 3, requiresTarget: false,
      effect: 'weaken_all', amount: 1, icon: 'moon', then: [{ effect: 'freeze_strongest', amount: 1 }],
      description: 'As unidades inimigas perdem 1 de ataque, e a mais forte delas é congelada'
    },
    // The end of each path of the talent tree: one of its three, instead of the hero's power (talents.js)
    specials: [
      { id: 'hero_enchantress_crescendo', path: 'magic', name: 'Crescendo', cost: 5, icon: 'burst', effect: 'damage_all_enemies', amount: 2,
        requiresTarget: false, then: [{ effect: 'weaken_all', amount: 1 }],
        description: 'Causa 2 de dano a todas as unidades inimigas, e elas perdem 1 de ataque' },
      { id: 'hero_enchantress_highnote', path: 'magic', name: 'Nota Aguda', cost: 3, icon: 'target', effect: 'smite', amount: 5,
        requiresTarget: true, unitsOnly: true, then: [{ effect: 'weaken_all', amount: 1 }],
        description: 'Causa 5 de dano a uma unidade inimiga, e as unidades inimigas perdem 1 de ataque' },
      { id: 'hero_enchantress_ballad', path: 'magic', name: 'Balada Triste', cost: 4, icon: 'drop', effect: 'drain', amount: 3,
        requiresTarget: false, then: [{ effect: 'draw', amount: 1 }],
        description: 'Causa 3 de dano ao herói inimigo, cura 3 do seu e compra 1 carta' },
      { id: 'hero_enchantress_march', path: 'army', name: 'Marcha Triunfal', cost: 4, icon: 'horn', effect: 'buff_all', amount: 1,
        requiresTarget: false, then: [{ effect: 'weaken_all', amount: 1 }],
        description: 'Suas unidades ganham +1/+1, e as inimigas perdem 1 de ataque' },
      { id: 'hero_enchantress_duet', path: 'army', name: 'Dueto', cost: 4, icon: 'hand', effect: 'charm', amount: 4,
        requiresTarget: true, unitsOnly: true, then: [{ effect: 'summon', amount: 1 }],
        description: 'Uma unidade inimiga perde 4 de ataque, a sua com menos ataque ganha o que ela perder, e chega 1 soldado 2/2' },
      { id: 'hero_enchantress_audience', path: 'army', name: 'Plateia Cativa', cost: 5, icon: 'helm', effect: 'summon', amount: 2,
        requiresTarget: false, then: [{ effect: 'freeze_strongest', amount: 1 }],
        description: 'Invoca 2 soldados 2/2 e congela a unidade inimiga mais forte' },
      { id: 'hero_enchantress_pause', path: 'mana', name: 'Pausa Dramática', cost: 3, icon: 'back', effect: 'silence', amount: 1,
        requiresTarget: true, unitsOnly: true, then: [{ effect: 'draw', amount: 1 }],
        description: 'Uma unidade inimiga perde todos os efeitos, e você compra 1 carta' },
      { id: 'hero_enchantress_farewell', path: 'mana', name: 'Canção de Despedida', cost: 5, icon: 'swirl', effect: 'bounce', amount: 1,
        requiresTarget: true, unitsOnly: true, then: [{ effect: 'draw', amount: 1 }],
        description: 'Devolve uma unidade inimiga para a mão do dono, e você compra 1 carta' },
      { id: 'hero_enchantress_medley', path: 'mana', name: 'Pot-pourri', cost: 3, icon: 'cards', effect: 'draw', amount: 2,
        requiresTarget: false, then: [{ effect: 'weaken_all', amount: 1 }],
        description: 'Compra 2 cartas, e as unidades inimigas perdem 1 de ataque' },
    ]
  },
]

export const heroOf = (id) => HEROES.find(hero => hero.id === id)

// The emblem of each power in the icon strip (scripts/pixel-art/powers.mjs); both sides share the twelve
for (const power of [...Object.values(HERO_POWER_OPTIONS).flat(), ...HEROES.flatMap(hero => [hero.power, hero.altPower, ...hero.specials])]) {
  power.art = `em_${power.id.replace(/^p[12]_/, '')}`
}

/** How many powers a player chooses in the setup, besides the hero's own. */
export const CHOSEN_POWERS = 3

/*
 * What each hero's passive adds to the units of its side as they enter the field.
 * Mirrored in heroPassive in the backend's GameService, which applies it online.
 */
export const HERO_BONUS = 1
export function heroBonus(heroId, card) {
  const kind = heroOf(heroId)?.passive?.kind
  const healer = !!card.healValue
  // The mage's ('arcana') is no bonus of a unit: it adds to damage (talentStats); the priestess's ('grace') adds
  // to what is healed (healPower). The enchantress's ('harmony') is +1/+1: a cleric gets it in what it heals
  return {
    defense: kind === 'toughness' || kind === 'harmony' ? HERO_BONUS : 0,
    attack: !healer && (kind === 'harmony' || (kind === 'aim' && card.type?.lane === 'ranged')) ? HERO_BONUS : 0,
    heal: healer && kind === 'harmony' ? HERO_BONUS : 0
  }
}

/** The priestess's passive ('grace'): how much more each of her cures heals, whatever heals (MatchRules.healPower). */
export const GRACE = 1
export const healPower = (player) => heroOf(player?.hero)?.passive?.kind === 'grace' ? GRACE : 0

/*
 * How much each passive gives. The same numbers are in the backend's GameService: online, it is the
 * server that applies them. cheaperFrom: the units that cost at least this much cost 1 less.
 */
export const PASSIVE = { vigor: 1, fury: 1, precision: 2, cards: 2, armor: 10, life: 12, cheaperFrom: 4, spellPower: 1, guard: 2, chargeFury: 1 }

// Habilidades Passivas do Herói
export const HERO_PASSIVE_OPTIONS = {
  P1: [
    {
      id: "passive_hp_boost",
      name: "Vigor Inabalável",
      icon: 'heart',
      description: "Suas unidades têm +1 de vida",
      effect: { stat: 'defense', value: PASSIVE.vigor }
    },
    {
      id: "passive_atk_boost",
      name: "Fúria de Batalha",
      icon: 'swords',
      description: "Suas unidades têm +1 de ataque",
      effect: { stat: 'attack', value: PASSIVE.fury }
    },
    {
      id: "passive_mana_regen",
      name: "Maestria Arcana",
      icon: 'mana',
      description: "Comece com +1 de mana máxima",
      effect: { stat: 'maxMana', value: 1 }
    },
    {
      id: "passive_card_draw",
      name: "Sabedoria Antiga",
      icon: 'book',
      description: "Compre 2 cartas extras no início",
      effect: { stat: 'startingHand', value: PASSIVE.cards }
    },
    {
      id: "passive_armor_start",
      name: "Armadura Celestial",
      icon: 'shield',
      description: "Comece com 10 de armadura",
      effect: { stat: 'startingArmor', value: PASSIVE.armor }
    },
    {
      id: "passive_hp_hero",
      name: "Vitalidade Suprema",
      icon: 'candle',
      description: "Comece com +12 de vida",
      effect: { stat: 'startingHP', value: PASSIVE.life }
    },
    {
      id: "passive_cheaper_minions",
      name: "Eficiência Tática",
      icon: 'coins',
      description: "Suas unidades de custo 4 ou mais custam 1 a menos",
      effect: { stat: 'manaCost', value: -1 }
    },
    {
      id: "passive_charge_melee",
      name: "Ímpeto Guerreiro",
      icon: 'lance',
      description: "Suas unidades corpo a corpo têm Charge",
      effect: { stat: 'meleeCharge', value: true }
    },
    {
      id: "passive_ranged_damage",
      name: "Precisão Letal",
      icon: 'bow',
      description: "Suas unidades de longa distância têm +2 de ataque",
      effect: { stat: 'rangedAttack', value: PASSIVE.precision }
    },
    {
      id: "passive_hero_power_cheap",
      name: "Poder Divino",
      icon: 'star',
      description: "Seus poderes custam -1 (mín. 0)",
      effect: { stat: 'heroPowerCost', value: -1 }
    },
    // 18 December 2026
    {
      id: "passive_spell_power",
      name: "Erudição Arcana",
      icon: 'flame',
      description: "Suas magias causam +1 de dano",
      effect: { stat: 'spellPower', value: PASSIVE.spellPower }
    },
    {
      id: "passive_taunt_guard",
      name: "Muralha Viva",
      icon: 'shield',
      description: "Suas unidades com Taunt têm +2 de vida",
      effect: { stat: 'tauntDefense', value: PASSIVE.guard }
    },
    {
      id: "passive_charge_fury",
      name: "Vanguarda Feroz",
      icon: 'lance',
      description: "Suas unidades com Charge têm +1 de ataque",
      effect: { stat: 'chargeAttack', value: PASSIVE.chargeFury }
    },
  ],
  P2: [
    {
      id: "passive_hp_boost_p2",
      name: "Vigor das Trevas",
      icon: 'heart',
      description: "Suas unidades têm +1 de vida",
      effect: { stat: 'defense', value: PASSIVE.vigor }
    },
    {
      id: "passive_atk_boost_p2",
      name: "Fúria Sombria",
      icon: 'swords',
      description: "Suas unidades têm +1 de ataque",
      effect: { stat: 'attack', value: PASSIVE.fury }
    },
    {
      id: "passive_mana_regen_p2",
      name: "Magia Negra",
      icon: 'mana',
      description: "Comece com +1 de mana máxima",
      effect: { stat: 'maxMana', value: 1 }
    },
    {
      id: "passive_card_draw_p2",
      name: "Conhecimento Profano",
      icon: 'book',
      description: "Compre 2 cartas extras no início",
      effect: { stat: 'startingHand', value: PASSIVE.cards }
    },
    {
      id: "passive_armor_start_p2",
      name: "Escudo das Sombras",
      icon: 'shield',
      description: "Comece com 10 de armadura",
      effect: { stat: 'startingArmor', value: PASSIVE.armor }
    },
    {
      id: "passive_hp_hero_p2",
      name: "Resistência Morta-Viva",
      icon: 'candle',
      description: "Comece com +12 de vida",
      effect: { stat: 'startingHP', value: PASSIVE.life }
    },
    {
      id: "passive_cheaper_minions_p2",
      name: "Pacto Sombrio",
      icon: 'coins',
      description: "Suas unidades de custo 4 ou mais custam 1 a menos",
      effect: { stat: 'manaCost', value: -1 }
    },
    {
      id: "passive_charge_melee_p2",
      name: "Ímpeto Profano",
      icon: 'lance',
      description: "Suas unidades corpo a corpo têm Charge",
      effect: { stat: 'meleeCharge', value: true }
    },
    {
      id: "passive_ranged_damage_p2",
      name: "Maldição Letal",
      icon: 'bow',
      description: "Suas unidades de longa distância têm +2 de ataque",
      effect: { stat: 'rangedAttack', value: PASSIVE.precision }
    },
    {
      id: "passive_hero_power_cheap_p2",
      name: "Poder das Trevas",
      icon: 'star',
      description: "Seus poderes custam -1 (mín. 0)",
      effect: { stat: 'heroPowerCost', value: -1 }
    },
    // 18 December 2026
    {
      id: "passive_spell_power_p2",
      name: "Grimório Proibido",
      icon: 'flame',
      description: "Suas magias causam +1 de dano",
      effect: { stat: 'spellPower', value: PASSIVE.spellPower }
    },
    {
      id: "passive_taunt_guard_p2",
      name: "Carne Pútrida",
      icon: 'shield',
      description: "Suas unidades com Taunt têm +2 de vida",
      effect: { stat: 'tauntDefense', value: PASSIVE.guard }
    },
    {
      id: "passive_charge_fury_p2",
      name: "Horda Sedenta",
      icon: 'lance',
      description: "Suas unidades com Charge têm +1 de ataque",
      effect: { stat: 'chargeAttack', value: PASSIVE.chargeFury }
    },
  ]
}
