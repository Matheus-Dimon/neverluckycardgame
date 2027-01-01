# Direção de interface: pedra, ferro e pergaminho

Complementa `direcao-de-arte.md` (identidade e orçamento de desempenho).

## O que estava fraco

- Fundo era uma foto de 16 KB ampliada: borrada, marrom, de outra linguagem, disputando com o texto.
- Pedra granulada sem peso (parecia reboco); nichos com moldura fina e sem ferro.
- A mesma rachadura em toda placa: repetição visível.
- Aba ativa marcada por um contorno que parecia de depuração; opção ímpar do menu solta à esquerda.
- Texto de regras solto sobre o fundo; degraus de rank apagados; dica em pergaminho com aspecto sujo.

## Regras

1. **Valor em três andares:** fundo escuro, nicho quase preto, ação em pedra clara ou ouro. Só um ouro por tela pede o clique.
2. **Texto sempre sobre chapa lisa** (nicho ou faixa escura), nunca direto sobre textura com contraste.
3. **Números:** algarismos alinhados, contorno preto em quatro lados, mínimo de 10 px nas gemas.
4. **Ferro marca peso:** cantos com rebite nos nichos, rebites nas placas principais. Ornamento não se repete em tudo.
5. **Humor nos detalhes, parado:** um elmo de panela num crânio, um prego segurando o bilhete.
6. **Custo:** textura vem de código, repetível, em WebP; nada de desfoque, `backdrop-filter` ou animação que repinte.

## Feito

`npm run stone` desenha a laje facetada (com trincas finas), a moldura de nicho (`border-image`, 96 px) e o
pergaminho. O fundo usa o próprio muro, com um vão escuro; a foto saiu.

## Critérios de aceite

- Zero emoji, paleta fechada, cantos secos, sem brilho pulsante na interface comum.
- Texto e números legíveis em 1366×768 e 390×844; nada cobre ataque, vida ou custo.
- Imagens da interface somam menos de 60 KB; nenhum arquivo externo novo.

## Fontes

- Orientação de contraste do Xbox: https://devdocs.xbox.com/gaming/accessibility/xbox-accessibility-guidelines/102
- Contraste e foco numa interface de jogo de cartas: https://gamedeveloper.com/design/contrast-and-user-focus-in-ui-design-for-an-online-ccg
- Custo de pintura no CSS (sombras e desfoque pesam): https://web.dev/articles/css-paint-times
- Animar só o que o compositor resolve: https://web.dev/articles/animations-guide

## O menu principal (29/12/2026)

Protótipo aprovado: "NeverLucky — Novo Menu Principal". Antes e depois em `baseline/menu/`.

- **Hierarquia:** Ranqueada e História são as duas placas grandes e as únicas acesas em repouso. Os outros
  modos vêm um por linha, tão altos quanto a janela deixar; em janela baixa (notebook com as barras do navegador)
  viram ladrilhos dois a dois, com o ícone em cima do nome, para nenhum nome sair partido. O centro é dos heróis;
  a conta e o brasão ficam à direita. As barras nascem abertas, recolhem para ícones e ficam como o jogador deixou.
  No celular viram faixas, abaixo do salão, e todo alvo de toque tem pelo menos 44 px.
- **Paredes** (`src/menu/stonework.js`): pintadas por código uma única vez por tamanho, num worker (`mason.worker.js`),
  sem ocupar a página, e depois são imagem parada; a última fica guardada para a volta ao menu. Blocos de tamanhos e tons diferentes, junta funda com fio de luz embaixo, grão fino e
  manchas, rachaduras que ramificam, umidade, musgo só nos cantos baixos, fuligem sobre o fogo, arco com aduelas,
  grade com ferrugem e lajes em perspectiva com brasa em algumas juntas.
- **Botões** (`src/menu/Slab.jsx`, `src/styles/menu.css`): pedra negra com sulco, quatro cravos e fogo nas
  rachaduras. `--lit` (0 a 1) diz quanto queima. O fogo some atrás das palavras: o texto manda. Vale só no menu; as
  outras telas seguem com `.btn`.
- **Heróis** (`src/engine/menuStage.js`): as mesmas miniaturas do campo, no chão e na posição de batalha de cada
  um. É um download à parte, pedido depois que o menu aparece; até lá, sem WebGL ou com os hologramas desligados,
  ficam as figuras de `public/holo`. Sair do menu devolve a placa de vídeo para a partida.
- **Roupa e toque dos heróis** (`src/menu/wardrobe.js`, `HeroPlate.jsx`): cada um veste a skin e a arma gigante
  equipadas, olha para o ponteiro e, tocado, dá o golpe dele ou uma dança que a conta tem (muitos toques seguidos e ele
  perde o equilíbrio). A placa que abre diz o que ele veste e leva aos decks ou à loja; fica no lugar das novidades, para não cobrir
  ninguém; no celular, logo abaixo deles. Eles **não falam** no menu. Com movimento reduzido, só a roupa muda.
- **Decks** (`src/components/DeckGallery.jsx`, `DeckPreview.jsx`): uma estante de espaços e, ao lado, a prévia do
  escolhido (herói com o visual do deck, curva de mana, tipos, efeitos, passivas, poderes e cartas na ordem de compra).
  A montagem filtra por efeito (`DeckEffectFilter.jsx`, grupos em `src/utils/effectGroups.js`).
- **Visual se escolhe num lugar só** (pedido do dono, 30/12/2026): na edição do deck, numa tela só para isso
  (`LookSetup.jsx`), a última da edição ou pelo botão "Editar visual". Cada opção tem a sua amostra, e a prévia grande
  (`DeckLookStage.jsx`) mostra tudo junto; as skins e armas bloqueadas só podem ser vistas nela. Loja, menu, montagem de partida e compra só mostram. Vale para skin,
  arma, moldura, tabuleiro, título, selo e vitória; um teste confere que ninguém mais equipa (`menuStage.test.mjs`).
- **Loja** (`src/components/ShopShelves.jsx`, ordem em `src/utils/shopShelves.js`): categorias que começam fechadas, uma
  aberta por vez, com quantos itens há, quantos a pessoa tem e o menor preço na porta. O que está fechado não é montado
  nem baixado. Categoria nova: uma linha em `SHELVES`.
- **Novidades** (`src/config/menuNews.js`): uma lista, só com o que está no roadmap e sem datas. O anúncio, para
  quem pode ver, ocupa um slide no lugar dos avisos: nunca dois banners.
- **Brasão e letreiro** (`src/components/Crest.jsx`, `src/screens/StartMenu.jsx`): a arte do dono, recortada por `scripts/brand/build.mjs`. `small` (estandartes) é só a imagem; no tamanho grande a lava respira e solta faíscas.
- **Não entrou:** nível, experiência, elo e capítulo do protótipo, porque o menu não tem esses números de verdade.
