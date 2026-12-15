/*
 * The cards. Each side has, for every mana cost from 1 to 10, one warrior, one archer and one
 * cleric (numbers 1 to 30), plus ten more added in December 2026 (31 to 40), one for each cost.
 * The same table is in the backend's CardCatalogService, which decides the online matches.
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
    [1, 'WARRIOR', 1, 2, 4, [taunt], 'old', 'Velho Broquel', 'Escudeiro há quarenta anos. Sobreviveu aos três cavaleiros que serviu.'],
    [2, 'ARCHER', 1, 2, 2, [hitAll(1)], 'kid', 'Fundeiro da Vila', 'Começou pelas janelas da vila. Hoje acerta elmos.'],
    [3, 'CLERIC', 1, 3, 3, [heal(2)], 'man', 'Irmão Esmoler', 'Divide o pão com os feridos. Quase sempre em partes iguais.'],
    [4, 'WARRIOR', 2, 4, 3, [charge], 'kid', 'Escudeiro Afoito', 'Chega antes da ordem. Às vezes, antes do inimigo também.'],
    [5, 'ARCHER', 2, 3, 4, [drain], 'woman', 'Besteira da Torre', 'Ninguém questiona a mira dela. Não duas vezes.'],
    [7, 'CLERIC', 2, 3, 5, [taunt], 'woman', 'Irmã Muralha', 'Reza com as duas mãos e bloqueia com o resto.'],
    [6, 'WARRIOR', 3, 4, 6, [taunt], 'woman', 'Ferreira da Muralha', 'Forjou o próprio escudo, o portão da vila e a paciência do genro.'],
    [8, 'ARCHER', 3, 4, 4, [hitAll(1)], 'man', 'Sargento Saraivada', 'Atira para o céu e deixa a gravidade escolher. Ela nunca erra.'],
    [9, 'CLERIC', 3, 4, 5, [draw(1)], 'woman', 'Madre Confessora', 'Conhece os pecados da vila inteira. Os seus também.'],
    [10, 'WARRIOR', 4, 6, 6, [immune], 'man', 'Cavaleiro Polido', 'A armadura brilha tanto que os inimigos erram o golpe. Ele jura que é virtude.'],
    [11, 'ARCHER', 4, 5, 5, [drain], 'man', 'Barbeiro Sangrador', 'Barbeiro, cirurgião e arqueiro. Cobra em sangue, à vista.'],
    [12, 'CLERIC', 4, 5, 6, [heal(4)], 'old', 'Padre Unguento', 'Se arde, está curando. Se não arde, ele insiste.'],
    [13, 'WARRIOR', 5, 5, 6, [rally(1)], 'horn', 'Capitã do Clarim', 'Quando ela grita, até o medo entra em forma.'],
    [14, 'ARCHER', 5, 7, 5, [last(3)], 'fire', 'Mestre da Pólvora', 'O testamento dele tem uma palavra só: afastem-se.'],
    [15, 'CLERIC', 5, 5, 9, [taunt], 'man', 'Bispo Baluarte', 'Ninguém passa sem antes ouvir o sermão inteiro.'],
    [16, 'WARRIOR', 6, 7, 7, [charge], 'horse', 'Duque Desenfreado', 'Comprou o melhor cavalo do reino. O freio ficou para depois.'],
    [17, 'ARCHER', 6, 7, 6, [immune], 'magic', 'Vigia Invisível', 'Ninguém o viu chegar. O taverneiro também nunca o viu pagar.'],
    [18, 'CLERIC', 6, 6, 7, [draw(2)], 'old', 'Abade Arquivista', 'Emprestou um livro em 1132. Ainda anota os juros.'],
    [19, 'WARRIOR', 7, 6, 7, [taunt, rally(1)], 'iron', 'Marechala de Ferro', 'Nunca recuou um passo. O joelho também não dobra mais.'],
    [20, 'ARCHER', 7, 7, 6, [hitAll(2)], 'thunder', 'Senhora das Tormentas', 'Nunca erra a previsão do tempo, porque é ela quem o faz.'],
    [21, 'CLERIC', 7, 7, 8, [immune, heal(4)], 'choir', 'Santa Paciência', 'Três mil milagres. Dois mil foram aguentar o coro.'],
    [22, 'WARRIOR', 8, 7, 9, [charge, drain], 'man', 'Barão de Sangue', 'Abre caminho em batalhas e em filas com a mesma técnica.'],
    [23, 'ARCHER', 8, 8, 7, [draw(2)], 'dragon', 'Dragão Usurário', 'Guarda ouro, cartas e rancores. Todos rendem juros.'],
    [29, 'CLERIC', 8, 7, 9, [heal(6), draw(1)], 'magic', 'Oráculo Implacável', 'Você perguntou. Esse foi o seu erro.'],
    [24, 'WARRIOR', 9, 9, 10, [taunt, immune], 'iron', 'Colosso de Bronze', 'Por fora, bronze e glória. Por dentro, dois anões e muita alavanca.'],
    [25, 'ARCHER', 9, 8, 6, [last(5), drain], 'bird', 'Fênix Rancorosa', 'Morreu ontem, e anteontem. Lembra-se de quem a matou em cada vez.'],
    [26, 'CLERIC', 9, 8, 10, [taunt, heal(6)], 'choir', 'Anjo da Vigília', 'Nunca dorme. A auréola já pediu folga.'],
    [27, 'WARRIOR', 10, 8, 8, [taunt, rally(2)], 'horn', 'Rei por Acaso', 'Coroado por engano. Governou tão bem que ninguém ousou corrigir.'],
    [28, 'ARCHER', 10, 9, 6, [charge, hitAll(2)], 'woman', 'Robina das Mil Setas', 'Prima de Dom Robinaldo. A que acerta.'],
    [30, 'CLERIC', 10, 9, 8, [heal(8), draw(2)], 'choir', 'Alta Sacerdotisa', 'Ressuscitou um exército inteiro. Cobrou a missa de cada um.'],
    // Added in December 2026
    [31, 'ARCHER', 1, 2, 3, [immune], 'woman', 'Batedora da Névoa', 'Ninguém a vê chegar. Só a seta.'],
    [32, 'WARRIOR', 2, 4, 4, [drain], 'man', 'Lâmina de Aluguel', 'Luta por quem paga mais. Hoje, por acaso, é você.'],
    [33, 'CLERIC', 3, 3, 4, [rally(1)], 'choir', 'Corista da Capela', 'Canta tão alto que a tropa marcha só para se afastar.'],
    [34, 'ARCHER', 4, 5, 5, [draw(1)], 'man', 'Batedor Real', 'Volta de cada missão com um mapa e um boato.'],
    [35, 'WARRIOR', 5, 6, 6, [taunt, last(2)], 'iron', 'Sentinela do Portão', 'Jurou que ninguém passaria. Mesmo morto, cobra o pedágio.'],
    [36, 'CLERIC', 6, 6, 8, [taunt, heal(4)], 'woman', 'Abadessa de Aço', 'Cura com uma mão. Com a outra, segura a maça.'],
    [37, 'WARRIOR', 7, 7, 6, [charge, immune], 'horse', 'Cavaleiro da Alvorada', 'Chega com o sol nas costas. Ninguém consegue mirar nele.'],
    [38, 'ARCHER', 8, 8, 6, [drain, last(3)], 'woman', 'Caçadora Carmesim', 'Caça monstros há trinta anos. Os monstros contam outra versão.'],
    [39, 'CLERIC', 9, 8, 10, [hitAll(1), heal(5)], 'choir', 'Inquisidor Solar', 'Absolve todos os pecados. Às vezes, junto com o pecador.'],
    [40, 'WARRIOR', 10, 9, 7, [taunt, drain, rally(1)], 'horn', 'Grão-Mestre da Ordem', 'Tem mais cicatrizes que medalhas, e mais medalhas que dentes.'],
  ]),
  P2: deck('p2', [
    [1, 'WARRIOR', 1, 3, 3, [last(1)], 'bones', 'Esqueleto Errante', 'Perde a cabeça com facilidade. Depois a arremessa em você.'],
    [2, 'ARCHER', 1, 3, 2, [drain], 'goblin', 'Goblin da Zarabatana', 'Sopra dardos envenenados. Nunca lavou a zarabatana.'],
    [3, 'CLERIC', 1, 3, 3, [taunt], 'undead', 'Acólito Morto-Vivo', 'Ainda carrega a vela da própria missa de sétimo dia.'],
    [4, 'WARRIOR', 2, 3, 5, [taunt], 'undead', 'Zumbi Arrastado', 'Levantou da cova e pediu mais cinco minutos. Ninguém discutiu.'],
    [5, 'ARCHER', 2, 3, 3, [hitAll(1)], 'bug', 'Aranha Tecelã', 'Tece teias nas vigas do castelo. O castelo agora é dela.'],
    [7, 'CLERIC', 2, 3, 4, [draw(1)], 'bird', 'Corvo Escrivão', 'Anota as suas últimas palavras antes de você dizê-las.'],
    [6, 'WARRIOR', 3, 5, 4, [charge], 'orc', 'Orc Berserker', 'Contaram até três para ele se acalmar. Ele só sabe contar até dois.'],
    [8, 'ARCHER', 3, 4, 5, [drain], 'woman', 'Vampira da Corte', 'O beijo é cortesia da casa. O sangue entra na conta.'],
    [9, 'CLERIC', 3, 4, 5, [heal(4)], 'undead', 'Necromante Insone', 'Acorda os mortos no grito e depois reclama do barulho.'],
    [10, 'WARRIOR', 4, 5, 7, [taunt], 'iron', 'Cavaleiro do Breu', 'Perdeu a cabeça e ainda procura o elmo.'],
    [11, 'ARCHER', 4, 6, 4, [last(3)], 'slime', 'Bruxa do Caldeirão', 'A receita pede uma pitada de você.'],
    [12, 'CLERIC', 4, 5, 6, [draw(1)], 'man', 'Médico da Peste', 'O diagnóstico é sempre o mesmo. A conta também.'],
    [13, 'WARRIOR', 5, 6, 5, [rally(1)], 'orc', 'Chefe Quebra-Ossos', 'Motiva a tropa com um prêmio simples: quem fica, vive.'],
    [14, 'ARCHER', 5, 7, 4, [charge], 'beast', 'Devorador Faminto', 'Começou pela entrada. A entrada era o portão.'],
    [15, 'CLERIC', 5, 6, 8, [taunt], 'slime', 'Druida do Fungo', 'É tóxico, mas chama isso de sinceridade.'],
    [16, 'WARRIOR', 6, 7, 7, [last(4)], 'troll', 'Abominação Costurada', 'Feita de sete homens. Nenhum concorda sobre o jantar.'],
    [17, 'ARCHER', 6, 8, 5, [hitAll(1)], 'goblin', 'Diabrete Aprendiz', 'Ainda não pode torturar sem supervisão. Compensa no entusiasmo.'],
    [18, 'CLERIC', 6, 7, 7, [heal(6)], 'bones', 'Lich Febril', 'Morreu há seis séculos e ainda acha que é só um resfriado.'],
    [19, 'WARRIOR', 7, 6, 8, [taunt, charge], 'bones', 'General da Lápide', 'Carrega a própria lápide nas costas, para economizar a viagem.'],
    [20, 'ARCHER', 7, 6, 7, [draw(2)], 'slime', 'Olho Vigilante', 'Um olho só, e ainda assim sabe tudo o que você tem na mão.'],
    [21, 'CLERIC', 7, 7, 10, [immune], 'rock', 'Gárgula Devota', 'De dia, enfeita a catedral. De noite, recolhe o dízimo.'],
    [22, 'WARRIOR', 8, 8, 8, [drain, taunt], 'man', 'Conde Carmesim', 'Não aparece no espelho. Ainda assim, o cabelo está impecável.'],
    [23, 'ARCHER', 8, 7, 6, [hitAll(3)], 'dragon', 'Dragão da Brasa', 'Diz que é fogo sagrado. O curandeiro diz que é azia.'],
    [29, 'CLERIC', 8, 7, 8, [draw(1), rally(1)], 'magic', 'Vidente Agourenta', 'Vê o seu futuro e sente muito.'],
    [24, 'WARRIOR', 9, 8, 9, [taunt, last(5)], 'rock', 'Titã em Ruínas', 'Já avisou o prefeito: quando cair, vai ser em cima.'],
    [25, 'ARCHER', 9, 9, 7, [drain, immune], 'beast', 'Hidra Indecisa', 'Três cabeças, três opiniões, uma só fome.'],
    [26, 'CLERIC', 9, 8, 8, [rally(2)], 'bird', 'Anjo Caído', 'Expulso do céu por justa causa. Levou a harpa.'],
    [27, 'WARRIOR', 10, 9, 8, [charge, rally(1)], 'bones', 'Rei Esqueleto', 'Reina há mil anos. Reclama há mil e dois.'],
    [28, 'ARCHER', 10, 8, 6, [hitAll(3), last(4)], 'undead', 'Ceifadora Pontual', 'Nunca se atrasa. Às vezes chega antes, para garantir o lugar.'],
    [30, 'CLERIC', 10, 10, 9, [taunt, heal(8)], 'fire', 'Matriarca das Trevas', 'Já comeu? Então come mais. Ela insiste, e as trevas também.'],
    // Added in December 2026
    [31, 'WARRIOR', 1, 3, 2, [charge], 'goblin', 'Saqueador Goblin', 'Rouba primeiro e não pergunta nunca.'],
    [32, 'CLERIC', 2, 3, 5, [last(1)], 'undead', 'Coveiro Devoto', 'Enterra os mortos com carinho. Eles insistem em voltar.'],
    [33, 'ARCHER', 3, 5, 4, [immune], 'bug', 'Mariposa Sombria', 'Atraída pela luz. Principalmente a dos seus olhos.'],
    [34, 'WARRIOR', 4, 5, 6, [hitAll(1)], 'beast', 'Lobisomem Uivante', 'Uiva para a lua. A lua já pediu silêncio.'],
    [35, 'CLERIC', 5, 5, 7, [draw(1), immune], 'magic', 'Sacerdotisa Velada', 'Ninguém viu o rosto dela. Quem viu, não comenta.'],
    [36, 'ARCHER', 6, 6, 5, [rally(1)], 'orc', 'Arauto Orc', 'Toca o tambor de guerra com os ossos do último arauto.'],
    [37, 'WARRIOR', 7, 7, 7, [drain, last(3)], 'undead', 'Cavaleiro da Peste', 'Por onde passa, a grama não cresce. O aluguel também não.'],
    [38, 'CLERIC', 8, 6, 9, [taunt, hitAll(2)], 'fire', 'Sumo-Sacerdote Infernal', 'Prega o fogo eterno. Demonstra ao fim de cada sermão.'],
    [39, 'WARRIOR', 9, 8, 9, [charge, immune], 'dragon', 'Serpe de Guerra', 'Treinada para carregar um cavaleiro. Já comeu três.'],
    [40, 'ARCHER', 10, 9, 8, [draw(3)], 'magic', 'Arquimaga do Vazio', 'Estudou o vazio por tanto tempo que ele passou a estudá-la de volta.'],
  ]),
}
