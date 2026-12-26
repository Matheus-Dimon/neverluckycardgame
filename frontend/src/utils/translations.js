import { ACCOUNT_TEXTS } from './translationsAccount.js';
import { SHOP_TEXTS } from './translationsShop.js';
import { APP_TEXTS } from './translationsApp.js';
import { MONETIZATION_TEXTS } from './translationsMonetization.js';

const translations = {
  pt: {
    // HomePage
    gameTitle: "NeverLucky Card Game",
    gameDescription: "Um jogo de cartas estratégico onde você constrói seu deck, seleciona poderes de herói e enfrenta adversários em batalhas épicas.",
    loginButton: "Entrar",
    registerButton: "Cadastrar",
    features: {
      decks: {
        title: "Decks Personalizados",
        description: "Monte seu deck com cartas únicas de guerreiros, arqueiros e clérigos."
      },
      heroPowers: {
        title: "Poderes de Herói",
        description: "Escolha poderes especiais que definem seu estilo de jogo."
      },
      battles: {
        title: "Batalhas Estratégicas",
        description: "Posicione suas unidades em fileiras corpo a corpo e de longa distância para controlar o campo de batalha."
      }
    },

    // App: the session kept on the device, checked when the game opens
    wakingServer: "Acordando o servidor...",
    wakingServerHint: "O servidor dorme quando ninguém joga. A primeira entrada pode levar até um minuto.",
    serverUnreachable: "Não deu para falar com o servidor",
    serverUnreachableHint: "Sua conta continua conectada neste aparelho. Tente de novo em alguns instantes.",
    sessionRetry: "Tentar de novo",

    // LoginPage
    loginTitle: "Entrar no Jogo",
    usernameLabel: "Nome de Usuário",
    passwordLabel: "Senha",
    usernamePlaceholder: "Digite seu nome de usuário",
    passwordPlaceholder: "Digite sua senha",
    loginButtonText: "Entrar",
    loggingIn: "Entrando...",
    noAccount: "Não tem conta? Cadastre-se",
    backToHome: "Voltar ao início",
    loginError: "Nome de usuário ou senha incorretos",
    connectionError: "Erro de conexão. Verifique se o servidor está rodando.",
    tooManyAttempts: "Muitas tentativas. Espere alguns minutos e tente de novo, ou redefina a senha.",

    // RegisterPage
    registerTitle: "Cadastrar Jogador",
    confirmPasswordLabel: "Confirmar Senha",
    confirmPasswordPlaceholder: "Confirme sua senha",
    registerButtonText: "Cadastrar",
    registering: "Cadastrando...",
    hasAccount: "Já tem conta? Faça login",
    allFieldsRequired: "Todos os campos são obrigatórios",
    passwordsDontMatch: "As senhas não coincidem",
    passwordTooShort: "A senha deve ter pelo menos 8 caracteres",
    registrationSuccess: "Cadastro realizado com sucesso! Faça o login para continuar.",
    registrationError: "Erro ao cadastrar usuário",

    // Tutorial
    tutorial: {
      start: "Iniciar Tutorial",
      next: "Próximo",
      skip: "Pular tutorial inteiro",
      toSetup: "Já sei lutar: ir direto montar um setup",
      chapter: "Capítulo {{chapter}} / {{total}}",
      lessons: "{{count}} lições · {{progress}}% concluído",
      startChapter: "Iniciar Capítulo",
      step: "Passo {{step}} / {{total}}",
      waiting: "Execute a ação acima para continuar…",
      leave: "Sair",
      leaveTitle: "Sair do tutorial",
      done: "Tutorial Concluído!",
      doneDetails: "Você já sabe lutar e montar um setup do zero. Este foi o seu:",
      howToPlay: "Para jogar: entre na sua conta, escolha \"{{duel}}\" e depois \"{{create}}\". São as mesmas quatro telas, na mesma ordem.",
      toMenu: "Ir para o Menu"
    },

    // Start menu
    menu: {
      logout: "Sair da conta",
      friends: "Amigos",
      decks: "Decks Salvos",
      tagline: "Zero sorte · Pura habilidade",
      duel: "Iniciar Duelo"
    },

    // Shared by several screens
    common: {
      back: "Voltar",
      cancel: "Cancelar",
      loading: "Carregando...",
      sending: "Enviando...",
      retry: "Tentar de novo",
      crashed: "Algo deu errado",
      reload: "Recarregar",
      carryOn: "Continuar"
    },

    // The best players of each mode
    leaderboard: {
      title: "Ranking",
      subtitle: "Os melhores do reino. Nenhum deles por sorte.",
      challenge: "Modo Desafio",
      ranked: "Pareado (Ranqueada)",
      player: "Jogador",
      level: "Nível",
      record: "Rank e partidas",
      points: "Pontos",
      mine: "Você está em {{place}} lugar, com {{points}} pontos",
      unplaced: "Você ainda não pontuou neste modo",
      loading: "Desenrolando o pergaminho..."
    },

    // The steps of the setup
    setup: {
      heroTitle: "Escolha seu Herói",
      heroSubtitle: "Cada um traz um poder só dele, além dos 3 que você vai escolher",
      heroPower: "Poder do herói",
      heroPerTurn: "uma vez por rodada",
      heroPassive: "Passiva do herói · sempre ativa",
      heroLook: "Visual · fica salvo para este herói",
      heroLookDefault: "Padrão",
      heroLookError: "Não deu para trocar o visual. Tente de novo.",
      heroStoryNote: "Na História quem luta é o John, mas ele aprende o golpe do herói que você escolher.",
      heroReady: "O oponente já escolheu o herói",
      heroChoosing: "O oponente ainda está escolhendo o herói",
      heroMissing: "Escolha um herói",
      heroConfirm: "Confirmar Herói",
      heroNext: "Próximo: Escolher Passivas",
      heroError: "Erro ao enviar o herói. Tente novamente.",
      confirmed: "Confirmado: aguardando o outro jogador...",
      passivesTitle: "Escolha Suas Habilidades Passivas",
      passivesSubtitle: "Escolha exatamente 3 habilidades • {{count}}/3 selecionadas",
      passivesNote: "Essas habilidades estarão ativas durante toda a partida",
      passivesReady: "O oponente já confirmou as habilidades passivas",
      passivesChoosing: "O oponente ainda está escolhendo as habilidades passivas",
      passivesMissing: "Faltam habilidades: {{count}}",
      passivesConfirm: "Confirmar Passivas",
      passivesNext: "Próximo: Escolher Deck",
      passivesError: "Erro ao enviar habilidades passivas. Tente novamente.",
      deckTitle: "Monte seu Deck",
      deckSubtitle: "Escolha de 15 a 20 cartas • {{count}}/20 selecionadas",
      deckReady: "O oponente já confirmou o deck",
      deckChoosing: "O oponente ainda está escolhendo o deck",
      deckMissing: "Faltam cartas: {{count}}",
      deckConfirm: "Confirmar Deck",
      deckNext: "Próximo: Escolher Poderes",
      deckError: "Erro ao enviar o deck. Tente novamente.",
      deckDone: "Deck completo",
      deckFull: "Você não pode selecionar mais de 20 cartas!",
      deckSelected: "Cartas Selecionadas ({{count}}/20)",
      deckEmpty: "Nenhuma carta selecionada ainda.",
      deckTab: { ALL: "Todas", WARRIOR: "Corpo a corpo", ARCHER: "Arqueiros", CLERIC: "Clérigos", SPELL: "Magias" },
      deckDiscount: "Eficiência Tática: custa 1 a menos",
      deckManaLabel: "Mana",
      deckManaAll: "Todas",
      deckManaUp: "Mana: menor primeiro",
      deckManaDown: "Mana: maior primeiro",
      deckManaNone: "Nenhuma carta com esse custo nesta aba.",
      deckSort: "Ordenar por mana",
      deckSortHint: "As cartas são compradas na ordem da lista: isto coloca as mais baratas primeiro.",
      powersTitle: "Escolha seus Poderes de Herói",
      powersSubtitle: "Escolha exatamente 3 poderes • {{count}}/3 selecionados",
      powersReady: "O oponente já confirmou os poderes de herói",
      powersChoosing: "O oponente ainda está escolhendo os poderes de herói",
      powersMissing: "Faltam poderes: {{count}}",
      powersConfirm: "Confirmar Poderes",
      powersStart: "Começar Jogo!",
      powersError: "Erro ao enviar poderes de herói. Tente novamente.",
      powerCost: "{{cost}} de mana",
      powerTarget: "Requer alvo",
      waitingTitle: "Tudo pronto!",
      waitingSubtitle: "Assim que o outro jogador confirmar, vocês escolhem quem começa.",
      opponentChoices: "Escolhas do oponente"
    },

    // Saved setups
    presets: {
      addPower: "Escolher o 3º poder",
      title: "Decks Salvos",
      subtitle: "Guarde até {{count}} configurações de herói, passivas, deck e poderes na sua conta",
      slot: "Espaço {{slot}}",
      slotEmpty: "Espaço {{slot}} (vazio)",
      empty: "Vazio",
      hero: "Herói",
      passives: "Habilidades passivas",
      powers: "Poderes de herói",
      deck: "Deck",
      average: "custo médio {{mana}}",
      order: "Na ordem em que as cartas serão compradas",
      loading: "Carregando seus decks salvos...",
      loadError: "Não foi possível carregar seus decks salvos.",
      edit: "Editar",
      remove: "Excluir",
      create: "Criar",
      confirmRemove: "Excluir \"{{name}}\"? Não dá para desfazer.",
      removeError: "Não foi possível excluir. Tente novamente.",
      playTitle: "Como você vai jogar?",
      playSubtitle: "Use uma configuração salva ou monte uma nova",
      rankedSubtitle: "Escolha um dos seus decks prontos",
      newLoadout: "Montar nova configuração",
      playThis: "Jogar com este",
      sendError: "Erro ao enviar a configuração. Tente novamente.",
      name: "Nome da configuração",
      saveTitle: "Salvar esta configuração (opcional)",
      saveDetails: "Herói, passivas, deck e poderes ficam guardados na sua conta para as próximas partidas.",
      saveButton: "Salvar configuração",
      replace: "Substituir \"{{name}}\"",
      confirmReplace: "Substituir \"{{name}}\"? A configuração antiga será perdida.",
      saved: "\"{{name}}\" salvo no espaço {{slot}}.",
      saveError: "Não foi possível salvar. Tente novamente.",
      incomplete: "Escolha os 3 poderes para poder salvar."
    },

    // Friends
    friends: {
      title: "Amigos",
      search: "Buscar Usuários",
      searchPlaceholder: "Digite o nome de usuário...",
      searchMin: "Digite pelo menos 3 letras.",
      sendRequest: "Enviar Solicitação",
      pending: "Solicitações Pendentes",
      accept: "Aceitar",
      reject: "Rejeitar",
      invites: "Convites para Jogar",
      inviteFrom: "Convite de",
      active: "Partidas em Andamento",
      against: "Contra",
      resume: "Continuar",
      list: "Lista de Amigos",
      none: "Nenhum amigo adicionado ainda.",
      online: "Online",
      offline: "Offline",
      invite: "Convidar para Jogar",
      remove: "Remover",
      loadError: "Não foi possível carregar seus amigos",
      requestSent: "Solicitação de amizade enviada!",
      requestAccepted: "Solicitação de amizade aceita!",
      requestRejected: "Solicitação de amizade recusada.",
      removed: "Amigo removido.",
      inviteSent: "Convite para jogar enviado!",
      inviteAccepted: "Convite aceito! Carregando a partida...",
      inviteDeclined: "Convite recusado."
    },

    // What the server answers when it refuses something, by the text it sends
    server: {
      "connection_failed": "Sem conexão com o servidor. Tente de novo.",
      "Username already exists": "Esse nome de usuário já existe",
      "Username must be between 3 and 50 characters": "O nome de usuário deve ter entre 3 e 50 caracteres",
      "Username may only contain letters, digits and underscores": "O nome de usuário só pode ter letras, números e sublinhados",
      "Password must be between 8 and 128 characters": "A senha deve ter entre 8 e 128 caracteres",
      "Not authenticated": "Sua sessão expirou. Entre de novo.",
      "Invitation is not pending": "Esse convite não está mais de pé",
      "You are not the invited player": "Esse convite não é para você",
      "Only friends can be invited": "Só dá para convidar amigos",
      "You cannot invite yourself": "Você não pode convidar a si mesmo",
      "Too many invites waiting for an answer": "Você já tem convites demais esperando resposta. Espere seus amigos responderem.",
      "Too many invites, try again in a few minutes": "Convites demais em pouco tempo. Tente de novo em alguns minutos.",
      "Game not found": "Partida não encontrada",
      "The setup of this game is over": "A montagem desta partida já terminou",
      "The game is not in progress": "Essa partida não está em andamento",
      "unknown": "Não foi possível concluir. Tente de novo."
    },

    // Game Log
    gamelog: {
      title: "Histórico",
      empty: "Nenhuma ação ainda...",
      entries: "entradas",
      hidden: "({{count}} ocultas)",
      you: "Você",
      opponent: "O oponente",
      myHero: "seu herói",
      enemyHero: "o herói inimigo",
      unit: "Unidade",
      card_played: "{{who}} jogou {{card}} ({{mana}} de mana)",
      attack: "{{card}} atacou {{target}}: {{damage}} de dano",
      heal: "{{card}} curou {{target}} em {{damage}} de vida",
      hero_power: "{{who}} usou {{effect}}",
      my_turn: "Rodada {{turn}}: sua vez",
      their_turn: "Rodada {{turn}}: vez do oponente"
    },

    // Game UI
    gameUI: {
      endTurn: "Finalizar Turno",
      player: "Jogador",
      enemy: "Inimigo",
      surrender: "Desistir",
      confirmSurrender: "Desistir da partida? Ela conta como derrota.",
      close: "Fechar",
      sound: "Som",
      music: "Música",
      effects: "Efeitos",
      holograms: "Hologramas 3D",
      hologramsOn: "Ligados: as unidades lutam em 3D",
      hologramsOff: "Desligados: mais leve para o aparelho",
      hologramsAutoOff: "Os hologramas 3D foram desligados pelo jogo: este navegador não conseguiu desenhá-los.",
      hologramsAutoOffShort: "Desligados pelo jogo: o navegador não conseguiu desenhá-los",
      hologramsRetry: "Religar",
      needsTarget: "Escolha um alvo",
      powerUsed: "Usado"
,
      spellBonus: "{{base}} + {{bonus}} do poder de magia = {{total}}",
      lastWordsNow: "Se morrer agora, acerta: {{name}} ({{life}} de vida)",
      lastWordsHero: "Se morrer agora, acerta o herói inimigo",
      nextDraws: "Próximas compras",
      nextDrawsShow: "Mostrar as próximas cartas do deck",
      nextDrawsHide: "Recolher a lista",
      nextDrawsEmpty: "O deck acabou",
      nextDrawsUnknown: "A ordem do deck não está disponível nesta partida",
      nextDrawsMore: "e mais {{count}}",
      aim: {
        enemy: "Alvo: um inimigo (unidade ou herói)",
        enemyUnit: "Alvo: uma unidade inimiga",
        ally: "Alvo: um aliado (unidade ou herói)",
        allyUnit: "Alvo: uma unidade aliada",
        allyFighter: "Alvo: uma unidade aliada que ataca (não clérigo)",
        allyMelee: "Alvo: uma unidade aliada corpo a corpo",
        none: "Sem alvo: o efeito acontece ao jogar"
      }
    },

    // Who plays first
    turn: {
      title: "Quem começa?",
      subtitle: "Se os dois escolherem a mesma coisa, os dados decidem.",
      first: "Jogar primeiro",
      firstDetails: "Você age antes do oponente",
      second: "Jogar em segundo",
      secondDetails: "Você começa com 1 carta e 1 de mana a mais",
      waitingFirst: "Você pediu para jogar primeiro. Esperando {{name}} escolher...",
      waitingSecond: "Você pediu para jogar em segundo. Esperando {{name}} escolher...",
      sendError: "Não foi possível enviar sua escolha. Tente de novo.",
      back: "Voltar",
      you: "Você",
      bothFirst: "Os dois querem jogar primeiro!",
      bothSecond: "Os dois querem jogar em segundo!",
      diceDecide: "Os dados decidem...",
      playsFirst: "Você joga primeiro",
      playsSecond: "Você joga em segundo",
      diceResult: "Você tirou {{mine}} e {{name}} tirou {{theirs}}",
      noDice: "Você e {{name}} ficaram em lados opostos, nem precisou de dados"
    },

    // Challenge mode
    rogue: {
      title: "Calabouço",
      subtitle: "Roguelike: desça andar por andar com um só herói. A vida perdida não volta sozinha e a primeira derrota encerra a expedição.",
      rules: "Escolha herói, 3 poderes, 3 passivas, o deck e a árvore de talentos. Cada andar vencido dá +1 ponto de talento, cura 40% da vida perdida e dá uma única recompensa, à sua escolha: um aprimoramento que dura a expedição inteira (para o herói, para as unidades ou de tática, como começar com mais mana), uma carta a mais ou forjar uma unidade. Nos andares ímpares também dá para descansar; nos pares, descartar uma carta. A cada 5 andares, o aprimoramento é uma relíquia, bem mais forte. Os rivais e as ofertas de cada andar são sempre os mesmos, sem sorte. Sair de uma luta no meio conta como derrota. O ranking guarda a melhor expedição de cada jogador.",
      best: "Melhor expedição",
      bestFloor: "Andares (melhor)",
      floor: "Andar {{floor}}",
      floors: "{{floors}} andares",
      wounds: "-{{hp}} de vida",
      healthy: "Vida cheia",
      vigor: "+{{hp}} de vida máxima",
      deck: "Deck: {{count}}/{{max}}",
      runScore: "Expedição: {{points}} pontos",
      talents: "Talentos {{spent}}/{{total}} (árvore completa: {{full}})",
      rewardTitle: "Recompensa do andar",
      onlyOne: "Escolha só uma",
      boon: "Aprimoramento",
      boonText: "Melhora o herói, as unidades ou o começo das lutas até o fim da expedição",
      relic: "Relíquia",
      relicText: "Um aprimoramento bem mais forte, que só aparece a cada 5 andares",
      card: "Carta a mais",
      cardText: "Uma carta nova entra no deck",
      kinds: { hero: "Herói", units: "Unidades", tactics: "Tática", relic: "Relíquia" },
      taken: "{{count}} de {{max}}",
      boons: "Aprimoramentos",
      forge: "Forjar",
      forgeText: "Uma unidade do deck ganha +{{n}} de ataque (ou cura) e +{{n}} de vida, em todas as cópias",
      purge: "Descartar",
      purgeText: "Uma carta sai do deck: as outras chegam antes",
      pick: {
        boon: "Qual aprimoramento?",
        relic: "Qual relíquia?",
        card: "Qual carta entra no deck?",
        forge: "Qual unidade vai para a forja?",
        purge: "Qual carta sai do deck?"
      },
      pickBack: "Voltar às recompensas",
      forged: "Forjada +{{n}}",
      takeCard: "Entra no deck, na posição do seu custo",
      rest: "Descanso",
      restText: "Recupera toda a vida perdida",
      chooseFirst: "Escolha a recompensa antes de descer",
      descend: "Descer",
      abandon: "Abandonar",
      newRun: "Nova expedição",
      confirmNew: "Começar outra expedição encerra a atual onde está. Continuar?",
      confirmAbandon: "Abandonar a expedição? Os pontos dela ficam no ranking.",
      fled: "A última luta foi deixada no meio e contou como derrota.",
      overTitle: "Fim da expedição",
      overText: "{{floors}} andares vencidos, {{points}} pontos.",
      floorWon: "Andar {{floor}} vencido. Lá embaixo espera {{name}}.",
      runOver: "A expedição termina aqui, depois de {{floors}} andares.",
      toCamp: "Acampamento",
      seeRun: "Ver expedição",
      offline: "sem conexão com a conta: esta expedição não entra no ranking",
      ranking: "Ranking do Calabouço"
    },
    challenge: {
      title: "Desafio",
      subtitle: "Cada vitória traz um rival mais forte, mais esperto e com outros poderes.",
      level: "Nível {{level}}",
      best: "Nível mais alto que você alcançou: {{level}}.",
      life: "Vida",
      mana: "Mana inicial",
      growth: "Mana por turno",
      upTo: "(até {{max}})",
      deck: "Cartas no deck",
      draw: "(compra {{count}} por turno)",
      attackCut: "Ataque das unidades",
      talents: "Talentos",
      talentsNote: "ataque das unidades, dano dos poderes",
      attackCutNote: "(mínimo 1)",
      unitLife: "Vida das unidades",
      skill: "Inteligência",
      powers: "Poderes",
      passives: "Passivas",
      face: "Enfrentar",
      changeDeck: "Trocar deck",
      restart: "Recomeçar do nível 1",
      confirmRestart: "Voltar ao nível 1? O nível mais alto que você alcançou continua guardado.",
      won: "Você derrotou {{name}}!",
      lost: "{{name}} venceu desta vez.",
      next: "Próximo: {{name}}, nível {{level}}",
      tryAgainHint: "Você continua no nível {{level}}. Tente de novo, com o mesmo deck ou com outro.",
      nextButton: "Próximo desafio",
      tryAgain: "Tentar de novo",
      menu: "Menu principal",
      score: "Sua pontuação",
      worth: "Esta vitória vale",
      upToPoints: "até {{points}}",
      penalty: "{{count}} derrota(s) neste nível: vale {{percent}}% a menos até você vencer.",
      rules: "Vale mais quem vence com mais vida, em menos rodadas e sem perder antes. Conta o seu melhor resultado em cada nível.",
      ranking: "Melhores do Desafio",
      offline: "Sem conexão com o servidor: dá para jogar, e os pontos serão enviados depois.",
      saving: "Salvando sua pontuação...",
      tooSoon: "Suas últimas vitórias ainda não foram contadas porque vieram muito rápido. Dá para jogar, e elas serão enviadas daqui a alguns minutos.",
      savedLater: "Seus pontos ainda não foram contados e serão enviados depois.",
      gained: "+{{points}} pontos!",
      total: "Pontuação total: {{points}}",
      place: "{{position}} lugar"
    },

    // Story mode
    story: {
      title: "História",
      subtitle: "Num reino onde a sorte é lei, John Neverlucky tem 16 invernos, um sangue amaldiçoado e uma camisa reserva.",
      chapter: "Capítulo {{chapter}}",
      chapters: "Capítulos",
      locked: "Termine o capítulo anterior",
      skip: "Pular",
      tap: "toque para continuar",
      luckWarning: "Os poderes do rival dependem da sorte. E a Sorte já escolheu um lado. Não é o seu.",
      uses: "{{name}} usa {{power}}",
      streak: "{{count}}ª vez seguida nesta partida",
      won: "Sem sorte nenhuma. Só esforço!",
      continue: "Continuar a história",
      champion: "John Neverlucky, campeão de NeverLucky",
      moral: "Ele nunca teve sorte. Teve um pai caolho que acreditou, uma amiga com um corvo mal-educado e duas mil partidas de treino."
    },

    // Ranked queue
    ranked: {
      title: "Ranqueada",
      subtitle: "Enfrente outros jogadores e suba de rank.",
      points: "{{points}} pontos",
      toNext: "Faltam {{points}} para {{name}}",
      top: "Você chegou ao topo",
      from: "a partir de {{points}}",
      pointsOnly: "só pontuação",
      wins: "Vitórias",
      losses: "Derrotas",
      position: "Posição",
      record: "{{won}}V {{lost}}D",
      ranking: "Melhores da ranqueada",
      empty: "Ninguém pontuou ainda. O primeiro lugar está livre!",
      needDeck: "Você precisa ter um deck pronto antes de jogar a ranqueada. Monte e salve o seu; depois é só procurar a partida.",
      deckTimeLeft: "Tempo para escolher o deck: {{seconds}} segundos",
      deckTimeNote: "Quando o tempo acabar, entra o seu primeiro deck salvo que estiver pronto.",
      opponentDeckTime: "Tempo do oponente para escolher o deck",
      turnChoiceTimeLeft: "Tempo para escolher quem começa: {{seconds}} segundos",
      turnChoiceTimeNote: "Se o tempo acabar, você fica com o lado que o oponente não pediu.",
      opponentTurnChoiceTime: "Se o tempo do oponente acabar, vale a sua escolha.",
      createDeck: "Criar deck",
      play: "Procurar partida",
      resume: "Voltar à partida",
      searching: "Procurando um oponente...",
      rules: "Cada rank vai da divisão 5 à 1; no Challenger vale só a pontuação. Primeiro procuramos alguém do seu rank; depois, dos ranks vizinhos. Vencer alguém mais forte vale mais. Cada turno tem 60 segundos, e quem deixa o tempo acabar 3 vezes seguidas perde; na preparação, quem fica 2 minutos parado também pode perder.",
      botNote: "Durante o beta teremos alguns bots na ranqueada.",
      loading: "Carregando seu rank...",
      offline: "Não foi possível falar com o servidor.",
      change: "{{points}} pontos",
      promoted: "Você subiu para {{name}}!",
      demoted: "Você caiu para {{name}}.",
      again: "Jogar outra ranqueada",
      opponentGone: "{{name}} parou de jogar.",
      claim: "Reivindicar vitória"
    },

    // End of the match
    gameOver: {
      victory: "VITÓRIA",
      won: "Hoje a sorte foi sua!",
      lost: "Você perdeu,",
      mock: "OTÁRIO!",
      signature: "Sem sorte. Só habilidade.",
      playAgain: "Jogar novamente"
    },

    // Online match
    online: {
      opponentTurn: "Vez de {{name}}",
      confirmSurrender: "Desistir da partida? A vitória será do outro jogador.",
      sending: "Enviando...",
      refused: "Essa jogada não é permitida agora.",
      timeUp: "Seu tempo acabou: o turno passou para o adversário.",
      turnTime: "Tempo do turno: {{seconds}} segundos",
      offline: "Sem conexão com o servidor. Tente de novo.",
      taunt: "Ataque primeiro a unidade com Taunt",
      immune: "Essa unidade está imune nesta rodada",
      meleeFirst: "Ataque primeiro as unidades corpo a corpo",
      laneFull: "Essa fileira já está cheia",
      unitsOnly: "Esse poder só atinge unidades",
      noTarget: "Não há alvo para essa magia agora",
      badTarget: "Essa magia não pode mirar aí"
    },

    // Targeting
    targeting: {
      select_target: "Selecione um alvo para {{powerName}}",
      select_heal_target: "Selecione um alvo para curar",
      select_first: "{{powerName}}: escolha o primeiro alvo",
      select_second: "{{powerName}}: agora o segundo alvo",
      cancel: "Cancelar"
    },

    // The talent tree of each hero (see talents.js)
    talents: {
      title: "Árvore de Talentos",
      open: "Talentos",
      points: "Pontos: {{spent}}/{{total}}",
      row: "Etapa {{tier}}",
      locked: "Abre com {{points}} pontos acima, neste caminho",
      choice: "Em cada etapa de um caminho só um dos três talentos pode ser seu",
      cost: "{{cost}} pt",
      inPath: "Pontos aqui: {{points}}",
      rank: "{{rank}}/{{max}}",
      reset: "Recomeçar",
      close: "Pronto",
      note: "Três caminhos: dano, cartas e mana; em todos, a segunda e a quarta etapa protegem o herói. Os 16 pontos completam um caminho (10 pontos) e três etapas de outro. Em cada etapa você escolhe um dos três talentos, e a etapa seguinte abre com os pontos gastos no mesmo caminho. Um caminho completo libera um de três poderes especiais, sem custo de pontos, no lugar do poder do herói. Vale em todas as partidas com este herói.",
      capstone: "Fim do caminho: um poder especial",
      capstoneChoice: "Só um poder especial na árvore toda, no lugar do poder do herói",
      newPower: "Novo poder do herói",
      summary: "{{spent}} de {{total}} pontos",
    },

    // Gameboard Lanes
    lanes: {
      melee: "CORPO A CORPO",
      ranged: "LONGA DISTÂNCIA",
      null: "MAGIA"
    },

    // Instructions Panel
    instructions: {
      title: "Como Jogar",
      sections: {
        interface: {
          title: "Cartas e poderes",
          details: "No celular, segure uma carta ou um poder para ver o que faz. No computador, passe o mouse."
        },
        combat: {
          title: "Combate",
          melee: "Corpo a corpo: recebe dano de volta ao atacar outra unidade corpo a corpo.",
          ranged: "Longa distância: não recebe dano ao atacar.",
          meleeVsRanged: "Unidades corpo a corpo só atacam as de longa distância e o herói se não houver inimigo corpo a corpo, ou se todos os que houver estiverem imunes.",
          mists: "Névoa verde em volta da carta: a unidade pode atacar. Amarela: entrou agora e espera a próxima rodada. Vermelha: já atacou."
        },
        cardEffects: {
          title: "Efeitos das Cartas",
          charge: "Charge: Ataca imediatamente",
          taunt: "Taunt: Deve ser atacado primeiro (menos enquanto está imune)",
          immuneFirstTurn: "Imune na 1ª rodada: Não pode ser alvo até a próxima vez do dono. Enquanto isso, o Taunt dela não vale e ela não bloqueia a fileira. Dano em área e Deathrattle ainda a acertam",
          lifesteal: "Lifesteal: Cura o herói ao atacar",
          battlecry: "Battlecry: Efeito ao ser jogada",
          deathrattle: "Deathrattle: Efeito ao morrer",
          area: "Dano em área (todas as unidades, ou uma fileira): Acerta também as imunes, e quem morre dele não dispara o Deathrattle"
        },
        resources: {
          title: "Recursos",
          manaGain: "Ganhe +1 mana máxima por turno (máx. 10)",
          cardDraw: "Compre 1 carta no início do turno",
          second: "Quem joga em segundo começa com 1 carta e 1 de mana a mais",
          heroPower: "Use cada poder de herói 1x por turno, o do seu herói incluído"
        },
        strategy: {
          title: "Estratégia",
          controlBoard: "Controle o campo com unidades corpo a corpo",
          rangedThreats: "Use as de longa distância para eliminar ameaças",
          clerics: "Clérigos curam além de 30 HP",
          planAhead: "Planeje seus turnos com antecedência"
        }
      }
    }
  },
  en: {
    // HomePage
    gameTitle: "NeverLucky Card Game",
    gameDescription: "A strategic card game where you build your deck, select hero powers, and face opponents in epic battles.",
    loginButton: "Login",
    registerButton: "Register",
    features: {
      decks: {
        title: "Custom Decks",
        description: "Build your deck with unique cards of warriors, archers, and clerics."
      },
      heroPowers: {
        title: "Hero Powers",
        description: "Choose special powers that define your playstyle."
      },
      battles: {
        title: "Strategic Battles",
        description: "Position your units in melee and ranged lines to control the battlefield."
      }
    },

    // App: the session kept on the device, checked when the game opens
    wakingServer: "Waking up the server...",
    wakingServerHint: "The server sleeps when nobody is playing. The first visit can take up to a minute.",
    serverUnreachable: "Could not reach the server",
    serverUnreachableHint: "Your account is still signed in on this device. Try again in a moment.",
    sessionRetry: "Try again",

    // LoginPage
    loginTitle: "Login to Game",
    usernameLabel: "Username",
    passwordLabel: "Password",
    usernamePlaceholder: "Enter your username",
    passwordPlaceholder: "Enter your password",
    loginButtonText: "Login",
    loggingIn: "Logging in...",
    noAccount: "Don't have an account? Register",
    backToHome: "Back to Home",
    loginError: "Invalid username or password",
    connectionError: "Connection error. Check if the server is running.",
    tooManyAttempts: "Too many attempts. Wait a few minutes and try again, or reset the password.",

    // RegisterPage
    registerTitle: "Register Player",
    confirmPasswordLabel: "Confirm Password",
    confirmPasswordPlaceholder: "Confirm your password",
    registerButtonText: "Register",
    registering: "Registering...",
    hasAccount: "Already have an account? Login",
    allFieldsRequired: "All fields are required",
    passwordsDontMatch: "Passwords do not match",
    passwordTooShort: "Password must be at least 8 characters",
    registrationSuccess: "Registration successful! Please login to continue.",
    registrationError: "Error registering user",

    // Tutorial
    tutorial: {
      start: "Start Tutorial",
      next: "Next",
      skip: "Skip the whole tutorial",
      toSetup: "I can fight already: go straight to making a setup",
      chapter: "Chapter {{chapter}} / {{total}}",
      lessons: "{{count}} lessons · {{progress}}% complete",
      startChapter: "Start Chapter",
      step: "Step {{step}} / {{total}}",
      waiting: "Do the action above to continue…",
      leave: "Leave",
      leaveTitle: "Leave the tutorial",
      done: "Tutorial Complete!",
      doneDetails: "You can fight and make a setup from scratch. This was yours:",
      howToPlay: "To play: log in, choose \"{{duel}}\" and then \"{{create}}\". It is the same four screens, in the same order.",
      toMenu: "Go to the Menu"
    },

    // Start menu
    menu: {
      logout: "Log out",
      friends: "Friends",
      decks: "Saved Decks",
      tagline: "Zero luck · Pure skill",
      duel: "Start Duel"
    },

    // Shared by several screens
    common: {
      back: "Back",
      cancel: "Cancel",
      loading: "Loading...",
      sending: "Sending...",
      retry: "Try again",
      crashed: "Something went wrong",
      reload: "Reload",
      carryOn: "Continue"
    },

    // The best players of each mode
    leaderboard: {
      title: "Leaderboard",
      subtitle: "The best of the kingdom. None of them by luck.",
      challenge: "Challenge Mode",
      ranked: "Matchmaking (Ranked)",
      player: "Player",
      level: "Level",
      record: "Rank and matches",
      points: "Points",
      mine: "You are in {{place}} place, with {{points}} points",
      unplaced: "You have not scored in this mode yet",
      loading: "Unrolling the parchment..."
    },

    // The steps of the setup
    setup: {
      heroTitle: "Choose your Hero",
      heroSubtitle: "Each one brings a power of their own, besides the 3 you are about to choose",
      heroPower: "Hero's own power",
      heroPerTurn: "once per turn",
      heroPassive: "Hero passive · always on",
      heroLook: "Look · kept for this hero",
      heroLookDefault: "Default",
      heroLookError: "The look could not be changed. Try again.",
      heroStoryNote: "In the Story it is John who fights, but he learns the blow of the hero you choose.",
      heroReady: "Your opponent has chosen a hero",
      heroChoosing: "Your opponent is still choosing a hero",
      heroMissing: "Choose a hero",
      heroConfirm: "Confirm Hero",
      heroNext: "Next: Choose Passives",
      heroError: "The hero could not be sent. Try again.",
      confirmed: "Confirmed: waiting for the other player...",
      passivesTitle: "Choose Your Passive Skills",
      passivesSubtitle: "Choose exactly 3 skills • {{count}}/3 selected",
      passivesNote: "These skills stay active for the whole match",
      passivesReady: "Your opponent has confirmed the passive skills",
      passivesChoosing: "Your opponent is still choosing passive skills",
      passivesMissing: "Skills to choose: {{count}}",
      passivesConfirm: "Confirm Passives",
      passivesNext: "Next: Choose Deck",
      passivesError: "The passive skills could not be sent. Try again.",
      deckTitle: "Build your Deck",
      deckSubtitle: "Choose 15 to 20 cards • {{count}}/20 selected",
      deckReady: "Your opponent has confirmed the deck",
      deckChoosing: "Your opponent is still choosing the deck",
      deckMissing: "Cards to choose: {{count}}",
      deckConfirm: "Confirm Deck",
      deckNext: "Next: Choose Powers",
      deckError: "The deck could not be sent. Try again.",
      deckDone: "Deck complete",
      deckFull: "You cannot select more than 20 cards!",
      deckSelected: "Selected Cards ({{count}}/20)",
      deckEmpty: "No cards selected yet.",
      deckTab: { ALL: "All", WARRIOR: "Melee", ARCHER: "Archers", CLERIC: "Clerics", SPELL: "Spells" },
      deckDiscount: "Tactical Efficiency: costs 1 less",
      deckManaLabel: "Mana",
      deckManaAll: "All",
      deckManaUp: "Mana: lowest first",
      deckManaDown: "Mana: highest first",
      deckManaNone: "No card with that cost in this tab.",
      deckSort: "Sort by mana",
      deckSortHint: "Cards are drawn in the order of the list: this puts the cheapest first.",
      powersTitle: "Choose your Hero Powers",
      powersSubtitle: "Choose exactly 3 powers • {{count}}/3 selected",
      powersReady: "Your opponent has confirmed the hero powers",
      powersChoosing: "Your opponent is still choosing hero powers",
      powersMissing: "Powers to choose: {{count}}",
      powersConfirm: "Confirm Powers",
      powersStart: "Start Game!",
      powersError: "The hero powers could not be sent. Try again.",
      powerCost: "{{cost}} mana",
      powerTarget: "Needs a target",
      waitingTitle: "All set!",
      waitingSubtitle: "As soon as the other player confirms, you both choose who goes first.",
      opponentChoices: "Your opponent's choices"
    },

    // Saved setups
    presets: {
      addPower: "Choose the 3rd power",
      title: "Saved Decks",
      subtitle: "Keep up to {{count}} setups of hero, passives, deck and powers in your account",
      slot: "Slot {{slot}}",
      slotEmpty: "Slot {{slot}} (empty)",
      empty: "Empty",
      hero: "Hero",
      passives: "Passive skills",
      powers: "Hero powers",
      deck: "Deck",
      average: "average cost {{mana}}",
      order: "In the order the cards will be drawn",
      loading: "Loading your saved decks...",
      loadError: "Your saved decks could not be loaded.",
      edit: "Edit",
      remove: "Delete",
      create: "Create",
      confirmRemove: "Delete \"{{name}}\"? This cannot be undone.",
      removeError: "It could not be deleted. Try again.",
      playTitle: "How will you play?",
      playSubtitle: "Use a saved setup or build a new one",
      rankedSubtitle: "Choose one of your finished decks",
      newLoadout: "Build a new setup",
      playThis: "Play with this one",
      sendError: "The setup could not be sent. Try again.",
      name: "Name of the setup",
      saveTitle: "Save this setup (optional)",
      saveDetails: "Hero, passives, deck and powers are kept in your account for the next matches.",
      saveButton: "Save setup",
      replace: "Replace \"{{name}}\"",
      confirmReplace: "Replace \"{{name}}\"? The old setup will be lost.",
      saved: "\"{{name}}\" saved in slot {{slot}}.",
      saveError: "It could not be saved. Try again.",
      incomplete: "Choose the 3 powers to be able to save."
    },

    // Friends
    friends: {
      title: "Friends",
      search: "Find Players",
      searchPlaceholder: "Type a username...",
      searchMin: "Type at least 3 letters.",
      sendRequest: "Send Request",
      pending: "Pending Requests",
      accept: "Accept",
      reject: "Decline",
      invites: "Game Invitations",
      inviteFrom: "Invitation from",
      active: "Matches in Progress",
      against: "Against",
      resume: "Continue",
      list: "Friends List",
      none: "No friends added yet.",
      online: "Online",
      offline: "Offline",
      invite: "Invite to Play",
      remove: "Remove",
      loadError: "Your friends could not be loaded",
      requestSent: "Friend request sent!",
      requestAccepted: "Friend request accepted!",
      requestRejected: "Friend request declined.",
      removed: "Friend removed.",
      inviteSent: "Game invitation sent!",
      inviteAccepted: "Invitation accepted! Loading the match...",
      inviteDeclined: "Invitation declined."
    },

    // What the server answers when it refuses something, by the text it sends
    server: {
      "connection_failed": "No connection to the server. Try again.",
      "Username already exists": "That username is already taken",
      "Username must be between 3 and 50 characters": "The username must have between 3 and 50 characters",
      "Username may only contain letters, digits and underscores": "The username may only have letters, digits and underscores",
      "Password must be between 8 and 128 characters": "The password must have between 8 and 128 characters",
      "Not authenticated": "Your session has expired. Log in again.",
      "Invitation is not pending": "That invitation no longer stands",
      "You are not the invited player": "That invitation is not for you",
      "Only friends can be invited": "Only friends can be invited",
      "You cannot invite yourself": "You cannot invite yourself",
      "Too many invites waiting for an answer": "You already have too many invites waiting for an answer. Wait for your friends to reply.",
      "Too many invites, try again in a few minutes": "Too many invites in a short time. Try again in a few minutes.",
      "Game not found": "Match not found",
      "The setup of this game is over": "The setup of this match is over",
      "The game is not in progress": "That match is not in progress",
      "unknown": "It could not be done. Try again."
    },

    // Game Log
    gamelog: {
      title: "Game Log",
      empty: "No actions yet...",
      entries: "entries",
      hidden: "({{count}} hidden)",
      you: "You",
      opponent: "Your opponent",
      myHero: "your hero",
      enemyHero: "the enemy hero",
      unit: "Unit",
      card_played: "{{who}} played {{card}} ({{mana}} mana)",
      attack: "{{card}} attacked {{target}}: {{damage}} damage",
      heal: "{{card}} healed {{target}} for {{damage}}",
      hero_power: "{{who}} used {{effect}}",
      my_turn: "Round {{turn}}: your turn",
      their_turn: "Round {{turn}}: your opponent's turn"
    },

    // Game UI
    gameUI: {
      endTurn: "End Turn",
      player: "Player",
      enemy: "Enemy",
      surrender: "Surrender",
      confirmSurrender: "Surrender the match? It counts as a defeat.",
      close: "Close",
      sound: "Sound",
      music: "Music",
      effects: "Effects",
      holograms: "3D holograms",
      hologramsOn: "On: the units fight in 3D",
      hologramsOff: "Off: lighter on the device",
      hologramsAutoOff: "The 3D holograms were turned off by the game: this browser could not draw them.",
      hologramsAutoOffShort: "Turned off by the game: the browser could not draw them",
      hologramsRetry: "Turn back on",
      needsTarget: "Choose a target",
      powerUsed: "Used"
,
      spellBonus: "{{base}} + {{bonus}} from spell power = {{total}}",
      lastWordsNow: "If it dies now, it hits: {{name}} ({{life}} life)",
      lastWordsHero: "If it dies now, it hits the enemy hero",
      nextDraws: "Next draws",
      nextDrawsShow: "Show the next cards of the deck",
      nextDrawsHide: "Fold the list",
      nextDrawsEmpty: "The deck is empty",
      nextDrawsUnknown: "The deck order is not available in this match",
      nextDrawsMore: "and {{count}} more",
      aim: {
        enemy: "Target: an enemy (unit or hero)",
        enemyUnit: "Target: an enemy unit",
        ally: "Target: an ally (unit or hero)",
        allyUnit: "Target: an allied unit",
        allyFighter: "Target: an allied unit that attacks (not a cleric)",
        allyMelee: "Target: an allied melee unit",
        none: "No target: the effect happens when played"
      }
    },

    // Who plays first
    turn: {
      title: "Who goes first?",
      subtitle: "If both choose the same, the dice decide.",
      first: "Play first",
      firstDetails: "You act before your opponent",
      second: "Play second",
      secondDetails: "You start with 1 more card and 1 more mana",
      waitingFirst: "You asked to play first. Waiting for {{name}} to choose...",
      waitingSecond: "You asked to play second. Waiting for {{name}} to choose...",
      sendError: "Your choice could not be sent. Try again.",
      back: "Back",
      you: "You",
      bothFirst: "Both want to play first!",
      bothSecond: "Both want to play second!",
      diceDecide: "The dice decide...",
      playsFirst: "You play first",
      playsSecond: "You play second",
      diceResult: "You rolled {{mine}} and {{name}} rolled {{theirs}}",
      noDice: "You and {{name}} got opposite sides, no dice needed"
    },

    // Challenge mode
    rogue: {
      title: "Dungeon",
      subtitle: "Roguelike: go down floor by floor with a single hero. Lost life does not come back on its own and the first defeat ends the run.",
      rules: "Pick a hero, 3 powers, 3 passives, the deck and the talent tree. Each floor won gives +1 talent point, heals 40% of the lost life and gives a single reward of your choice: an improvement that lasts the whole run (for the hero, for the units or of tactics, such as starting with more mana), an extra card or forging a unit. On odd floors you can also rest; on even ones, throw a card away. Every 5 floors the improvement is a relic, far stronger. The rivals and the offers of each floor are always the same, no luck. Leaving a fight halfway counts as a defeat. The ranking keeps each player's best run.",
      best: "Best run",
      bestFloor: "Floors (best)",
      floor: "Floor {{floor}}",
      floors: "{{floors}} floors",
      wounds: "-{{hp}} life",
      healthy: "Full life",
      vigor: "+{{hp}} max life",
      deck: "Deck: {{count}}/{{max}}",
      runScore: "Run: {{points}} points",
      talents: "Talents {{spent}}/{{total}} (whole tree: {{full}})",
      rewardTitle: "Floor reward",
      onlyOne: "Pick only one",
      boon: "Improvement",
      boonText: "Betters the hero, the units or the start of the fights until the run ends",
      relic: "Relic",
      relicText: "A far stronger improvement, found only every 5 floors",
      card: "Extra card",
      cardText: "A new card goes into the deck",
      kinds: { hero: "Hero", units: "Units", tactics: "Tactics", relic: "Relic" },
      taken: "{{count}} of {{max}}",
      boons: "Improvements",
      forge: "Forge",
      forgeText: "A unit of the deck gains +{{n}} attack (or healing) and +{{n}} life, on every copy",
      purge: "Throw away",
      purgeText: "A card leaves the deck: the others come sooner",
      pick: {
        boon: "Which improvement?",
        relic: "Which relic?",
        card: "Which card goes into the deck?",
        forge: "Which unit goes to the forge?",
        purge: "Which card leaves the deck?"
      },
      pickBack: "Back to the rewards",
      forged: "Forged +{{n}}",
      takeCard: "Goes into the deck, where its cost puts it",
      rest: "Rest",
      restText: "Recover all lost life",
      chooseFirst: "Pick the reward before going down",
      descend: "Go down",
      abandon: "Abandon",
      newRun: "New run",
      confirmNew: "Starting another run ends the current one where it is. Continue?",
      confirmAbandon: "Abandon the run? Its points stay in the ranking.",
      fled: "The last fight was left halfway and counted as a defeat.",
      overTitle: "Run over",
      overText: "{{floors}} floors cleared, {{points}} points.",
      floorWon: "Floor {{floor}} cleared. Below waits {{name}}.",
      runOver: "The run ends here, after {{floors}} floors.",
      toCamp: "Camp",
      seeRun: "See run",
      offline: "no connection to the account: this run is not in the ranking",
      ranking: "Dungeon ranking"
    },
    challenge: {
      title: "Challenge",
      subtitle: "Each victory brings a stronger, smarter rival with other powers.",
      level: "Level {{level}}",
      best: "Highest level you have reached: {{level}}.",
      life: "Life",
      mana: "Starting mana",
      growth: "Mana per turn",
      upTo: "(up to {{max}})",
      deck: "Cards in the deck",
      draw: "(draws {{count}} a turn)",
      attackCut: "Unit attack",
      talents: "Talents",
      talentsNote: "units' attack, powers' damage",
      attackCutNote: "(at least 1)",
      unitLife: "Unit life",
      skill: "Intelligence",
      powers: "Powers",
      passives: "Passives",
      face: "Face it",
      changeDeck: "Change deck",
      restart: "Start over from level 1",
      confirmRestart: "Go back to level 1? The highest level you have reached is kept.",
      won: "You defeated {{name}}!",
      lost: "{{name}} won this time.",
      next: "Next: {{name}}, level {{level}}",
      tryAgainHint: "You are still on level {{level}}. Try again, with the same deck or another one.",
      nextButton: "Next challenge",
      tryAgain: "Try again",
      menu: "Main menu",
      score: "Your score",
      worth: "This victory is worth",
      upToPoints: "up to {{points}}",
      penalty: "{{count}} defeat(s) at this level: worth {{percent}}% less until you win.",
      rules: "Winning with more life, in fewer rounds and without losing first is worth more. Your best result at each level counts.",
      ranking: "Best of the Challenge",
      offline: "No connection to the server: you can play, and the points will be sent later.",
      saving: "Saving your score...",
      tooSoon: "Your last wins were not counted yet because they came too fast. You can play, and they will be sent in a few minutes.",
      savedLater: "Your points were not counted yet and will be sent later.",
      gained: "+{{points}} points!",
      total: "Total score: {{points}}",
      place: "{{position}} place"
    },

    // Story mode
    story: {
      title: "Story",
      subtitle: "In a kingdom where luck is the law, John Neverlucky is 16, has cursed blood and carries a spare shirt.",
      chapter: "Chapter {{chapter}}",
      chapters: "Chapters",
      locked: "Finish the previous chapter",
      skip: "Skip",
      tap: "tap to continue",
      luckWarning: "The rival's powers depend on luck. And Luck has already picked a side. It is not yours.",
      uses: "{{name}} uses {{power}}",
      streak: "{{count}} in a row in this match",
      won: "No luck at all. Just hard work!",
      continue: "Continue the story",
      champion: "John Neverlucky, NeverLucky champion",
      moral: "He never had luck. He had a one-eyed father who believed, a friend with a rude raven and two thousand practice matches."
    },

    // Ranked queue
    ranked: {
      title: "Ranked",
      subtitle: "Face other players and climb the ranks.",
      points: "{{points}} points",
      toNext: "{{points}} to go for {{name}}",
      top: "You have reached the top",
      from: "from {{points}}",
      pointsOnly: "points only",
      wins: "Wins",
      losses: "Losses",
      position: "Position",
      record: "{{won}}W {{lost}}L",
      ranking: "Best of the ranked queue",
      empty: "Nobody has scored yet. First place is free!",
      needDeck: "You need a finished deck before playing ranked. Build and save yours, then look for a match.",
      deckTimeLeft: "Time to choose a deck: {{seconds}} seconds",
      deckTimeNote: "When the time runs out, your first finished saved deck is used.",
      opponentDeckTime: "Your opponent's time to choose a deck",
      turnChoiceTimeLeft: "Time to choose who begins: {{seconds}} seconds",
      turnChoiceTimeNote: "If the time runs out, you get the side your opponent did not ask for.",
      opponentTurnChoiceTime: "If your opponent runs out of time, your choice stands.",
      createDeck: "Create a deck",
      play: "Find a match",
      resume: "Back to the match",
      searching: "Looking for an opponent...",
      rules: "Each rank goes from division 5 to 1; as a Challenger only the points count. We look for somebody of your rank first, then of the ones next to it. Beating a stronger player is worth more. Each turn has 60 seconds, and whoever lets the time run out 3 times in a row loses; during the setup, standing still for 2 minutes may also lose the match.",
      botNote: "During the beta there will be some bots in ranked.",
      loading: "Loading your rank...",
      offline: "Could not reach the server.",
      change: "{{points}} points",
      promoted: "You rose to {{name}}!",
      demoted: "You fell to {{name}}.",
      again: "Play another ranked match",
      opponentGone: "{{name}} has stopped playing.",
      claim: "Claim the victory"
    },

    // End of the match
    gameOver: {
      victory: "VICTORY",
      won: "Today luck was yours!",
      lost: "You lost,",
      mock: "SUCKER!",
      signature: "No luck. Just skill.",
      playAgain: "Play again"
    },

    // Online match
    online: {
      opponentTurn: "{{name}}'s turn",
      confirmSurrender: "Surrender the match? The other player will win.",
      sending: "Sending...",
      refused: "That move is not allowed right now.",
      timeUp: "Your time ran out: the turn passed to your opponent.",
      turnTime: "Turn time: {{seconds}} seconds",
      offline: "No connection to the server. Try again.",
      taunt: "Attack the unit with Taunt first",
      immune: "That unit is immune this round",
      meleeFirst: "Attack the melee units first",
      laneFull: "That lane is already full",
      unitsOnly: "That power only hits units",
      noTarget: "There is nothing to aim that spell at now",
      badTarget: "That spell cannot aim there"
    },

    // Targeting
    targeting: {
      select_target: "Select a target for {{powerName}}",
      select_heal_target: "Select a target to heal",
      select_first: "{{powerName}}: choose the first target",
      select_second: "{{powerName}}: now the second target",
      cancel: "Cancel"
    },

    // The talent tree of each hero (see talents.js)
    talents: {
      title: "Talent Tree",
      open: "Talents",
      points: "Points: {{spent}}/{{total}}",
      row: "Step {{tier}}",
      locked: "Opens with {{points}} points above, in this path",
      choice: "At each step of a path only one of the three talents can be yours",
      cost: "{{cost}} pt",
      inPath: "Points here: {{points}}",
      rank: "{{rank}}/{{max}}",
      reset: "Start over",
      close: "Done",
      note: "Three paths: damage, cards and mana; in all of them, the second and fourth steps protect the hero. The 16 points complete one path (10 points) and three steps of another. At each step you choose one of the three talents, and the next step opens with the points spent in the same path. A complete path unlocks one of three special powers, at no point cost, instead of the hero's power. It counts in every match with this hero.",
      capstone: "End of the path: a special power",
      capstoneChoice: "Only one special power in the whole tree, instead of the hero's power",
      newPower: "New hero power",
      summary: "{{spent}} of {{total}} points",
    },

    // Gameboard Lanes
    lanes: {
      melee: "MELEE",
      ranged: "RANGED",
      null: "SPELL"
    },

    // Instructions Panel
    instructions: {
      title: "How to Play",
      sections: {
        interface: {
          title: "Cards and powers",
          details: "On a phone, hold a card or a power to see what it does. On a computer, point at it."
        },
        combat: {
          title: "Combat",
          melee: "Melee: Attacks in close combat. Takes damage when attacking melee units.",
          ranged: "Ranged: Attacks from distance. Takes no damage when attacking.",
          meleeVsRanged: "Melee can attack ranged units and the hero only if there are no enemy melee units, or if all of them are immune.",
          mists: "Green mist around the card: the unit can attack. Yellow: it has just arrived and waits for the next round. Red: it has already attacked."
        },
        cardEffects: {
          title: "Card Effects",
          charge: "Charge: Attacks immediately when played",
          taunt: "Taunt: Must be attacked first (except while it is immune)",
          immuneFirstTurn: "Immune in its first round: Cannot be targeted until its owner's next turn. Meanwhile its Taunt does not count and it does not hold the line. Area damage and Deathrattle still hit it",
          lifesteal: "Lifesteal: Heals your hero when attacking",
          battlecry: "Battlecry: Effect when played",
          deathrattle: "Deathrattle: Effect when dying",
          area: "Area damage (all units, or one lane): It also hits immune units, and whoever dies of it does not trigger its Deathrattle"
        },
        resources: {
          title: "Resources",
          manaGain: "Gain +1 max mana per turn (max 10)",
          cardDraw: "Draw 1 card at the start of your turn",
          second: "Whoever plays second starts with 1 more card and 1 more mana",
          heroPower: "Use each hero power once per turn, your hero's own included"
        },
        strategy: {
          title: "Strategy",
          controlBoard: "Control the board with melee units",
          rangedThreats: "Use ranged units to eliminate threats safely",
          clerics: "Clerics can heal beyond 30 HP",
          planAhead: "Plan your turns in advance"
        }
      }
    }
  }
};

// The texts of the newer screens live in their own files, one per area
for (const extra of [ACCOUNT_TEXTS, SHOP_TEXTS, APP_TEXTS, MONETIZATION_TEXTS]) {
  for (const language of ['pt', 'en']) {
    const { server = {}, ...rest } = extra[language];
    translations[language] = { ...translations[language], ...rest, server: { ...translations[language].server, ...server } };
  }
}

export default translations;
