/*
 * The cards. Each side has, for every mana cost from 1 to 10, one warrior, one archer and one
 * cleric (numbers 1 to 30), ten more added in December 2026 (31 to 40), one for each cost, and
 * fifteen more from 18 December 2026 (41 to 55): eight spells and seven units, two area spells
 * of 19 December 2026 (56 and 57), a spell for each cost from 23 December 2026 (58 to 67) and fifteen of
 * 1 January 2027 (68 to 82), three of each cost between the two sides, each with a power of its own.
 * The same table is in the backend's CardCatalogService, which decides the online matches.
 *
 * ── What a unit is worth ────────────────────────────────────────────────────────────────────────
 * Its "vanilla" budget is 2 x mana + 5 points, and from 7 mana on the late-game premium: 2 more at 7,
 * 3 at 8, 4 at 9 and 6 at 10. A card that waits in the hand for most of the match has to change the
 * board when it arrives, or when it falls (20 December 2026). Attack, or
 * healing for a cleric, and defense cost 1 each. The effects cost:
 *   Taunt ½ + defense / 6 (a wall is worth what it can absorb) · immune 1 (2 from 6 mana on) ·
 *   Charge, half the attack · Lifesteal, a third of it · damage to every enemy unit, 2 a point ·
 *   drawing, 2 a card · healing on arrival, half of it · buff to the others, 3 a point and 1 more ·
 *   last words, ¾ of the damage · damage to the enemy unit with most attack, 1 a point · to the enemy
 *   hero, 1 · destroying the enemy unit with most attack 9 · freezing every enemy 4 · armor ½ ·
 *   healing every ally and the hero 1½ a point · a 2/2 that comes along 4, or in its last words 1½ ·
 *   a fallen unit back on the field 5 · last words to every enemy unit 1½ a point · coming back once
 *   with n of life, half of n and of its attack (or healing) · drain 1½ a point · a shield on the
 *   others 4 · freezing the enemy unit with most attack 2 · one attack less to every enemy unit 2½.
 *   An archer hits from behind the line: 1 point, 2 from 6 mana on.
 *   From 1 January 2027, what goes on while the unit stands: +1/+1 each turn 2½ · every turn, healing everyone 2 a point, damage
 *   to the weakest enemy 1½, a card 4 · for each spell cast, +1/+1 1½, damage to the weakest enemy 1½, to all 2½ ·
 *   +1/+1 for each ally that falls 2 · damage to the enemy hero for each cure 1½ · thorns 1 a point · poison 3 · the
 *   blow that reaches the neighbours, a third of the attack · the one whose rest goes on to the hero, a fifth. On arrival: +1/+1
 *   for each other ally 4 · for each fallen one (up to 5) 5 · attack stolen 2 a point · silencing 2 · sending back 5. Last words
 *   that heal everyone 1 a point · +1/+1 to every ally 2.
 * Every unit is within half a point of its budget.
 *
 * ── What a spell is worth ───────────────────────────────────────────────────────────────────────
 * A spell has no body, which is what the 5 of a unit pays for, and it is used once, so it is
 * judged against the hero powers, which come back every turn: 2 x mana + 3 points.
 *   damage to any enemy 1.5 a point, to a unit only 1.25 · to every enemy unit 2.5 · to the enemy
 *   hero 1 · drain (damage and the same in life) 1.5 · healing ¾ · armor 1 · a card 2.5 ·
 *   Lifesteal to a unit 2.5 · +1/+1 to a unit 2 · +1/+1 to every ally 3 and 1 more · Taunt and +0/+1 to a melee unit 1 and 1
 *   a point · freezing a unit 2, every enemy unit 5.5 · destroying a unit 14.5 · sending one back 7 ·
 *   each 2/2 summoned 4.5 · each point of life the caster pays −¼ (life is a resource: Life Tap).
 *   From 23 December 2026: healing every ally and the hero 1½ a point · every unit acting again 5 ·
 *   a shield on every unit 6 · silencing 3 · a copy of an ally 10 · doubling one 10 · each fallen unit
 *   back 5 · destroying every unit 14 · taking an enemy unit 20 · one attack less to every enemy 2½.
 *   From 1 January 2027: a hand filled up to 4, 6 · a unit made 1/1 and mute 11 · damage to a unit and half to its
 *   neighbours 1¾ a point · muting every enemy 6 · every ally reborn once 6 · destroying the mighty of both sides 14 · the
 *   attack of a sacrificed ally to every enemy 7 · a point to every enemy for each fallen ally (up to 8) 15.
 * Damage to part of the field, a point: the enemy back line 1.75 (it reaches the clerics and archers
 * that melee cannot), the enemy front line 1.5 (the one anybody can reach), every unit of both sides
 * 2 (less than the 2.5 of the enemy's alone, because it costs the caster's own units, but not much
 * less: the caster chooses the moment, and casts it with the own field empty).
 *   Chuva de Flechas 4 × 1.75 + 2 = 9 of 9 · Sol do Juízo 5 × 2.5 + 2 = 14.5 of 15 ·
 *   Névoa Ácida 3 × 2 + 2.5 = 8.5 of 9 · Mãos da Cripta 6 × 1.5 + 2 = 11 of 11.
 * Area damage reaches immune units, which are only safe from being aimed at, and whoever dies of it
 * says no last words.
 *
 * ── Tempo, value and quadrants (review of 23 December 2026) ─────────────────────────────────────
 * The budget is only the start. Tempo is what a card does to the board on the turn it is played;
 * value is how many of the opponent's cards one card answers (draws, last words, soldiers, coming
 * back). "Quadrant theory" asks what a card does while the board is being built, at a standstill,
 * ahead and behind: a good card does something in most of them. Armor on an expensive body only
 * helped whoever was behind, so those three cards now touch the board, draw or protect it.
 *
 * ── Coherence ───────────────────────────────────────────────────────────────────────────────────
 * Each class does what its place on the field allows: warriors hold the line (Taunt, Charge),
 * archers fight from behind it (area damage, last words, the shot nobody sees coming), clerics
 * heal, inspire and teach (no Taunt, no Charge, no Lifesteal: they never attack).
 */
const pictures = import.meta.glob('../images/cards/*.webp', { eager: true, query: '?url', import: 'default' })
const picture = (id) => pictures[`../images/cards/${id}.webp`]

// backgroundImage: what is shown if the picture of a card cannot be loaded
export const UNIT_TYPES = {
  WARRIOR: { name: 'Guerreiro', lane: 'melee', color: 'bg-red-500', backgroundImage: picture('p1_010') },
  ARCHER: { name: 'Arqueiro', lane: 'ranged', color: 'bg-green-500', backgroundImage: picture('p1_008') },
  CLERIC: { name: 'Clérigo', lane: 'ranged', color: 'bg-yellow-500', backgroundImage: picture('p1_003') },
  // Spells never reach the field: no lane
  SPELL: { name: 'Magia', lane: null, color: 'bg-purple-500', backgroundImage: picture('p1_045') },
}

export const isSpell = (card) => card?.type?.name === 'Magia' || card?.kind === 'spell'

/* ── Effects ───────────────────────────────────────────────── */
const onPlay = { type: 'BATTLECRY', trigger: 'ON_PLAY' }
// Those that come in several sizes: the key of each one ends with its value
const SIZED = {
  BATTLECRY_DAMAGE_ALL: (value) => ({ ...onPlay, effect: 'DAMAGE_ALL_ENEMIES', value, icon: 'burst', description: `Causa ${value} de dano a todas as unidades inimigas` }),
  BATTLECRY_HEAL_TARGET: (value) => ({ ...onPlay, effect: 'HEAL_TARGET', value, icon: 'cross', requiresTarget: true, description: `Cura ${value} de vida a um aliado` }),
  BATTLECRY_DRAW: (value) => ({ ...onPlay, effect: 'DRAW_CARD', value, icon: 'cards', description: value === 1 ? 'Compra 1 carta' : `Compra ${value} cartas` }),
  BATTLECRY_BUFF_ALLIES: (value) => ({ ...onPlay, effect: 'BUFF_ALL_ALLIES', value, icon: 'chevrons', description: `+${value}/+${value} aos outros aliados` }),
  BATTLECRY_STRIKE: (value) => ({ ...onPlay, effect: 'STRIKE_STRONGEST', value, icon: 'target', description: `Causa ${value} de dano à unidade inimiga com mais ataque` }),
  BATTLECRY_FACE: (value) => ({ ...onPlay, effect: 'DAMAGE_ENEMY_HERO', value, icon: 'flame', description: `Causa ${value} de dano ao herói inimigo` }),
  BATTLECRY_ARMOR: (value) => ({ ...onPlay, effect: 'GAIN_ARMOR', value, icon: 'shield', description: `Ganha ${value} de armadura` }),
  BATTLECRY_SUMMON: (value) => ({ ...onPlay, effect: 'SUMMON_ALLIES', value, icon: 'helm', description: value === 1 ? 'Chega com 1 soldado 2/2' : `Chega com ${value} soldados 2/2` }),
  BATTLECRY_HEAL_ALL: (value) => ({ ...onPlay, effect: 'HEAL_ALL_ALLIES', value, icon: 'cross', description: `Cura ${value} de vida do seu herói e de todos os outros aliados` }),
  BATTLECRY_RAISE: (value) => ({ ...onPlay, effect: 'RAISE_FALLEN', value, icon: 'tomb', description: value === 1 ? 'Traz de volta ao campo a sua unidade caída de maior custo' : `Traz de volta ao campo as suas ${value} unidades caídas de maior custo` }),
  BATTLECRY_DRAIN: (value) => ({ ...onPlay, effect: 'DRAIN_ENEMY_HERO', value, icon: 'drop', description: `Causa ${value} de dano ao herói inimigo e cura ${value} do seu` }),
  BATTLECRY_WEAKEN_ALL: (value) => ({ ...onPlay, effect: 'WEAKEN_ENEMIES', value, icon: 'skull', description: `As unidades inimigas perdem ${value} de ataque` }),
  DEATHRATTLE_DAMAGE_ALL: (value) => ({ type: 'DEATHRATTLE', trigger: 'ON_DEATH', effect: 'DEATH_DAMAGE_ALL', value, icon: 'skull', description: `Ao morrer, causa ${value} de dano a todas as unidades inimigas` }),
  DEATHRATTLE_SUMMON: (value) => ({ type: 'DEATHRATTLE', trigger: 'ON_DEATH', effect: 'DEATH_SUMMON', value, icon: 'helm', description: value === 1 ? 'Ao morrer, deixa 1 soldado 2/2 no lugar' : `Ao morrer, deixa ${value} soldados 2/2 no lugar` }),
  DEATHRATTLE_REBORN: (value) => ({ type: 'DEATHRATTLE', trigger: 'ON_DEATH', effect: 'DEATH_REBORN', value, icon: 'flame', description: `Ao morrer, renasce uma vez com ${value} de vida` }),
  DEATHRATTLE_HEAL: (value) => ({ type: 'DEATHRATTLE', trigger: 'ON_DEATH', effect: 'DEATH_HEAL', value, icon: 'cross', description: `Ao morrer, cura ${value} de vida do seu herói e de todas as suas unidades` }),
  DEATHRATTLE_BUFF: (value) => ({ type: 'DEATHRATTLE', trigger: 'ON_DEATH', effect: 'DEATH_BUFF', value, icon: 'chevrons', description: `Ao morrer, suas unidades ganham +${value}/+${value}` }),
  // 1 January 2027: what a unit brings by who is on the field, or is no longer
  BATTLECRY_LEGION: (value) => ({ ...onPlay, effect: 'LEGION', value, icon: 'flag', description: `Ganha +${value}/+${value} por cada outra unidade sua em campo` }),
  BATTLECRY_AVENGER: (value) => ({ ...onPlay, effect: 'AVENGER', value, icon: 'tomb', description: `Ganha +${value}/+${value} por cada unidade sua que já caiu (até 5)` }),
  BATTLECRY_SIPHON: (value) => ({ ...onPlay, effect: 'SIPHON_STRONGEST', value, icon: 'hand', description: `Rouba ${value} de ataque da unidade inimiga com mais ataque` }),
  // What goes on for as long as the unit stands: at each turn of its owner (TURN), at each spell of theirs (VERSE), or always
  TURN_GROW: (value) => ({ type: 'TURN', trigger: 'ON_TURN', effect: 'TURN_GROW', value, icon: 'chevrons', description: `No começo do seu turno, ganha +${value}/+${value}` }),
  TURN_HEAL_ALL: (value) => ({ type: 'TURN', trigger: 'ON_TURN', effect: 'TURN_HEAL_ALL', value, icon: 'candle', description: `No começo do seu turno, cura ${value} de vida do seu herói e de todas as suas unidades` }),
  TURN_STRIKE: (value) => ({ type: 'TURN', trigger: 'ON_TURN', effect: 'TURN_STRIKE', value, icon: 'target', description: `No começo do seu turno, causa ${value} de dano à unidade inimiga com menos vida` }),
  TURN_DRAW: (value) => ({ type: 'TURN', trigger: 'ON_TURN', effect: 'TURN_DRAW', value, icon: 'cards', description: value === 1 ? 'No começo do seu turno, compra 1 carta' : `No começo do seu turno, compra ${value} cartas` }),
  VERSE_GROW: (value) => ({ type: 'VERSE', trigger: 'ON_SPELL', effect: 'VERSE_GROW', value, icon: 'lute', description: `Sempre que você lança uma magia, ganha +${value}/+${value}` }),
  VERSE_STRIKE: (value) => ({ type: 'VERSE', trigger: 'ON_SPELL', effect: 'VERSE_STRIKE', value, icon: 'lute', description: `Sempre que você lança uma magia, causa ${value} de dano à unidade inimiga com menos vida` }),
  VERSE_DAMAGE_ALL: (value) => ({ type: 'VERSE', trigger: 'ON_SPELL', effect: 'VERSE_DAMAGE_ALL', value, icon: 'lute', description: `Sempre que você lança uma magia, causa ${value} de dano a todas as unidades inimigas` }),
  AVENGE: (value) => ({ type: 'PASSIVE', effect: 'AVENGE', value, icon: 'tomb', description: `Sempre que outra unidade sua morre, ganha +${value}/+${value}` }),
  HEAL_SPARK: (value) => ({ type: 'PASSIVE', effect: 'HEAL_SPARK', value, icon: 'coins', description: `Sempre que o seu herói é curado, causa ${value} de dano ao herói inimigo` }),
  THORNS: (value) => ({ type: 'PASSIVE', effect: 'THORNS', value, icon: 'thorns', description: `Espinhos: quem a ataca sofre ${value} de dano` }),
  DEATHRATTLE_DAMAGE: (value) => ({ type: 'DEATHRATTLE', trigger: 'ON_DEATH', effect: 'DAMAGE_TARGET_ENEMY', value, icon: 'skull', description: `Ao morrer, causa ${value} de dano ao inimigo com menos vida` }),
}

/*
 * What a spell does. target: who it is aimed at, when it is aimed at someone —
 *   enemy (a unit or the hero) · enemyUnit · ally (a unit or the hero) · allyUnit ·
 *   allyFighter (a unit that attacks, not a cleric) · allyMelee.
 * A spell with more than one aimed effect aims all of them at the same one (see spellTarget).
 */
const spell = (effect, icon, target, description) => (value) => ({ type: 'SPELL', effect, value, icon, target, description: description(value) })
const SPELLS = {
  SPELL_DAMAGE: spell('SPELL_DAMAGE', 'flame', 'enemy', v => `Causa ${v} de dano a um inimigo`),
  SPELL_STRIKE: spell('SPELL_STRIKE', 'target', 'enemyUnit', v => `Causa ${v} de dano a uma unidade inimiga`),
  SPELL_DAMAGE_ALL: spell('SPELL_DAMAGE_ALL', 'burst', null, v => `Causa ${v} de dano a todas as unidades inimigas`),
  SPELL_DAMAGE_RANGED: spell('SPELL_DAMAGE_RANGED', 'rain', null, v => `Causa ${v} de dano a todas as unidades inimigas de longa distância`),
  SPELL_DAMAGE_MELEE: spell('SPELL_DAMAGE_MELEE', 'hand', null, v => `Causa ${v} de dano a todas as unidades inimigas corpo a corpo`),
  SPELL_DAMAGE_EVERYONE: spell('SPELL_DAMAGE_EVERYONE', 'skull', null, v => `Causa ${v} de dano a todas as unidades em campo, as suas também`),
  SPELL_FACE: spell('SPELL_FACE', 'flame', null, v => `Causa ${v} de dano ao herói inimigo`),
  SPELL_DRAIN: spell('SPELL_DRAIN', 'drop', null, v => `Causa ${v} de dano ao herói inimigo e cura ${v} do seu`),
  SPELL_HEAL: spell('SPELL_HEAL', 'cross', 'ally', v => `Cura ${v} de vida a um aliado`),
  SPELL_ARMOR: spell('SPELL_ARMOR', 'shield', null, v => `Ganha ${v} de armadura`),
  SPELL_DRAW: spell('SPELL_DRAW', 'cards', null, v => v === 1 ? 'Compra 1 carta' : `Compra ${v} cartas`),
  SPELL_SELF: spell('SPELL_SELF', 'heart', null, v => `Seu herói perde ${v} de vida`),
  SPELL_BUFF: spell('SPELL_BUFF', 'chevrons', 'allyUnit', v => `Uma unidade aliada ganha +${v}/+${v}`),
  SPELL_RALLY: spell('SPELL_RALLY', 'chevrons', null, v => `Suas unidades ganham +${v}/+${v}`),
  SPELL_GUARD: spell('SPELL_GUARD', 'shield', 'allyMelee', v => `Uma unidade aliada corpo a corpo ganha Taunt e +0/+${v}`),
  SPELL_FREEZE: spell('SPELL_FREEZE', 'snow', 'enemyUnit', v => `Causa ${v} de dano a uma unidade inimiga e a congela`),
  SPELL_SUMMON: spell('SPELL_SUMMON', 'helm', null, v => v === 1 ? 'Invoca 1 soldado 2/2' : `Invoca ${v} soldados 2/2`),
  SPELL_HEAL_ALL: spell('SPELL_HEAL_ALL', 'cross', null, v => `Cura ${v} de vida do seu herói e de todas as suas unidades`),
  SPELL_RAISE: spell('SPELL_RAISE', 'tomb', null, v => v === 1 ? 'Traz de volta ao campo a sua unidade caída de maior custo' : `Traz de volta ao campo as suas ${v} unidades caídas de maior custo`),
  SPELL_WEAKEN_ALL: spell('SPELL_WEAKEN_ALL', 'skull', null, v => `As unidades inimigas perdem ${v} de ataque`),
  // 1 January 2027
  SPELL_REFILL: spell('SPELL_REFILL', 'cards', null, v => `Compra até ter ${v} cartas na mão`),
  SPELL_CHAIN: spell('SPELL_CHAIN', 'chain', 'enemyUnit', v => `Causa ${v} de dano a uma unidade inimiga e metade às vizinhas dela`),
  SPELL_REBORN: spell('SPELL_REBORN', 'flame', null, v => `Suas unidades passam a renascer uma vez, com ${v} de vida`),
  SPELL_JUDGE: spell('SPELL_JUDGE', 'scales', null, v => `Destrói todas as unidades com ${v} ou mais de ataque, as suas também`),
  SPELL_RECKON: spell('SPELL_RECKON', 'tomb', null, v => `Causa 1 de dano a todas as unidades inimigas por cada unidade sua que já caiu (até ${v})`),
}
// The ones without a size
const SPELL_FLAGS = {
  SPELL_FREEZE_ALL: { type: 'SPELL', effect: 'SPELL_FREEZE_ALL', icon: 'snow', target: null, description: 'Congela todas as unidades inimigas' },
  SPELL_DESTROY: { type: 'SPELL', effect: 'SPELL_DESTROY', icon: 'skull', target: 'enemyUnit', description: 'Destrói uma unidade inimiga' },
  SPELL_BOUNCE: { type: 'SPELL', effect: 'SPELL_BOUNCE', icon: 'back', target: 'enemyUnit', description: 'Devolve uma unidade inimiga para a mão do dono' },
  SPELL_LIFESTEAL: { type: 'SPELL', effect: 'SPELL_LIFESTEAL', icon: 'drop', target: 'allyFighter', description: 'Uma unidade aliada que ataca ganha Lifesteal' },
  SPELL_READY: { type: 'SPELL', effect: 'SPELL_READY', icon: 'lance', target: null, description: 'Suas unidades podem atacar (de novo) neste turno' },
  SPELL_SHIELD: { type: 'SPELL', effect: 'SPELL_SHIELD', icon: 'ward', target: null, description: 'Suas unidades não sofrem dano até o seu próximo turno' },
  SPELL_SILENCE: { type: 'SPELL', effect: 'SPELL_SILENCE', icon: 'back', target: 'enemyUnit', description: 'Uma unidade inimiga perde todos os efeitos' },
  SPELL_COPY: { type: 'SPELL', effect: 'SPELL_COPY', icon: 'cards', target: 'allyUnit', description: 'Invoca uma cópia de uma unidade aliada' },
  SPELL_DOUBLE: { type: 'SPELL', effect: 'SPELL_DOUBLE', icon: 'chevrons', target: 'allyUnit', description: 'Uma unidade aliada dobra o ataque ou a cura, e a vida' },
  SPELL_DESTROY_ALL: { type: 'SPELL', effect: 'SPELL_DESTROY_ALL', icon: 'skull', target: null, description: 'Destrói todas as unidades em campo, as suas também' },
  SPELL_HUMBLE: { type: 'SPELL', effect: 'SPELL_HUMBLE', icon: 'hand', target: 'enemyUnit', description: 'Uma unidade inimiga perde todos os efeitos e fica com 1 de ataque e 1 de vida' },
  SPELL_SILENCE_ALL: { type: 'SPELL', effect: 'SPELL_SILENCE_ALL', icon: 'back', target: null, description: 'Todas as unidades inimigas perdem todos os efeitos' },
  SPELL_SACRIFICE: { type: 'SPELL', effect: 'SPELL_SACRIFICE', icon: 'drop', target: 'allyUnit', description: 'Sacrifica uma unidade aliada e causa o ataque (ou a cura) dela como dano a todas as unidades inimigas' },
  SPELL_VALOR: { type: 'SPELL', effect: 'SPELL_VALOR', icon: 'heart', target: 'allyFighter', description: 'O ataque de uma unidade aliada que ataca passa a ser igual à vida dela (nunca diminui)' },
  SPELL_STEAL: { type: 'SPELL', effect: 'SPELL_STEAL', icon: 'hand', target: 'enemyUnit', description: 'Uma unidade inimiga passa para o seu lado' },
}

// Without a number in the key: what they were worth in the online matches of before the numbers
const PLAIN = { BATTLECRY_DAMAGE_ALL: 1, BATTLECRY_HEAL_TARGET: 3, BATTLECRY_DRAW: 1, BATTLECRY_BUFF_ALLIES: 1, DEATHRATTLE_DAMAGE: 2 }

export const CARD_EFFECTS = {
  SHIELD_FIRST_TURN: { type: 'PASSIVE', effect: 'IMMUNE_FIRST_TURN', description: 'Imune na 1ª rodada: não pode ser alvo, não provoca nem bloqueia. Dano em área a acerta', icon: 'ward' },
  TAUNT: { type: 'PASSIVE', effect: 'TAUNT', description: 'Deve ser atacado primeiro', icon: 'shield' },
  CHARGE: { type: 'PASSIVE', effect: 'CHARGE', description: 'Pode atacar imediatamente', icon: 'lance' },
  LIFESTEAL: { type: 'PASSIVE', effect: 'LIFESTEAL', description: 'Cura o herói ao atacar', icon: 'drop' },
  BATTLECRY_EXECUTE: { ...onPlay, effect: 'DESTROY_STRONGEST', icon: 'skull', description: 'Destrói a unidade inimiga com mais ataque' },
  BATTLECRY_FREEZE_ALL: { ...onPlay, effect: 'FREEZE_ALL_ENEMIES', icon: 'snow', description: 'Congela todas as unidades inimigas' },
  BATTLECRY_FREEZE_STRONGEST: { ...onPlay, effect: 'FREEZE_STRONGEST', icon: 'snow', description: 'Congela a unidade inimiga com mais ataque' },
  BATTLECRY_SHIELD: { ...onPlay, effect: 'SHIELD_ALLIES', icon: 'ward', description: 'Suas outras unidades não sofrem dano até o seu próximo turno' },
  BATTLECRY_SILENCE: { ...onPlay, effect: 'SILENCE_STRONGEST', icon: 'back', description: 'A unidade inimiga com mais ataque perde todos os efeitos' },
  BATTLECRY_BOUNCE: { ...onPlay, effect: 'BOUNCE_STRONGEST', icon: 'swirl', description: 'Devolve à mão do dono a unidade inimiga com mais ataque' },
  CLEAVE: { type: 'PASSIVE', effect: 'CLEAVE', icon: 'scythe', description: 'Golpe amplo: ao atacar uma unidade, fere também as vizinhas dela' },
  TRAMPLE: { type: 'PASSIVE', effect: 'TRAMPLE', icon: 'target', description: 'Atropelar: o dano que sobra ao derrubar uma unidade atinge o herói inimigo' },
  POISON: { type: 'PASSIVE', effect: 'POISON', icon: 'skull', description: 'Veneno: destrói qualquer unidade que ferir em combate' },
  // Not on any card: what a unit hit by ice carries until its next turn has passed
  FROZEN: { type: 'STATUS', effect: 'FROZEN', description: 'Congelada: não age no próximo turno', icon: 'snow' },
  // Not on any card either: what a shield spell or battlecry leaves on the units
  SHIELDED: { type: 'STATUS', effect: 'SHIELDED', description: 'Protegida: não sofre dano até o próximo turno do dono', icon: 'ward' },
  ...Object.fromEntries(Object.entries(PLAIN).map(([key, value]) => [key, SIZED[key](value)])),
  ...Object.fromEntries(Object.entries(SIZED).flatMap(([key, make]) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => [`${key}_${n}`, make(n)]))),
  ...SPELL_FLAGS,
  ...Object.fromEntries(Object.entries(SPELLS).flatMap(([key, make]) => Array.from({ length: 12 }, (_, i) => [`${key}_${i + 1}`, make(i + 1)]))),
}

const taunt = 'TAUNT', charge = 'CHARGE', drain = 'LIFESTEAL', immune = 'SHIELD_FIRST_TURN'
const hitAll = (n) => `BATTLECRY_DAMAGE_ALL_${n}`
const heal = (n) => `BATTLECRY_HEAL_TARGET_${n}`
const draw = (n) => `BATTLECRY_DRAW_${n}`
const rally = (n) => `BATTLECRY_BUFF_ALLIES_${n}`
const strike = (n) => `BATTLECRY_STRIKE_${n}`
const face = (n) => `BATTLECRY_FACE_${n}`
const armor = (n) => `BATTLECRY_ARMOR_${n}`
const summon = (n) => `BATTLECRY_SUMMON_${n}`
const healAll = (n) => `BATTLECRY_HEAL_ALL_${n}`
const raise = (n) => `BATTLECRY_RAISE_${n}`
const execute = 'BATTLECRY_EXECUTE', freezeAll = 'BATTLECRY_FREEZE_ALL'
const freezeStrongest = 'BATTLECRY_FREEZE_STRONGEST', shieldOthers = 'BATTLECRY_SHIELD'
const drainFoe = (n) => `BATTLECRY_DRAIN_${n}`
const weaken = (n) => `BATTLECRY_WEAKEN_ALL_${n}`
const lastAll = (n) => `DEATHRATTLE_DAMAGE_ALL_${n}`
const lastSummon = (n) => `DEATHRATTLE_SUMMON_${n}`
const reborn = (n) => `DEATHRATTLE_REBORN_${n}`
const last = (n) => `DEATHRATTLE_DAMAGE_${n}`
// Spells
const S = (key, n) => n === undefined ? key : `${key}_${n}`

const rarityOf = (mana) => mana <= 4 ? 'Common' : mana <= 6 ? 'Rare' : mana <= 8 ? 'Epic' : 'Legendary'

/**
 * power: the attack or, for a cleric, how much it heals (nothing for a spell). voice: what it
 * sounds like (see sfx.js). flavor: what is said about the card, in its description.
 */
const deck = (side, rows) => rows.map(([number, unit, mana, power, defense, effects, voice, name, flavor]) => {
  const id = typeof number === 'string' ? `${side}_${number}` : `${side}_${String(number).padStart(3, '0')}`
  return {
    id, name, flavor, voice, mana, defense,
    type: UNIT_TYPES[unit],
    ...(unit === 'SPELL' ? { kind: 'spell', attack: 0 } : unit === 'CLERIC' ? { attack: 0, healValue: power } : { attack: power }),
    image: picture(id) || picture(`p1_${String(number).padStart(3, '0')}`),
    effects: effects.map(key => CARD_EFFECTS[key]),
    rarity: rarityOf(mana),
  }
})

// The numbers of the cards are in the decks people have saved: they never change
const SIDES = {
  LIGHT: deck('p1', [
    [1, 'WARRIOR', 1, 2, 4, [taunt], 'old', 'Velho Broquel', 'Escudeiro há quarenta anos. Sobreviveu aos três cavaleiros que serviu.'],
    [2, 'ARCHER', 1, 2, 2, [strike(2)], 'kid', 'Fundeiro da Vila', 'Começou pelas janelas da vila. Hoje acerta elmos.'],
    [3, 'CLERIC', 1, 3, 3, [heal(2)], 'man', 'Irmão Esmoler', 'Divide o pão com os feridos. Quase sempre em partes iguais.'],
    [4, 'WARRIOR', 2, 4, 3, [charge], 'kid', 'Escudeiro Afoito', 'Chega antes da ordem. Às vezes, antes do inimigo também.'],
    [5, 'ARCHER', 2, 3, 3, [strike(2)], 'woman', 'Besteira da Torre', 'Ninguém questiona a mira dela. Não duas vezes.'],
    [7, 'CLERIC', 2, 3, 5, [heal(2)], 'woman', 'Irmã Muralha', 'Reza com as duas mãos e bloqueia com o resto.'],
    [6, 'WARRIOR', 3, 4, 6, [taunt], 'woman', 'Ferreira da Muralha', 'Forjou o próprio escudo, o portão da vila e a paciência do genro.'],
    [8, 'ARCHER', 3, 4, 4, [hitAll(1)], 'man', 'Sargento Saraivada', 'Atira para o céu e deixa a gravidade escolher. Ela nunca erra.'],
    [9, 'CLERIC', 3, 4, 5, [draw(1)], 'woman', 'Madre Confessora', 'Conhece os pecados da vila inteira. Os seus também.'],
    [10, 'WARRIOR', 4, 6, 6, [immune], 'man', 'Cavaleiro Polido', 'A armadura brilha tanto que os inimigos erram o golpe. Ele jura que é virtude.'],
    [11, 'ARCHER', 4, 5, 5, [drain], 'man', 'Barbeiro Sangrador', 'Barbeiro, cirurgião e arqueiro. Cobra em sangue, à vista.'],
    [12, 'CLERIC', 4, 5, 6, [heal(4)], 'old', 'Padre Unguento', 'Se arde, está curando. Se não arde, ele insiste.'],
    [13, 'WARRIOR', 5, 5, 6, [rally(1)], 'horn', 'Capitã do Clarim', 'Quando ela grita, até o medo entra em forma.'],
    [14, 'ARCHER', 5, 6, 5, [lastAll(2)], 'fire', 'Mestre da Pólvora', 'O testamento dele tem uma palavra só: afastem-se.'],
    [15, 'CLERIC', 5, 5, 8, [freezeStrongest], 'man', 'Bispo Baluarte', 'Ninguém passa sem antes ouvir o sermão inteiro.'],
    [16, 'WARRIOR', 6, 7, 7, [charge], 'horse', 'Duque Desenfreado', 'Comprou o melhor cavalo do reino. O freio ficou para depois.'],
    [17, 'ARCHER', 6, 7, 6, [immune], 'magic', 'Vigia Invisível', 'Ninguém o viu chegar. O taverneiro também nunca o viu pagar.'],
    [18, 'CLERIC', 6, 6, 7, [draw(2)], 'old', 'Abade Arquivista', 'Emprestou um livro em 1132. Ainda anota os juros.'],
    [19, 'WARRIOR', 7, 6, 6, [taunt, rally(1), summon(1)], 'iron', 'Marechala de Ferro', 'Nunca recuou um passo. O joelho também não dobra mais.'],
    [20, 'ARCHER', 7, 6, 5, [hitAll(2), strike(4)], 'thunder', 'Senhora das Tormentas', 'Nunca erra a previsão do tempo, porque é ela quem o faz.'],
    [21, 'CLERIC', 7, 7, 8, [immune, healAll(3)], 'choir', 'Santa Paciência', 'Três mil milagres. Dois mil foram aguentar o coro.'],
    [22, 'WARRIOR', 8, 7, 9, [charge, drain, face(2)], 'man', 'Barão de Sangue', 'Abre caminho em batalhas e em filas com a mesma técnica.'],
    [23, 'ARCHER', 8, 7, 7, [draw(2), strike(4)], 'dragon', 'Dragão Usurário', 'Guarda ouro, cartas e rancores. Todos rendem juros.'],
    [29, 'CLERIC', 8, 8, 10, [freezeAll, draw(1)], 'magic', 'Oráculo Implacável', 'Você perguntou. Esse foi o seu erro.'],
    [24, 'WARRIOR', 9, 10, 10, [taunt, immune, lastSummon(2)], 'iron', 'Colosso de Bronze', 'Por fora, bronze e glória. Por dentro, dois anões e muita alavanca.'],
    [25, 'ARCHER', 9, 8, 8, [drain, reborn(5)], 'bird', 'Fênix Rancorosa', 'Morreu ontem, e anteontem. Lembra-se de quem a matou em cada vez.'],
    [26, 'CLERIC', 9, 9, 10, [immune, healAll(4)], 'choir', 'Anjo da Vigília', 'Nunca dorme. A auréola já pediu folga.'],
    [27, 'WARRIOR', 10, 8, 9, [taunt, summon(2), rally(1)], 'horn', 'Rei por Acaso', 'Coroado por engano. Governou tão bem que ninguém ousou corrigir.'],
    [28, 'ARCHER', 10, 9, 7, [charge, hitAll(4)], 'woman', 'Robina das Mil Setas', 'Prima de Dom Robinaldo. A que acerta.'],
    [30, 'CLERIC', 10, 9, 9, [raise(2), healAll(2)], 'choir', 'Alta Sacerdotisa', 'Ressuscitou um exército inteiro. Cobrou a missa de cada um.'],
    // Added in December 2026
    [31, 'ARCHER', 1, 2, 3, [immune], 'woman', 'Batedora da Névoa', 'Ninguém a vê chegar. Só a seta.'],
    [32, 'WARRIOR', 2, 4, 4, [drain], 'man', 'Lâmina de Aluguel', 'Luta por quem paga mais. Hoje, por acaso, é você.'],
    [33, 'CLERIC', 3, 3, 4, [rally(1)], 'choir', 'Corista da Capela', 'Canta tão alto que a tropa marcha só para se afastar.'],
    [34, 'ARCHER', 4, 5, 5, [draw(1)], 'man', 'Batedor Real', 'Volta de cada missão com um mapa e um boato.'],
    [35, 'WARRIOR', 5, 6, 6, [taunt, last(2)], 'iron', 'Sentinela do Portão', 'Jurou que ninguém passaria. Mesmo morto, cobra o pedágio.'],
    [36, 'CLERIC', 6, 6, 7, [immune, heal(4)], 'woman', 'Abadessa de Aço', 'Cura com uma mão. Com a outra, segura a maça.'],
    [37, 'WARRIOR', 7, 7, 6, [charge, immune, strike(3)], 'horse', 'Cavaleiro da Alvorada', 'Chega com o sol nas costas. Ninguém consegue mirar nele.'],
    [38, 'ARCHER', 8, 8, 6, [drain, strike(5)], 'woman', 'Caçadora Carmesim', 'Caça monstros há trinta anos. Os monstros contam outra versão.'],
    [39, 'CLERIC', 9, 9, 9, [execute], 'choir', 'Inquisidor Solar', 'Absolve todos os pecados. Às vezes, junto com o pecador.'],
    [40, 'WARRIOR', 10, 9, 8, [taunt, drain, rally(1), armor(10)], 'horn', 'Grão-Mestre da Ordem', 'Tem mais cicatrizes que medalhas, e mais medalhas que dentes.'],
    // Added on 18 December 2026: spells, and units that fill what the curve lacked
    [41, 'SPELL', 1, 0, 0, [S('SPELL_DRAW', 1), S('SPELL_ARMOR', 2)], 'magic', 'Leitura Matinal', 'Uma página antes da batalha. Duas, se a batalha atrasar.'],
    [42, 'SPELL', 1, 0, 0, [S('SPELL_STRIKE', 4)], 'magic', 'Seta Abençoada', 'O padre benze a ponta. O arqueiro cuida do resto.'],
    [43, 'SPELL', 2, 0, 0, [S('SPELL_BUFF', 3), S('SPELL_ARMOR', 1)], 'iron', 'Bênção do Ferreiro', 'Três marteladas e uma oração. A ordem não importa.'],
    [44, 'SPELL', 2, 0, 0, [S('SPELL_GUARD', 6)], 'iron', 'Juramento do Escudo', 'Quem jura sobre o escudo não pode mais abaixá-lo.'],
    [45, 'SPELL', 3, 0, 0, [S('SPELL_DAMAGE', 6)], 'thunder', 'Julgamento', 'Sem testemunhas, sem defesa, sem recurso.'],
    [46, 'SPELL', 4, 0, 0, [S('SPELL_DAMAGE_ALL', 3), S('SPELL_FACE', 3)], 'choir', 'Consagração', 'O chão fica sagrado. Quem está em cima dele, nem tanto.'],
    [47, 'SPELL', 5, 0, 0, [S('SPELL_SUMMON', 3)], 'horn', 'Reforços da Milícia', 'Chegam com forcados, panelas e muita vontade.'],
    [48, 'SPELL', 6, 0, 0, [S('SPELL_DESTROY')], 'choir', 'Ira Divina', 'Os céus não erram. Só às vezes demoram.'],
    [49, 'CLERIC', 1, 2, 3, [draw(1)], 'kid', 'Noviço Copista', 'Copia os livros sagrados à mão. Os erros, também à mão.'],
    [50, 'ARCHER', 2, 3, 4, [immune], 'woman', 'Arqueira da Ameia', 'Atrás da ameia, ninguém a acerta. Ela acerta todos.'],
    [51, 'WARRIOR', 3, 2, 7, [taunt], 'iron', 'Guarda do Portão', 'Recebeu ordem de não deixar ninguém passar. Nem o almoço.'],
    [52, 'WARRIOR', 4, 5, 5, [charge], 'horse', 'Lanceiro Veterano', 'Trinta anos de cavalaria. O cavalo tem vinte.'],
    [53, 'CLERIC', 5, 5, 8, [heal(4)], 'woman', 'Irmã da Misericórdia', 'Não pergunta de que lado você está. Só onde dói.'],
    [54, 'ARCHER', 6, 5, 6, [rally(1)], 'man', 'Mestre Balestreiro', 'Ensinou metade do reino a atirar. A outra metade foi alvo.'],
    [55, 'WARRIOR', 8, 8, 8, [taunt, drain, shieldOthers], 'choir', 'Paladino Juramentado', 'Jurou proteger os fracos. Os fracos agradecem de longe.'],
    // Added on 19 December 2026: damage to part of the field
    [56, 'SPELL', 3, 0, 0, [S('SPELL_DAMAGE_RANGED', 4), S('SPELL_FACE', 2)], 'magic', 'Chuva de Flechas', 'A previsão era de sol. O capitão discordou.'],
    [57, 'SPELL', 6, 0, 0, [S('SPELL_DAMAGE_ALL', 5), S('SPELL_FACE', 2)], 'choir', 'Sol do Juízo', 'Nasce uma vez só. Para alguns, também é a última.'],
    // Added on 23 December 2026: a spell for each cost, each one doing something no other does
    [58, 'SPELL', 1, 0, 0, [S('SPELL_HEAL_ALL', 3)], 'choir', 'Água Benta', 'Benzida três vezes. Duas por precaução.'],
    [59, 'SPELL', 2, 0, 0, [S('SPELL_READY'), S('SPELL_ARMOR', 2)], 'horn', 'Marcha Real', 'O rei marcha na frente. Na frente da retaguarda.'],
    [60, 'SPELL', 6, 0, 0, [S('SPELL_SHIELD'), S('SPELL_ARMOR', 3)], 'iron', 'Muralha de Fé', 'Nenhuma flecha atravessa quem reza. Convém rezar atrás de um escudo.'],
    [61, 'SPELL', 4, 0, 0, [S('SPELL_SILENCE'), S('SPELL_STRIKE', 6)], 'old', 'Excomunhão', 'Perdeu os sacramentos, as bênçãos e a paciência.'],
    [62, 'SPELL', 5, 0, 0, [S('SPELL_COPY'), S('SPELL_ARMOR', 4)], 'man', 'Dublê do Rei', 'Igual ao original em tudo, menos na assinatura.'],
    [63, 'SPELL', 6, 0, 0, [S('SPELL_DOUBLE'), S('SPELL_LIFESTEAL'), S('SPELL_DRAW', 1)], 'horn', 'Coroação', 'A coroa pesa. Quem aguenta, cresce.'],
    [64, 'SPELL', 7, 0, 0, [S('SPELL_RALLY', 3), S('SPELL_READY'), S('SPELL_ARMOR', 2)], 'horse', 'Cruzada', 'Partiram mil. Voltaram com histórias.'],
    [65, 'SPELL', 8, 0, 0, [S('SPELL_RAISE', 3), S('SPELL_HEAL_ALL', 3)], 'choir', 'Chamado dos Mártires', 'Eles não reclamam. Já reclamaram em vida.'],
    [66, 'SPELL', 9, 0, 0, [S('SPELL_HEAL_ALL', 6), S('SPELL_SHIELD'), S('SPELL_DRAW', 2)], 'choir', 'Milagre', 'Acontece uma vez por século. O século começou agora.'],
    [67, 'SPELL', 10, 0, 0, [S('SPELL_DESTROY_ALL'), S('SPELL_SUMMON', 2)], 'thunder', 'Juízo Final', 'Todos são chamados. Dois voltam.'],
    // Added on 1 January 2027: powers that go on working while the unit stands, or depend on the board
    [68, 'CLERIC', 1, 2, 3, ['DEATHRATTLE_HEAL_2'], 'kid', 'Coroinha do Sino', 'Toca o sino na hora certa. Uma vez, tocou na própria.'],
    [69, 'ARCHER', 1, 2, 3, ['VERSE_GROW_1'], 'man', 'Menestrel de Taverna', 'Pagam para ele tocar. Depois, pagam mais para ele parar.'],
    [70, 'WARRIOR', 2, 2, 4, ['TAUNT', 'THORNS_2'], 'woman', 'Escudeira de Espinhos', 'O escudo é de roseira. Abraçá-la nunca foi boa ideia.'],
    [71, 'ARCHER', 3, 5, 4, ['TRAMPLE'], 'man', 'Besteiro Atravessador', 'O virote passa pelo alvo, pela parede e pela reputação do alvo.'],
    [72, 'SPELL', 3, 0, 0, ['SPELL_REFILL_4', 'SPELL_ARMOR_3'], 'horn', 'Colheita Farta', 'O celeiro encheu. O rato já mandou os convites.'],
    [73, 'SPELL', 4, 0, 0, ['SPELL_HUMBLE'], 'choir', 'Lição de Humildade', 'O gigante ajoelhou para ouvir melhor. Nunca mais levantou.'],
    [74, 'WARRIOR', 5, 5, 6, ['AVENGE_2'], 'woman', 'Viúva Vingadora', 'Enterrou três maridos e os três assassinos. Fez questão da ordem.'],
    [75, 'CLERIC', 5, 5, 7, ['HEAL_SPARK_2'], 'man', 'Cardeal do Dízimo', 'Toda cura tem preço. Ele manda a conta para o outro lado.'],
    [76, 'WARRIOR', 6, 7, 8, ['CLEAVE'], 'woman', 'Ceifeira dos Campos', 'Trigo, joio, cavalaria: para a foice dela, tudo é colheita.'],
    [77, 'CLERIC', 7, 7, 10, ['TURN_HEAL_ALL_2'], 'choir', 'Guardiã das Mil Velas', 'Acende uma vela por ferido. O teto já reclamou duas vezes.'],
    [78, 'ARCHER', 7, 7, 7, ['TURN_STRIKE_3'], 'bird', 'Falcoeira Real', 'Ela aponta, o falcão escolhe. Sempre o mais fraco: ele é prático.'],
    [79, 'WARRIOR', 8, 8, 8, ['BATTLECRY_BUFF_ALLIES_1', 'BATTLECRY_LEGION_1'], 'horn', 'Porta-Estandarte Dourado', 'Quanto mais gente atrás da bandeira, mais alta ela fica. Ele também.'],
    [80, 'SPELL', 9, 0, 0, ['SPELL_JUDGE_5', 'SPELL_DRAW_2', 'SPELL_ARMOR_2'], 'thunder', 'Balança da Justiça', 'Pesou os fortes e achou que era demais.'],
    [81, 'ARCHER', 9, 10, 10, ['VERSE_DAMAGE_ALL_2'], 'thunder', 'Maestrina das Tormentas', 'Rege trovões sem partitura. O público é atingido pela emoção.'],
    [82, 'SPELL', 10, 0, 0, ['SPELL_RALLY_2', 'SPELL_REBORN_4', 'SPELL_READY', 'SPELL_DRAW_2'], 'choir', 'Hino dos Imortais', 'Tem dez estrofes. Ninguém morre antes da última.'],
    [83, 'SPELL', 3, 0, 0, ['SPELL_VALOR'], 'horn', 'Coração de Leão', 'O leão emprestou sem saber. Ainda não deu por falta.'],
  ]),
  DARK: deck('p2', [
    [1, 'WARRIOR', 1, 3, 3, [last(1)], 'bones', 'Esqueleto Errante', 'Perde a cabeça com facilidade. Depois a arremessa em você.'],
    [2, 'ARCHER', 1, 3, 2, [strike(1)], 'goblin', 'Goblin da Zarabatana', 'Sopra dardos envenenados. Nunca lavou a zarabatana.'],
    [3, 'CLERIC', 1, 3, 3, [last(1)], 'undead', 'Acólito Morto-Vivo', 'Ainda carrega a vela da própria missa de sétimo dia.'],
    [4, 'WARRIOR', 2, 3, 5, [taunt], 'undead', 'Zumbi Arrastado', 'Levantou da cova e pediu mais cinco minutos. Ninguém discutiu.'],
    [5, 'ARCHER', 2, 3, 3, [freezeStrongest], 'bug', 'Aranha Tecelã', 'Tece teias nas vigas do castelo. O castelo agora é dela.'],
    [7, 'CLERIC', 2, 3, 4, [draw(1)], 'bird', 'Corvo Escrivão', 'Anota as suas últimas palavras antes de você dizê-las.'],
    [6, 'WARRIOR', 3, 5, 4, [charge], 'orc', 'Orc Berserker', 'Contaram até três para ele se acalmar. Ele só sabe contar até dois.'],
    [8, 'ARCHER', 3, 4, 5, [drain], 'woman', 'Vampira da Corte', 'O beijo é cortesia da casa. O sangue entra na conta.'],
    [9, 'CLERIC', 3, 3, 4, [summon(1)], 'undead', 'Necromante Insone', 'Acorda os mortos no grito e depois reclama do barulho.'],
    [10, 'WARRIOR', 4, 5, 6, [taunt], 'iron', 'Cavaleiro do Breu', 'Perdeu a cabeça e ainda procura o elmo.'],
    [11, 'ARCHER', 4, 5, 4, [drainFoe(2)], 'slime', 'Bruxa do Caldeirão', 'A receita pede uma pitada de você.'],
    [12, 'CLERIC', 4, 5, 6, [hitAll(1)], 'man', 'Médico da Peste', 'O diagnóstico é sempre o mesmo. A conta também.'],
    [13, 'WARRIOR', 5, 6, 5, [rally(1)], 'orc', 'Chefe Quebra-Ossos', 'Motiva a tropa com um prêmio simples: quem fica, vive.'],
    [14, 'WARRIOR', 5, 7, 4, [charge], 'beast', 'Devorador Faminto', 'Começou pela entrada. A entrada era o portão.'],
    [15, 'CLERIC', 5, 5, 7, [weaken(1)], 'slime', 'Druida do Fungo', 'É tóxico, mas chama isso de sinceridade.'],
    [16, 'WARRIOR', 6, 7, 7, [lastSummon(2)], 'troll', 'Abominação Costurada', 'Feita de sete homens. Nenhum concorda sobre o jantar.'],
    [17, 'ARCHER', 6, 7, 6, [hitAll(1)], 'goblin', 'Diabrete Aprendiz', 'Ainda não pode torturar sem supervisão. Compensa no entusiasmo.'],
    [18, 'CLERIC', 6, 6, 6, [reborn(4)], 'bones', 'Lich Febril', 'Morreu há seis séculos e ainda acha que é só um resfriado.'],
    [19, 'WARRIOR', 7, 6, 7, [taunt, charge, lastSummon(2)], 'bones', 'General da Lápide', 'Carrega a própria lápide nas costas, para economizar a viagem.'],
    [20, 'ARCHER', 7, 6, 7, [freezeAll, draw(1)], 'slime', 'Olho Vigilante', 'Um olho só, e ainda assim sabe tudo o que você tem na mão.'],
    [21, 'CLERIC', 7, 5, 8, [immune, drainFoe(4)], 'rock', 'Gárgula Devota', 'De dia, enfeita a catedral. De noite, recolhe o dízimo.'],
    [22, 'WARRIOR', 8, 7, 8, [drain, taunt, reborn(2)], 'man', 'Conde Carmesim', 'Não aparece no espelho. Ainda assim, o cabelo está impecável.'],
    [23, 'ARCHER', 8, 7, 7, [hitAll(4)], 'dragon', 'Dragão da Brasa', 'Diz que é fogo sagrado. O curandeiro diz que é azia.'],
    [29, 'CLERIC', 8, 7, 9, [draw(2), face(4)], 'magic', 'Vidente Agourenta', 'Vê o seu futuro e sente muito.'],
    [24, 'WARRIOR', 9, 10, 9, [taunt, lastAll(4)], 'rock', 'Titã em Ruínas', 'Já avisou o prefeito: quando cair, vai ser em cima.'],
    [25, 'ARCHER', 9, 9, 8, [drain, immune, strike(3)], 'beast', 'Hidra Indecisa', 'Três cabeças, três opiniões, uma só fome.'],
    [26, 'CLERIC', 9, 8, 9, [rally(2), face(3)], 'bird', 'Anjo Caído', 'Expulso do céu por justa causa. Levou a harpa.'],
    [27, 'WARRIOR', 10, 10, 8, [charge, summon(2)], 'bones', 'Rei Esqueleto', 'Reina há mil anos. Reclama há mil e dois.'],
    [28, 'ARCHER', 10, 9, 8, [execute, last(4)], 'undead', 'Ceifadora Pontual', 'Nunca se atrasa. Às vezes chega antes, para garantir o lugar.'],
    [30, 'CLERIC', 10, 10, 9, [immune, raise(2)], 'fire', 'Matriarca das Trevas', 'Já comeu? Então come mais. Ela insiste, e as trevas também.'],
    // Added in December 2026
    [31, 'WARRIOR', 1, 3, 2, [charge], 'goblin', 'Saqueador Goblin', 'Rouba primeiro e não pergunta nunca.'],
    [32, 'CLERIC', 2, 3, 5, [lastSummon(1)], 'undead', 'Coveiro Devoto', 'Enterra os mortos com carinho. Eles insistem em voltar.'],
    [33, 'ARCHER', 3, 5, 4, [immune], 'bug', 'Mariposa Sombria', 'Atraída pela luz. Principalmente a dos seus olhos.'],
    [34, 'WARRIOR', 4, 5, 6, [weaken(1)], 'beast', 'Lobisomem Uivante', 'Uiva para a lua. A lua já pediu silêncio.'],
    [35, 'CLERIC', 5, 5, 7, [draw(1), immune], 'magic', 'Sacerdotisa Velada', 'Ninguém viu o rosto dela. Quem viu, não comenta.'],
    [36, 'ARCHER', 6, 6, 5, [rally(1)], 'orc', 'Arauto Orc', 'Toca o tambor de guerra com os ossos do último arauto.'],
    [37, 'WARRIOR', 7, 7, 7, [drain, lastAll(3)], 'undead', 'Cavaleiro da Peste', 'Por onde passa, a grama não cresce. O aluguel também não.'],
    [38, 'CLERIC', 8, 7, 9, [immune, hitAll(2), face(2)], 'fire', 'Sumo-Sacerdote Infernal', 'Prega o fogo eterno. Demonstra ao fim de cada sermão.'],
    [39, 'WARRIOR', 9, 8, 9, [charge, immune, hitAll(2)], 'dragon', 'Serpe de Guerra', 'Treinada para carregar um cavaleiro. Já comeu três.'],
    [40, 'ARCHER', 10, 9, 9, [draw(3), strike(5)], 'magic', 'Arquimaga do Vazio', 'Estudou o vazio por tanto tempo que ele passou a estudá-la de volta.'],
    // Added on 18 December 2026: spells, and units that fill what the curve lacked
    [41, 'SPELL', 1, 0, 0, [S('SPELL_DRAW', 2), S('SPELL_SELF', 2)], 'magic', 'Pacto Sombrio', 'O preço está escrito em letras miúdas. E em sangue.'],
    [42, 'SPELL', 1, 0, 0, [S('SPELL_FREEZE', 2)], 'magic', 'Toque Gélido', 'Um aperto de mão da cripta. Ninguém pede o segundo.'],
    [43, 'SPELL', 2, 0, 0, [S('SPELL_DRAIN', 5)], 'undead', 'Drenar Vida', 'Toda vida vem de algum lugar. Esta vem de você.'],
    [44, 'SPELL', 2, 0, 0, [S('SPELL_BOUNCE')], 'magic', 'Sussurro do Abismo', 'Uma palavra ao ouvido, e o herói lembra que deixou o fogo aceso.'],
    [45, 'SPELL', 3, 0, 0, [S('SPELL_LIFESTEAL'), S('SPELL_BUFF', 3)], 'undead', 'Vínculo Profano', 'O sangue derramado volta para quem o derramou.'],
    [46, 'SPELL', 4, 0, 0, [S('SPELL_DAMAGE_ALL', 2), S('SPELL_FREEZE_ALL')], 'thunder', 'Nevasca da Cripta', 'O inverno da cripta não passa. Só espera.'],
    [47, 'SPELL', 5, 0, 0, [S('SPELL_SUMMON', 3)], 'bones', 'Erguer os Mortos', 'O cemitério estava cheio. Agora não está mais.'],
    [48, 'SPELL', 6, 0, 0, [S('SPELL_DESTROY')], 'undead', 'Toque da Morte', 'Não dói. A morte sempre diz isso.'],
    [49, 'CLERIC', 1, 2, 3, [draw(1)], 'undead', 'Escriba Necrótico', 'Escreve com tinta de lula. A lula não autorizou.'],
    [50, 'ARCHER', 2, 3, 4, [immune], 'bug', 'Aranha Espreitadora', 'Você só a vê quando ela quer. E ela quer depois.'],
    [51, 'WARRIOR', 3, 2, 7, [taunt], 'bones', 'Carcereiro Ósseo', 'Guarda as chaves de todas as celas. Perdeu a da própria.'],
    [52, 'WARRIOR', 4, 5, 5, [charge], 'beast', 'Lobo Sombrio', 'Caça em silêncio. Uiva só para avisar que já acabou.'],
    [53, 'CLERIC', 5, 5, 8, [heal(4)], 'undead', 'Sacerdote do Lamento', 'Chora por todos os mortos. Por isso nunca para.'],
    [54, 'ARCHER', 6, 6, 7, [last(3)], 'woman', 'Atiradora Espectral', 'A última flecha dela sai depois que ela já se foi.'],
    [55, 'WARRIOR', 8, 8, 8, [taunt, drain, lastAll(2)], 'undead', 'Cavaleiro Vampírico', 'Jurou lealdade eterna. A eternidade ficou longa.'],
    // Added on 19 December 2026: damage to part of the field
    [56, 'SPELL', 3, 0, 0, [S('SPELL_DAMAGE_EVERYONE', 3), S('SPELL_DRAW', 1)], 'slime', 'Névoa Ácida', 'Não escolhe lado. É a única coisa justa neste calabouço.'],
    [57, 'SPELL', 4, 0, 0, [S('SPELL_DAMAGE_MELEE', 6), S('SPELL_ARMOR', 2)], 'undead', 'Mãos da Cripta', 'Elas só querem companhia. E os seus tornozelos.'],
    // Added on 23 December 2026: a spell for each cost, each one doing something no other does
    [58, 'SPELL', 1, 0, 0, [S('SPELL_WEAKEN_ALL', 1), S('SPELL_FACE', 2)], 'magic', 'Mau-Olhado', 'Um olhar atravessado. Literalmente.'],
    [59, 'SPELL', 2, 0, 0, [S('SPELL_SUMMON', 1), S('SPELL_DRAW', 1), S('SPELL_SELF', 2)], 'undead', 'Oferenda Sombria', 'O altar aceita sangue. Moedas, não.'],
    [60, 'SPELL', 3, 0, 0, [S('SPELL_SILENCE'), S('SPELL_STRIKE', 5)], 'bones', 'Mordaça Tumular', 'O silêncio dos mortos, emprestado por um instante.'],
    [61, 'SPELL', 4, 0, 0, [S('SPELL_FACE', 6), S('SPELL_DRAW', 2)], 'bird', 'Dízimo de Sangue', 'A cripta cobra dez por cento. De tudo. Em sangue.'],
    [62, 'SPELL', 5, 0, 0, [S('SPELL_RAISE', 2), S('SPELL_FACE', 3)], 'bones', 'Ritual dos Ossos', 'Falta um fêmur. Ninguém vai notar.'],
    [63, 'SPELL', 6, 0, 0, [S('SPELL_DAMAGE_ALL', 3), S('SPELL_WEAKEN_ALL', 2), S('SPELL_FACE', 2)], 'slime', 'Peste Negra', 'Primeiro a tosse. Depois o silêncio.'],
    [64, 'SPELL', 7, 0, 0, [S('SPELL_FREEZE_ALL'), S('SPELL_DAMAGE_ALL', 4), S('SPELL_FACE', 2)], 'magic', 'Eclipse', 'O sol se apagou para não ter que ver.'],
    [65, 'SPELL', 8, 0, 0, [S('SPELL_STEAL')], 'magic', 'Dominação', 'Ninguém muda de lado por vontade própria. Melhor assim.'],
    [66, 'SPELL', 9, 0, 0, [S('SPELL_SUMMON', 4), S('SPELL_DRAW', 1)], 'undead', 'Exército das Sombras', 'Marcham sem fazer barulho. Os vivos fazem por eles.'],
    [67, 'SPELL', 10, 0, 0, [S('SPELL_DAMAGE_ALL', 7), S('SPELL_FACE', 5)], 'dragon', 'Apocalipse', 'O fim do mundo chegou cedo. Não havia lugar sentado.'],
    // Added on 1 January 2027: powers that go on working while the unit stands, or depend on the board
    [68, 'ARCHER', 1, 2, 2, ['DEATHRATTLE_BUFF_1'], 'woman', 'Cultista Voluntária', 'Ofereceu-se para o sacrifício. Leu o contrato depois.'],
    [69, 'ARCHER', 2, 2, 3, ['POISON'], 'slime', 'Envenenadora do Poço', 'A água do poço é de graça. O antídoto, não.'],
    [70, 'SPELL', 2, 0, 0, ['SPELL_SACRIFICE'], 'undead', 'Faca Ritual', 'O voluntário foi escolhido por unanimidade. Ele não votou.'],
    [71, 'CLERIC', 3, 3, 4, ['BATTLECRY_SIPHON_2'], 'slime', 'Boticária das Sanguessugas', 'Tira o excesso de força do paciente e guarda em potes.'],
    [72, 'WARRIOR', 4, 4, 6, ['THORNS_3'], 'iron', 'Verdugo de Farpas', 'Pôs espinhos por fora da armadura. E por dentro, por disciplina.'],
    [73, 'SPELL', 4, 0, 0, ['SPELL_CHAIN_6'], 'thunder', 'Corrente de Almas', 'Uma alma puxa a outra. A terceira nem estava na conversa.'],
    [74, 'ARCHER', 5, 5, 6, ['VERSE_STRIKE_2'], 'magic', 'Flautista dos Ratos', 'A vila não pagou. Ele voltou com uma música nova.'],
    [75, 'WARRIOR', 6, 6, 6, ['TURN_GROW_2'], 'troll', 'Glutão do Calabouço', 'Começou pela ração. Terminou com o prato, a mesa e o carcereiro.'],
    [76, 'CLERIC', 6, 6, 7, ['TURN_DRAW_1'], 'old', 'Astrônomo Cego', 'Perdeu a vista para uma estrela. Em troca, ela lhe conta as cartas.'],
    [77, 'SPELL', 7, 0, 0, ['SPELL_SILENCE_ALL', 'SPELL_DAMAGE_ALL_4'], 'undead', 'Maldição do Silêncio', 'O coro parou no meio da nota. Ninguém achou a outra metade.'],
    [78, 'WARRIOR', 8, 8, 9, ['TAUNT', 'BATTLECRY_AVENGER_1'], 'undead', 'Colosso de Cadáveres', 'Cada batalha perdida lhe dá mais um braço. Já perdeu muitas.'],
    [79, 'ARCHER', 8, 8, 9, ['BATTLECRY_BOUNCE'], 'woman', 'Sereia do Fosso', 'Canta tão bem que o cavaleiro volta para casa só para contar.'],
    [80, 'CLERIC', 9, 8, 9, ['BATTLECRY_SILENCE', 'BATTLECRY_SIPHON_4'], 'magic', 'Hipnotista do Conclave', 'Olhe para o pêndulo. Esqueça o que sabe. Entregue a espada.'],
    [81, 'WARRIOR', 10, 11, 9, ['CLEAVE', 'TRAMPLE', 'TURN_GROW_2'], 'troll', 'Tirano do Abismo', 'Nunca bateu na porta. Nunca houve porta depois.'],
    [82, 'SPELL', 10, 0, 0, ['SPELL_RECKON_8', 'SPELL_RAISE_1', 'SPELL_DRAW_1'], 'undead', 'Réquiem dos Caídos', 'A plateia se levantou no fim. Estava enterrada desde o começo.'],
  ]),
}

/** Those of January 2027 (68 on) go in the decks of everybody, players and rivals (the server: CardCatalogService.isPlayable). */
const FIRST_SHARED = 68
const shared = (cards) => cards.filter(card => Number(card.id.slice(3)) >= FIRST_SHARED)

/** What each side can put in a deck. P1: the players; P2: the rivals of the computer. */
export const CARD_OPTIONS = {
  P1: [...SIDES.LIGHT, ...shared(SIDES.DARK)],
  P2: [...SIDES.DARK, ...shared(SIDES.LIGHT)],
}
/** Each card of the game once, without the tokens. */
export const EVERY_CARD = [...SIDES.LIGHT, ...SIDES.DARK]

/** What the summoning spells and the power Chamado às Armas bring: not in any deck. */
export const TOKENS = {
  P1: deck('p1', [['t01', 'WARRIOR', 1, 2, 2, [], 'kid', 'Recruta da Milícia', 'Trouxe um forcado e muita coragem. O forcado ajuda mais.']])[0],
  P2: deck('p2', [['t01', 'WARRIOR', 1, 2, 2, [], 'bones', 'Carniçal Erguido', 'Não lembra quem era. Lembra que estava com fome.']])[0],
}
/** The token of the side a card or power belongs to. */
export const tokenOf = (id) => (id?.startsWith('p2_') ? TOKENS.P2 : TOKENS.P1)

/** The spells' damage to many at once, and whom of each side it hits: 'all', one lane or null. */
export const AREA_DAMAGE = {
  SPELL_DAMAGE_ALL: { enemy: 'all', own: null },
  SPELL_DAMAGE_RANGED: { enemy: 'ranged', own: null },
  SPELL_DAMAGE_MELEE: { enemy: 'melee', own: null },
  SPELL_DAMAGE_EVERYONE: { enemy: 'all', own: 'all' },
}

const TARGET_ORDER = ['allyMelee', 'allyFighter', 'allyUnit', 'ally', 'enemyUnit', 'enemy']
/** Who a spell is aimed at (see SPELLS), or null when it is aimed at nobody. */
export function spellTarget(card) {
  const targets = (card?.effects || []).map(e => e?.target).filter(Boolean)
  return TARGET_ORDER.find(t => targets.includes(t)) || null
}
