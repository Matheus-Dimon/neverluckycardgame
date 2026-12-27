/*
 * Texts of the account, legal and community screens, merged into translations.js (same keys in
 * both languages). The legal pages themselves are in legalTexts.js.
 */
export const ACCOUNT_TEXTS = {
  pt: {
    emailLabel: "E-mail (opcional)",
    emailPlaceholder: "para recuperar a senha",
    usernameHint: "Só para entrar na conta. Os outros não o veem se você tiver um nickname.",
    nickname: {
      label: "Nickname (opcional)",
      placeholder: "Como os outros vão ver você",
      hint: "De 3 a 20 letras, números ou espaços. Vazio: aparece o nome de usuário, e você escolhe depois, de graça.",
      title: "Nickname",
      text: "O nome que todos veem na partida, nos rankings e na lista de amigos. O nome de usuário, usado para entrar, não muda.",
      current: "Hoje você aparece como {{name}}",
      free: "A primeira escolha é grátis.",
      changes: "Trocas disponíveis: {{count}}",
      none: "Para trocar de novo, compre uma troca. Ela fica guardada até você usar.",
      new: "Novo nickname",
      save: "Usar este nickname",
      confirm: "Passar a aparecer como {{name}}? Isso gasta uma troca.",
      saved: "Pronto: agora você aparece como {{name}}.",
      inShop: "Trocar nickname",
      checkoutLine: "Uma troca de nickname, para usar quando quiser",
      paidLine: "Troca liberada. Feche esta janela e escolha o nome novo."
    },
    emailHint: "Só usamos para você recuperar a senha. Sem e-mail, não há como recuperar a conta.",
    acceptTerms: "Ao criar a conta, você concorda com os {{terms}} e a {{privacy}}.",
    forgotPassword: "Esqueci minha senha",

    forgot: {
      title: "Recuperar senha",
      text: "Digite o e-mail da sua conta. Se ele estiver cadastrado, você receberá um link para escolher uma nova senha. O link vale por 30 minutos e só pode ser usado uma vez.",
      send: "Enviar link",
      sending: "Enviando...",
      sent: "Pronto. Se esse e-mail tiver uma conta, o link chega em alguns minutos. Olhe também o spam.",
      noEmail: "Sua conta não tem e-mail? Então não há como recuperá-la: crie outra ou, se lembrar a senha, cadastre um e-mail em Conta."
    },
    reset: {
      title: "Nova senha",
      newPassword: "Nova senha",
      save: "Salvar nova senha",
      saving: "Salvando...",
      done: "Senha trocada. Entre com a nova senha.",
      goLogin: "Ir para o login"
    },

    account: {
      title: "Conta",
      menu: "Conta",
      username: "Nome de usuário",
      email: "E-mail",
      noEmail: "Nenhum e-mail cadastrado: sem ele, não há como recuperar a senha.",
      newEmail: "Novo e-mail",
      currentPassword: "Sua senha atual",
      saveEmail: "Salvar e-mail",
      removeEmail: "Remover e-mail",
      emailSaved: "E-mail salvo.",
      blockedTitle: "Jogadores bloqueados",
      noneBlocked: "Você não bloqueou ninguém.",
      unblock: "Desbloquear",
      deleteTitle: "Excluir conta",
      deleteText: "Apaga seu e-mail, senha, amigos, decks salvos, progresso e posições nos rankings. As partidas que outros jogadores fizeram contra você continuam no histórico deles, com o nome \"conta excluída\". Não dá para desfazer.",
      typeUsername: "Digite seu nome de usuário ({{username}}) para confirmar",
      deleteButton: "Excluir minha conta para sempre",
      deleting: "Excluindo...",
      deleted: "Sua conta foi excluída.",
      legal: "Termos e privacidade",
      back: "Voltar"
    },

    moderation: {
      block: "Bloquear",
      report: "Denunciar",
      confirmBlock: "Bloquear {{name}}? Vocês deixam de ser amigos e ele não poderá mandar pedidos nem convites.",
      blocked: "{{name}} foi bloqueado.",
      reportTitle: "Denunciar {{name}}",
      reason: "Motivo",
      reasons: {
        CHEATING: "Trapaça ou abuso de falha",
        OFFENSIVE_NAME: "Nome ofensivo",
        HARASSMENT: "Assédio ou ameaça",
        OTHER: "Outro"
      },
      details: "Detalhes (opcional)",
      send: "Enviar denúncia",
      sent: "Denúncia recebida. Obrigado.",
      cancel: "Cancelar"
    },

    legal: {
      terms: "Termos de Uso",
      privacy: "Política de Privacidade",
      about: "Como jogar",
      updated: "Última atualização: {{date}}",
      draft: "Rascunho: os trechos marcados com TODO precisam de revisão jurídica antes de valer.",
      back: "Voltar"
    },

    download: {
      title: "Baixar o jogo",
      windows: "Baixar para Windows",
      play: "Baixar no Google Play"
    },
    community: {
      title: "Comunidade",
      discord: "Discord",
      instagram: "Instagram",
      x: "X",
      youtube: "YouTube",
      facebook: "Facebook",
      tiktok: "TikTok",
      steam: "Steam",
      support: "Apoie o jogo"
    },


    server: {
      "Email already in use": "Esse e-mail já está em uma conta",
      "Invalid email": "E-mail inválido",
      "Invalid nickname": "O nickname precisa ter de 3 a 20 letras, números ou espaços",
      "Nickname not allowed": "Esse nickname não é permitido",
      "Nickname already in use": "Alguém já usa esse nome",
      "No nickname change available": "Você não tem trocas de nickname disponíveis",
      "Invalid or expired link": "Link inválido ou vencido. Peça outro.",
      "Wrong password": "Senha incorreta",
      "Type your username to confirm": "Digite seu nome de usuário exatamente como ele é",
      "Username not allowed": "Esse nome de usuário não é permitido",
      "Blocked": "Um de vocês bloqueou o outro",
      "Too many reports today": "Você já enviou muitas denúncias hoje",
      "Too many attempts": "Muitas tentativas. Espere um minuto.",
      "User not found": "Jogador não encontrado",
      "Not yourself": "Não dá para fazer isso com você mesmo"
    }
  },

  en: {
    emailLabel: "E-mail (optional)",
    emailPlaceholder: "to recover your password",
    usernameHint: "Only for logging in. The others do not see it if you have a nickname.",
    nickname: {
      label: "Nickname (optional)",
      placeholder: "How the others will see you",
      hint: "3 to 20 letters, digits or spaces. Empty: your username is shown, and you choose later, for free.",
      title: "Nickname",
      text: "The name everyone sees in matches, rankings and friend lists. The username you log in with does not change.",
      current: "You now appear as {{name}}",
      free: "The first choice is free.",
      changes: "Changes available: {{count}}",
      none: "To change again, buy a change. It is kept until you use it.",
      new: "New nickname",
      save: "Use this nickname",
      confirm: "Appear as {{name}} from now on? This spends one change.",
      saved: "Done: you now appear as {{name}}.",
      inShop: "Change nickname",
      checkoutLine: "One nickname change, to use whenever you want",
      paidLine: "Change unlocked. Close this window and choose the new name."
    },
    emailHint: "Only used to recover your password. Without an e-mail, the account cannot be recovered.",
    acceptTerms: "By creating an account, you agree to the {{terms}} and the {{privacy}}.",
    forgotPassword: "Forgot my password",

    forgot: {
      title: "Recover password",
      text: "Type the e-mail of your account. If it is registered, you will get a link to choose a new password. The link lasts 30 minutes and works only once.",
      send: "Send link",
      sending: "Sending...",
      sent: "Done. If that e-mail has an account, the link arrives in a few minutes. Check the spam folder too.",
      noEmail: "Your account has no e-mail? Then it cannot be recovered: create another one or, if you remember the password, add an e-mail under Account."
    },
    reset: {
      title: "New password",
      newPassword: "New password",
      save: "Save new password",
      saving: "Saving...",
      done: "Password changed. Log in with the new one.",
      goLogin: "Go to login"
    },

    account: {
      title: "Account",
      menu: "Account",
      username: "Username",
      email: "E-mail",
      noEmail: "No e-mail registered: without one, the password cannot be recovered.",
      newEmail: "New e-mail",
      currentPassword: "Your current password",
      saveEmail: "Save e-mail",
      removeEmail: "Remove e-mail",
      emailSaved: "E-mail saved.",
      blockedTitle: "Blocked players",
      noneBlocked: "You have not blocked anyone.",
      unblock: "Unblock",
      deleteTitle: "Delete account",
      deleteText: "Erases your e-mail, password, friends, saved decks, progress and places in the rankings. Matches other players had against you stay in their history, under the name \"deleted account\". It cannot be undone.",
      typeUsername: "Type your username ({{username}}) to confirm",
      deleteButton: "Delete my account forever",
      deleting: "Deleting...",
      deleted: "Your account was deleted.",
      legal: "Terms and privacy",
      back: "Back"
    },

    moderation: {
      block: "Block",
      report: "Report",
      confirmBlock: "Block {{name}}? You stop being friends and they can no longer send you requests or invites.",
      blocked: "{{name}} was blocked.",
      reportTitle: "Report {{name}}",
      reason: "Reason",
      reasons: {
        CHEATING: "Cheating or exploiting a bug",
        OFFENSIVE_NAME: "Offensive name",
        HARASSMENT: "Harassment or threat",
        OTHER: "Other"
      },
      details: "Details (optional)",
      send: "Send report",
      sent: "Report received. Thank you.",
      cancel: "Cancel"
    },

    legal: {
      terms: "Terms of Use",
      privacy: "Privacy Policy",
      about: "How to play",
      updated: "Last updated: {{date}}",
      draft: "Draft: the parts marked TODO need legal review before they apply.",
      back: "Back"
    },

    download: {
      title: "Download the game",
      windows: "Download for Windows",
      play: "Get it on Google Play"
    },
    community: {
      title: "Community",
      discord: "Discord",
      instagram: "Instagram",
      x: "X",
      youtube: "YouTube",
      facebook: "Facebook",
      tiktok: "TikTok",
      steam: "Steam",
      support: "Support the game"
    },


    server: {
      "Email already in use": "That e-mail is already in an account",
      "Invalid email": "Invalid e-mail",
      "Invalid or expired link": "Invalid or expired link. Ask for another one.",
      "Wrong password": "Wrong password",
      "Type your username to confirm": "Type your username exactly as it is",
      "Username not allowed": "That username is not allowed",
      "Blocked": "One of you blocked the other",
      "Too many reports today": "You have sent too many reports today",
      "Too many attempts": "Too many attempts. Wait a minute.",
      "User not found": "Player not found",
      "Not yourself": "You cannot do that to yourself"
    }
  }
};
