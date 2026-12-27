/*
 * What the units say: two takes for each moment, [pt, en], 2 to 7 words, from each card's own story
 * (its flavor in utils/cards.js). entry: as it arrives (up to 2 s); attack: as it strikes (up to
 * 0.8 s: two or three words); action: a cleric's, which heals instead of striking; death: as it falls
 * (up to 1.5 s). The common cards are half threat and half irony; the legendary ones almost only dark.
 */
export const CARD_LINES = {
  /* ── Light, cost 1 ─────────────────────────────────────────── */
  p1_001: { // Velho Broquel: forty years a squire, outlived the three knights he served
    entry: [['Mais um cavaleiro para enterrar.', 'Another knight to bury.'], ['Quarenta anos. Ainda de pé.', 'Forty years. Still standing.']],
    attack: [['Com licença.', 'Pardon me.'], ['Devagar e firme.', 'Slow and sure.']],
    death: [['Enfim... folga.', 'Finally... a day off.'], ['Avise o próximo.', 'Warn the next one.']],
  },
  p1_002: { // Fundeiro da Vila: started on the village windows
    entry: [['Trouxe pedras. E desculpas.', 'Brought stones. And apologies.'], ['Já quebrei coisa pior.', "I've broken worse."]],
    attack: [['Pelo vidraceiro!', 'For the glazier!'], ['Olha o elmo!', 'Mind the helmet!']],
    death: [['Minha mãe... vai brigar.', 'Mother... will be cross.'], ['Errei... a janela.', 'Missed... the window.']],
  },
  p1_003: { // Irmão Esmoler: shares the bread, almost always evenly
    entry: [['Há pão. Não muito.', "There's bread. Not much."], ['Cada um recebe sua parte.', 'Everyone gets a share.']],
    action: [['Coma. É o último.', "Eat. It's the last."], ['Metade para você.', 'Half for you.']],
    death: [['Fiquem... com o resto.', 'Keep... the rest.'], ['O pão... era meu.', 'That bread... was mine.']],
  },
  p1_031: { // Batedora da Névoa: nobody sees her coming, only the arrow
    entry: [['Vocês não me viram.', 'You never saw me.'], ['A névoa fala por mim.', 'The mist speaks for me.']],
    attack: [['Daqui, da névoa.', 'From the mist.'], ['Nem um som.', 'Not a sound.']],
    death: [['Agora... me viram.', 'Now... you see me.'], ['A névoa... levanta.', 'The mist... lifts.']],
  },
  p1_049: { // Noviço Copista: copies the holy books by hand, the mistakes too
    entry: [['Copiei tudo. Quase certo.', 'Copied it all. Mostly right.'], ['Capítulo um: vocês perdem.', 'Chapter one: you lose.']],
    action: [['Está escrito assim.', 'It is so written.'], ['Errata: você vive.', 'Erratum: you live.']],
    death: [['Faltou... uma página.', 'A page... was missing.'], ['Fim... com erro.', 'The end... misspelled.']],
  },

  /* ── Darkness, cost 1 ──────────────────────────────────────── */
  p2_001: { // Esqueleto Errante: loses his head easily, then throws it at you
    entry: [['Tenho ossos de sobra.', 'Got bones to spare.'], ['Cabeça no lugar. Por ora.', "Head's on. For now."]],
    attack: [['Segure isto.', 'Hold this.'], ['Nada pessoal!', 'Nothing personal!']],
    death: [['Pegue... minha cabeça.', 'Catch... my head.'], ['Lá vou eu... de novo.', 'Here I go... again.']],
  },
  p2_002: { // Goblin da Zarabatana: poisoned darts, never washed the pipe
    entry: [['Não lavei. Nunca lavo.', 'Never washed it. Never will.'], ['Um sopro. Só um.', 'One breath. Just one.']],
    attack: [['Respire fundo.', 'Breathe deep.'], ['Pegou em você?', 'Did that sting?']],
    death: [['Engoli... o dardo.', 'Swallowed... the dart.'], ['Devia... ter lavado.', "Should've... washed it."]],
  },
  p2_003: { // Acólito Morto-Vivo: still carries the candle of his own funeral mass
    entry: [['Vim à minha própria missa.', 'Came to my own mass.'], ['Ainda acendo a vela.', 'Still lighting my candle.']],
    action: [['Levante. Eu levantei.', 'Get up. I did.'], ['A morte passa.', 'Death wears off.']],
    death: [['Outra missa... que pena.', 'Another mass... pity.'], ['Apaguem... a vela.', 'Snuff... the candle.']],
  },
  p2_031: { // Saqueador Goblin: steals first and never asks
    entry: [['O seu agora é meu.', 'Yours is mine now.'], ['Perguntas? Nunca.', 'Questions? Never.']],
    attack: [['Isso é meu!', 'That is mine!'], ['Muito obrigado!', 'Much obliged!']],
    death: [['Pode... ficar com tudo.', 'Keep... all of it.'], ['Devolvo... prometo.', "I'll return it... promise."]],
  },
  p2_049: { // Escriba Necrótico: writes in squid ink, the squid did not consent
    entry: [['Tinta fresca. A lula discorda.', 'Fresh ink. The squid objects.'], ['Anoto o seu nome.', 'Writing your name down.']],
    action: [['Erro corrigido.', 'Error corrected.'], ['Reescrevo sua sorte.', 'Rewriting your luck.']],
    death: [['Assinado... e selado.', 'Signed... and sealed.'], ['A lula... venceu.', 'The squid... wins.']],
  },
  /* ── Light, the rest (phase 3) ─────────────────────────────── */
  p1_004: { // Escudeiro Afoito: arrives before the order, sometimes before the enemy
    entry: [['Cheguei! Era agora, né?', 'Here! It was now, right?'], ['Ninguém mandou. Vim mesmo.', 'Nobody sent me. I came.']],
    attack: [['Antes da ordem!', 'Before the order!'], ['Já fui!', 'Already gone!']],
    death: [['Cedo... demais.', 'Too... early.'], ['Agora espero... a ordem.', 'Now I wait... for orders.']],
  },
  p1_005: { // Besteira da Torre: nobody questions her aim, not twice
    entry: [['Pergunte da mira. Uma vez.', 'Ask about my aim. Once.'], ['A torre é minha.', 'The tower is mine.']],
    attack: [['Uma vez só.', 'Only once.'], ['Na testa.', 'Right between.']],
    death: [['Alguém... questionou.', 'Someone... asked.'], ['Errei... a segunda.', 'Missed... the second.']],
  },
  p1_007: { // Irmã Muralha: prays with both hands and blocks with the rest
    entry: [['Rezo e seguro. Ao mesmo tempo.', 'I pray and hold. Both.'], ['Atrás de mim, por favor.', 'Behind me, please.']],
    action: [['Amém. Segure firme.', 'Amen. Hold fast.'], ['Uma reza, um curativo.', 'A prayer, a bandage.']],
    death: [['A muralha... cede.', 'The wall... gives.'], ['Rezem... sem mim.', 'Pray... without me.']],
  },
  p1_006: { // Ferreira da Muralha: forged her shield, the gate and her son-in-law's patience
    entry: [['Eu forjei esse portão.', 'I forged that gate.'], ['Paciência é aço, também.', 'Patience is steel, too.']],
    attack: [['Martelo nele.', 'Hammer it.'], ['Bem temperado.', 'Well tempered.']],
    death: [['Avisem... o genro.', 'Tell... my son-in-law.'], ['Esfriou... a forja.', 'The forge... went cold.']],
  },
  p1_008: { // Sargento Saraivada: shoots at the sky and lets gravity choose
    entry: [['A gravidade está comigo.', 'Gravity is on my side.'], ['Olhem para cima. Tarde.', 'Look up. Too late.']],
    attack: [['Lá vai chuva.', 'Here comes rain.'], ['Gravidade, escolha.', 'Gravity, choose.']],
    death: [['A gravidade... me escolheu.', 'Gravity... picked me.'], ['Caiu... a última.', 'The last one... fell.']],
  },
  p1_009: { // Madre Confessora: knows the sins of the whole village, yours too
    entry: [['Conheço os seus pecados.', 'I know your sins.'], ['Confesse. Eu já sei.', 'Confess. I already know.']],
    action: [['Está perdoado. Por ora.', 'Forgiven. For now.'], ['Respire. Eu anoto.', 'Breathe. I take notes.']],
    death: [['Levo... os segredos.', 'I take... the secrets.'], ['Ninguém... me confessou.', 'Nobody... confessed me.']],
  },
  p1_010: { // Cavaleiro Polido: the armour shines so the enemies miss
    entry: [['Vejam o meu reflexo.', 'Behold my reflection.'], ['Brilho é uma virtude.', 'Shine is a virtue.']],
    attack: [['Ofusca, não?', 'Dazzling, no?'], ['Sem arranhar.', 'Mind the polish.']],
    death: [['Arranhou... a armadura.', 'You scratched... the armour.'], ['Perdeu... o brilho.', 'The shine... is gone.']],
  },
  p1_011: { // Barbeiro Sangrador: barber, surgeon and archer, paid in blood
    entry: [['Barba, corte ou sangria?', 'Shave, cut or bleeding?'], ['Pagamento adiantado, em sangue.', 'Payment up front, in blood.']],
    attack: [['Só uma sangria.', 'Just a bleed.'], ['Fica a conta.', 'On your tab.']],
    death: [['Fechem... a barbearia.', 'Close... the shop.'], ['Cobrei... barato.', 'I charged... too little.']],
  },
  p1_012: { // Padre Unguento: if it stings, it is healing
    entry: [['Trouxe unguento. Vai arder.', 'Brought ointment. It stings.'], ['Quem está machucado? Ótimo.', "Who's hurt? Splendid."]],
    action: [['Arde? Está curando.', 'Stings? It is healing.'], ['Mais um pouco. Insisto.', 'A little more. I insist.']],
    death: [['Isso... arde.', 'That... stings.'], ['Passem... o unguento.', 'Pass... the ointment.']],
  },
  p1_013: { // Capitã do Clarim: when she shouts, even fear falls in line
    entry: [['Em forma! Inclusive o medo.', 'Fall in! Fear included.'], ['Ouviram o clarim? Ótimo.', 'Heard the horn? Good.']],
    attack: [['Avante, todos!', 'Forward, now!'], ['Em formação!', 'Form up!']],
    death: [['Toquem... a retirada.', 'Sound... the retreat.'], ['O clarim... cala.', 'The horn... falls silent.']],
  },
  p1_014: { // Mestre da Pólvora: his will says one word, stand back
    entry: [['Afastem-se. Está no testamento.', "Stand back. It's in my will."], ['Ninguém acenda nada.', 'Nobody light anything.']],
    attack: [['Para trás!', 'Stand clear!'], ['Pavio curto.', 'Short fuse.']],
    death: [['Eu avisei... afastem-se.', 'I said... stand back.'], ['Leiam... o testamento.', 'Read... the will.']],
  },
  p1_015: { // Bispo Baluarte: nobody passes without the whole sermon
    entry: [['O sermão começa agora.', 'The sermon begins now.'], ['Ninguém passa. Ninguém sai.', 'Nobody passes. Nobody leaves.']],
    action: [['Primeiro, o sermão.', 'First, the sermon.'], ['Ouça e cure-se.', 'Listen, and be healed.']],
    death: [['O sermão... acabou.', 'The sermon... is over.'], ['Faltou... a conclusão.', 'I missed... the conclusion.']],
  },
  p1_016: { // Duque Desenfreado: bought the best horse, the brake came later
    entry: [['Alguém viu o freio?', 'Has anyone seen the brake?'], ['O melhor cavalo do reino.', 'The finest horse in the realm.']],
    attack: [['Não para!', "It won't stop!"], ['Abram caminho!', 'Make way!']],
    death: [['Devia... ter comprado o freio.', 'Should have... bought the brake.'], ['Parou... finalmente.', 'It stopped... at last.']],
  },
  p1_017: { // Vigia Invisível: nobody saw him arrive, nor pay
    entry: [['Estou aqui há horas.', "I've been here for hours."], ['Ninguém me viu. Nem pagar.', 'Nobody saw me. Nor pay.']],
    attack: [['Por trás.', 'From behind.'], ['Surpresa, então.', 'Surprise, then.']],
    death: [['Agora... sou visto.', 'Now... I am seen.'], ['A conta... fica aberta.', 'The tab... stays open.']],
  },
  p1_018: { // Abade Arquivista: lent a book in 1132, still counts the interest
    entry: [['Alguém me deve um livro.', 'Someone owes me a book.'], ['Os juros estão anotados.', 'The interest is recorded.']],
    action: [['Arquivado e curado.', 'Filed, and healed.'], ['Devolva com juros.', 'Return it with interest.']],
    death: [['Cobrem... os juros.', 'Collect... the interest.'], ['O livro... nunca voltou.', 'The book... never came back.']],
  },
  p1_019: { // Marechala de Ferro: never stepped back, the knee no longer bends either
    entry: [['Não recuo. Não consigo.', "I don't retreat. I can't."], ['Um passo. Para frente.', 'One step. Forward.']],
    attack: [['Sem recuar.', 'No retreat.'], ['Fiquem firmes.', 'Stand firm.']],
    death: [['Nem agora... recuo.', 'Not even now... I yield.'], ['O joelho... enfim dobra.', 'The knee... finally bends.']],
  },
  p1_020: { // Senhora das Tormentas: never wrong about the weather, she makes it
    entry: [['Previsão: tempestade em você.', 'Forecast: storm over you.'], ['Tragam guarda-chuva. Não adianta.', "Bring umbrellas. It won't help."]],
    attack: [['Lá vem trovão.', 'Thunder now.'], ['Raio certeiro.', 'Clean strike.']],
    death: [['Céu... limpo.', 'Clear... skies.'], ['A tormenta... passou.', 'The storm... has passed.']],
  },
  p1_021: { // Santa Paciência: three thousand miracles, two thousand were the choir
    entry: [['Paciência. Muita paciência.', 'Patience. A great deal of it.'], ['Mais um milagre. Suspiro.', 'Another miracle. Sigh.']],
    action: [['Milagre número três mil.', 'Miracle number three thousand.'], ['Respire. Eu aguento.', 'Breathe. I can bear it.']],
    death: [['Finalmente... silêncio.', 'Finally... quiet.'], ['O coro... venceu.', 'The choir... won.']],
  },
  p1_022: { // Barão de Sangue: opens his way in battles and queues alike
    entry: [['Com licença. Não peço duas vezes.', "Excuse me. I don't ask twice."], ['Fila? Que fila?', 'Queue? What queue?']],
    attack: [['Com licença.', 'Excuse me.'], ['Saia da frente.', 'Out of my way.']],
    death: [['Furaram... a minha fila.', 'Someone... cut my queue.'], ['Sangue... meu, desta vez.', 'Blood... mine, this time.']],
  },
  p1_023: { // Dragão Usurário: hoards gold, cards and grudges, all with interest
    entry: [['Tudo rende juros. Até você.', 'Everything earns interest. You too.'], ['Vim cobrar a dívida.', 'I came to collect.']],
    attack: [['Juros compostos.', 'Compound interest.'], ['Pague agora.', 'Pay up now.']],
    death: [['A dívida... continua.', 'The debt... remains.'], ['Meu ouro... contem.', 'My gold... count it.']],
  },
  p1_029: { // Oráculo Implacável: you asked, that was your mistake
    entry: [['Você perguntou. Que pena.', 'You asked. A pity.'], ['Já sei como termina.', 'I know how it ends.']],
    action: [['Eu previ isso.', 'I foresaw this.'], ['Seu futuro: curado.', 'Your future: healed.']],
    death: [['Isso... eu previ.', 'This... I foresaw.'], ['Não perguntei... a mim.', 'I never asked... myself.']],
  },
  p1_024: { // Colosso de Bronze: bronze outside, two dwarves and many levers inside
    entry: [['Bronze. Só bronze. Nada dentro.', 'Bronze. Only bronze. Nothing inside.'], ['Puxe a alavanca da esquerda.', 'Pull the left lever.']],
    attack: [['Puxa a alavanca!', 'Lever, now!'], ['Pisa nele.', 'Step on it.']],
    death: [['Abandonar... o colosso!', 'Abandon... the colossus!'], ['Era a outra... alavanca.', 'It was the other... lever.']],
  },
  p1_025: { // Fênix Rancorosa: died yesterday and the day before, remembers each killer
    entry: [['Voltei. Lembro de você.', 'I am back. I remember you.'], ['Morri ontem. Anotei nomes.', 'Died yesterday. Took names.']],
    attack: [['Por ontem.', 'For yesterday.'], ['Lembra de mim?', 'Remember me?']],
    death: [['Até amanhã.', 'See you tomorrow.'], ['Anote... o seu nome.', 'Writing... your name down.']],
  },
  p1_026: { // Anjo da Vigília: never sleeps, the halo asked for a day off
    entry: [['Não durmo. Nunca durmo.', 'I do not sleep. Ever.'], ['Vigio. A auréola reclama.', 'I keep watch. The halo complains.']],
    action: [['Velo por você.', 'I watch over you.'], ['Mais uma noite em claro.', 'Another sleepless night.']],
    death: [['Enfim... dormir.', 'At last... sleep.'], ['A auréola... folga.', 'The halo... gets its day off.']],
  },
  p1_027: { // Rei por Acaso: crowned by mistake, ruled so well nobody dared correct it
    entry: [['Coroado por engano. Ajoelhem.', 'Crowned by mistake. Kneel.'], ['Ninguém corrigiu. Nem vai.', 'Nobody corrected it. Nor will.']],
    attack: [['Pelo reino!', 'For the realm!'], ['Decreto real.', 'Royal decree.']],
    death: [['Corrijam... o engano.', 'Correct... the mistake.'], ['O reino... é de vocês.', 'The realm... is yours.']],
  },
  p1_028: { // Robina das Mil Setas: Dom Robinaldo's cousin, the one who hits
    entry: [['Sou a prima que acerta.', 'I am the cousin who hits.'], ['Mil setas. Mil alvos.', 'A thousand arrows. A thousand marks.']],
    attack: [['Acertei, claro.', 'Hit, of course.'], ['Sem errar.', 'No misses.']],
    death: [['Avisem... o primo.', 'Tell... my cousin.'], ['Errei... uma.', 'I missed... one.']],
  },
  p1_030: { // Alta Sacerdotisa: raised a whole army and billed each one for mass
    entry: [['Levantem-se. A missa é paga.', 'Rise. Mass is not free.'], ['Ressuscito. Depois cobro.', 'I raise. Then I bill.']],
    action: [['De pé. Está na conta.', 'Up. It goes on your tab.'], ['Mais uma missa cobrada.', 'Another mass billed.']],
    death: [['Quem... me ressuscita?', 'Who... raises me?'], ['A missa... está paga.', 'The mass... is paid.']],
  },
  p1_032: { // Lâmina de Aluguel: fights for whoever pays more, today it is you
    entry: [['Hoje sou seu. Por hoje.', 'Today I am yours. Today.'], ['Pagamento primeiro, lealdade depois.', 'Pay first. Loyalty later.']],
    attack: [['Serviço pago.', 'Paid in full.'], ['Nada pessoal.', 'Nothing personal.']],
    death: [['Paguem... a viúva.', 'Pay... my widow.'], ['Não valia... o preço.', 'Not worth... the fee.']],
  },
  p1_033: { // Corista da Capela: sings so loud the troops march just to get away
    entry: [['Lá-lá-lá. Marchem.', 'La-la-la. March.'], ['Uma canção para vocês.', 'A song for you all.']],
    action: [['Uma nota de cura.', 'A healing note.'], ['Cante comigo. Não?', 'Sing with me. No?']],
    death: [['A última... nota.', 'The final... note.'], ['Desafinei... enfim.', 'Off key... at last.']],
  },
  p1_034: { // Batedor Real: comes back from each mission with a map and a rumour
    entry: [['Trouxe um mapa e um boato.', 'Brought a map and a rumour.'], ['O boato é sobre você.', 'The rumour is about you.']],
    attack: [['Rota marcada.', 'Route marked.'], ['Achei você.', 'Found you.']],
    death: [['O boato... era verdade.', 'The rumour... was true.'], ['Sem mapa... para isso.', 'No map... for this.']],
  },
  p1_035: { // Sentinela do Portão: swore nobody would pass, collects the toll even dead
    entry: [['Ninguém passa sem pagar.', 'Nobody passes without paying.'], ['O pedágio subiu.', 'The toll went up.']],
    attack: [['Paga o pedágio!', 'Toll, please!'], ['Não passa.', 'You shall not.']],
    death: [['Ainda... cobro o pedágio.', 'I still... collect the toll.'], ['Passou... sem pagar.', 'You passed... without paying.']],
  },
  p1_036: { // Abadessa de Aço: heals with one hand, holds the mace with the other
    entry: [['Uma mão cura. A outra não.', 'One hand heals. The other does not.'], ['Escolham a mão.', 'Choose a hand.']],
    action: [['A mão boa.', 'The kind hand.'], ['Cure-se. Rápido.', 'Be healed. Quickly.']],
    death: [['Larguei... a maça.', 'I dropped... the mace.'], ['As duas mãos... cansaram.', 'Both hands... are tired.']],
  },
  p1_037: { // Cavaleiro da Alvorada: comes with the sun at his back, nobody can aim
    entry: [['O sol está atrás de mim.', 'The sun is at my back.'], ['Mirem. Se conseguirem.', 'Take aim. If you can.']],
    attack: [['Com o sol!', 'With the dawn!'], ['Fiquem cegos.', 'Be blinded.']],
    death: [['Anoitece... cedo.', 'Night falls... early.'], ['O sol... se pôs.', 'The sun... has set.']],
  },
  p1_038: { // Caçadora Carmesim: hunts monsters for thirty years, they tell it differently
    entry: [['Trinta anos de caça.', 'Thirty years of hunting.'], ['Os monstros contam diferente.', 'The monsters tell it differently.']],
    attack: [['Monstro abatido.', 'Monster down.'], ['Mais um troféu.', 'Another trophy.']],
    death: [['A versão... dos monstros.', "The monsters' version... wins."], ['Fui... caçada.', 'I was... hunted.']],
  },
  p1_039: { // Inquisidor Solar: absolves all sins, sometimes with the sinner
    entry: [['Todos estão absolvidos. Quase.', 'All are absolved. Almost.'], ['Confessem. A luz aguarda.', 'Confess. The light awaits.']],
    action: [['Absolvido. Por enquanto.', 'Absolved. For now.'], ['A luz cura. E queima.', 'The light heals. And burns.']],
    death: [['Absolvam-me... depressa.', 'Absolve me... quickly.'], ['A luz... se apaga.', 'The light... goes out.']],
  },
  p1_040: { // Grão-Mestre da Ordem: more scars than medals, more medals than teeth
    entry: [['Mais cicatrizes que dentes.', 'More scars than teeth.'], ['A Ordem chegou.', 'The Order has come.']],
    attack: [['Pela Ordem.', 'For the Order.'], ['Mais uma cicatriz.', 'Another scar.']],
    death: [['A Ordem... continua.', 'The Order... endures.'], ['Uma última... medalha.', 'One last... medal.']],
  },
  p1_050: { // Arqueira da Ameia: behind the battlement nobody hits her, she hits everyone
    entry: [['Atrás da ameia. Sempre.', 'Behind the battlement. Always.'], ['Ninguém me acerta daqui.', 'Nobody hits me up here.']],
    attack: [['Da ameia.', 'From the wall.'], ['Alvo fácil.', 'Easy mark.']],
    death: [['Alguém... me acertou.', 'Someone... hit me.'], ['Saí... da ameia.', 'I left... the wall.']],
  },
  p1_051: { // Guarda do Portão: nobody passes, not even lunch
    entry: [['Ninguém passa. Nem o almoço.', 'Nobody passes. Not even lunch.'], ['Ordens são ordens.', 'Orders are orders.']],
    attack: [['Alto lá!', 'Halt there!'], ['Volte já!', 'Turn back!']],
    death: [['Deixem... passar o almoço.', 'Let... the lunch through.'], ['Abandonei... o posto.', 'I left... my post.']],
  },
  p1_052: { // Lanceiro Veterano: thirty years of cavalry, the horse is twenty
    entry: [['Trinta anos. O cavalo, vinte.', 'Thirty years. The horse, twenty.'], ['Ainda sei o caminho.', 'I still know the way.']],
    attack: [['Lança em riste.', 'Lance down.'], ['Carga, agora!', 'Charge, now!']],
    death: [['Cuidem... do cavalo.', 'Look after... the horse.'], ['Trinta anos... bastam.', 'Thirty years... is enough.']],
  },
  p1_053: { // Irmã da Misericórdia: does not ask which side, only where it hurts
    entry: [['Onde dói? Só isso importa.', 'Where does it hurt? Only that.'], ['Não pergunto de que lado.', 'I never ask whose side.']],
    action: [['Aqui dói?', 'Hurts here?'], ['Pronto. Respire.', 'There. Breathe.']],
    death: [['Agora... dói em mim.', 'Now... it hurts me.'], ['Alguém... me cure.', 'Someone... heal me.']],
  },
  p1_054: { // Mestre Balestreiro: taught half the realm to shoot, the other half was the target
    entry: [['Hoje vocês são a aula.', 'Today you are the lesson.'], ['Metade aprendeu. Metade foi alvo.', 'Half learned. Half were targets.']],
    attack: [['Primeira lição.', 'Lesson one.'], ['Prestem atenção.', 'Pay attention.']],
    death: [['Fim... da aula.', 'Class... dismissed.'], ['Virei... a outra metade.', 'I became... the other half.']],
  },
  p1_055: { // Paladino Juramentado: swore to protect the weak, the weak thank him from afar
    entry: [['Jurei proteger os fracos.', 'I swore to protect the weak.'], ['Os fracos, ao longe, agradecem.', 'The weak thank me. From afar.']],
    attack: [['Pelo juramento!', 'By my oath!'], ['Em nome deles.', 'In their name.']],
    death: [['Cumpri... o juramento.', 'I kept... my oath.'], ['Os fracos... nem vieram.', 'The weak... never came.']],
  },
  /* ── Darkness, the rest (phase 3) ──────────────────────────── */
  p2_004: { // Zumbi Arrastado: rose from the grave and asked for five more minutes
    entry: [['Mais cinco minutos. Por favor.', 'Five more minutes. Please.'], ['Acordei. Contra a vontade.', 'I woke up. Against my will.']],
    attack: [['Já vou, já vou.', 'Coming, coming.'], ['Arrasto e mordo.', 'Drag and bite.']],
    death: [['Enfim... os cinco minutos.', 'Finally... five minutes.'], ['De volta... para a cama.', 'Back... to bed.']],
  },
  p2_005: { // Aranha Tecelã: weaves webs in the castle beams, the castle is hers now
    entry: [['O castelo agora é meu.', 'The castle is mine now.'], ['Cuidado com as vigas.', 'Mind the rafters.']],
    attack: [['Presa na teia.', 'Caught in the web.'], ['Fique quieta.', 'Hold still.']],
    death: [['A teia... rasgou.', 'The web... tore.'], ['Vou tecer... outro castelo.', "I'll weave... another castle."]],
  },
  p2_007: { // Corvo Escrivão: writes your last words before you say them
    entry: [['Já anotei suas últimas palavras.', 'Your last words are written.'], ['Não precisa falar. Eu escrevo.', 'No need to speak. I write.']],
    action: [['Anotado e curado.', 'Noted, and mended.'], ['Mais uma página.', 'Another page.']],
    death: [['Minhas últimas... já anotei.', 'My last words... already written.'], ['Fim... do capítulo.', 'End... of chapter.']],
  },
  p2_006: { // Orc Berserker: counted to three to calm down, he only counts to two
    entry: [['Um. Dois. Pronto.', 'One. Two. Done.'], ['Contem até três. Eu não sei.', "Count to three. I can't."]],
    attack: [['Um, dois!', 'One, two!'], ['Sem três!', 'No three!']],
    death: [['Qual vem... depois do dois?', 'What comes... after two?'], ['Calmo... agora.', 'Calm... now.']],
  },
  p2_008: { // Vampira da Corte: the kiss is on the house, the blood goes on the bill
    entry: [['O beijo é cortesia.', 'The kiss is on the house.'], ['O sangue vai na conta.', 'The blood goes on the bill.']],
    attack: [['Só um gole.', 'Just a sip.'], ['Na conta.', 'On your bill.']],
    death: [['Fechem... a conta.', 'Close... the bill.'], ['Que falta... de cortesia.', 'How... discourteous.']],
  },
  p2_009: { // Necromante Insone: wakes the dead and then complains about the noise
    entry: [['Acordem. E sem barulho.', 'Wake up. And quietly.'], ['Ninguém dorme aqui.', 'Nobody sleeps here.']],
    action: [['De pé, em silêncio.', 'Up, in silence.'], ['Levante. Sem gemer.', 'Rise. No groaning.']],
    death: [['Finalmente... vou dormir.', 'Finally... I sleep.'], ['Que barulho... é esse?', 'What... is that noise?']],
  },
  p2_010: { // Cavaleiro do Breu: lost his head and still looks for the helmet
    entry: [['Alguém viu meu elmo?', 'Has anyone seen my helm?'], ['A cabeça é detalhe.', 'The head is a detail.']],
    attack: [['Sem cabeça!', 'Headless, here!'], ['No escuro.', 'In the dark.']],
    death: [['Achei... o elmo.', 'Found... the helm.'], ['Perdi... o resto.', 'Lost... the rest.']],
  },
  p2_011: { // Bruxa do Caldeirão: the recipe calls for a pinch of you
    entry: [['A receita pede você.', 'The recipe calls for you.'], ['Só uma pitada.', 'Just a pinch.']],
    attack: [['Uma pitada.', 'A pinch.'], ['Ao caldeirão.', 'Into the pot.']],
    death: [['Queimou... a receita.', 'The recipe... burned.'], ['Faltou... sal.', 'Needed... salt.']],
  },
  p2_012: { // Médico da Peste: the diagnosis is always the same, and so is the bill
    entry: [['O diagnóstico é o mesmo.', 'The diagnosis is the same.'], ['A conta também.', 'So is the bill.']],
    action: [['Tome. Não pergunte.', 'Take it. No questions.'], ['Diagnóstico: aguente.', 'Diagnosis: endure.']],
    death: [['Diagnóstico... confirmado.', 'Diagnosis... confirmed.'], ['Mandem... a conta.', 'Send... the bill.']],
  },
  p2_013: { // Chefe Quebra-Ossos: a simple prize for the troops, whoever stays lives
    entry: [['Quem fica, vive. Simples.', 'Who stays, lives. Simple.'], ['Ossos para quebrar. Muitos.', 'Bones to break. Many.']],
    attack: [['Quebra osso!', 'Break bone!'], ['Mais um osso.', 'One more bone.']],
    death: [['Quebraram... os meus.', 'They broke... mine.'], ['Quem fica... vive.', 'Who stays... lives.']],
  },
  p2_014: { // Devorador Faminto: started with the entrance, the entrance was the gate
    entry: [['Comecei pelo portão.', 'I started with the gate.'], ['Ainda com fome.', 'Still hungry.']],
    attack: [['Uma mordida.', 'One bite.'], ['Hora da sobremesa.', 'Dessert, then.']],
    death: [['Ainda... com fome.', 'Still... hungry.'], ['Faltou... o prato principal.', 'Missed... the main course.']],
  },
  p2_015: { // Druida do Fungo: toxic, but calls it sincerity
    entry: [['Sou sincero. Dizem tóxico.', "I'm sincere. They say toxic."], ['Respirem fundo. Não.', 'Breathe deep. No, wait.']],
    action: [['Esporos que curam.', 'Healing spores.'], ['Sinceridade cura.', 'Sincerity heals.']],
    death: [['Volto... como cogumelo.', "I'll return... as mushrooms."], ['Fui... sincero demais.', 'Too... sincere.']],
  },
  p2_016: { // Abominação Costurada: made of seven men who disagree about dinner
    entry: [['Somos sete. Nenhum concorda.', "We're seven. None agree."], ['Jantar? Votamos depois.', 'Dinner? We vote later.']],
    attack: [['Todos juntos!', 'All together!'], ['Desta vez, sim.', 'This once, yes.']],
    death: [['Sete... discordando.', 'Seven... disagreeing.'], ['Descosturem... o jantar.', 'Unstitch... dinner.']],
  },
  p2_017: { // Diabrete Aprendiz: cannot torture unsupervised yet, makes up in enthusiasm
    entry: [['Posso? Estou supervisionado.', 'May I? I have supervision.'], ['Primeiro dia. Que emoção.', 'First day. How thrilling.']],
    attack: [['É assim?', 'Like this?'], ['Fiz certo?', 'Did I do it?']],
    death: [['Reprovado... no estágio.', 'Failed... my apprenticeship.'], ['Chamem... o supervisor.', 'Call... my supervisor.']],
  },
  p2_018: { // Lich Febril: died six centuries ago and thinks it is just a cold
    entry: [['É só um resfriado.', 'It is only a cold.'], ['Seis séculos espirrando.', 'Six centuries of sneezing.']],
    action: [['Chá e ossos.', 'Tea and bones.'], ['Cubra-se. Febre.', 'Cover up. Fever.']],
    death: [['Era... gripe, afinal.', 'It was... the flu.'], ['Vou... descansar um século.', "I'll... rest a century."]],
  },
  p2_019: { // General da Lápide: carries his own tombstone, saves the trip
    entry: [['Trouxe a lápide. Economia.', 'Brought my tombstone. Thrift.'], ['Já sei onde fico.', 'I know where I lie.']],
    attack: [['À cova!', 'To the grave!'], ['Marchem, mortos.', 'March, dead men.']],
    death: [['Viagem... poupada.', 'Trip... saved.'], ['Aqui... jaz o general.', 'Here... lies the general.']],
  },
  p2_020: { // Olho Vigilante: one eye, and still knows what is in your hand
    entry: [['Vejo a sua mão.', 'I see your hand.'], ['Um olho basta.', 'One eye is enough.']],
    attack: [['Eu vi.', 'I saw that.'], ['Olho no alvo.', 'Eye on target.']],
    death: [['Fechei... o olho.', 'I close... the eye.'], ['Não vi... essa.', "Didn't see... that one."]],
  },
  p2_021: { // Gárgula Devota: adorns the cathedral by day, collects the tithe by night
    entry: [['Hora do dízimo.', 'Tithe time.'], ['De dia, enfeite. Agora, não.', 'By day, ornament. Not now.']],
    action: [['Pago o dízimo.', 'The tithe is paid.'], ['Pedra que cura.', 'Stone that mends.']],
    death: [['Volto... ao telhado.', 'Back... to the roof.'], ['O dízimo... fica.', 'The tithe... stays.']],
  },
  p2_022: { // Conde Carmesim: no reflection in the mirror, yet the hair is flawless
    entry: [['O cabelo está impecável.', 'The hair is flawless.'], ['Espelho? Para quê?', 'A mirror? Whatever for?']],
    attack: [['Com elegância.', 'With elegance.'], ['Um gole.', 'A sip, then.']],
    death: [['Meu cabelo... não.', 'Not... the hair.'], ['Nem no espelho... morro.', 'Not even... in mirrors.']],
  },
  p2_023: { // Dragão da Brasa: says it is holy fire, the healer says heartburn
    entry: [['Fogo sagrado. Não é azia.', 'Holy fire. Not heartburn.'], ['Afastem-se. Vou arrotar.', 'Stand back. I may belch.']],
    attack: [['Fogo sagrado!', 'Holy fire!'], ['Queima, queima.', 'Burn, burn.']],
    death: [['Era... azia mesmo.', 'It was... heartburn.'], ['A brasa... apaga.', 'The ember... dies.']],
  },
  p2_029: { // Vidente Agourenta: sees your future and is sorry
    entry: [['Vi o seu futuro. Sinto muito.', 'I saw your future. Sorry.'], ['Não pergunte. Eu conto.', "Don't ask. I'll tell."]],
    action: [['Seu futuro melhora. Pouco.', 'Your future improves. Slightly.'], ['Previ essa cura.', 'I foresaw this cure.']],
    death: [['Não vi... o meu.', "Didn't see... my own."], ['Sinto... muito, mesmo.', 'Truly... sorry.']],
  },
  p2_024: { // Titã em Ruínas: warned the mayor, when it falls it falls on top
    entry: [['Avisei o prefeito.', 'I warned the mayor.'], ['Quando cair, será em cima.', "When I fall, it's on top."]],
    attack: [['Lá vou eu!', 'Coming down!'], ['Cuidado embaixo.', 'Mind below.']],
    death: [['Eu avisei... em cima.', 'I warned you... on top.'], ['Chamem... o prefeito.', 'Call... the mayor.']],
  },
  p2_025: { // Hidra Indecisa: three heads, three opinions, one hunger
    entry: [['Três cabeças. Uma fome.', 'Three heads. One hunger.'], ['Votamos depois. Comemos agora.', 'We vote later. Eat now.']],
    attack: [['Morde! Não, morde!', 'Bite! No, bite!'], ['Todas concordam.', 'All agree.']],
    death: [['Nenhuma... concordou.', 'None... agreed.'], ['Votem... sem mim.', 'Vote... without me.']],
  },
  p2_026: { // Anjo Caído: thrown out of heaven for cause, took the harp
    entry: [['Expulso. Mas trouxe a harpa.', 'Thrown out. Kept the harp.'], ['Com justa causa.', 'For just cause.']],
    action: [['Uma nota caída.', 'A fallen note.'], ['O céu não precisa saber.', 'Heaven need not know.']],
    death: [['Caindo... de novo.', 'Falling... again.'], ['Fiquem... com a harpa.', 'Keep... the harp.']],
  },
  p2_027: { // Rei Esqueleto: reigns a thousand years, complains a thousand and two
    entry: [['Mil anos. Tudo errado.', 'A thousand years. All wrong.'], ['Ajoelhem. Rangendo.', 'Kneel. Creakily.']],
    attack: [['Pela coroa.', 'For the crown.'], ['Ossos reais.', 'Royal bones.']],
    death: [['Mil anos... reclamando.', 'A thousand years... complaining.'], ['A coroa... é sua.', 'The crown... is yours.']],
  },
  p2_028: { // Ceifadora Pontual: never late, sometimes early to hold the seat
    entry: [['Cheguei cedo. Para garantir.', 'Came early. Just in case.'], ['Nunca me atraso.', 'I am never late.']],
    attack: [['Na hora.', 'Right on time.'], ['Pontual, sempre.', 'Punctual, as ever.']],
    death: [['Atrasada... pela primeira vez.', 'Late... for once.'], ['Hoje... sou eu.', 'Today... it is me.']],
  },
  p2_030: { // Matriarca das Trevas: already ate? then eat more, she insists, so does the dark
    entry: [['Já comeu? Coma mais.', 'Have you eaten? Eat more.'], ['As trevas insistem. Eu também.', 'The dark insists. So do I.']],
    action: [['Coma, querido.', 'Eat, dear.'], ['Mais um prato.', 'Another plate.']],
    death: [['Ninguém... comeu direito.', 'Nobody... ate properly.'], ['Guardem... a sobremesa.', 'Save... the dessert.']],
  },
  p2_032: { // Coveiro Devoto: buries the dead with care, they keep coming back
    entry: [['Enterro com carinho.', 'I bury with care.'], ['Eles voltam. Sempre voltam.', 'They come back. Always.']],
    action: [['Fique. Por favor.', 'Stay. Please.'], ['De volta ao chão.', 'Back to the ground.']],
    death: [['Alguém... me enterre.', 'Someone... bury me.'], ['Eu também... volto.', "I'll... come back too."]],
  },
  p2_033: { // Mariposa Sombria: drawn to the light, especially in your eyes
    entry: [['Que olhos brilhantes.', 'What bright eyes.'], ['Atraída pela luz.', 'Drawn to the light.']],
    attack: [['Nos olhos.', 'In the eyes.'], ['Que luz.', 'Such light.']],
    death: [['A luz... era fogo.', 'The light... was fire.'], ['Cheguei... perto demais.', 'Came... too close.']],
  },
  p2_034: { // Lobisomem Uivante: howls at the moon, the moon asked for quiet
    entry: [['A lua pediu silêncio.', 'The moon asked for quiet.'], ['Não vou ficar quieto.', "I won't be quiet."]],
    attack: [['Garras à mostra!', 'Claws out!'], ['Uivo e corte.', 'Howl and tear.']],
    death: [['A lua... agradece.', 'The moon... is grateful.'], ['Último... uivo.', 'Last... howl.']],
  },
  p2_035: { // Sacerdotisa Velada: nobody saw her face, whoever did does not say
    entry: [['Não olhem o véu.', "Don't look at the veil."], ['Quem viu, não conta.', 'Those who saw, keep quiet.']],
    action: [['Sob o véu, cura.', 'Beneath the veil, healing.'], ['Não olhe. Sare.', "Don't look. Heal."]],
    death: [['O véu... cai.', 'The veil... falls.'], ['Agora... olhem.', 'Now... you may look.']],
  },
  p2_036: { // Arauto Orc: beats the war drum with the bones of the last herald
    entry: [['O último arauto toca comigo.', 'The last herald drums with me.'], ['Tambor de osso. Ouçam.', 'A drum of bone. Listen.']],
    attack: [['Rufem os tambores!', 'Drums, now!'], ['Pelo tambor.', 'For the drum.']],
    death: [['Usem... os meus ossos.', 'Use... my bones.'], ['O tambor... cala.', 'The drum... stops.']],
  },
  p2_037: { // Cavaleiro da Peste: the grass does not grow where he passes, nor the rent
    entry: [['A grama não cresce mais.', 'The grass grows no more.'], ['Aluguel congelado. Vocês também.', 'Rent frozen. You too.']],
    attack: [['Tome a peste.', 'Pestilence, then.'], ['Respire isso.', 'Breathe this.']],
    death: [['A grama... volta.', 'The grass... returns.'], ['Peste... curada.', 'Plague... cured.']],
  },
  p2_038: { // Sumo-Sacerdote Infernal: preaches eternal fire, demonstrates at each sermon
    entry: [['Hoje, demonstração prática.', 'Today, a practical lesson.'], ['O fogo é eterno. Vejam.', 'The fire is eternal. Watch.']],
    action: [['Cura pelo fogo.', 'Healing by fire.'], ['Queima, mas sara.', 'It burns, but mends.']],
    death: [['O fogo... era eterno.', 'The fire... was eternal.'], ['Fim... do sermão.', 'End... of sermon.']],
  },
  p2_039: { // Serpe de Guerra: trained to carry a knight, has eaten three
    entry: [['Comi três cavaleiros.', 'I ate three knights.'], ['Quem monta hoje?', 'Who rides today?']],
    attack: [['Mais um cavaleiro.', 'One more knight.'], ['Mordida de guerra.', 'War bite.']],
    death: [['O quarto... me pegou.', 'The fourth... got me.'], ['Sem cavaleiro... sem jantar.', 'No knight... no dinner.']],
  },
  p2_040: { // Arquimaga do Vazio: studied the void so long it studies her back
    entry: [['O vazio me estuda.', 'The void studies me.'], ['Olhem para dentro. Não.', 'Look within. No, wait.']],
    attack: [['Para o vazio.', 'Into nothing.'], ['Nada resta.', 'Nothing remains.']],
    death: [['O vazio... me aprovou.', 'The void... passed me.'], ['Volto... ao nada.', 'Back... to nothing.']],
  },
  p2_050: { // Aranha Espreitadora: you only see her when she wants, and she wants later
    entry: [['Você não me vê.', "You don't see me."], ['Ainda não quero ser vista.', 'I do not wish to be seen.']],
    attack: [['Agora sim.', 'Now, yes.'], ['Me viu?', 'See me now?']],
    death: [['Fui... vista.', 'I was... seen.'], ['Cedo... demais.', 'Too... soon.']],
  },
  p2_051: { // Carcereiro Ósseo: keeps the keys to every cell, lost the one to his own
    entry: [['Tenho todas as chaves.', 'I hold every key.'], ['Menos a minha.', 'Except my own.']],
    attack: [['Para a cela!', 'Into the cell!'], ['Bem trancado.', 'Locked up.']],
    death: [['Achei... a minha chave.', 'Found... my key.'], ['Abram... a cela.', 'Open... the cell.']],
  },
  p2_052: { // Lobo Sombrio: hunts in silence, howls only to say it is over
    entry: [['Silêncio. Estou caçando.', 'Silence. I am hunting.'], ['Quando eu uivar, acabou.', 'When I howl, it is over.']],
    attack: [['Em silêncio.', 'In silence.'], ['Sem aviso.', 'No warning.']],
    death: [['Acabou... para mim.', 'It is over... for me.'], ['Ninguém... uivou.', 'Nobody... howled.']],
  },
  p2_053: { // Sacerdote do Lamento: weeps for all the dead, so he never stops
    entry: [['Choro por todos vocês.', 'I weep for you all.'], ['Já começo a lamentar.', 'I begin my lament.']],
    action: [['Uma lágrima que cura.', 'A tear that heals.'], ['Lamento. Melhore.', 'I grieve. Get well.']],
    death: [['Quem... chora por mim?', 'Who... weeps for me?'], ['Enfim... parei.', 'At last... I stop.']],
  },
  p2_054: { // Atiradora Espectral: her last arrow leaves after she is gone
    entry: [['Já fui. A flecha não.', "I'm gone. The arrow isn't."], ['Atiro de outro lugar.', 'I shoot from elsewhere.']],
    attack: [['Depois de mim.', 'After I go.'], ['Do além.', 'From beyond.']],
    death: [['A última... ainda voa.', 'The last one... still flies.'], ['Já fui... há tempos.', 'Long... since gone.']],
  },
  p2_055: { // Cavaleiro Vampírico: swore eternal loyalty, eternity got long
    entry: [['Lealdade eterna. Que tédio.', 'Eternal loyalty. How tedious.'], ['A eternidade ficou longa.', 'Eternity got long.']],
    attack: [['Por dever.', 'Out of duty.'], ['Mais um século.', 'Another century.']],
    death: [['Enfim... dispensado.', 'At last... dismissed.'], ['A eternidade... acabou.', 'Eternity... is over.']],
  },
  /* ── The tokens ────────────────────────────────────────────── */
  p1_t01: { // Recruta da Milícia: brought a pitchfork and a lot of courage, the pitchfork helps more
    entry: [['Trouxe o forcado. E coragem.', 'Brought my pitchfork. And courage.'], ['Me chamaram? Vim correndo.', 'Called me? I came running.']],
    attack: [['Forcado nele!', 'Pitchfork, go!'], ['Pela vila!', 'For the village!']],
    death: [['O forcado... ajudou pouco.', 'The pitchfork... barely helped.'], ['Voltem... para a lavoura.', 'Back... to the fields.']],
  },
  p2_t01: { // Carniçal Erguido: does not remember who he was, remembers he was hungry
    entry: [['Quem sou? Com fome.', 'Who am I? Hungry.'], ['Acordei. Cadê a comida?', "Awake. Where's the food?"]],
    attack: [['Hora da comida!', 'Food, at last!'], ['Uma mordida.', 'One bite.']],
    death: [['Ainda... com fome.', 'Still... hungry.'], ['Lembrei... quem era.', 'I remember... who I was.']],
  },
}

