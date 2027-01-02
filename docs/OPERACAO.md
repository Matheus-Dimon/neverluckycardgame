# Operação do NeverLucky

Guia para quem mantém o jogo no ar: o que configurar, onde, e como conferir.
O app Android (build, assinatura, testes feitos e checklist da Play Store) está em [ANDROID.md](ANDROID.md). O programa para Windows (.exe) está em [WINDOWS.md](WINDOWS.md).
O lançamento (redes sociais, posts, artes e AdSense) está em [lancamento/README.md](lancamento/README.md).

## Para onde cai cada dinheiro

**O AdSense paga anúncios. As skins são pagas pelo processador de pagamento.** São contas diferentes, e nenhum
dinheiro passa pelo jogo. Os dados do banco só são digitados pelo dono, nas páginas de cada serviço.

| De onde vem | Quem recebe primeiro | Onde o dono cadastra a conta | Situação em 20/12/2026 |
|---|---|---|---|
| Anúncio no site | Google AdSense | perfil de pagamentos do Google | sem conta; código pronto e desligado |
| Skin, passe e apoiador no site (Pix) | Mercado Pago | conta do Mercado Pago, banco ou Pix de retirada | código pronto e desligado; falta testar com credenciais de teste |
| Cartão internacional no site | um provedor a escolher | conta do provedor | não existe no código: hoje é só Pix |
| Skin comprada dentro do app | Google Play ou App Store, que cobra a comissão dela | conta de desenvolvedor de cada loja | o app não vende |
| Apoio voluntário | Apoia.se ou Ko-fi | conta do serviço | falta o link em `links.js` |

O inventário é um só: o que se compra no site aparece no app. No site, por Pix, fica a melhor margem.

**Antes de ligar as compras** (`SHOP_PURCHASES_ENABLED=true`): credenciais do banco e `JWT_SECRET` trocadas,
estatísticas ligadas, preços decididos pelo dono, Termos com a regra de reembolso sem `TODO`, e uma compra de teste
completa no Mercado Pago (pagar, receber o item, devolver, perder o item). A primeira condição o próprio servidor
confere: enquanto ele rodar com um segredo que já esteve no Git, a loja não vende, mesmo com a variável ligada
(ver "Segredos que já estiveram no Git").

## O site público roda o código do repositório?

```bash
node scripts/check-deploy.mjs            # compara com o HEAD deste clone
node scripts/check-deploy.mjs <commit>   # compara com um commit específico
```

O front grava o commit em `https://neverluckycardgame.vercel.app/version.json` (e em `<html data-commit>`);
o back devolve o commit do Render em `/health`. O script sai com código 0 só quando os dois batem.
Também dá para rodar pelo GitHub: Actions → **Deploy check** → Run workflow.

O Render demora alguns minutos para publicar depois do push; o plano gratuito hiberna, então a
primeira resposta pode levar até um minuto. Enquanto isso o jogo mostra "Acordando o servidor..."; se o
servidor não responder, a sessão continua guardada no aparelho e a tela oferece tentar de novo. Só o 401
de `/api/auth/me` encerra a sessão. As outras rotas respondem 403 a um token recusado, e as públicas
respondem como se não houvesse token (`InvalidTokenStatusTest`).

## A imagem do backend (Docker)

O Render monta `backend/Dockerfile` a cada push na `master`, com a pasta `backend/` como contexto; o
`backend/.dockerignore` deixa entrar só `mvnw`, `.mvn`, `pom.xml` e `src/main`.

- Base: Temurin 17 sobre Ubuntu 24.04 (`noble`). As imagens da 20.04 (`focal`) pararam de ser atualizadas em 2025.
- O servidor roda como o usuário `neverlucky`, sem root, e não grava nada fora do `/tmp`.
- As dependências descem numa camada própria, antes do código: uma mudança só em `src/` reaproveita essa
  camada quando o Render guarda o cache da montagem anterior (daqui não dá para confirmar se guarda).
- Os limites de memória da JVM (`JAVA_OPTS`) continuam os mesmos; `DockerImageTest` falha se mudarem.
- Para montar no seu computador: `docker build -t neverlucky-backend backend`.

## Segredos que já estiveram no Git

O repositório é público, e o histórico guarda tudo o que um dia foi enviado: uma senha do banco do Render e
alguns `JWT_SECRET` antigos estão lá. Apagar dos arquivos não muda nada; só trocar no Render.
Com a senha do banco, qualquer pessoa entra no banco pelo endereço externo, que o Render deixa aberto para
qualquer IP até alguém limitar. Com um `JWT_SECRET` antigo, qualquer pessoa gera um login válido de qualquer conta.

O servidor confere sozinho (`LeakedSecrets`, que guarda só o SHA-256 de cada valor): se roda com um deles, cada
início escreve no log `... is a value that was once committed to the public repository`, sem o valor, e a loja
não vende. A linha some quando o segredo é novo: é assim que se confere que a troca pegou. Um banco recriado
depois do vazamento já tem outra senha, e a linha do banco não aparece; o passo 6 (fechar o acesso de fora)
continua valendo.

**Senha do banco** (Render, banco `neverlucky-db`):

1. Em **Info**, seção **Credential Rotation**: **+ New default credential** e **Create Credential**. O usuário
   novo vira o padrão; o antigo continua entrando até ser apagado no passo 5.
2. No serviço `neverlucky-backend`, em **Environment**, veja as duas:
   - com `DATABASE_URL` na lista: apague `SPRING_DATASOURCE_URL`, se houver (ela passa na frente e traz a senha
     antiga dentro). Na Blueprint, **Manual Sync**, para a `DATABASE_URL` seguir o usuário novo;
   - sem `DATABASE_URL` (o serviço não segue a Blueprint): não apague nada. Troque o valor de
     `SPRING_DATASOURCE_URL` por `jdbc:postgresql://<host>/<banco>?user=<usuário novo>&password=<senha nova>&sslmode=require`,
     com o host da **Internal Database URL** do banco.
3. **Manual Deploy** do serviço.
4. No log do início: nenhuma linha `The database password is a value that was once committed...`.
5. No banco, `SELECT COUNT(*) FROM pg_stat_activity WHERE usename = 'neverlucky_user';` (ou o nome do usuário
   antigo) dá 0. Então, em **Credential Rotation**, a lixeira ao lado do usuário antigo.
6. Em **Info**, seção **Networking**: tire o bloco `0.0.0.0/0`. O servidor do jogo entra pelo endereço interno,
   que essa lista não afeta. Se o log disser `The database is reached at its external address`, o passo 2
   faltou: o servidor ainda usa o endereço externo e cairia. Para rodar SQL do seu computador, ponha só o seu IP.

**`JWT_SECRET`**: gere um novo (`openssl rand -base64 64`), cole em **Environment** e faça o deploy. Todo mundo
sai uma vez da conta (os logins assinados com o antigo deixam de valer) e entra de novo com a senha.

**`ADMIN_TEST_PASSWORD`**, se estiver definida: 20 caracteres ou mais, usada só ali (`openssl rand -base64 24`).
Mais curta, o servidor a ignora e diz no log. Ver "Conta de teste do dono".

**No GitHub** (Settings do repositório), uma vez:

- **Code security**: ligar *Private vulnerability reporting* (o caminho de aviso que o `SECURITY.md` indica),
  *Dependabot alerts*, *Dependabot security updates*, *Secret scanning* e *Push protection*, que barra um push
  com senha ou chave antes de ele virar público.
- **Actions → General → Workflow permissions**: *Read repository contents and packages permissions*. Os
  workflows já pedem só leitura; o programa do Windows pede escrita no próprio job, para publicar a release.

O Dependabot (`.github/dependabot.yml`) abre um pull request por semana em cada pasta com as versões menores
juntas, um à parte para cada versão maior, e na hora quando uma dependência tem falha conhecida. Cada um roda
a CI; juntar na `master` publica no Render e na Vercel como qualquer commit. Spring Boot 4 e um Java diferente
do 17 não são oferecidos: cada um é uma migração planejada.

As actions dos workflows estão fixadas pelo commit (`uses: actions/checkout@<sha> # v4.4.0`): uma tag movida
por quem a controla não muda o que roda aqui. O Dependabot atualiza o commit e o comentário juntos.

## Variáveis de ambiente

Nada abaixo é obrigatório para o jogo funcionar: sem elas, o recurso fica desligado e o resto segue igual.

### Render (backend)

| Variável | Para quê | Sem ela |
|---|---|---|
| `ANALYTICS_ENABLED` | `true` grava os eventos do provedor `internal` na tabela `analytics_events` | eventos recebidos são descartados |
| `RESEND_API_KEY` | chave da [Resend](https://resend.com) para mandar o e-mail de nova senha | nenhum e-mail sai; o log diz só que não há provedor |
| `MAIL_FROM` | remetente, ex.: `NeverLucky <nao-responda@seu-dominio>` (domínio verificado na Resend) | idem |
| `FRONTEND_URL` | endereço do site usado no link de nova senha (padrão: `https://neverluckycardgame.vercel.app`) | usa o padrão |
| `FRONTEND_URLS` | sites que podem chamar o servidor além dos que já estão no código (`AllowedOrigins`: `https://neverluckycardgame.vercel.app`, a prévia da `master` `https://neverluckycardgame-git-master-matheus-dimons-projects.vercel.app` e o app Android, `https://localhost`). Vale para as chamadas HTTP (CORS) e para o WebSocket. Separados por vírgula, cada um inteiro (`https://site.example`): um com `*` ou caminho é ignorado e o log diz qual. A prévia de um deploy só (o endereço com o hash) não entra sozinha: abra a da `master`, ou ponha o endereço exato aqui. Um domínio próprio também precisa entrar aqui | só os do código e `localhost` |
| `ADMIN_USERNAMES` | as únicas contas que podem dar e tirar cosméticos à mão, separadas por vírgula (ex.: `seunome`), com as maiúsculas exatamente como foram registradas: `Seunome` não vale para `seunome`. Use a sua conta de verdade, com senha longa; a conta de teste `admin` não é administradora | ninguém pode |
| `SHOP_PURCHASES_ENABLED` | `true` liga a compra na loja (só depois do prompt 03, com pagamento provado) | todo botão de compra diz "Em breve" |
| `PAYMENTS_PROVIDER` | `mercadopago` (cobra de verdade, com as credenciais abaixo) ou `fake` (não cobra ninguém, só para teste) | sem provedor: nada pode ser comprado |
| `MERCADOPAGO_ACCESS_TOKEN` | Access Token do Mercado Pago (`TEST-...` no sandbox, `APP_USR-...` em produção) | sem pagamentos |
| `MERCADOPAGO_WEBHOOK_SECRET` | assinatura secreta dos webhooks (Mercado Pago > Suas integrações > Webhooks) | sem pagamentos |
| `BACKEND_PUBLIC_URL` | endereço público do backend, para onde o Mercado Pago manda os avisos: `https://neverlucky-backend-x0rh.onrender.com` | sem pagamentos |
| `ALERT_EMAIL` | recebe um e-mail (no máximo um por hora) quando um aviso de pagamento falha | só o log |
| `FOUNDER_PRICE_BRL_CENTS` / `FOUNDER_PRICE_USD_CENTS` | preço do Pacote de Fundador (padrão 2990 = R$ 29,90 / 2990: o mesmo número em dólar) | usa o padrão |
| `FOUNDER_SALE_START` / `FOUNDER_SALE_END` | janela de venda do pacote, datas como `2027-01-31` (meia-noite de Brasília) | à venda sem data |
| `FOUNDER_LIMIT` | quantidade máxima de pacotes; com ela a loja mostra "restam X de Y" de verdade | sem limite; a loja mostra só quantos fundadores há |
| `FAKE_PAYMENTS_SECRET` | segredo das assinaturas do provedor `fake` | usa um padrão de desenvolvimento |
| `SEASON_PASS_ENABLED` | `true` liga o passe de temporada (com as datas abaixo) | sem passe; o menu não mostra "Temporada" |
| `SEASON_ID` | qual temporada do código (`s1` = Temporada das Cinzas) | `s1` |
| `SEASON_START` / `SEASON_END` | início e fim, datas como `2027-01-01` (meia-noite de Brasília) | sem as duas, o passe fica desligado |
| `SEASON_PASS_PRICE_BRL_CENTS` / `SEASON_PASS_PRICE_USD_CENTS` | preço do passe (padrão 1490 = R$ 14,90 / 1490) | usa o padrão |
| `SUPPORTER_ENABLED` | `true` mostra "Apoiador" na loja (30 dias por Pix, sem renovação automática) | sem apoiador |
| `SUPPORTER_PRICE_BRL_CENTS` / `SUPPORTER_PRICE_USD_CENTS` | preço de 30 dias de apoio (padrão 990 = R$ 9,90 / 990) | usa o padrão |
| `NICKNAME_PRICE_BRL_CENTS` / `NICKNAME_PRICE_USD_CENTS` | preço de uma troca de nickname (padrão 990 = R$ 9,90 / 990) | usa o padrão |
| `ADS_BANNER_PERCENT` | 0 a 100: a fração das contas no grupo que vê o banner (o resto é o grupo de controle) | 0: ninguém vê banner |
| `ADS_REWARDED_ENABLED` | `true` liga "experimentar visual por 1 dia" na loja | desligado |
| `ADS_REWARDED_DAILY_CAP` | testes por conta por dia (padrão 3) | 3 |
| `GAME_CLEANUP_ENABLED` | `false` desliga a limpeza diária das partidas velhas (ver "Limpeza das partidas velhas") | ligada |
| `GAME_CLEANUP_FINISHED_AFTER` | quanto tempo uma partida acabada guarda cartas, poderes, passivas e estados (`7d`, `30d`...) | `7d` |
| `GAME_CLEANUP_INVITES_AFTER` | depois disso um convite sem resposta vira recusado | `1d` |
| `GAME_CLEANUP_SETUP_AFTER` | depois disso uma partida amistosa parada na preparação acaba sem vencedor | `1d` |

### Vercel (frontend) — precisam de novo deploy para valer

| Variável | Para quê |
|---|---|
| `VITE_ANALYTICS_PROVIDER` | `internal` (nosso servidor; exige `ANALYTICS_ENABLED=true` no Render) ou `posthog`. Vazio = desligado |
| `VITE_POSTHOG_KEY` | chave do projeto PostHog, se o provedor for `posthog` |
| `VITE_POSTHOG_HOST` | `https://eu.i.posthog.com` para a nuvem da Europa (padrão: EUA) |
| `VITE_ADS_PROVIDER` | `placeholder` = anúncio de teste interno, desenhado pelo jogo, sem nada de fora. `adsense` = Google, com as três abaixo. Vazio = sem anúncio nenhum (o padrão) |
| `VITE_ADSENSE_CLIENT` | ID público de editor (`ca-pub-` e 16 números). Sozinho, só publica `/ads.txt` e a tag de verificação |
| `VITE_ADSENSE_SLOT` | número público do bloco de anúncio 160×600 |
| `VITE_ADSENSE_PLACEMENTS` | onde o AdSense pode aparecer, ex.: `shop,collection`. Vazio = menu, lobby, perfil, loja e coleção |
| `VITE_PUBLIC_SITE_URL` | endereço público do site (prévia dos links, `robots.txt`, `sitemap.xml`). Padrão: `https://neverluckycardgame.vercel.app` |

### Cabeçalhos de segurança do site (`vercel.json`)

A Vercel lê o `vercel.json` da pasta marcada como **Root Directory** no projeto (Settings → Build and
Deployment): a raiz do repositório ou `frontend/`. Pelo histórico, os dois já foram usados; por isso os
dois têm os mesmos cabeçalhos, e `frontend/tests/siteHeaders.test.mjs` falha se ficarem diferentes.
Toda página sai com:

- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`;
- `X-Frame-Options: DENY` e `frame-ancestors 'none'`: ninguém põe o jogo dentro de um iframe de outro
  site (o app do Windows abre a página inteira e não é afetado; o Android usa os arquivos do próprio app);
- `Content-Security-Policy`, que **bloqueia**, com a parte que protege o login: o token da sessão fica no
  `localStorage`, e qualquer script de outra pessoa que rodasse na página poderia levá-lo. Só rodam os
  scripts do próprio site e os do AdSense (`script-src`, sem `'unsafe-inline'` nem `'unsafe-eval'`); um
  script colado na página, um `onclick=` num texto ou um `javascript:` não rodam. Também: `worker-src 'self'
  blob:` (o Pixi e o STOMP criam os seus de um `blob:`), `object-src 'none'`, `base-uri 'self'`,
  `form-action 'self'`;
- `Content-Security-Policy-Report-Only` com a política completa (os mesmos scripts e mais `connect-src`,
  `img-src`, `style-src`, `font-src`, `frame-src`): o resto só **avisa**. Ela libera o servidor do Render
  (HTTPS e `wss://` do WebSocket), o PostHog (EUA e Europa), o Google Fonts e o AdSense, e imagens `data:`
  (o QR do Pix).

O Pixi monta o código dos shaders com `new Function`, que a política não deixa rodar: por isso o
`CombatFX.jsx` importa `pixi.js/unsafe-eval` antes de tudo, que faz o mesmo trabalho sem `eval`. Quem
criar outro renderizador do Pixi precisa do mesmo import; o teste falha se faltar. Nada no código do jogo
pode usar `eval` ou `new Function`. Um script novo de outro site (outro provedor de anúncio, de
estatística, um widget) precisa entrar no `script-src` dos dois arquivos, senão é bloqueado.

Para conferir depois do deploy: `curl -sI https://neverluckycardgame.vercel.app | grep -i -E "content-security|x-frame|nosniff"`.
Se não aparecer nada, a Vercel está lendo o outro `vercel.json` ou o deploy não é da `master`. Na prévia, antes
de promover: abra com o console do navegador aberto, jogue uma partida com efeitos e veja se há
`Refused to execute` ou `Refused to evaluate` sem `[Report Only]`. Os efeitos da partida desligados com o aviso
`CombatFX disabled` no console são o sinal de que algo do Pixi foi bloqueado. A barra da Vercel (`vercel.live`)
não aparece mais nas prévias: ela é um script de fora, e não é do site publicado.

**Para ativar o resto da política:** abra o site com o console aberto e passe por todas as telas (menu,
partida contra o computador e online, loja com o Pix, anúncio se estiver ligado, estatísticas se estiverem
ligadas). Cada bloqueio que a política faria aparece como `[Report Only] Refused to ...`. Quando não aparecer
mais nenhum por alguns dias, nos **dois** arquivos troque o valor de `Content-Security-Policy` pela política
inteira e apague a linha `Content-Security-Policy-Report-Only`. Mudou `VITE_API_URL` ou `VITE_POSTHOG_HOST`?
O endereço novo precisa entrar no `connect-src` antes. Ao ligar o AdSense, confira o console: se o anúncio
não aparecer por causa da política, o domínio que ela recusou entra no `script-src` dos dois arquivos.

### Cache dos arquivos do site (`vercel.json`)

| Endereço | `Cache-Control` | Por quê |
|---|---|---|
| `/assets/...` | `public, max-age=31536000, immutable` | o Vite põe um hash do conteúdo no nome: build novo, nome novo |
| `/holo/...` e `/sfx/...` | `public, max-age=3600` | o nome não muda quando o arquivo muda: a troca aparece em até 1 hora |
| o resto (`index.html`, `version.json`, `app/latest.json`...) | o da própria Vercel, `public, max-age=0, must-revalidate` | mesmo nome a cada deploy: o navegador sempre confere |

O fallback do SPA (`rewrites`) não cobre `/assets/`: um arquivo que não existe ali (uma aba ainda aberta no
build anterior pedindo um pedaço que o novo não tem) dá 404, e não a página guardada por um ano com nome de
script. Por isso também nada de `frontend/public/` pode ficar em `public/assets/`: sairia sem hash e com
cache de um ano (o teste falha). O app Android não é afetado: baixa as atualizações sem cache HTTP e confere
o hash de cada arquivo.

Para conferir depois do deploy: `curl -sI` num arquivo de `/assets/` mostra o `immutable`, e
`curl -sI https://neverluckycardgame.vercel.app/` continua com `max-age=0`.

## Estatísticas (analytics)

Eventos: `signup`, `login`, `tutorial_started`, `tutorial_completed`, `first_match`, `second_match`,
`match_completed` (com `mode` e `result`), `ranked_queue_joined`, `ranked_queue_left`,
`returned_another_day` (com `daysAway`), `campaign_arrival` (com `source`, a rede, e `post`, o número do post). A lista é fechada nos dois lados
(`frontend/src/utils/analyticsCore.js` e `AnalyticsService.java`): propriedade fora da lista é recusada.
Não há nome, e-mail, IP nem id de conta; cada navegador tem um id aleatório.

Consultas úteis no banco (provedor `internal`):

```sql
-- partidas concluídas por modo, por dia
SELECT occurred_on, props::jsonb->>'mode' AS mode, count(*)
FROM analytics_events WHERE name = 'match_completed'
GROUP BY 1, 2 ORDER BY 1 DESC, 2;

-- funil do tutorial
SELECT name, count(DISTINCT anon_id) FROM analytics_events
WHERE name IN ('tutorial_started', 'tutorial_completed', 'first_match', 'second_match') GROUP BY name;

-- de onde veio cada pessoa, e quantas terminaram a primeira partida (links de docs/lancamento)
WITH chegada AS (
  SELECT DISTINCT ON (anon_id) anon_id, props::jsonb->>'source' AS rede, props::jsonb->>'post' AS post
  FROM analytics_events WHERE name = 'campaign_arrival' ORDER BY anon_id, created_at
)
SELECT c.rede, c.post, count(*) AS chegaram,
       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM analytics_events e WHERE e.anon_id = c.anon_id AND e.name = 'signup')) AS criaram_conta,
       count(*) FILTER (WHERE EXISTS (SELECT 1 FROM analytics_events e WHERE e.anon_id = c.anon_id AND e.name = 'first_match')) AS primeira_partida
FROM chegada c GROUP BY 1, 2 ORDER BY primeira_partida DESC;
```

## Conta

- **Nome de usuário**: um nome é uma conta só, sem diferença de maiúsculas. O cadastro recusa `Admin`
  se já existe `admin`, e a migração V18 cria o índice único `ux_users_username_lower` em
  `lower(username)`. Se o banco já tiver nomes repetidos com outras maiúsculas, a V18 **não** cria o
  índice e só avisa no log (`V18: ... username(s) repeat`); o servidor sobe normalmente e nenhuma conta
  é apagada ou renomeada. Para ver os pares e, depois de decidir o que fazer com eles, criar o índice:

  ```sql
  SELECT lower(username), array_agg(username ORDER BY id), array_agg(id ORDER BY id)
    FROM users GROUP BY lower(username) HAVING count(*) > 1;
  CREATE UNIQUE INDEX IF NOT EXISTS ux_users_username_lower ON users (lower(username));
  ```
- **Limite de tentativas** (em memória; reiniciar o servidor zera tudo):
  - por endereço, em cada minuto: 10 chamadas a login/cadastro/senha, 40 a pedidos da loja, 120 a
    eventos e ao webhook, 20 a recompensas. Passou disso, 429.
  - por conta (o nome sem diferença de maiúsculas), em 15 minutos: 5 senhas erradas de um mesmo
    endereço fecham a conta **só para esse endereço**; 30 erradas somando todos os endereços fecham para
    todos. O login recusado responde 429 com `Retry-After` e o app diz "Muitas tentativas". Um login certo
    zera a conta e o endereço; redefinir a senha zera a conta inteira.
  - o endereço é o que o Cloudflare do Render manda em `CF-Connecting-IP`; IPv6 conta pelo bloco /64.
    `X-Forwarded-For` não é lido, porque quem chama escreve o que quiser nele. Se o log mostrar
    `Requests come through a proxy without CF-Connecting-IP`, o cabeçalho sumiu e todos os jogadores
    passaram a dividir o mesmo limite: confira na hora.
- **Recuperar senha**: só funciona para contas com e-mail. O link vale 30 minutos, uma vez; pedir outro
  cancela o anterior. A resposta é a mesma se o e-mail existe ou não.
  A nova senha encerra na hora todas as sessões abertas antes dela, no site, no app e no WebSocket
  (que é fechado e não reconecta): cada sessão leva o número `users.token_version` com que foi aberta,
  e a troca soma 1. As sessões abertas antes da V19 contam como 0 e continuam valendo até expirar (24 h).
  Para derrubar à mão as sessões de uma conta (senha vazada sem e-mail cadastrado), no banco:
  `UPDATE users SET token_version = token_version + 1 WHERE username = 'nome';` — as chamadas param na
  hora; um WebSocket já aberto só cai quando reconectar.
- **Excluir conta**: o jogador faz sozinho em Conta, com a senha e o nome digitado. A linha do usuário
  fica, como `deleted_<id>`, sem e-mail nem senha utilizável; amigos, pedidos, bloqueios, decks,
  progresso e rankings são apagados; partidas em andamento terminam com vitória do oponente.

## Denúncias e bloqueios

Nada é punido automaticamente. Para ler as denúncias:

```sql
SELECT r.created_at, a.username AS quem_denunciou, b.username AS denunciado, r.reason, r.details
FROM player_reports r JOIN users a ON a.id = r.reporter_id JOIN users b ON b.id = r.reported_id
ORDER BY r.created_at DESC LIMIT 100;
```

Cada jogador pode mandar até 10 denúncias por dia. Bloquear desfaz a amizade e impede pedidos e
convites nos dois sentidos.

**O que falta** (não feito para não inflar o escopo): tela interna de moderação, suspensão de conta,
troca forçada de nome ofensivo e bloqueio também na fila ranqueada (dois jogadores que se bloquearam
ainda podem cair na mesma partida ranqueada).

## Tempo de turno e bots da ranqueada

Toda partida online (ranqueada e amigos) tem **60 segundos por turno**. O servidor passa o turno
sozinho quando o tempo acaba (com 2 s de folga para a jogada que já estava a caminho); quem deixa o
tempo acabar **3 turnos seguidos sem jogar nada** perde a partida, valendo pontos na ranqueada.

Na ranqueada a preparação também tem relógio, para ninguém ficar preso quando o outro sai:

| etapa | tempo | quando acaba |
|---|---|---|
| escolha do deck | 45 s | entra o primeiro deck salvo que estiver pronto, com os talentos dele; sem nenhum, um deck básico (o dos bots) |
| quem começa | 20 s | quem não respondeu fica com o lado que o outro não pediu; se ninguém respondeu, é sorteado |

Uma ranqueada em andamento sem relógio nenhum (de antes dos relógios, por exemplo) ganha um em até
30 s. Na partida entre amigos a preparação não tem relógio.

Na fila ranqueada, quem fica **10 segundos sem oponente** enfrenta um bot jogado pelo servidor
(a tela da fila só diz que, durante o beta, há alguns bots na ranqueada). O bot joga nas mesmas
condições de um jogador: as mesmas regras do servidor, os mesmos 60 s por turno, uma preparação
passo a passo (cerca de 4 s em cada passo, com as mesmas regras de um deck salvo: 15 a 20 cartas,
no máximo 3 cópias, 3 passivas e 3 poderes) e só o que um jogador vê: as cartas da mão e do baralho
do adversário ficam viradas para baixo na cópia da partida em que ele pensa. Os bots são contas da tabela `users` com `bot = true`
e nome "Bot ..." (com espaço, que ninguém consegue registrar). Ninguém entra numa conta de bot, eles
não aparecem no ranking nem na busca de amigos, não guardam pontos nem ganham XP do passe. A partida
contra um bot vale pontos para o jogador como se o oponente tivesse o mesmo rank dele.

O bot nunca joga com a classe do adversário: ele espera o outro escolher o deck e, se a classe for a dele
(`BotService.ROSTER`), pega outra. Os decks salvos na conta de teste com a classe do adversário ficam de fora;
se não sobrar nenhum, ele usa um dos decks de `BotBrain`.

Em cada partida o bot veste um conjunto (skin, moldura e campo) sorteado entre os do herói dele: os da loja
(`ProductCatalog.SETS`) e o das Cinzas (`BotService.PASS_SETS`). É só aparência, e nada entra na conta dele.

Os números ficam no código: `GameService.TURN_TIME`, `DECK_CHOICE_TIME`, `TURN_CHOICE_TIME`,
`MAX_IDLE_TURNS`, `MatchmakingService.BOT_AFTER`,
`GameService.BOT_SETUP_STEP` e o tempo de pensar do bot em `BotBrain.BUDGET_NANOS`. Nada precisa ser ligado no Render.

O servidor procura lances de bot a cada 0,4 s, mas só lê uma partida quando o bot tem o que fazer:
na vez dele, depois de o outro ver o turno começar (2,5 s) e ver o último lance (1,3 s); ou no passo
dele da preparação: a classe, logo que o outro escolhe a sua; os seguintes, depois de 4 s cada. Na vez do humano a partida nem é lida
(`GameRepository.findBotMovesDue`). Quem para na preparação é tratado pelos relógios acima.

## Convites de partida

Só entre amigos e nunca a si mesmo. Convidar de novo o mesmo amigo enquanto o primeiro convite espera
devolve esse mesmo convite, sem novo aviso. Cada jogador tem no máximo **5 convites esperando resposta**
e **10 convites enviados em 10 minutos** (`GameService.MAX_PENDING_INVITES`, `MAX_INVITES_PER_WINDOW`,
`INVITE_WINDOW`); passou disso, 429. Um convite sem resposta por 1 dia vira recusado (ver abaixo).

## Limpeza das partidas velhas

Uma vez por dia (`MatchCleanup`), em lotes de 100, cada lote na sua transação. A primeira rodada é
10 minutos depois de o servidor acordar, e depois uma a cada 24 h enquanto ele fica de pé: o Render
o põe para dormir sem jogadores, e uma hora fixa poderia achá-lo sempre dormindo.

1. **Convite sem resposta há 1 dia** vira recusado, como se o amigo tivesse dito não.
2. **Partida amistosa parada na preparação há 1 dia** acaba sem vencedor e sem pontos, e sai de
   "Partidas ativas". A ranqueada não: nela os relógios da partida cuidam de quem sai.
3. **Partida acabada (ou convite recusado) há 7 dias** fica só com a linha em `games`: quem jogou,
   quem venceu e os pontos. Saem os dois estados (`player_states`) e o que pende deles, na ordem das
   chaves: `card_effects`, `cards` de todas as pilhas, `player_hero_powers`, `player_passive_skills`.
   Lida de novo, a partida vem sem os estados, e qualquer lance nela é recusado como em toda partida
   acabada.
4. **Cartas que nenhuma pilha segura mais.** A unidade ressuscitada, a que renasce e a que volta à mão
   são trocadas por uma carta nova (`MatchRules`); a velha ficava no banco para sempre.

Nunca toca numa partida em andamento, por mais velha que seja, nem em pedidos, pagamentos ou auditoria
(`MatchCleanupTest`). Os prazos mudam pelas variáveis `GAME_CLEANUP_*` do Render, e
`GAME_CLEANUP_ENABLED=false` desliga tudo. Quando houve o que limpar, o log diz quanto:
`Old matches: ... invites declined, ... setups closed, ... matches emptied (... cards), ... loose cards`.
A primeira rodada em produção leva o acumulado inteiro; cada rodada para em 500 lotes de cada tipo e a
seguinte continua. O PostgreSQL reaproveita o espaço das linhas apagadas (autovacuum), mas não encolhe
os arquivos: o uso do disco no painel do Render para de crescer, não cai. Para devolver o espaço de
verdade, `VACUUM FULL cards, card_effects, player_states;` numa hora sem jogadores (trava as tabelas
enquanto roda).

## Rankings do Desafio e do Calabouço

As partidas contra o computador rodam no navegador; o servidor só ouve como cada uma terminou. Ele confere:

- o nível (ou andar) já estava liberado, e no Calabouço é o andar da corrida, uma vez e em ordem;
- `life` e `rounds` entre 0–1000 e 1–1000. Sem teto, `rounds` perto de 2³¹ estourava a conta dos
  pontos: uma vitória forjada no nível 1 valia 12.157.701 pontos (uma de verdade vale até 200);
- o progresso trazido do aparelho (`/challenge/import`) vale uma vez só e para no **nível 10**, o último
  rival da tabela (`ProgressService.MOST_IMPORTED`);
- **ritmo das vitórias** (`WinPace`): cada vitória custa o menor tempo que uma partida daquele nível
  levaria (60 s + 15 s por nível acima do 1º; uma partida real leva bem mais) e as vitórias contadas
  podem estar no máximo **5 minutos** à frente do relógio. Partidas guardadas no aparelho enquanto o
  servidor dormia chegam juntas e passam (3 dos primeiros níveis); as outras recebem 429 e o Desafio as
  manda de novo depois, sem perder nenhuma. Derrota não conta. Desafio e Calabouço dividem o mesmo
  ritmo, guardado em `player_progress.wins_paced_until` (V20). No Calabouço um 429 tiraria a corrida do
  ranking, mas só acontece com andares vencidos mais depressa do que dá para jogar.

**O que continua possível:** quem escreve um script ainda manda vitórias falsas, só que no ritmo acima:
uns 20 minutos para passar dos 11.000 pontos (o máximo possível até o nível 10) e umas 22 horas para
chegar ao nível 100. Resolver de vez exige o servidor jogar (ou refazer) a partida. Para tirar um
jogador do ranking, no banco: `DELETE FROM challenge_scores WHERE user_id = <id>;`,
`UPDATE player_progress SET challenge_level = 1, challenge_best = 1 WHERE user_id = <id>;` e
`DELETE FROM rogue_runs WHERE user_id = <id>;`.

## Links de comunidade

Ficam todos em `frontend/src/config/links.js`. Link vazio não aparece. Eles aparecem na página
inicial, no menu principal e na tela Conta, nunca durante uma partida.

## Termos e Privacidade

Textos em `frontend/src/utils/legalTexts.js`, publicados em `/terms` e `/privacy`. Os parágrafos que
começam com `TODO` aparecem destacados na página até serem preenchidos e revisados.

## Cosméticos e loja

Só aparência: nenhum item muda dano, cura, mana, cartas, a ordem do baralho ou o acesso a heróis e à
ranqueada, e nada é sorteado. O catálogo fica no código, em
`backend/src/main/java/com/neverlucky/login/cosmetics/CosmeticCatalog.java` (id, tipo, nomes PT/EN,
raridade, preço em centavos de real e de dólar, origem). O desenho de cada item está em
`frontend/src/styles/cosmetics.css`, feito com a mesma pedra e pixel art do jogo. Para tirar um item
da loja, ponha `active` em `false`: quem já tem continua tendo. Nunca reaproveite nem renomeie um id.

Os preços atuais são uma proposta (itens simples R$ 4,90–9,90; skins e tabuleiros R$ 14,90–24,90).
Os itens de origem `FOUNDER` e `SUPPORTER` não são vendidos sozinhos.

Não há mais verso de carta (o jogo nunca mostra uma carta virada). Os ids `back_*` continuam no
`CosmeticCatalog` com `active=false` só porque contas e pedidos antigos os citam: não aparecem na loja
nem na coleção e não podem ser equipados. Não reutilize esses ids.

### Conta de teste do dono

Uma conta que tem todos os cosméticos, para ver tudo em jogo. O nome é `admin` (troque com
`ADMIN_TEST_USERNAME`), e ninguém mais pode se cadastrar com ele, nem com os nomes da equipe (`moderador`,
`suporte`, `staff`...). Ela **não** é administradora: o nome é conhecido de todos, e quem dá e tira itens é
só quem está em `ADMIN_USERNAMES` (use a sua conta de verdade).

Com `ADMIN_TEST_PASSWORD` no Render (nunca no código: o repositório é público), com 20 caracteres ou mais,
a cada vez que o servidor sobe a conta é criada se faltar, a senha volta a ser a da variável e ela ganha
todos os itens do catálogo, os novos também. Gere a senha com `openssl rand -base64 24` e não a use em outro
lugar. Mais curta, a variável é ignorada e o log diz `ADMIN_TEST_PASSWORD has N characters, fewer than 20`:
a conta fica com a senha que já tinha, que pode ser a curta de antes. Troque-a.

Sem a variável, a conta `admin` que já existe (registrada pelo dono) ganha os itens novos a cada início, com
a senha que tem. Cada item dado fica em `cosmetic_audit` com o motivo "conta de teste do dono".

### Dar ou tirar um item à mão

Só para as contas em `ADMIN_USERNAMES`. O motivo é obrigatório e fica gravado em `cosmetic_audit`
com quem fez.

```bash
TOKEN=...   # o token de login da conta de administrador
curl -X POST https://neverlucky-backend-x0rh.onrender.com/api/admin/cosmetics/grant \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"username":"fulano","itemId":"frame_bronze","reason":"vencedor do torneio de dezembro"}'
```

Para tirar, o mesmo em `/api/admin/cosmetics/revoke`. O histórico de uma conta:
`GET /api/admin/cosmetics/history?username=fulano`.

Na partida online, o que cada um usa é pedido uma vez quando a partida abre; a jogada não passa por
isso.

**Emotes**: 3 grátis (`Origin.FREE`, de todos, sem concessão) e 10 à venda. O catálogo está em
`CosmeticCatalog`, a dança em `frontend/src/holograms/dances.js`, o desenho em
`frontend/src/utils/emblems.js` e o som em `frontend/src/utils/sfxRecipes.js` (`emote.*`). Não ocupam
espaço de equipar: todos os que o jogador tem ficam no botão da máscara, na partida. Online,
`POST /api/game/{id}/emote` avisa só o outro jogador, um a cada 4 s; quem bloqueou não recebe, e cada
jogador pode esconder os do rival.

## Pagamentos (Pix)

O servidor é a fonte da verdade: um pedido só fica PAGO quando o Mercado Pago avisa por webhook
assinado (e a assinatura confere) ou quando o próprio servidor pergunta ao Mercado Pago com o Access
Token. O que o site ou o app dizem nunca muda um pedido. O preço vem sempre do catálogo do servidor.

Código: `backend/src/main/java/com/neverlucky/login/payments/`. O provedor fica atrás da interface
`PixProvider`; trocar de provedor é escrever outra classe dessas.

### Ligar em sandbox (teste com o Mercado Pago, sem dinheiro real)

1. Crie a conta no Mercado Pago e uma aplicação em Suas integrações. Copie as **credenciais de
   teste** (Access Token `TEST-...`).
2. Em Suas integrações > Webhooks, cadastre a URL
   `https://neverlucky-backend-x0rh.onrender.com/api/payments/webhook/mercadopago`, marque o evento
   **Pagamentos** e copie a **assinatura secreta**.
3. No Render: `PAYMENTS_PROVIDER=mercadopago`, `MERCADOPAGO_ACCESS_TOKEN=TEST-...`,
   `MERCADOPAGO_WEBHOOK_SECRET=...`, `BACKEND_PUBLIC_URL=https://neverlucky-backend-x0rh.onrender.com`,
   `SHOP_PURCHASES_ENABLED=true`, `ADMIN_USERNAMES=seu_usuario`.
   As credenciais são digitadas só no Render. Nunca no chat, no repositório ou em arquivo.
   Para conferir sem mostrar nenhuma delas, um aviso vazio e sem assinatura tem de ser recusado:
   `curl -s -o /dev/null -w "%{http_code}" -X POST https://neverlucky-backend-x0rh.onrender.com/api/payments/webhook/mercadopago`
   responde **401** com o Mercado Pago ligado e **404** com ele desligado (era 404 em 20/12/2026).
4. Compre algo na loja. Pague o Pix com um usuário de teste do Mercado Pago (Suas integrações >
   Contas de teste). Confira: o pedido vira Pago, o item aparece em Minha coleção e, equipado, na
   partida. Em Conta > Abrir pedidos, o pedido aparece pelo número.
5. Só depois disso troque para as credenciais de produção (`APP_USR-...`). Antes, cadastre uma chave Pix
   **dentro da conta do Mercado Pago** (pode ser aleatória): é nela que o dinheiro entra. O jogo não
   precisa saber a chave, e ela não vai em nenhuma variável.

Sem conta no Mercado Pago ainda, dá para ver o fluxo inteiro com `PAYMENTS_PROVIDER=fake`: o "Pix"
não cobra nada, a tela avisa que é teste, e em Conta > Abrir pedidos um administrador simula
"pago" ou "reembolso". A simulação passa pelo mesmo webhook assinado de um aviso real.
**Nunca deixe `fake` ligado em produção com jogadores reais.**

O que já foi testado: os testes automáticos (`PaymentsTest`, `MercadoPagoPixProviderTest`) e o
fluxo completo com o provedor `fake` num PostgreSQL local. As chamadas reais à API do Mercado Pago
ainda **não** foram feitas, porque não há credenciais: o passo 4 acima é a primeira vez.

### Reembolsar

Faça o estorno no painel do Mercado Pago (Atividades > o pagamento > Devolver dinheiro). O aviso do
Mercado Pago marca o pedido como Reembolsado e retira os itens da conta, com registro em
`cosmetic_audit`. Se o aviso não chegar, abra o pedido em Conta > Abrir pedidos e clique em
"Consultar provedor". Contestação (chargeback) tem o mesmo efeito.

### Desligar a loja numa emergência

`SHOP_PURCHASES_ENABLED=false` no Render (o serviço reinicia sozinho). Os botões voltam a "Em breve"
e nenhum pedido novo é aceito. Nada mais muda: quem já comprou continua com os itens, as partidas
seguem, e pedidos já abertos ainda são confirmados se o Pix for pago.

### Alertas e registros

- Aviso com assinatura inválida ou que falhou ao ser aplicado: linha `PAYMENT ALERT` no log do
  Render e, com `ALERT_EMAIL`, um e-mail por hora no máximo. A lista fica em Conta > Abrir pedidos.
  Como qualquer um pode mandar avisos falsos, os de assinatura inválida viram **uma linha e um alerta a
  cada 10 minutos**, que diz quantos mais chegaram desde o anterior (`... and 29 more since the previous
  alert`); os outros só são contados. Os avisos verdadeiros não passam por essa conta.
- Os logs nunca têm e-mail, código Pix, token ou assinatura; só o número do pedido (`NL-000123`).
- Pedidos vencidos são fechados a cada 5 minutos, depois de perguntar ao provedor uma última vez.

## Passe de temporada, apoiador e anúncios

Tudo desligado por padrão: sem as variáveis acima, o jogo é exatamente o de antes. Nada daqui chega à
partida: o passe e o apoiador dão só cosméticos e conveniência fora da partida (sem carta, herói, mana,
dano ou vantagem), não há caixa aleatória, e anúncio nunca aparece em partida, ranqueada, tutorial ou
tela de resultado.

### Passe de temporada

- A temporada fica no código (`SeasonTrack.java`): `s1`, "Temporada das Cinzas", 20 níveis de 100 XP,
  trilha gratuita (título no nível 2, título "Atiçador de Brasas" no 7, moldura, selo) e trilha do passe
  (selo, moldura, 3 visuais de herói, título, tabuleiro e, no nível 20, a moldura lendária "Coroa de
  Cinzas"). Para uma temporada nova: um `SeasonTrack` novo, os itens no `CosmeticCatalog` com o desenho
  em `cosmetics.css`, e trocar `SEASON_ID` e as datas.
- Trocar a recompensa de um nível já aberto: ponha a nova num nível e trilha que ninguém recebeu ainda.
  O recebido é guardado por nível e trilha, então quem já pegou o item antigo naquele nível nunca
  receberia o novo.
- XP: partida online (ranqueada ou amigos) conta sozinha no servidor ao terminar (vitória 40, derrota 25);
  partida no aparelho (IA, História, Desafio) é informada pelo jogo (30/20), no máximo uma por minuto.
  Limite de 300 XP por dia (Brasília) para tudo. Nada disso mexe na ranqueada.
- As recompensas chegam sozinhas ao subir de nível; "Receber recompensas" só confere de novo. Pedir duas
  vezes dá uma vez só (há uma chave única por conta, temporada, nível e trilha).
- O passe é um produto da loja (`passe_s1`), pago pelo mesmo Pix dos outros pedidos, à venda só entre o
  início e o fim. Comprado no meio da temporada, libera na hora tudo o que já foi alcançado. Reembolso
  tira só a trilha do passe. Fora das datas não há XP nem venda, e o que foi ganho continua de quem ganhou.

### Apoiador

- Produto `apoiador_30d`: 30 dias por Pix, **sem renovação automática** (não há cartão nem assinatura).
  Comprar de novo soma 30 dias depois do tempo já pago, até cerca de dois meses à frente.
- Dá: o selo `badge_apoiador`, o cosmético do mês (`SupporterService.MONTHLY`: dez/2026 título "Guardião da Lanterna",
  jan/2027 moldura Lanterna, fev/2027 tabuleiro Lanterna; **TODO do dono**: escolher e desenhar os
  meses seguintes), o nome em "Ver os apoiadores" e os menus sem banner; experimentar visuais sem anúncio.
- Cada período fica em `supporter_periods` (início, fim, pedido, itens dados, como terminou e quem
  terminou). Quando o tempo acaba, a pessoa volta ao normal e **fica com os cosméticos**.
- Reembolso do pedido: o período acaba e os itens daquele pedido saem (com registro em `cosmetic_audit`).
- Encerrar à mão (pedido do jogador, abuso): `POST /api/admin/supporters/{usuario}/cancel` com
  `{"reason": "..."}` por uma conta de `ADMIN_USERNAMES`. Não devolve dinheiro (isso é no Mercado Pago)
  e não tira cosméticos. O histórico: `GET /api/admin/supporters/{usuario}`.

### Banner (experimento)

- Um só formato: 160×600, fixo ao lado do conteúdo (não empurra nada), sem animação, só no menu, no
  lobby de amigos, em Conta, na loja e na coleção, só em navegador de computador (tela de 1280×760 ou maior, com mouse).
  Nunca para apoiador nem para quem tem o passe da temporada em andamento. No app Android, nunca.
- Precisa das duas pontas: `ADS_BANNER_PERCENT` > 0 no Render **e** `VITE_ADS_PROVIDER` na Vercel.
- Dois provedores: `placeholder`, um espaço de teste desenhado pelo jogo que não carrega nada de fora, e `adsense`.
  O AdSense só funciona com conta aprovada e depois que a pessoa responde à pergunta sobre cookies no próprio
  espaço. O passo a passo e os riscos estão em [lancamento/adsense.md](lancamento/adsense.md).
  **Ligar anúncio real é ação manual do dono.** O clique num anúncio do Google só aparece no painel do AdSense.
- Medição (com analytics `internal` ligado): `ad_banner_shown` / `ad_banner_clicked` com o lugar;
  `ad_experiment` com o grupo do navegador (`banner`, `none` ou `hidden` para apoiador/passe), uma vez
  por dia; `session_length` com a faixa de minutos e o grupo. Só navegador de computador entra no
  experimento (no celular os dois grupos seriam iguais).

### Roteiro do experimento (para o dono)

1. Antes de tudo, analytics ligado e funcionando (`ANALYTICS_ENABLED=true`,
   `VITE_ANALYTICS_PROVIDER=internal`) por pelo menos uma semana, para ter a linha de base.
2. Ligue para uma fração pequena: `ADS_BANNER_PERCENT=20` no Render e `VITE_ADS_PROVIDER=placeholder`
   na Vercel (novo deploy). Anote a data.
3. Espere **no mínimo duas semanas** sem mexer em mais nada (sem temporada nova, sem preço novo).
4. Compare os grupos com as consultas abaixo: retenção D1 e D7 e tempo de sessão.
5. Se a retenção ou o tempo de sessão do grupo `banner` cair de forma clara em relação ao `none`
   (por exemplo, D7 mais de 2 pontos percentuais abaixo com algumas centenas de navegadores em cada
   grupo), **desligue**: `ADS_BANNER_PERCENT=0`. Se não houver diferença, decida com calma se vale a
   pena seguir para um anúncio real (o que exige a conta aprovada).

```sql
-- grupo de cada navegador (o primeiro que ele recebeu)
WITH grupo AS (
  SELECT DISTINCT ON (anon_id) anon_id, props::jsonb->>'variant' AS variant, occurred_on AS dia0
  FROM analytics_events WHERE name = 'ad_experiment' ORDER BY anon_id, created_at
),
dias AS (SELECT DISTINCT anon_id, occurred_on FROM analytics_events)
SELECT g.variant,
       count(*) AS navegadores,
       round(100.0 * count(*) FILTER (WHERE EXISTS (SELECT 1 FROM dias d WHERE d.anon_id = g.anon_id AND d.occurred_on = g.dia0 + 1)) / count(*), 1) AS d1,
       round(100.0 * count(*) FILTER (WHERE EXISTS (SELECT 1 FROM dias d WHERE d.anon_id = g.anon_id AND d.occurred_on = g.dia0 + 7)) / count(*), 1) AS d7
FROM grupo g
WHERE g.dia0 <= current_date - 8
GROUP BY g.variant;

-- tempo de sessão por grupo
SELECT props::jsonb->>'variant' AS variant, props::jsonb->>'minutes' AS minutos, count(*)
FROM analytics_events WHERE name = 'session_length'
GROUP BY 1, 2 ORDER BY 1, 2;

-- banner: vezes mostrado e clicado, por lugar
SELECT name, props::jsonb->>'placement' AS lugar, count(*)
FROM analytics_events WHERE name IN ('ad_banner_shown', 'ad_banner_clicked') GROUP BY 1, 2;
```

### Visual de 1 dia (anúncio com recompensa)

- Na loja, em cada visual de herói vendido na loja ou do passe que a pessoa não tem: "Ver anúncio e
  experimentar por 1 dia". É opcional, fora da partida, e dá só o visual por 24 h (não é moeda, não é
  posse e não acelera nada). No máximo `ADS_REWARDED_DAILY_CAP` por dia por conta, contado no servidor
  (`cosmetic_trials`). Itens de fundador nunca são emprestados.
- O servidor só libera se o anúncio durou pelo menos 10 s desde o pedido, e cada pedido vale uma vez.
  Anúncio fechado ou com falha não dá nada e não tira nada. Apoiador experimenta sem anúncio.
- Sem `VITE_ADS_PROVIDER`, só apoiadores veem o botão (os outros não teriam anúncio para ver).

### Ações manuais do dono (prompt 05)

- **TODO**: preços finais do passe e do apoiador (os padrões acima são sugestões, não pesquisa).
- **TODO**: calendário das temporadas (datas de `s1` e da próxima) e os cosméticos de cada mês do apoiador.
- **TODO**: conta do AdSense aprovada antes de qualquer anúncio real. Termos e Privacidade já descrevem os
  anúncios e a escolha de cookies; faltam a revisão jurídica e os parágrafos `TODO`.
- Ordem sugerida: analytics → passe e apoiador (sem anúncio) → experimento do banner com o placeholder
  → só então, se os números deixarem, um provedor real.
