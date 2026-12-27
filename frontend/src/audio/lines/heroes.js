/*
 * What the heroes say: three takes for each moment, in Portuguese and in English, [pt, en].
 * The English one is an adaptation with the same intent and the same dry humour, never a word-for-word
 * translation, and it fits the same time. 2 to 7 words each.
 * Moments: school.<school> (a spell or power of that school), power (the hero's own), hurt (a heavy
 * wound), low (life runs low), death, victory.
 */
export const HERO_LINES = {
  // Zebedelfo: two hundred years of fire and three towers that are no longer standing
  MAGE: {
    'school.fire': [
      ['Queime. Eu já me acostumei.', 'Burn. I got used to it.'],
      ['Mais uma torre. Menos um inimigo.', 'One more tower. One less foe.'],
      ['O fogo nunca me obedeceu.', 'Fire never listened to me.'],
    ],
    'school.ice': [
      ['Frio assim, só a cova.', 'Only the grave is colder.'],
      ['Fique parado. Para sempre.', 'Hold still. Forever.'],
      ['Gelo. A barba agradece.', 'Ice. My beard is grateful.'],
    ],
    'school.lightning': [
      ['O céu também perde a paciência.', 'Even the sky loses patience.'],
      ['Um raio. Ele mira sozinho.', 'Lightning. It aims itself.'],
      ['Não toque no cajado agora.', "Don't touch the staff now."],
    ],
    'school.holy': [
      ['Luz emprestada. Devolvo amanhã.', 'Borrowed light. Due tomorrow.'],
      ['Até os céus cobram juros.', 'Even heaven charges interest.'],
      ['Rezei uma vez. Não acabou bem.', 'I prayed once. It went poorly.'],
    ],
    'school.arcane': [
      ['A fórmula estava quase certa.', 'The formula was nearly right.'],
      ['Leia as letras miúdas.', 'Read the fine print.'],
      ['Duzentos anos estudando isto.', 'Two centuries studying this.'],
    ],
    'school.nature': [
      ['As raízes sabem esperar.', 'Roots know how to wait.'],
      ['Até as plantas querem você morto.', 'Even the plants want you dead.'],
      ['Adubo é adubo.', 'Compost is compost.'],
    ],
    'school.shadow': [
      ['Escuridão. Combina com o humor.', 'Darkness. It suits the mood.'],
      ['As sombras também têm fome.', 'Shadows get hungry too.'],
      ['Apague a luz ao sair.', 'Get the lights on your way out.'],
    ],
    power: [
      ['Um de nós vai se arrepender.', 'One of us will regret this.'],
      ['Calma. Era exatamente isso.', 'Relax. That was the plan.'],
      ['Afastem-se. Talvez de tudo.', 'Stand back. From everything, perhaps.'],
    ],
    hurt: [
      ['Isso queimou a barba errada.', 'That singed the wrong beard.'],
      ['Anotado. Com rancor.', 'Noted. With malice.'],
      ['Já sobrevivi a pior. Acho.', "I've survived worse. I think."],
    ],
    low: [
      ['A morte chegou cedo. Que educada.', 'Death came early. How polite.'],
      ['Ainda não. Devo livros à biblioteca.', 'Not yet. My books are overdue.'],
      ['A torre também caiu assim.', 'The tower fell like this too.'],
    ],
    death: [
      ['A sorte... nunca foi minha.', 'Luck... was never mine.'],
      ['Uma quarta torre... caída.', 'A fourth tower... fallen.'],
      ['Apaguem... a minha barba.', 'Put out... my beard.'],
    ],
    victory: [
      ['Venci. Deve ser engano.', 'I won. Must be a mistake.'],
      ['Exatamente como planejei. Quase.', 'Exactly as planned. Almost.'],
      ['Anotem. Ninguém vai acreditar.', 'Write it down. Nobody will believe it.'],
    ],
  },
  // Sir Godofredo: a pan for a helmet, never lost a fight, though several disagreed
  WARRIOR: {
    'school.fire': [
      ['Fogo? Eu bato nele.', 'Fire? I hit it.'],
      ['Esquentou a panela.', 'The pan is warming up.'],
      ['Queima. Igual à taverna.', 'Burns. Like the tavern.'],
    ],
    'school.ice': [
      ['Gelo. Bom para o galo.', 'Ice. Good for the bruise.'],
      ['Frio não dói. Muito.', "Cold doesn't hurt. Much."],
      ['Congelou. Agora quebra.', 'Frozen. Now it breaks.'],
    ],
    'school.lightning': [
      ['Raio na panela. De novo.', 'Lightning on the pan. Again.'],
      ['Isso arrepiou o bigode.', 'That curled my moustache.'],
      ['Trovão. Eu grito mais alto.', 'Thunder. I shout louder.'],
    ],
    'school.holy': [
      ['Reza curta. Testa dura.', 'Short prayer. Hard head.'],
      ['A luz bate por mim.', 'The light hits for me.'],
      ['Abençoado. E com raiva.', 'Blessed. And angry.'],
    ],
    'school.arcane': [
      ['Magia? Eu prefiro a testa.', 'Magic? I prefer my head.'],
      ['Li a runa. Doeu.', 'Read the rune. It hurt.'],
      ['Isso foi o mago, não eu.', 'That was the mage, not me.'],
    ],
    'school.nature': [
      ['Raízes. Tropeça, inimigo.', 'Roots. Trip, enemy.'],
      ['A floresta também bate.', 'The forest hits too.'],
      ['Planta isso na cara.', 'Plant this in your face.'],
    ],
    'school.shadow': [
      ['Escuro não me assusta. Pouco.', "The dark doesn't scare me. Much."],
      ['Sombra boa é a que bate.', 'A good shadow hits.'],
      ['Isso cheira a cripta.', 'That smells like a crypt.'],
    ],
    power: [
      ['O plano é a minha testa.', 'The plan is my forehead.'],
      ['Diplomacia, à moda antiga.', 'Diplomacy, the old way.'],
      ['Segura a panela.', 'Hold my pan.'],
    ],
    hurt: [
      ['Foi de raspão. Na alma.', 'Just a graze. On the soul.'],
      ['Isso amassou a panela.', 'That dented the pan.'],
      ['Eu deixei. Desta vez.', 'I allowed that. Once.'],
    ],
    low: [
      ['Ainda tenho testa sobrando.', 'Still have forehead left.'],
      ['Já discordei de coisa pior.', "I've disagreed with worse."],
      ['Ninguém conta isso na taverna.', 'Nobody tells the tavern.'],
    ],
    death: [
      ['Discordo... desse final.', 'I disagree... with this ending.'],
      ['Guardem... o segundo prato.', 'Save me... the second plate.'],
      ['A panela... fica.', 'The pan... stays.'],
    ],
    victory: [
      ['Nunca perdi. Confirmado.', 'Never lost. Confirmed.'],
      ['Alguém discorda? Ótimo.', 'Anyone disagree? Good.'],
      ['Agora, o segundo prato.', 'Now, the second plate.'],
    ],
  },
  // Dom Robinaldo: always hits the target, once he is told which it was
  ARCHER: {
    'school.fire': [
      ['Flecha em chamas. Mirei, juro.', 'Flaming arrow. I aimed, truly.'],
      ['Acertei o fogo. Ou ele, a mim.', 'I hit the fire. Or vice versa.'],
      ['Queima. Como planejado.', 'Burns. As planned.'],
    ],
    'school.ice': [
      ['Gelo na ponta. Elegante.', 'Ice on the tip. Elegant.'],
      ['Fique parado. Ajuda a mira.', 'Hold still. It helps my aim.'],
      ['Congelado. Alvo fácil, enfim.', 'Frozen. An easy target, at last.'],
    ],
    'school.lightning': [
      ['Raio. Esse não erra.', 'Lightning. That one never misses.'],
      ['Deixo o céu mirar.', 'I let the sky aim.'],
      ['Mais rápido que flecha.', 'Faster than an arrow.'],
    ],
    'school.holy': [
      ['A luz me guia. Ainda bem.', 'The light guides me. Thankfully.'],
      ['Abençoei a ponta. Por via das dúvidas.', 'Blessed the tip. Just in case.'],
      ['Que a luz decida o alvo.', 'Let the light pick the target.'],
    ],
    'school.arcane': [
      ['Mira mágica. Dispensa talento.', 'Magic aim. No talent needed.'],
      ['Uma runa no lugar da pena.', 'A rune instead of a feather.'],
      ['Isso acerta sozinho.', 'This one hits by itself.'],
    ],
    'school.nature': [
      ['A floresta mira comigo.', 'The forest aims with me.'],
      ['Raízes não erram.', 'Roots never miss.'],
      ['Um galho a meu favor.', 'A branch in my favour.'],
    ],
    'school.shadow': [
      ['No escuro, todos erram. Eu também.', 'In the dark, all miss. Me too.'],
      ['Sombra é só alvo escondido.', 'A shadow is a hidden target.'],
      ['Acertei algo. Era você.', 'I hit something. It was you.'],
    ],
    power: [
      ['Duas. Uma é garantia.', 'Two. One is insurance.'],
      ['Uma talento, outra sorte.', 'One talent, one luck.'],
      ['Mirei no outro. Funciona.', 'I aimed at the other. It works.'],
    ],
    hurt: [
      ['Isso não estava no plano.', 'That was not in the plan.'],
      ['Acertaram a mim. Que ousadia.', 'They hit me. The nerve.'],
      ['Não falem do chapéu.', "Don't mention the hat."],
    ],
    low: [
      ['Ainda tenho flechas. E desculpas.', 'Still have arrows. And excuses.'],
      ['Ninguém precisa saber disso.', 'Nobody needs to know this.'],
      ['Hora da segunda flecha.', 'Time for the second arrow.'],
    ],
    death: [
      ['Qual... era o alvo?', 'Which... was the target?'],
      ['Contem depois... que acertei.', 'Tell them later... I hit.'],
      ['Essa... eu não vi.', "That one... I didn't see."],
    ],
    victory: [
      ['Exatamente onde mirei.', 'Exactly where I aimed.'],
      ['Me contem qual era o alvo.', 'Tell me which was the target.'],
      ['Duas flechas. Uma bastou.', 'Two arrows. One was enough.'],
    ],
  },
}

/** The moments of a hero, in the order of the score's priorities (the first speaks over the others). */
export const HERO_MOMENTS = ['death', 'victory', 'school.fire', 'school.ice', 'school.lightning', 'school.holy', 'school.arcane', 'school.nature', 'school.shadow', 'power', 'hurt', 'low']
