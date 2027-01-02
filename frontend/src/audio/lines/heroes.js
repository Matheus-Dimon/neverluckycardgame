/*
 * What the heroes say, in Portuguese and in English, [pt, en]. The English one is an adaptation with
 * the same intent and the same dry humour, never a word-for-word translation. 2 to 7 words each, said
 * slowly: they are heard at five moments of a match and at no other, one at a time (audio/voices.js).
 * Moments: start (the match begins), turn (their turn comes), pass (they hand it over), death (they
 * lose), victory. The turns are heard the most: five takes for those, three for the others.
 */
export const HERO_LINES = {
  // Zebedelfo: two hundred years of fire and three towers that are no longer standing
  MAGE: {
    start: [
      ['Três torres caíram. Falta a sua.', 'Three towers fell. Yours is next.'],
      ['Duzentos anos. E ainda me desafiam.', 'Two centuries. And still they challenge me.'],
      ['Afaste-se do fogo. Último aviso.', 'Step away from the fire. Final warning.'],
    ],
    turn: [
      ['Agora... o fogo escuta.', 'Now... the fire listens.'],
      ['Minha vez. Que os céus perdoem.', 'My turn. May heaven forgive.'],
      ['Eu vi impérios virarem cinza.', 'I have seen empires turn to ash.'],
      ['Silêncio. Estou lembrando do feitiço.', 'Silence. I am recalling the spell.'],
      ['O cajado acordou. Eu também.', 'The staff is awake. So am I.'],
    ],
    pass: [
      ['Vá. O tempo está comigo.', 'Go. Time is on my side.'],
      ['Já fiz o estrago necessário.', 'I have done the necessary damage.'],
      ['Sua vez. Escolha bem o erro.', 'Your turn. Choose your mistake well.'],
      ['Deixo a brasa acesa.', 'I leave the embers burning.'],
      ['Pense devagar. Eu envelheço melhor.', 'Think slowly. I age better.'],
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
    start: [
      ['Eu nunca recuei. Não sei como.', 'I never retreat. I never learned how.'],
      ['Traga o seu exército. Eu espero.', 'Bring your army. I will wait.'],
      ['Hoje a panela vai tocar.', 'Today, the pan will ring.'],
    ],
    turn: [
      ['Minha vez. Segurem os dentes.', 'My turn. Hold on to your teeth.'],
      ['De pé. Todos de pé.', 'On your feet. All of you.'],
      ['Agora o chão vai tremer.', 'Now the ground will shake.'],
      ['Eu bato. Depois eu penso.', 'I strike. Then I think.'],
      ['Avancem. Eu vou na frente.', 'Advance. I go first.'],
    ],
    pass: [
      ['Pronto. Tente me derrubar.', 'Done. Try to bring me down.'],
      ['Venha. Eu não saio daqui.', 'Come. I am not moving.'],
      ['Sua vez. Bata com vontade.', 'Your turn. Hit like you mean it.'],
      ['O escudo fica. Eu também.', 'The shield stays. So do I.'],
      ['Já bati. Agora, respiro.', 'I have struck. Now, I breathe.'],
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
    start: [
      ['Uma flecha. Um nome. O seu.', 'One arrow. One name. Yours.'],
      ['Diga onde dói. Eu miro.', 'Tell me where it hurts. I aim.'],
      ['Eu nunca erro. Só escolho tarde.', 'I never miss. I just choose late.'],
    ],
    turn: [
      ['Prendo o ar. Solto a corda.', 'I hold my breath. I loose.'],
      ['O vento parou. Por mim.', 'The wind stopped. For me.'],
      ['Minha vez. Não se mexa.', 'My turn. Do not move.'],
      ['Vejo você daqui. Vejo bem.', 'I see you from here. Clearly.'],
      ['A corda está tensa. Eu, não.', 'The string is tense. I am not.'],
    ],
    pass: [
      ['Corra. Eu dou a vantagem.', 'Run. I grant you the lead.'],
      ['A próxima já tem dono.', 'The next one has your name.'],
      ['Sua vez. Eu continuo mirando.', 'Your turn. I keep aiming.'],
      ['Guardo a flecha. Por enquanto.', 'I keep the arrow. For now.'],
      ['Respire. Enquanto pode.', 'Breathe. While you can.'],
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
  // Irmã Serafina: joined for the silence, was given the bell; heals also who did not ask
  PRIESTESS: {
    start: [
      ['O sino tocou. É por você.', 'The bell rang. It rings for you.'],
      ['Eu curo. Você vai precisar.', 'I heal. You will need it.'],
      ['Vim pelo silêncio. Faça silêncio.', 'I came for silence. Be silent.'],
    ],
    turn: [
      ['Fique quieto. Isto vai arder.', 'Hold still. This will sting.'],
      ['Minha vez. Ajoelhe-se.', 'My turn. Kneel.'],
      ['Ninguém morre. Eu não autorizei.', 'Nobody dies. I did not allow it.'],
      ['A luz chegou. Atrasada, mas chegou.', 'The light is here. Late, but here.'],
      ['De pé. Ainda não é hora.', 'Get up. It is not your hour.'],
    ],
    pass: [
      ['Pode errar. Eu perdoo depois.', 'Go on, sin. I forgive later.'],
      ['Bata. Eu tenho água benta.', 'Strike. I have holy water.'],
      ['Já rezei por você. Duas vezes.', 'I prayed for you. Twice.'],
      ['Sua vez. Confesse enquanto pode.', 'Your turn. Confess while you can.'],
      ['Ainda há velas acesas.', 'There are candles still burning.'],
    ],
    death: [
      ['Enfim... silêncio.', 'At last... silence.'],
      ['Quem... vai tocar o sino?', 'Who... will ring the bell?'],
      ['Cuidem... da galinha.', 'Look after... the chicken.'],
    ],
    victory: [
      ['Absolvido. Agora, vá embora.', 'Absolved. Now, leave.'],
      ['Milagre. Trabalhoso, mas milagre.', 'A miracle. Hard work, but a miracle.'],
      ['Eu curo até o seu orgulho.', 'I can heal even your pride.'],
    ],
  },
  // Lira Semitom: thrown out of eleven courts; nine still sing the chorus
  ENCHANTRESS: {
    start: [
      ['Silêncio na plateia. Vou começar.', 'Silence in the hall. I begin.'],
      ['Onze cortes me expulsaram. Entenda.', 'Eleven courts banished me. Understand why.'],
      ['Essa é nova. Ninguém sobreviveu.', 'This one is new. Nobody survived it.'],
    ],
    turn: [
      ['Minha vez. Ouçam bem.', 'My turn. Listen closely.'],
      ['Agora, o refrão.', 'Now, the chorus.'],
      ['A corda vibrou. Você também.', 'The string trembled. So did you.'],
      ['Desafinado. Como eu gosto.', 'Out of tune. As I like it.'],
      ['Mais uma. Ninguém pediu.', 'One more. Nobody asked.'],
    ],
    pass: [
      ['Pausa. Conte os compassos.', 'A rest. Count the bars.'],
      ['Sua vez. Não desafine.', 'Your turn. Stay in tune.'],
      ['Pode vaiar. Eu aproveito.', 'You may boo. I will use it.'],
      ['Eu espero o aplauso.', 'I will wait for the applause.'],
      ['O segundo ato é pior.', 'The second act is worse.'],
    ],
    death: [
      ['Sem... bis.', 'No... encore.'],
      ['Arrebentou... a última corda.', 'There goes... the last string.'],
      ['Alguém... anote a melodia.', 'Somebody... write the tune down.'],
    ],
    victory: [
      ['Obrigada. Não aceito flores.', 'Thank you. I do not take flowers.'],
      ['Cortina. Podem chorar.', 'Curtain. You may weep.'],
      ['A nota final era você.', 'The final note was you.'],
    ],
  },
}

/** The moments a hero speaks at. */
export const HERO_MOMENTS = ['start', 'turn', 'pass', 'death', 'victory']
