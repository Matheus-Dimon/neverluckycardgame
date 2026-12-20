# AdSense: o caminho de verdade

**Hoje: não conectado.** O código está pronto e desligado. Este guia diz o que você faz, em ordem, e o que pode dar errado.

## Como funciona, em cinco linhas

1. Você cria a conta AdSense na sua conta Google.
2. Você adiciona o site.
3. O Google analisa. Pode demorar, pode pedir mudanças e pode recusar. Ninguém garante aprovação.
4. Só depois de aprovado os anúncios aparecem e contam.
5. O dinheiro cai na conta que **você** cadastrar no Google, depois do valor mínimo. Nada passa pelo jogo, e ninguém
   aqui cadastra, vê ou muda esses dados.

## Três riscos para saber antes

**O endereço.** O Google só aceita site que você controla. Há relato de recusa para endereço `.vercel.app`, por ser
um subdomínio da Vercel ([relato](https://dev.to/morinaga/why-google-adsense-will-not-approve-a-vercelapp-site-110b);
não é texto do Google). Um domínio próprio é o caminho seguro.

**As telas.** O Google não permite anúncio em tela sem conteúdo próprio, ou que serve só para navegar
([regra](https://support.google.com/publisherpolicies/answer/11112688)). O menu e o lobby de amigos têm esse risco;
a loja e a coleção têm mais conteúdo, mas também podem ser questionadas. Recomendo começar com
`VITE_ADSENSE_PLACEMENTS=shop,collection` e só depois pensar nas outras. Vazia, a variável libera as cinco telas:
menu, lobby, perfil, loja e coleção. Partida, ranqueada, tutorial e resultado não existem na lista.

**O valor.** Jogo novo tem pouco acesso, e banner paga pouco. Trate como experimento. O banner também serve para
lembrar que quem apoia joga sem ele.

## Passo a passo

### 1. Antes de pedir a análise
- [ ] Site público em dia (primeiro item do [README](README.md))
- [ ] Domínio próprio ligado na Vercel (projeto > Settings > Domains) e `VITE_PUBLIC_SITE_URL` com ele
- [ ] No Render, `FRONTEND_URL` com o novo endereço, e `FRONTEND_URLS` com ele somado aos que já estão lá, separados por vírgula (sem isso o login para de funcionar no domínio novo)
- [ ] Parágrafos `TODO` de `/terms` e `/privacy` preenchidos e revisados (nome, contato, idade mínima, reembolso)
- [ ] `/about` ("Como jogar") abrindo sem login

### 2. Criar a conta (só você)
[google.com/adsense](https://www.google.com/adsense) > Começar > endereço do site > país. **Pare** em qualquer tela
que peça documento, endereço, telefone ou banco: digite só lá, nunca no chat.

### 3. Provar que o site é seu
Copie o ID de editor (`ca-pub-` e 16 números; ele é público) e ponha na Vercel: `VITE_ADSENSE_CLIENT`. Faça um novo deploy.
O jogo passa a publicar, sem mostrar anúncio nenhum:
- `/ads.txt` com a linha do Google e o seu ID;
- a tag `google-adsense-account` na página.

No AdSense, escolha "Metatag" ou "Snippet de ads.txt" e clique em Verificar. Depois, **Solicitar revisão**.

### 4. Enquanto espera
- **Anúncios automáticos: desligados**, e assim ficam (Anúncios > Por site > lápis). Ligados, o Google escolhe onde
  pôr, inclusive por cima de uma partida.
- **Privacidade e mensagens**: crie a mensagem para a Europa. Para visitantes do Espaço Econômico Europeu, Reino Unido
  e Suíça, o Google exige uma mensagem certificada, e a dele serve
  ([regra](https://support.google.com/adsense/answer/13554116)). A pergunta do próprio jogo não basta para eles.

### 5. Aprovado: ligar
1. AdSense > Anúncios > Por bloco de anúncios > Display > tamanho **fixo 160×600** > copie o `data-ad-slot`.
2. Vercel: `VITE_ADSENSE_SLOT` com esse número, `VITE_ADSENSE_PLACEMENTS=shop,collection`, `VITE_ADS_PROVIDER=adsense`. Novo deploy.
3. Render: `ADS_BANNER_PERCENT=20`. Só então 20% das contas passam a ver.
4. Nunca clique no seu próprio anúncio, nem peça para clicarem: é o motivo mais comum de perder a conta.

Para desligar na hora: `ADS_BANNER_PERCENT=0`.

### 6. Decidir com números
Duas semanas, comparando quem vê e quem não vê: volta no dia seguinte (D1), volta em sete dias (D7) e tempo de
sessão. As consultas estão em [OPERACAO.md](../OPERACAO.md). **Se cair, o banner sai.**

## Receber
- O Google manda um PIN por carta ao endereço que você cadastrou; pode levar de 2 a 3 semanas. São 4 meses para
  confirmar, e três PINs errados param os anúncios ([regra](https://support.google.com/adsense/answer/157667)).
- O pagamento sai quando o saldo passa do mínimo. O valor em reais aparece em Pagamentos, na sua conta
  ([regra](https://support.google.com/adsense/answer/1709871)).

## O que o jogo garante
- Nada do Google carrega antes de a pessoa responder à pergunta no próprio espaço: personalizados ou só comuns. A
  resposta se muda na tela Conta.
- O espaço tem o tamanho final desde o início e não cobre a loja.
- Só em navegador de computador. Nunca no app, nem para apoiador ou quem tem o passe.
- O AdSense não libera o "experimentar visual por 1 dia": ele não tem anúncio com recompensa para isso aqui.
