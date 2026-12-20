/*
 * Terms of Use and Privacy Policy, in both languages. A paragraph that starts with "TODO" is shown
 * highlighted on the page: it is a point the owner must fill in or have reviewed by a lawyer.
 * Nothing here invents a company, CNPJ, address or person; describe only what the code really does.
 * When the code starts collecting something new, this file must say so.
 */
export const LEGAL_UPDATED = '2026-12-20'

export const LEGAL = {
  pt: {
    terms: [
      { title: '1. Quem somos', body: [
        'O NeverLucky é um jogo de cartas estratégico, gratuito, jogado no navegador.',
        'TODO: nome completo ou razão social do responsável, CNPJ ou CPF, endereço e e-mail de contato.',
      ] },
      { title: '2. Aceite', body: [
        'Ao criar uma conta ou jogar, você concorda com estes Termos e com a Política de Privacidade. Se não concordar, não use o jogo.',
      ] },
      { title: '3. Conta', body: [
        'Você escolhe um nome de usuário e uma senha. Guarde a senha: só é possível recuperá-la se a conta tiver um e-mail cadastrado.',
        'Não use nomes ofensivos, que imitem outras pessoas ou marcas. Podemos mudar ou remover um nome assim.',
        'Você pode excluir a conta quando quiser, na tela Conta.',
        'TODO: idade mínima para criar conta e regra para menores (consentimento dos responsáveis).',
      ] },
      { title: '4. Jogo limpo', body: [
        'Dentro da partida, o NeverLucky não tem sorte: o deck não é embaralhado e nenhum dano é sorteado. Há um único dado, antes da primeira rodada, que decide quem começa quando os dois jogadores pedem a mesma posição. Também não se vende vantagem: nada comprável muda dano, cura, mana, cartas ou acesso a heróis e à ranqueada.',
        'É proibido trapacear, abusar de falhas, automatizar partidas, combinar resultados ou assediar outros jogadores. Podemos suspender ou excluir contas que façam isso.',
        'Você pode denunciar e bloquear jogadores. As denúncias são lidas por uma pessoa; nada é punido automaticamente.',
      ] },
      { title: '5. Itens cosméticos e compras', body: [
        'Quando houver loja, ela venderá apenas itens cosméticos (aparência de cartas, tabuleiro, herói, títulos e selos). Eles não dão vantagem, não têm valor em dinheiro e não podem ser trocados ou revendidos.',
        'Não há caixas aleatórias: você compra sempre o item exato que escolheu.',
        'O pagamento é por Pix, processado pelo Mercado Pago. O item só passa a ser seu quando o pagamento é confirmado ao nosso servidor; um Pix que vence sem pagamento não cobra nada. Se o pagamento for estornado ou contestado, o item é retirado da conta.',
        'As compras não passam pelo Google nem pelos anúncios: quem cobra é sempre o serviço de pagamento.',
        'Quem compra o Pacote de Fundador tem o nome de usuário listado nos créditos dos fundadores, visível para todos.',
        'TODO: regras de pagamento, arrependimento (art. 49 do CDC) e reembolso, revisadas por advogado antes de a loja abrir.',
      ] },
      { title: '6. Anúncios', body: [
        'O jogo pode mostrar um anúncio parado ao lado de algumas telas, só no navegador de computador: menu, amigos, conta, loja e coleção. Nunca durante uma partida, na ranqueada, no tutorial ou na tela de resultado. Apoiadores e quem tem o passe da temporada não veem anúncio.',
        'O conteúdo dos anúncios é de quem anuncia, não nosso. Clicar é sempre opcional e nunca dá vantagem no jogo.',
      ] },
      { title: '7. Comunidade', body: [
        'Os perfis oficiais do NeverLucky são só os que aparecem com link dentro do jogo. Ninguém da equipe pede a sua senha. Cada rede tem os seus próprios termos.',
      ] },
      { title: '8. Disponibilidade', body: [
        'O jogo é oferecido como está. Ele pode ficar fora do ar, mudar regras e balanceamento, ou ser encerrado.',
        'TODO: limitação de responsabilidade e aviso prévio de encerramento, revisados por advogado.',
      ] },
      { title: '9. Mudanças nestes Termos', body: [
        'Podemos mudar estes Termos. A data no topo mostra a última mudança; mudanças importantes serão avisadas no jogo.',
      ] },
      { title: '10. Lei e foro', body: [
        'Estes Termos seguem a lei brasileira.',
        'TODO: foro competente.',
      ] },
    ],
    privacy: [
      { title: '1. Responsável', body: [
        'TODO: nome ou razão social, CNPJ ou CPF, endereço e e-mail do responsável pelos dados (controlador) e, se houver, do encarregado (DPO).',
      ] },
      { title: '2. O que guardamos e por quê', body: [
        'Conta: nome de usuário e senha. A senha é guardada só como hash (bcrypt); ninguém consegue lê-la. Base: execução do contrato (você usar o jogo).',
        'E-mail, se você cadastrar: só para recuperar a senha. Base: execução do contrato.',
        'Jogo: decks salvos, partidas e jogadas, resultados, progresso na História e no Desafio, pontos e posição nos rankings, amigos, convites, bloqueios e denúncias. Base: execução do contrato e legítimo interesse (jogo limpo).',
        'Seu nickname (ou o nome de usuário, se você não escolheu um), pontos e posição aparecem nos rankings e para os jogadores com quem você interage.',
        'Compras: o pedido (número, item, valor, situação e datas) e o e-mail do recibo. Base: execução do contrato e cumprimento de obrigação legal.',
      ] },
      { title: '3. Dados técnicos', body: [
        'O endereço IP de cada pedido é usado na hora para limitar tentativas de login e de cadastro; o jogo não o grava no banco de dados. Os serviços de hospedagem (Render, para o servidor, e Vercel, para o site) mantêm seus próprios registros de acesso.',
        'O navegador guarda localmente: a sessão (token de login), o idioma, as preferências de som, uma cópia do progresso nos modos contra o computador e, se as estatísticas estiverem ligadas, o identificador aleatório delas e, se houver anúncios, a sua escolha sobre eles.',
      ] },
      { title: '4. Estatísticas de uso', body: [
        'Quando ligadas, as estatísticas contam eventos do jogo (cadastro, login, tutorial, partidas por modo, fila ranqueada e se você voltou em outro dia) e, se você chegou por um link nosso, de qual rede e de qual postagem, com um identificador aleatório criado no seu navegador. Elas não têm seu nome, e-mail, IP ou conta. Base: legítimo interesse (melhorar o jogo).',
        'TODO: se as estatísticas forem enviadas a um serviço externo (por exemplo, PostHog), nomeá-lo aqui, com o país onde os dados ficam.',
      ] },
      { title: '5. Anúncios e cookies', body: [
        'Os anúncios só existem quando ligados por nós, e só no navegador de computador. Quando são do Google (AdSense), nada do Google é carregado antes de você responder à pergunta no próprio espaço do anúncio.',
        'Se você aceitar anúncios personalizados, o Google e os parceiros dele usam cookies para escolher anúncios com base nas suas visitas a este e a outros sites. Base: consentimento.',
        'Se escolher só anúncios comuns, o Google não usa os seus interesses, mas ainda usa cookies e o endereço IP para contar exibições, limitar repetição e evitar fraude.',
        'Você muda a escolha quando quiser na tela Conta. Também pode desligar a personalização do Google em https://adssettings.google.com. Como o Google usa os dados: https://policies.google.com/technologies/partner-sites',
        'Não enviamos ao Google o seu nome de usuário, e-mail ou dados do jogo.',
      ] },
      { title: '6. Com quem compartilhamos', body: [
        'Hospedagem: Render (servidor e banco de dados) e Vercel (site).',
        'E-mail: o envio do link de nova senha usa a Resend, que recebe seu e-mail e o texto da mensagem.',
        'Pagamentos: o Mercado Pago recebe o e-mail do recibo, o valor e a descrição do item para gerar o Pix. Os dados bancários de quem paga ficam com o banco e com o Mercado Pago; o jogo nunca os recebe.',
        'Anúncios, quando ligados: o Google, como descrito acima.',
        'TODO: confirmar a lista final de serviços e onde cada um guarda os dados (transferência internacional, art. 33 da LGPD).',
      ] },
      { title: '7. Por quanto tempo', body: [
        'Enquanto a conta existir. Links de nova senha deixam de valer em 30 minutos.',
        'Ao excluir a conta, apagamos e-mail, senha, amigos, pedidos de amizade, bloqueios, decks, progresso e rankings. O nome vira "conta excluída" nas partidas antigas, para que o histórico de quem jogou contra você continue inteiro.',
        'Os registros de compra (número, item, valor e datas) continuam guardados, sem o e-mail do recibo, porque a lei fiscal exige.',
        'TODO: prazo de guarda dos registros de compra, confirmado com o contador.',
        'TODO: prazo de guarda de denúncias e de registros exigidos por lei (por exemplo, o Marco Civil da Internet).',
      ] },
      { title: '8. Seus direitos', body: [
        'Pela LGPD, você pode pedir confirmação, acesso, correção, portabilidade e exclusão dos seus dados, e informações sobre compartilhamento. A exclusão você mesmo faz na tela Conta.',
        'TODO: canal para os outros pedidos (e-mail) e prazo de resposta.',
      ] },
      { title: '9. Segurança', body: [
        'Senhas com hash, conexão HTTPS, limite de tentativas de login e chaves de acesso fora do código. Nenhum sistema é perfeito: se houver um incidente que afete você, avisaremos.',
      ] },
      { title: '10. Mudanças', body: [
        'A data no topo mostra a última mudança. Mudanças importantes serão avisadas no jogo.',
      ] },
    ],
  },

  en: {
    terms: [
      { title: '1. Who we are', body: [
        'NeverLucky is a free strategy card game played in the browser.',
        'TODO: full name or company name of the owner, tax id (CNPJ or CPF), address and contact e-mail.',
      ] },
      { title: '2. Acceptance', body: [
        'By creating an account or playing, you agree to these Terms and to the Privacy Policy. If you do not agree, do not use the game.',
      ] },
      { title: '3. Account', body: [
        'You choose a username and a password. Keep the password: it can only be recovered if the account has an e-mail.',
        'Do not use offensive names, or names that imitate other people or brands. We may change or remove such a name.',
        'You can delete the account whenever you want, on the Account screen.',
        'TODO: minimum age to create an account and the rule for minors (parental consent).',
      ] },
      { title: '4. Fair play', body: [
        'Inside the match, NeverLucky has no luck: decks are not shuffled and no damage is rolled. There is a single die, before the first round, which decides who starts when both players ask for the same position. No advantage is sold either: nothing that can be bought changes damage, healing, mana, cards or access to heroes and ranked.',
        'Cheating, exploiting bugs, automating matches, fixing results or harassing other players is forbidden. We may suspend or delete accounts that do it.',
        'You can report and block players. Reports are read by a person; nothing is punished automatically.',
      ] },
      { title: '5. Cosmetic items and purchases', body: [
        'When there is a shop, it will only sell cosmetic items (looks of cards, board, hero, titles and badges). They give no advantage, have no cash value and cannot be traded or resold.',
        'There are no random boxes: you always buy the exact item you chose.',
        'Payment is by Pix, processed by Mercado Pago. The item becomes yours only when the payment is confirmed to our server; a Pix that expires unpaid charges nothing. If the payment is reversed or disputed, the item is taken from the account.',
        'Purchases do not go through Google or the ads: the one charging is always the payment service.',
        'Whoever buys the Founder Pack has their username listed in the founders\' credits, visible to everyone.',
        'TODO: payment, withdrawal (Brazilian Consumer Code, art. 49) and refund rules, reviewed by a lawyer before the shop opens.',
      ] },
      { title: '6. Ads', body: [
        'The game may show a still ad beside some screens, only in a desktop browser: menu, friends, account, shop and collection. Never during a match, in ranked, in the tutorial or on the result screen. Supporters and season pass holders see no ads.',
        'What an ad says belongs to the advertiser, not to us. Clicking is always optional and never gives an advantage in the game.',
      ] },
      { title: '7. Community', body: [
        'The official NeverLucky profiles are only the ones linked inside the game. Nobody on the team asks for your password. Each network has its own terms.',
      ] },
      { title: '8. Availability', body: [
        'The game is offered as is. It may go offline, change rules and balance, or be discontinued.',
        'TODO: limitation of liability and prior notice of discontinuation, reviewed by a lawyer.',
      ] },
      { title: '9. Changes to these Terms', body: [
        'We may change these Terms. The date at the top shows the last change; important changes will be announced in the game.',
      ] },
      { title: '10. Law and venue', body: [
        'These Terms follow Brazilian law.',
        'TODO: competent venue.',
      ] },
    ],
    privacy: [
      { title: '1. Controller', body: [
        'TODO: name or company name, tax id (CNPJ or CPF), address and e-mail of the controller and, if any, of the data protection officer.',
      ] },
      { title: '2. What we keep and why', body: [
        'Account: username and password. The password is kept only as a hash (bcrypt); nobody can read it. Basis: performance of the contract (you using the game).',
        'E-mail, if you add one: only to recover the password. Basis: performance of the contract.',
        'Game: saved decks, matches and moves, results, progress in Story and Challenge, ranking points and position, friends, invites, blocks and reports. Basis: performance of the contract and legitimate interest (fair play).',
        'Your nickname (or username, if you have not chosen one), points and position appear in the rankings and to the players you interact with.',
        'Purchases: the order (number, item, amount, status and dates) and the receipt e-mail. Basis: performance of the contract and compliance with a legal obligation.',
      ] },
      { title: '3. Technical data', body: [
        'The IP address of each request is used at that moment to limit login and sign-up attempts; the game does not store it in its database. The hosting services (Render, for the server, and Vercel, for the site) keep their own access logs.',
        'The browser keeps locally: the session (login token), the language, sound preferences, a copy of the progress in the modes against the computer and, if statistics are on, their random id and, if there are ads, your choice about them.',
      ] },
      { title: '4. Usage statistics', body: [
        'When turned on, statistics count game events (sign-up, login, tutorial, matches by mode, ranked queue, and whether you came back another day) and, if you came through one of our links, from which network and which post, with a random id created in your browser. They do not have your name, e-mail, IP or account. Basis: legitimate interest (improving the game).',
        'TODO: if statistics are sent to an outside service (for example, PostHog), name it here, with the country where the data stays.',
      ] },
      { title: '5. Ads and cookies', body: [
        'Ads only exist when we turn them on, and only in a desktop browser. When they come from Google (AdSense), nothing from Google is loaded before you answer the question in the ad space itself.',
        'If you accept personalized ads, Google and its partners use cookies to choose ads based on your visits to this and other sites. Basis: consent.',
        'If you choose common ads only, Google does not use your interests, but it still uses cookies and the IP address to count views, limit repetition and stop fraud.',
        'You can change the choice whenever you want on the Account screen. You can also turn off Google personalization at https://adssettings.google.com. How Google uses the data: https://policies.google.com/technologies/partner-sites',
        'We do not send Google your username, e-mail or game data.',
      ] },
      { title: '6. Who we share with', body: [
        'Hosting: Render (server and database) and Vercel (site).',
        'E-mail: sending the new-password link uses Resend, which receives your e-mail address and the message.',
        'Payments: Mercado Pago receives the receipt e-mail, the amount and the description of the item to create the Pix. The payer\'s bank details stay with the bank and Mercado Pago; the game never receives them.',
        'Ads, when turned on: Google, as described above.',
        'TODO: confirm the final list of services and where each one keeps the data (international transfer, LGPD art. 33).',
      ] },
      { title: '7. For how long', body: [
        'While the account exists. New-password links stop working after 30 minutes.',
        'When you delete the account, we erase the e-mail, password, friends, friend requests, blocks, decks, progress and rankings. The name becomes "deleted account" in old matches, so the history of whoever played against you stays whole.',
        'Purchase records (number, item, amount and dates) are kept, without the receipt e-mail, because tax law requires it.',
        'TODO: how long purchase records are kept, confirmed with the accountant.',
        'TODO: how long reports and records required by law (for example, Brazil\'s Marco Civil da Internet) are kept.',
      ] },
      { title: '8. Your rights', body: [
        'Under the LGPD, you can ask for confirmation, access, correction, portability and deletion of your data, and for information about sharing. You delete the account yourself on the Account screen.',
        'TODO: channel for the other requests (e-mail) and response time.',
      ] },
      { title: '9. Security', body: [
        'Hashed passwords, HTTPS, a limit on login attempts and access keys kept out of the code. No system is perfect: if an incident affects you, we will tell you.',
      ] },
      { title: '10. Changes', body: [
        'The date at the top shows the last change. Important changes will be announced in the game.',
      ] },
    ],
  },
}
