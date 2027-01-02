/*
 * "How to play", the public page of the game (/about), in both languages. It is read by people who
 * have no account yet, so it says what the game really does: when a rule changes, change it here.
 */
export const ABOUT = {
  pt: {
    title: 'Como jogar',
    intro: 'NeverLucky é um card game sem sorteio dentro da partida. Você decide a ordem em que suas cartas são compradas antes de a luta começar. Quem perde foi superado, não foi azarado.',
    sections: [
      { title: 'O que é decidido antes da luta', body: [
        'O herói: Sir Godofredo (guerreiro), Zebedelfo (mago), Dom Robinaldo (arqueiro), Irmã Serafina (sacerdotisa) ou Lira Semitom (encantadora). Cada um tem um poder e uma passiva só dele.',
        'Três passivas e três poderes heroicos, escolhidos de uma lista igual para todos.',
        'O deck: de 15 a 20 cartas, no máximo 3 cópias de cada. A ordem da lista é a ordem da compra. As quatro primeiras formam a mão inicial; a quinta é a sua primeira compra, sempre.',
        'A árvore de talentos, escolhida na edição de cada deck, que guarda a sua: 16 pontos em três caminhos (dano, cartas e mana), o bastante para um caminho inteiro e mais três etapas de outro. Em todos os caminhos, a segunda e a quarta etapa dão vida ou proteção ao herói. No fim de um caminho completo, um de três poderes heroicos especiais pode tomar o lugar do poder do herói.',
      ] },
      { title: 'Durante a partida', body: [
        'Cada herói começa com 40 de vida, antes das passivas e dos talentos. Vence quem zerar a vida do outro.',
        'Você abre com 4 cartas e 1 de mana, e ganha mais 1 de mana a cada rodada, até 10. Quem joga em segundo começa com 1 carta e 1 de mana a mais.',
        'O campo tem duas fileiras, com até 7 unidades em cada: a de corpo a corpo e a de longa distância. Enquanto houver um inimigo na fileira da frente, quem luta corpo a corpo precisa passar por ele.',
        'Unidades com Provocar precisam ser atacadas primeiro. Magias, poderes e efeitos dizem na carta exatamente o que fazem, com número fixo.',
      ] },
      { title: 'Onde jogar', body: [
        'Duelo contra o computador, História, Desafio e Calabouço (uma expedição andar por andar, com um só herói).',
        'Online: partida com um amigo e ranqueada, com 60 segundos por turno. Durante o beta, quando não aparece oponente em 10 segundos, a ranqueada pode pôr você contra um bot.',
        'O tutorial ensina a lutar e a montar o primeiro deck, e não pede conta.',
      ] },
      { title: 'Perguntas diretas', body: [
        'Não tem sorte nenhuma mesmo? Dentro da partida, não: nada é embaralhado e nenhum dano é sorteado. Existe um único dado, antes da primeira rodada: se os dois jogadores pedirem a mesma posição, ele decide quem começa. Quem começa em segundo recebe a carta e a mana a mais para compensar.',
        'Dá para comprar vantagem? Não. O que a loja tem é aparência: visuais de herói, molduras, tabuleiros e títulos. Nenhum item muda dano, cura, mana ou cartas, e não há caixa aleatória.',
        'Todas as cartas estão liberadas? Sim. Todo jogador monta o deck com as mesmas cartas, desde o primeiro dia.',
        'Quanto custa? Jogar é gratuito. O jogo está em beta: regras e números ainda mudam, e o seu retorno ajuda a decidir o quê.',
      ] },
    ],
  },
  en: {
    title: 'How to play',
    intro: 'NeverLucky is a card game with nothing random inside the match. You set the order your cards are drawn before the fight begins. Whoever loses was outplayed, not unlucky.',
    sections: [
      { title: 'What is decided before the fight', body: [
        'The hero: Sir Godofredo (warrior), Zebedelfo (mage), Dom Robinaldo (archer), Irmã Serafina (priestess) or Lira Semitom (enchantress). Each has a power and a passive of their own.',
        'Three passives and three hero powers, chosen from a list that is the same for everyone.',
        'The deck: 15 to 20 cards, at most 3 copies of each. The order of the list is the order of the draw. The first four are the opening hand; the fifth is your first draw, always.',
        'The talent tree, chosen while editing each deck, which keeps its own: 16 points over three paths (damage, cards and mana), enough for one whole path and three steps of another. In every path, the second and fourth steps give the hero life or protection. At the end of a complete path, one of three special hero powers can take the place of the hero\'s own.',
      ] },
      { title: 'During the match', body: [
        'Each hero starts with 40 life, before passives and talents. Bring the other one to zero to win.',
        'You open with 4 cards and 1 mana, and gain 1 more mana each round, up to 10. Whoever plays second starts with 1 more card and 1 more mana.',
        'The field has two lines, with up to 7 units in each: melee and ranged. While there is an enemy on the front line, melee fighters have to go through it.',
        'Units with Taunt must be attacked first. Spells, powers and effects say on the card exactly what they do, with a fixed number.',
      ] },
      { title: 'Where to play', body: [
        'Duel against the computer, Story, Challenge and Dungeon (a run floor by floor, with a single hero).',
        'Online: a match with a friend, and ranked, with 60 seconds a turn. During the beta, when no opponent shows up in 10 seconds, ranked may put you against a bot.',
        'The tutorial teaches how to fight and how to build the first deck, and asks for no account.',
      ] },
      { title: 'Straight questions', body: [
        'Is there really no luck? Not inside the match: nothing is shuffled and no damage is rolled. There is a single die, before the first round: if both players ask for the same position, it decides who starts. Whoever goes second gets the extra card and mana to make up for it.',
        'Can I buy an advantage? No. The shop has looks: hero skins, frames, boards and titles. No item changes damage, healing, mana or cards, and there is no random box.',
        'Are all cards unlocked? Yes. Every player builds from the same cards, from day one.',
        'How much does it cost? Playing is free. The game is in beta: rules and numbers still change, and your feedback helps decide which.',
      ] },
    ],
  },
}
