/*
 * The cards. Each side has, for every mana cost from 1 to 10, one warrior, one archer and one
 * cleric. The same table is in the backend's CardCatalogService, which decides the online matches.
 *
 * What a card is worth: 2 x mana + 5 points (it was + 3 until December 2026, when every card got +1/+1). Attack (or healing) and defense cost 1 each, and the
 * effects cost about this much:
 *   Taunt 1 (2 from 7 mana on) · immune 1 (2 from 6 on) · Charge, half the attack · Lifesteal, a
 *   third · damage to everyone, 2 for each point · drawing, 2 a card · healing on arrival, half of
 *   it · buff, 3 for each point and 1 more · last words, 3/4 of the damage.
 * An archer hits from behind the line, so it pays 1 point for that, and 2 from 6 mana on.
 */
const pictures = import.meta.glob('../images/cards/*.png', { eager: true, query: '?url', import: 'default' })
const picture = (id) => pictures[`../images/cards/${id}.png`]

// backgroundImage: what is shown if the picture of a card cannot be loaded
export const UNIT_TYPES = {
  WARRIOR: { name: 'Guerreiro', lane: 'melee', color: 'bg-red-500', backgroundImage: picture('p1_010') },
  ARCHER: { name: 'Arqueiro', lane: 'ranged', color: 'bg-green-500', backgroundImage: picture('p1_008') },
  CLERIC: { name: 'Clérigo', lane: 'ranged', color: 'bg-yellow-500', backgroundImage: picture('p1_003') },
}

/* ── Effects ───────────────────────────────────────────────── */
const onPlay = { type: 'BATTLECRY', trigger: 'ON_PLAY' }
// Those that come in several sizes: the key of each one ends with its value
const SIZED = {
  BATTLECRY_DAMAGE_ALL: (value) => ({ ...onPlay, effect: 'DAMAGE_ALL_ENEMIES', value, icon: 'burst', description: `Causa ${value} de dano a todas as unidades inimigas` }),
  BATTLECRY_HEAL_TARGET: (value) => ({ ...onPlay, effect: 'HEAL_TARGET', value, icon: 'cross', requiresTarget: true, description: `Cura ${value} de vida a um aliado` }),
  BATTLECRY_DRAW: (value) => ({ ...onPlay, effect: 'DRAW_CARD', value, icon: 'cards', description: value === 1 ? 'Compra 1 carta' : `Compra ${value} cartas` }),
  BATTLECRY_BUFF_ALLIES: (value) => ({ ...onPlay, effect: 'BUFF_ALL_ALLIES', value, icon: 'chevrons', description: `+${value}/+${value} aos outros aliados` }),
  DEATHRATTLE_DAMAGE: (value) => ({ type: 'DEATHRATTLE', trigger: 'ON_DEATH', effect: 'DAMAGE_TARGET_ENEMY', value, icon: 'skull', requiresTarget: true, description: `Ao morrer, causa ${value} de dano a um inimigo` }),
}
// Without a number in the key: what they were worth in the online matches of before the numbers
const PLAIN = { BATTLECRY_DAMAGE_ALL: 1, BATTLECRY_HEAL_TARGET: 3, BATTLECRY_DRAW: 1, BATTLECRY_BUFF_ALLIES: 1, DEATHRATTLE_DAMAGE: 2 }

export const CARD_EFFECTS = {
  SHIELD_FIRST_TURN: { type: 'PASSIVE', effect: 'IMMUNE_FIRST_TURN', description: 'Imune na 1ª rodada', icon: 'ward' },
  TAUNT: { type: 'PASSIVE', effect: 'TAUNT', description: 'Deve ser atacado primeiro', icon: 'shield' },
  CHARGE: { type: 'PASSIVE', effect: 'CHARGE', description: 'Pode atacar imediatamente', icon: 'lance' },
  LIFESTEAL: { type: 'PASSIVE', effect: 'LIFESTEAL', description: 'Cura o herói ao atacar', icon: 'drop' },
  ...Object.fromEntries(Object.entries(PLAIN).map(([key, value]) => [key, SIZED[key](value)])),
  ...Object.fromEntries(Object.entries(SIZED).flatMap(([key, make]) => [1, 2, 3, 4, 5, 6, 7, 8].map(n => [`${key}_${n}`, make(n)]))),
}

const taunt = 'TAUNT', charge = 'CHARGE', drain = 'LIFESTEAL', immune = 'SHIELD_FIRST_TURN'
const hitAll = (n) => `BATTLECRY_DAMAGE_ALL_${n}`
const heal = (n) => `BATTLECRY_HEAL_TARGET_${n}`
const draw = (n) => `BATTLECRY_DRAW_${n}`
const rally = (n) => `BATTLECRY_BUFF_ALLIES_${n}`
const last = (n) => `DEATHRATTLE_DAMAGE_${n}`

const rarityOf = (mana) => mana <= 4 ? 'Common' : mana <= 6 ? 'Rare' : mana <= 8 ? 'Epic' : 'Legendary'

/**
 * power: the attack or, for a cleric, how much it heals. voice: what it sounds like (see sfx.js).
 * flavor: what is said about the card, in its description.
 */
const deck = (side, rows) => rows.map(([number, unit, mana, power, defense, effects, voice, name, flavor]) => {
  const id = `${side}_${String(number).padStart(3, '0')}`
  return {
    id, name, flavor, voice, mana, defense,
    type: UNIT_TYPES[unit],
    ...(unit === 'CLERIC' ? { attack: 0, healValue: power } : { attack: power }),
    image: picture(id),
    effects: effects.map(key => CARD_EFFECTS[key]),
    rarity: rarityOf(mana),
  }
})

// The numbers of the cards are in the decks people have saved: they never change
export const CARD_OPTIONS = {
  P1: deck('p1', [
    [1, 'WARRIOR', 1, 2, 4, [taunt], 'old', 'Tonico Broquel', 'Escudeiro há quarenta anos. A promoção está "em análise".'],
    [2, 'ARCHER', 1, 2, 2, [hitAll(1)], 'kid', 'Zeca Estilingue', 'Quebrou todas as janelas da vila. Agora é política militar.'],
    [3, 'CLERIC', 1, 3, 3, [heal(2)], 'man', 'Frei Mingau', 'Cura qualquer mal com mingau. Principalmente a fome dele.'],
    [4, 'WARRIOR', 2, 4, 3, [charge], 'kid', 'Juca Apressado', 'Chega antes da ordem, do cavalo e do bom senso.'],
    [5, 'ARCHER', 2, 3, 4, [drain], 'woman', 'Besta Quadrada', 'A besta é a arma. A quadrada é a dona, e ela discorda.'],
    [7, 'CLERIC', 2, 3, 5, [taunt], 'woman', 'Irmã Muralha', 'Reza com as duas mãos e bloqueia com o resto.'],
    [6, 'WARRIOR', 3, 4, 6, [taunt], 'woman', 'Dona Bigorna', 'Forjou o próprio escudo, a porta da vila e um genro.'],
    [8, 'ARCHER', 3, 4, 4, [hitAll(1)], 'man', 'Chico Chuvisco', 'Atira para cima e deixa a gravidade escolher. Ela tem boa mira.'],
    [9, 'CLERIC', 3, 4, 5, [draw(1)], 'woman', 'Madre Fofoca', 'Sabe de tudo antes de acontecer. O confessionário tem eco.'],
    [10, 'WARRIOR', 4, 6, 6, [immune], 'man', 'Sir Banho-Tomado', 'Brilha tanto que ninguém consegue olhar para bater nele.'],
    [11, 'ARCHER', 4, 5, 5, [drain], 'man', 'Zé Sanguessuga', 'Barbeiro, cirurgião e arqueiro. Cobra em litros.'],
    [12, 'CLERIC', 4, 5, 6, [heal(4)], 'old', 'Padre Cataplasma', 'Se arde, está curando. Se não arde, ele aperta.'],
    [13, 'WARRIOR', 5, 5, 6, [rally(1)], 'horn', 'Capitã Berrante', 'Grita tanto que até o medo fica em posição de sentido.'],
    [14, 'ARCHER', 5, 7, 5, [last(3)], 'fire', 'Mago Estopim', 'O testamento dele é curto: "cuidado".'],
    [15, 'CLERIC', 5, 5, 9, [taunt], 'man', 'Bispo Barricada', 'Ninguém passa sem antes ouvir o sermão inteiro.'],
    [16, 'WARRIOR', 6, 7, 7, [charge], 'horse', 'Duque Sem-Freio', 'Comprou o cavalo sem perguntar onde ficava o freio.'],
    [17, 'ARCHER', 6, 7, 6, [immune], 'magic', 'Mestre Nem-Vi', 'Estava invisível. Continua devendo a conta da taverna.'],
    [18, 'CLERIC', 6, 6, 7, [draw(2)], 'old', 'Abade Biblioteca', 'Emprestou um livro em 1132. Ainda quer de volta.'],
    [19, 'WARRIOR', 7, 6, 7, [taunt, rally(1)], 'iron', 'Marechala Tranca', 'Nunca recuou. O joelho não dobra mais.'],
    [20, 'ARCHER', 7, 7, 6, [hitAll(2)], 'thunder', 'Madame Trovoada', 'Prevê o tempo com exatidão, porque é ela quem faz.'],
    [21, 'CLERIC', 7, 7, 8, [immune, heal(4)], 'choir', 'Santa Paciência', 'Três mil milagres. Dois mil foram aguentar o coro.'],
    [22, 'WARRIOR', 8, 7, 9, [charge, drain], 'man', 'Barão Cotovelo', 'Abre caminho em batalhas e em filas com a mesma técnica.'],
    [23, 'ARCHER', 8, 8, 7, [draw(2)], 'dragon', 'Dragão Poupança', 'Guarda ouro, cartas e mágoas. Rende juros nos três.'],
    [29, 'CLERIC', 8, 7, 9, [heal(6), draw(1)], 'magic', 'Oráculo Sincero', 'Você perguntou. Esse foi o seu erro.'],
    [24, 'WARRIOR', 9, 9, 10, [taunt, immune], 'iron', 'Titã de Latão', 'Por fora, ouro. Por dentro, dois anões e um pedal.'],
    [25, 'ARCHER', 9, 8, 6, [last(5), drain], 'bird', 'Fênix Teimosa', 'Morreu ontem. E anteontem. Já tem desconto no velório.'],
    [26, 'CLERIC', 9, 8, 10, [taunt, heal(6)], 'choir', 'Anjo de Plantão', 'A auréola já pediu aumento.'],
    [27, 'WARRIOR', 10, 8, 8, [taunt, rally(2)], 'horn', 'Rei Zé Primeiro', 'Coroado por engano. Governou tão bem que ninguém teve coragem de avisar.'],
    [28, 'ARCHER', 10, 9, 6, [charge, hitAll(2)], 'woman', 'Robina Mil-Setas', 'Prima de Dom Robinaldo. A que acerta.'],
    [30, 'CLERIC', 10, 9, 8, [heal(8), draw(2)], 'choir', 'Papisa Aleluia', 'Ressuscitou uma festa morta, e dali em diante foi só carreira.'],
  ]),
  P2: deck('p2', [
    [1, 'WARRIOR', 1, 3, 3, [last(1)], 'bones', 'Zé Caveirinha', 'Perde a cabeça à toa. Depois joga em você.'],
    [2, 'ARCHER', 1, 3, 2, [drain], 'goblin', 'Goblin Cuspe', 'Sopra dardos. O cuspe vem de brinde.'],
    [3, 'CLERIC', 1, 3, 3, [taunt], 'undead', 'Coroinha Zumbi', 'Ainda carrega a vela. A vela tem medo.'],
    [4, 'WARRIOR', 2, 3, 5, [taunt], 'undead', 'Zumbi Preguiça', 'Levantou da cova e já pediu cinco minutinhos.'],
    [5, 'ARCHER', 2, 3, 3, [hitAll(1)], 'bug', 'Dona Aranha', 'Subiu pela parede, veio a chuva forte e ela guardou rancor.'],
    [7, 'CLERIC', 2, 3, 4, [draw(1)], 'bird', 'Corvo Escrivão', 'Anota as suas últimas palavras antes de você dizer.'],
    [6, 'WARRIOR', 3, 5, 4, [charge], 'orc', 'Orc Pavio-Curto', 'Contaram até três para ele se acalmar. Ele só sabe até dois.'],
    [8, 'ARCHER', 3, 4, 5, [drain], 'woman', 'Vampira Beijoca', 'O beijo é de graça. O sangue, não.'],
    [9, 'CLERIC', 3, 4, 5, [heal(4)], 'undead', 'Necro Nando', 'Acorda os mortos no grito e reclama do barulho.'],
    [10, 'WARRIOR', 4, 5, 7, [taunt], 'iron', 'Cavaleiro Breu', 'Perdeu a cabeça e ainda assim não acha o capacete.'],
    [11, 'ARCHER', 4, 6, 4, [last(3)], 'slime', 'Bruxa Caldeirão', 'A receita pede "um pouquinho de você".'],
    [12, 'CLERIC', 4, 5, 6, [draw(1)], 'man', 'Doutor Peste', 'O diagnóstico é sempre o mesmo. O preço, também.'],
    [13, 'WARRIOR', 5, 6, 5, [rally(1)], 'orc', 'Chefe Quebra-Osso', 'Motiva a equipe com prêmios: quem fica, vive.'],
    [14, 'ARCHER', 5, 7, 4, [charge], 'beast', 'Devorador Guloso', 'Começou pela entrada. A entrada era uma porta.'],
    [15, 'CLERIC', 5, 6, 8, [taunt], 'slime', 'Bruxo Cogumelo', 'É tóxico, mas diz que é só sinceridade.'],
    [16, 'WARRIOR', 6, 7, 7, [last(4)], 'troll', 'Seu Remendo', 'Feito de sete pessoas. Nenhuma concorda com o jantar.'],
    [17, 'ARCHER', 6, 8, 5, [hitAll(1)], 'goblin', 'Diabo Estagiário', 'Ainda não pode torturar sem supervisão.'],
    [18, 'CLERIC', 6, 7, 7, [heal(6)], 'bones', 'Lich Resfriado', 'Morreu há seis séculos e ainda acha que é gripe.'],
    [19, 'WARRIOR', 7, 6, 8, [taunt, charge], 'bones', 'General Lápide', 'Leva o próprio túmulo nas costas, para não perder a viagem.'],
    [20, 'ARCHER', 7, 6, 7, [draw(2)], 'slime', 'Dona Olhuda', 'Um olho só, mas sabe de tudo que você tem na mão.'],
    [21, 'CLERIC', 7, 7, 10, [immune], 'rock', 'Gárgula Carola', 'De dia, enfeite de igreja. De noite, dízimo.'],
    [22, 'WARRIOR', 8, 8, 8, [drain, taunt], 'man', 'Conde Penteado', 'Não aparece no espelho. O cabelo é fé.'],
    [23, 'ARCHER', 8, 7, 6, [hitAll(3)], 'dragon', 'Dragão Azia', 'Não é fogo: é refluxo.'],
    [29, 'CLERIC', 8, 7, 8, [draw(1), rally(1)], 'magic', 'Madame Urucubaca', 'Vê o seu futuro e sente muito.'],
    [24, 'WARRIOR', 9, 8, 9, [taunt, last(5)], 'rock', 'Titã Desmorona', 'Já avisou o prefeito: quando cair, vai ser em cima.'],
    [25, 'ARCHER', 9, 9, 7, [drain, immune], 'beast', 'Hidra Indecisa', 'Três cabeças, três opiniões, uma só fome.'],
    [26, 'CLERIC', 9, 8, 8, [rally(2)], 'bird', 'Anjo Demitido', 'Saiu do céu por justa causa e levou a harpa.'],
    [27, 'WARRIOR', 10, 9, 8, [charge, rally(1)], 'bones', 'Rei Rabugento', 'Reina há mil anos. Reclama há mil e dois.'],
    [28, 'ARCHER', 10, 8, 6, [hitAll(3), last(4)], 'undead', 'Morte Pontual', 'Nunca se atrasa. Às vezes chega antes, para pegar lugar.'],
    [30, 'CLERIC', 10, 10, 9, [taunt, heal(8)], 'fire', 'Vovó das Trevas', 'Já comeu? Então come mais. Ela insiste, e as trevas também.'],
  ]),
}
