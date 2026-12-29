/*
 * What John and his ten rivals say in the matches of the Story mode, [pt, en], with the same rules as the
 * heroes' lines (heroes.js): the five moments, 2 to 7 words, said gravely, the English adapted and not
 * translated. Each one talks of what the story tells of him (utils/storyScenes.js). John is heard in
 * every chapter and has as many takes as a hero; a rival is met in one, and has fewer.
 */
export const STORY_LINES = {
  // Born without luck: he trains, he is ready for the worst and brings a spare shirt
  JOHN: {
    start: [
      ['Eu trouxe camisa reserva. Vamos.', 'I brought a spare shirt. Begin.'],
      ['Sorte eu não tenho. Tenho treino.', 'I have no luck. I have practice.'],
      ['Meu nome é Neverlucky. Acostume-se.', 'The name is Neverlucky. Remember it.'],
    ],
    turn: [
      ['Minha vez. Já ensaiei isto.', 'My turn. I have rehearsed this.'],
      ['Perdi mil vezes. Aprendi todas.', 'I lost a thousand times. I learned.'],
      ['Contra a sorte... um plano.', 'Against luck... a plan.'],
      ['Isto eu não deixo ao acaso.', 'I leave nothing to chance.'],
      ['Respira, John. Uma carta por vez.', 'Breathe, John. One card at a time.'],
    ],
    pass: [
      ['Pode jogar. Eu esperava o pior.', 'Go on. I expected the worst.'],
      ['Sua vez. A sorte é sua.', 'Your turn. The luck is yours.'],
      ['Fiz a minha parte. De pé.', 'I did my part. Still standing.'],
      ['Venha. Já caí de mais alto.', 'Come. I have fallen from higher.'],
      ['Agora dá tudo errado. Estou pronto.', 'Now it goes wrong. I am ready.'],
    ],
    death: [
      ['Mais uma... para a conta.', 'One more... for the count.'],
      ['Amanhã... eu acordo mais cedo.', 'Tomorrow... I wake up earlier.'],
      ['Quase. É sempre... quase.', 'Almost. It is always... almost.'],
    ],
    victory: [
      ['Não foi sorte. Nunca foi.', 'It was not luck. It never was.'],
      ['Pai... eu ganhei. Ganhei mesmo.', 'I won? Father... I won.'],
      ['Venci. Ninguém olhe para cima.', 'I won. Nobody look up.'],
    ],
  },
  // Téo: drowned once, by mistake, and kept the ferryman's coin
  TEO: {
    start: [
      ['A moeda já decidiu. Cara.', 'The coin has decided. Heads.'],
      ['Eu morri uma vez. Foi engano.', 'I died once. It was a mistake.'],
    ],
    turn: [
      ['Deu cara. Sempre dá cara.', 'Heads. Always heads.'],
      ['O barqueiro me deu troco.', 'The ferryman gave me change.'],
      ['Minha vez. Ouça a moeda cair.', 'My turn. Hear the coin fall.'],
      ['Os mortos apostam em mim.', 'The dead bet on me.'],
    ],
    pass: [
      ['Vá, primo. A moeda espera.', 'Go, cousin. The coin waits.'],
      ['Sua vez. Deve dar coroa.', 'Your turn. Tails, I imagine.'],
      ['Eu não penso. Ela pensa.', 'I do not think. It does.'],
      ['A água é fria, primo.', 'The water is cold, cousin.'],
    ],
    death: [
      ['Deu cara... e eu caí.', 'It was heads... and I fell.'],
      ['Barqueiro... sou eu de novo.', 'Ferryman... it is me again.'],
    ],
    victory: [
      ['Cara. Como sempre.', 'Heads. As ever.'],
      ['Até os mortos gostam de mim.', 'Even the dead like me.'],
    ],
  },
  // Duda: carved her die from the bone of the last one who complained
  DUDA: {
    start: [
      ['Um lugar só. Ele é meu.', 'One seat only. It is mine.'],
      ['Este dado já foi alguém.', 'This die was once somebody.'],
    ],
    turn: [
      ['Seis. Nem preciso olhar.', 'Six. I need not look.'],
      ['Ouça. O osso está rolando.', 'Listen. The bone is rolling.'],
      ['O dado gosta de mim.', 'The die is fond of me.'],
      ['Minha vez. Segure os seus ossos.', 'My turn. Hold on to your bones.'],
    ],
    pass: [
      ['Jogue. O caixão tem lugar.', 'Play. The coffin has room.'],
      ['Sua vez. Tente tirar um.', 'Your turn. Roll a one.'],
      ['O último que reclamou virou dado.', 'The last complainer became a die.'],
      ['Vá. Eu fico com a janela.', 'Go. I keep the window.'],
    ],
    death: [
      ['Deu seis... e não bastou.', 'It was six... and not enough.'],
      ['Guardem... os meus ossos.', 'Look after... my bones.'],
    ],
    victory: [
      ['Seis. A janela é minha.', 'Six. The window is mine.'],
      ['Você vai no teto.', 'You ride on the roof.'],
    ],
  },
  // Irmão Rafa: draws the tribute's name, blindfolded, and it is always the same one
  RAFA: {
    start: [
      ['A urna abriu. Reze baixo.', 'The urn is open. Pray quietly.'],
      ['Eram cem nomes. Saiu o seu.', 'A hundred names. Yours came out.'],
    ],
    turn: [
      ['A Sorte é cega. Eu ajudo.', 'Luck is blind. I help her.'],
      ['Vou sortear. Não respire.', 'I draw a name. Do not breathe.'],
      ['O papel já está escrito.', 'The paper is already written.'],
      ['Irmãos, de pé. Fomos sorteados.', 'Brothers, rise. We were drawn.'],
    ],
    pass: [
      ['Vá em paz. Por enquanto.', 'Go in peace. For now.'],
      ['A cripta espera. Sem pressa.', 'The crypt waits. No hurry.'],
      ['Sua vez, meu filho. Confesse.', 'Your turn, my son. Confess.'],
      ['É cansativo ser abençoado.', 'Being blessed is tiring.'],
    ],
    death: [
      ['A urna... estava vazia.', 'The urn... was empty.'],
      ['Tragam... a vassoura.', 'Bring me... the broom.'],
    ],
    victory: [
      ['Amém. E varra a cripta.', 'Amen. Now sweep the crypt.'],
      ['Premiado outra vez. Que cruz.', 'Chosen again. What a cross.'],
    ],
  },
  // Madre Sônia: thrown out of the convent for winning everything it owned
  SONIA: {
    start: [
      ['Três caveiras olham para você.', 'Three skulls are watching you.'],
      ['Sente-se, querido. Aposte a alma.', 'Sit, dear. Wager your soul.'],
    ],
    turn: [
      ['Puxo a alavanca. Deus que olhe.', 'I pull the lever. Heaven may watch.'],
      ['Caveira. Caveira. Caveira.', 'Skull. Skull. Skull.'],
      ['Minha vez. A casa não perde.', 'My turn. The house never loses.'],
      ['Pequei muito. Ganhei sempre.', 'I sinned often. I always won.'],
    ],
    pass: [
      ['Beba devagar. A caneca morde.', 'Drink slowly. The mug bites.'],
      ['Vá, querido. Eu conto as moedas.', 'Go, dear. I count the coins.'],
      ['Sua vez. O vinho já azedou.', 'Your turn. The wine has soured.'],
      ['Fui expulsa. Com o altar.', 'They expelled me. I kept the altar.'],
    ],
    death: [
      ['Quarenta anos... de pecado à toa.', 'Forty years... of sin, wasted.'],
      ['A casa... também perde.', 'The house... lost.'],
    ],
    victory: [
      ['As canecas ficam nos fundos.', 'The mugs are in the back.'],
      ['Três caveiras. A quarta é sua.', 'Three skulls. The fourth is yours.'],
    ],
  },
  // Inquisidor Acaso: always the third chalice; to study is heresy
  ACASO: {
    start: [
      ['Cinco cálices. Escolha sem pensar.', 'Five chalices. Choose without thinking.'],
      ['Estudar é heresia. Confesse.', 'Studying is heresy. Confess.'],
    ],
    turn: [
      ['O terceiro. É sempre o terceiro.', 'The third. Always the third.'],
      ['A dúvida queima bem.', 'Doubt burns well.'],
      ['Levantem-se. A prova começou.', 'Rise. The examination has begun.'],
      ['Eu não sei. Logo, acerto.', 'I know nothing. So I am right.'],
    ],
    pass: [
      ['Responda. A fogueira está acesa.', 'Answer. The pyre is lit.'],
      ['Sua vez. Quatro têm veneno.', 'Your turn. Four hold poison.'],
      ['Pense, herege. Vai doer.', 'Think, heretic. It will hurt.'],
      ['Anoto tudo. E queimo depois.', 'I note everything. Then burn it.'],
    ],
    death: [
      ['Reprovado... por um aluno.', 'Failed... by a pupil.'],
      ['Era... o quarto cálice.', 'It was... the fourth chalice.'],
    ],
    victory: [
      ['Reprovado. O fosso é ali.', 'You failed. The moat is there.'],
      ['Não estudei. Que fique escrito.', 'I never studied. Write that down.'],
    ],
  },
  // Fortuna: blind, sees how everything ends and always warns
  FORTUNA: {
    start: [
      ['Eu vejo... uma cova pequena.', 'I see... a small grave.'],
      ['Seu destino chegou antes.', 'Your fate arrived before you.'],
    ],
    turn: [
      ['A próxima carta é a Morte.', 'The next card is Death.'],
      ['Sou cega. Ainda assim, vejo.', 'I am blind. Still, I see.'],
      ['As cartas sussurram o seu nome.', 'The cards whisper your name.'],
      ['Já vi este turno. Dói.', 'I saw this turn. It hurts.'],
    ],
    pass: [
      ['Pode jogar. Eu já vi tudo.', 'Play. I have seen it.'],
      ['Eu avisei. Eu sempre aviso.', 'I warned you. I always do.'],
      ['Vejo um erro. É o seu.', 'I see a mistake. It is yours.'],
      ['Vá. O corvo faz mira.', 'Go. The raven takes aim.'],
    ],
    death: [
      ['As cartas... mentiram para mim.', 'The cards... lied to me.'],
      ['Vejo... nada. Enfim.', 'I see... nothing. At last.'],
    ],
    victory: [
      ['Estava escrito. Eu li antes.', 'It was written. I read ahead.'],
      ['A Morte agradece a visita.', 'Death thanks you for the visit.'],
    ],
  },
  // Barão da Roda: the executioner whose wheel stops at black, seventeen; he keeps James's eye
  BARAO: {
    start: [
      ['A roda conhece o seu sangue.', 'The wheel knows your blood.'],
      ['O olho dele está num vidro.', 'I keep his eye in a jar.'],
    ],
    turn: [
      ['Preto. Dezessete.', 'Black. Seventeen.'],
      ['A roda gira. Alguém grita.', 'The wheel turns. Somebody screams.'],
      ['Façam as apostas. E as preces.', 'Place your bets. And your prayers.'],
      ['Dobro ou cabeça. Eu dobro.', 'Double or head. I double.'],
    ],
    pass: [
      ['Aposte, garoto. Eu tenho vidros.', 'Bet, boy. I have more jars.'],
      ['Sua vez. A corda não cansa.', 'Your turn. The rope never tires.'],
      ['Pode vir. Meu machado espera.', 'Go. The axe is resting.'],
      ['Vinte e seis anos. Dezessete.', 'Twenty-six years. Seventeen.'],
    ],
    death: [
      ['A minha roda... me escolheu.', 'The wheel... stopped at me.'],
      ['Vermelho... Nunca deu vermelho.', 'Red... It never came red.'],
    ],
    victory: [
      ['O filho caiu como o pai.', 'Like father, like son.'],
      ['Escolha o vidro. Eu espero.', 'Choose your jar. I will wait.'],
    ],
  },
  // Gêmeos do Trevo: each sentence is said by the other one (casting.js: second); one of them is dead, or not
  TREVO: {
    start: [
      ['Olha, o amaldiçoado. O amaldiçoado, olha.', 'Look, the cursed boy. The cursed boy.'],
      ['Um de nós morreu. Deu empate.', 'One of us died. A tie.'],
    ],
    turn: [
      ['Nossa vez. Vez nossa.', 'Our turn. Turn, ours.'],
      ['Quatro folhas. Folhas, quatro.', 'Four leaves. Leaves, four.'],
      ['Eu ataco. Eu também.', 'I attack. So do I.'],
      ['A floresta acordou. Com fome.', 'The forest is awake. And hungry.'],
    ],
    pass: [
      ['Sua vez. Vez sua.', 'Your turn. Turn, yours.'],
      ['Não durma aqui. Ninguém acorda.', 'Do not sleep here. Nobody wakes.'],
      ['Ele espirra. Ele erra.', 'He sneezes. He misses.'],
      ['Esperamos. Um de cada lado.', 'We wait. One on each side.'],
    ],
    death: [
      ['A gente perdeu? Perdeu a gente?', 'Did we lose? Lose, did we?'],
      ['Morri eu? Ou foi você?', 'Did I die? Or did you?'],
    ],
    victory: [
      ['Ganhei. Não, ganhei eu.', 'I won. No, I won.'],
      ['Mais um trevo. Mais uma cova.', 'One more clover. One more grave.'],
    ],
  },
  // Sir Vitor: began yesterday, tripped on a sword and it slew a dragon
  VITOR: {
    start: [
      ['Comecei ontem. Já sou invicto.', 'I began yesterday. Undefeated already.'],
      ['Matei um dragão. Sem querer.', 'I slew a dragon. By accident.'],
    ],
    turn: [
      ['Eu preciso. A carta vem.', 'I need it. The card comes.'],
      ['Golpe perfeito. De novo.', 'A perfect blow. Again.'],
      ['Minha vez. Cuidado com o brilho.', 'My turn. Mind the glare.'],
      ['Treinar? Eu nasci pronto.', 'Train? I was born ready.'],
    ],
    pass: [
      ['Vá, camponês. Canse-se.', 'Go, peasant. Tire yourself.'],
      ['Nem suei. Não sei suar.', 'No sweat. I never learned how.'],
      ['Sua vez. Tente riscar a armadura.', 'Your turn. Try scratching the armour.'],
      ['Espero. A vitória me conhece.', 'I wait. Victory knows me.'],
    ],
    death: [
      ['O elmo... rachou.', 'My helm... cracked.'],
      ['Então isto... é perder.', 'So this... is losing.'],
    ],
    victory: [
      ['Invicto. Que monotonia.', 'Undefeated. How dull.'],
      ['Nasça com sorte, camponês.', 'Be born lucky, peasant.'],
    ],
  },
  // Rei Fortunato: seventy-seven years without losing anything, not even a key
  FORTUNATO: {
    start: [
      ['Nasci num eclipse. Ajoelhe-se.', 'I was born in an eclipse. Kneel.'],
      ['Não sei as regras. Venço.', 'I never learned the rules. I win.'],
    ],
    turn: [
      ['Vinte. Que surpresa.', 'Twenty. What a surprise.'],
      ['O sol sai da frente.', 'The sun steps aside.'],
      ['O reino inteiro prende o ar.', 'The whole kingdom holds its breath.'],
      ['Setenta e sete anos. Nenhuma derrota.', 'Seventy-seven years. Not one defeat.'],
    ],
    pass: [
      ['Jogue. Acordem-me no fim.', 'Play. Wake me at the end.'],
      ['Seu pai suava mais.', 'Your father sweated more.'],
      ['Sete venenos. Continuo sentado.', 'Seven poisons. I remain seated.'],
      ['Sua vez. A coroa não cai.', 'Your turn. The crown never falls.'],
    ],
    death: [
      ['Apagaram... o meu eclipse.', 'They put out... my eclipse.'],
      ['Eu... perdi? Que coisa horrível.', 'I... lost? What a horrible thing.'],
    ],
    victory: [
      ['Vinte. Outra vez vinte.', 'Twenty. Twenty again.'],
      ['A Sorte é minha esposa.', 'Luck is my wife.'],
    ],
  },
}
