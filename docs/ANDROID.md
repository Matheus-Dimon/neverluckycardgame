# App Android (Capacitor)

O app é o mesmo jogo do site, empacotado com Capacitor 8 (`frontend/android/`), sem fork: a mesma
conta, o mesmo inventário cosmético e o mesmo servidor, que continua sendo a fonte da verdade. O app
é gratuito, sem sorte e sem venda de poder, como o site.

## Como gerar

Pré-requisitos na máquina: Node 22+, Android SDK (o do Android Studio) e o Java que vem com o Android
Studio (`C:\Program Files\Android\Android Studio\jbr`, Java 21). O Maven do backend continua no JDK 17.

```bash
cd frontend
npm run android:icons     # só quando a arte mudar: ícone e splash a partir do retrato do guerreiro
npm run android:sync      # vite build + copia para android/
cd android
JAVA_HOME="/c/Program Files/Android/Android Studio/jbr" ./gradlew bundleRelease   # AAB para a Play
JAVA_HOME="/c/Program Files/Android/Android Studio/jbr" ./gradlew assembleRelease # APK para instalar à mão
```

Saídas: `android/app/build/outputs/bundle/release/app-release.aab` e
`android/app/build/outputs/apk/release/app-release.apk`.

- **Endereço do servidor:** o mesmo `VITE_API_URL` do site (sem ele, o Render de produção). Nada
  novo fica escrito no código. O WebSocket sai do mesmo endereço.
- **Versão:** a de `frontend/package.json` (hoje 2.7.0). `versionName` = essa versão e
  `versionCode` = MAJOR×10000 + MINOR×100 + PATCH (2.7.0 → 20700). Para publicar uma nova versão,
  suba a versão no `package.json`: o menu do jogo e o `/version.json` do site mostram a mesma.
- **Assinatura:** a chave de upload **nunca** fica no repositório. O build lê
  `~/.neverlucky-android/keystore.properties` (ou o arquivo apontado por
  `NEVERLUCKY_KEYSTORE_PROPERTIES`) com `storeFile`, `storePassword`, `keyAlias`, `keyPassword`.
  Sem esse arquivo o release sai sem assinatura. `*.jks`, `*.keystore` e `keystore.properties` estão
  no `.gitignore`.
- **Builds de teste:** só o build *debug* aceita `http` (para falar com um backend na própria
  máquina via `adb reverse`); o release aceita só `https`. O backup automático do Android está
  desligado (`allowBackup=false`), para o token de login não ir parar em backups.

- **APK para baixar no celular:** <https://github.com/Matheus-Dimon/neverluckycardgame/raw/apk/NeverLucky.apk>.
  É o `app-release.apk` assinado, sozinho no ramo `apk` (que não tem código e é sobrescrito a cada versão).

## O que muda no app (e só no app)

| Onde | Comportamento |
|---|---|
| Botão voltar | Diálogo aberto (pagamento, denúncia) fecha primeiro; na partida, cancela o alvo e fecha ajuda/histórico; depois **pede a mesma confirmação do botão Desistir** antes de sair de qualquer partida (ranqueada, amigos, IA) ou da preparação de uma partida online. Na tela de resultado volta ao menu. Nas outras telas volta ao menu; nas páginas de entrada volta à página anterior. No menu (ou na página inicial) avisa "toque de novo para sair" e só fecha no segundo toque em até 2 s. |
| Links externos | Termos, privacidade e links da comunidade abrem no navegador do sistema, no site público (`VITE_PUBLIC_SITE_URL`, padrão `https://neverluckycardgame.vercel.app`). |
| Sem conexão | Faixa "Sem conexão" na identidade de pedra (e "Conexão de volta" por 2,5 s). A partida online é lida de novo assim que a rede volta. |
| Jogada repetida | Cada jogada online leva um `X-Move-Id`; se a resposta se perde e o app reenvia, o servidor responde sem aplicar de novo (`MoveLedger`, 64 jogadas por partida em memória). |
| Retorno do Pix | O pedido em espera fica guardado no aparelho (só o número). Ao voltar do app do banco o jogo pergunta ao servidor na hora; se o Android tiver fechado o jogo, ele abre direto na loja com o pedido. Quem diz se foi pago é sempre o servidor. |
| Compras | **Desligadas no app por padrão** (ver abaixo). Loja, coleção e escolha de visual nos decks funcionam; o que foi comprado no site aparece no app. |
| Tela | Ocupa a tela toda respeitando barra de status, notch e barra de navegação (SystemBars `insetsHandling: native`). |

## Atualizações automáticas

**O jogo (telas, cartas, arte, textos, sons): sozinho, a cada deploy do site.** O build do site escreve
`/app/latest.json` com o commit e o hash de cada arquivo. O app lê esse arquivo ao abrir e ao voltar
para a frente (no máximo a cada 30 min), baixa só o que mudou e **usa a versão nova na próxima vez
que for aberto**, nunca no meio de uma partida. Quem entra na conta (ou volta ao menu) antes disso vê o aviso
"Nova versão disponível" e só joga depois de atualizar, ali mesmo: o app baixa a versão e reabre nela
(`src/components/UpdateGate.jsx`). Se a versão nova não conseguir abrir em 30 s, o
aparelho volta para a anterior; depois de três tentativas, desiste dela e espera a próxima. Código: `src/native/liveUpdate.js`,
`src/native/updateRules.js` e o plugin `@capgo/capacitor-updater` (só a parte local: o serviço pago
deles está desligado em `capacitor.config.json`, e nada é enviado a eles).

**A parte nativa (plugin novo, permissão, ícone, versão do Android): pela Play Store.** Suba `version`
em `frontend/package.json`. Se o código do site passar a depender da parte nativa nova, suba também
`minAppVersion` para a mesma versão: quem ainda tem o app antigo vê o mesmo aviso, com
o link para baixar o app novo, e não joga até instalar. Por isso, só suba `minAppVersion` com o APK novo já
publicado no ramo `apk` (ou na Play, quando `DOWNLOAD_LINKS.play` estiver preenchido). O `.github/workflows/android.yml` gera o AAB assinado e envia para
a Play sempre que `version` muda, **depois que você ligar** (uma vez só):

1. Envie o primeiro AAB à mão no Play Console (a Google exige) e aceite o *Play App Signing*.
2. No Google Cloud, crie uma conta de serviço com a *Google Play Android Developer API* ligada, baixe a
   chave JSON e convide o e-mail dela no Play Console (Usuários e permissões), com permissão de lançar.
3. No GitHub, em Settings > Secrets and variables > Actions, crie os segredos:
   - `ANDROID_KEYSTORE_BASE64`: a chave em texto. No PowerShell:
     `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\.neverlucky-android\neverlucky-upload.jks")) | Set-Clipboard`
   - `ANDROID_KEYSTORE_PROPERTIES`: o conteúdo de `keystore.properties`
   - `PLAY_SERVICE_ACCOUNT_JSON`: o conteúdo da chave JSON
4. A faixa padrão é `internal`. Para outra, crie a variável `PLAY_TRACK` (`alpha` = teste fechado, `beta`
   ou `production`).

Sem os segredos o workflow só avisa que nada foi enviado.

## Compras dentro do app: decisão do dono

A política de pagamentos do Google Play exige o Google Play Billing para itens digitais vendidos
dentro de um app distribuído pela Play (cosméticos incluídos). Por isso o app sai **sem vender nada**:
`VITE_APP_PURCHASES` vazio. O Pix continua no site. Também não há link "compre no site" dentro do app:
as regras sobre direcionar para pagamento fora da Play variam por país e mudam; isso é decisão sua.

`VITE_APP_PURCHASES=pix` liga o Pix dentro do app (foi assim que o retorno do Pix foi testado). Só use
se você confirmar que a Play permite no seu caso.

### Como o Google Play Billing entra (arquitetura pronta, nada ativado)

1. Os produtos da Play têm os mesmos ids do `ProductCatalog` (`frame_bronze`, `pack_fundador`…).
2. O app compra com a Billing Library (plugin nativo) e envia ao servidor só o `purchaseToken`.
3. Um `GooglePlayProvider` no backend verifica o token na Google Play Developer API
   (`purchases.products.get`, com uma conta de serviço em variável de ambiente), cria/atualiza um
   pedido em `shop_orders` com `provider = googleplay` e `provider_ref = orderId da Play`, e chama o
   mesmo `OrderService.apply`: PAID concede pelo `CosmeticService` (auditoria com o id do pedido);
   reembolso e estorno (Real-time developer notifications → `/api/payments/webhook/googleplay`) revogam.
4. Só depois de concedido o servidor "acknowledge" a compra (senão a Play devolve o dinheiro em 3 dias).
5. Idempotência: `payment_events.event_key` = `googleplay:{orderId}:{estado}` e o índice único
   (provider, provider_ref), como no Mercado Pago.

Nada disso existe ainda no código além do lugar onde ele se encaixa: não ative cobrança na loja da
Play sem decidir preço, impostos e a regra acima.

## Testes feitos (2026-12-15)

**Onde:** emulador Android 16 (API 36, imagem Google Play x86_64, AVD "Medium_Phone_API_36.0",
1080×2400, aceleração WHPX, GPU por software), nesta máquina. **Nenhum aparelho físico foi testado.**
O backend era o jar atual rodando localmente com PostgreSQL 16 e o provedor de Pix `fake` (que não
cobra ninguém), via `adb reverse`. O app foi conduzido por toques (`adb`) e pelo DevTools da WebView.
Para falar com o backend local por `http`, o build de teste usou `androidScheme: http`; o release usa
`https` e o servidor de produção. Do build de release, verifiquei a assinatura (`apksigner`,
`jarsigner`), a versão e as permissões. Não instalei o release no emulador. O backend de produção
já aceita a origem do app (`https://localhost`, conferido com uma requisição de pré-voo no Render),
mas nenhum login nem partida foi feito com o release contra produção.

| Teste | Resultado |
|---|---|
| Abre com splash (guerreiro sobre pedra), ícone, nome "NeverLucky", fora da barra de status e de navegação | ok |
| Login com conta existente, menu mostra "V2.1.0" | ok |
| Duelo contra a IA: preparação completa, carta jogada, turno da IA, desistência | ok |
| Partida entre amigos (app × segundo jogador pela API): convite aceito no app, preparação, tabuleiro | ok |
| Voltar no login → página inicial; na preparação contra IA → menu | ok |
| Voltar no menu/início: aviso "toque de novo para sair"; dois toques fecham o app | ok |
| Voltar na partida (IA): pergunta "Desistir da partida? Ela conta como derrota."; Cancelar continua; OK encerra; voltar no resultado → menu | ok |
| Voltar na preparação online: pergunta "Desistir da partida? A vitória será do outro jogador."; Cancelar continua | ok |
| Voltar com o pagamento aberto fecha só o pagamento | ok |
| Sem rede (Wi-Fi e dados desligados): faixa "Sem conexão"; ao religar, "Conexão de volta" | ok (*) |
| Resposta de "finalizar turno" perdida no caminho (proxy que descarta a resposta): o app reenviou com o mesmo `X-Move-Id`, o servidor respondeu 200 sem aplicar de novo (revisão 11→12, um turno só), sem mensagem de erro | ok |
| Retorno do Pix: pedido criado no app, app para o fundo, processo encerrado (force-stop), pagamento confirmado no servidor; ao reabrir, ainda logado, abre na loja com "Pagamento confirmado" do pedido NL-000002 | ok |
| Termos de Uso no menu abrem no Chrome (Custom Tab), fora do app | ok |

(*) A faixa "Conexão de volta" ficava na tela em vez de sumir em 2,5 s; corrigido depois do teste
(`NativeLayer.jsx`) e **não retestado no emulador**.

Não testado: aparelho físico, notch real, sons (o emulador rodou sem áudio), ranqueada no app (usa o
mesmo caminho da partida entre amigos), app com o backend de produção.

## Checklist para a Play Store

### Pronto no código

- [x] Projeto Android com Capacitor sobre o build atual (`frontend/android`)
- [x] Ícone adaptativo, ícone 512×512 (`frontend/android/play-store-icon.png`) e splash da identidade
- [x] Versionamento (`package.json` → versionName/versionCode)
- [x] Release assinado com chave fora do repositório; AAB gerado
- [x] Botão voltar, links externos, offline, reenvio sem duplicar, retorno do Pix
- [x] Compras desligadas no app; arquitetura do Play Billing descrita acima
- [x] Política de privacidade pública no site (`/privacy`), aberta pelo app

### Ações manuais do dono

- [ ] **Conta Google Play Console** (taxa única de US$ 25), com verificação de identidade.
- [ ] **Guardar a chave de upload com backup**: `C:\Users\<você>\.neverlucky-android\`
      (`neverlucky-upload.jks` + `keystore.properties`, que tem a senha). Copie os dois para um lugar
      seguro fora deste computador (gerenciador de senhas ou cofre). Ative o *Play App Signing*: aí a
      Google guarda a chave de assinatura final e esta vira só a chave de upload, que pode ser trocada
      se se perder.
- [ ] **Teste fechado com 12 testadores por 14 dias seguidos** (exigência para contas pessoais novas
      antes de publicar): recrutar os 12 (Discord, amigos), adicionar os e-mails na faixa de teste
      fechado e pedir que mantenham o app instalado e joguem.
- [ ] **Ficha da loja em PT e EN**: nome, descrição curta e completa, ícone 512×512, imagem de
      destaque 1024×500 e pelo menos 2 capturas de tela de celular. Aprovar textos e capturas.
- [ ] **Política de privacidade pública**: o link é `https://neverluckycardgame.vercel.app/privacy`
      (revise os TODOs jurídicos antes; e o site de produção precisa estar no código atual).
- [ ] **Formulário de segurança dos dados**, coerente com o que o jogo coleta de fato:
  - Conta: nome de usuário e senha (guardada só como hash); e-mail opcional, usado para recuperar
    senha e para recibos.
  - Partidas, progresso, ranking, decks salvos, denúncias e bloqueios: ligados à conta.
  - Compras (só no site): e-mail do recibo e dados do pedido; o pagamento é processado pelo Mercado Pago.
  - Estatísticas: só se `VITE_ANALYTICS_PROVIDER` estiver ligado no build; eventos de uso sem nome,
    e-mail, IP ou id de conta (id aleatório do aparelho). Se ligar o PostHog, declare-o como terceiro.
  - Dados em trânsito criptografados (https). O jogador pode excluir a conta no próprio app (Conta →
    Excluir conta).
  - Sem anúncios, sem localização, sem contatos, sem câmera.
- [ ] **Classificação etária** (questionário IARC): sem apostas, sem compras aleatórias, violência de
      fantasia leve (cartas e pixel art), interação entre usuários (partidas, sem chat livre).
- [ ] **Público-alvo**: declarar que não é voltado a crianças (13+), a não ser que você decida o
      contrário (isso traz exigências extras).
- [ ] Decidir sobre vender dentro do app (Play Billing) antes de qualquer cobrança na Play.

## Problemas conhecidos

- O emulador sem GPU é lento: a primeira abertura leva de 20 a 40 s. Isso não reflete um aparelho real.
- Capacitor 8 foi escolhido porque o Capacitor 9 exige Node 24 e esta máquina usa Node 22.
