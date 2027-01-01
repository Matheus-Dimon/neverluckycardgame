# Engine do campo de batalha

A engine é a camada que desenha o campo inteiro da partida: masmorra, miniaturas, luz, névoa, números e golpes. Mora em `frontend/src/engine/` e usa o Three.js que o jogo já tinha. Mão, painéis, menus e portal continuam no React.

**Situação: fase 4, é o campo da partida.** Todas as partidas, em qualquer modo, são desenhadas por ela. O campo das cartas só existe como retorno.

As armas gigantes dos heróis (cosméticos da loja) têm documento próprio: `armas-gigantes.md`.

## Voltar ao campo das cartas

- **Num navegador:** abrir o jogo com `?engine=0` no endereço. É o passo único de retorno. A escolha fica guardada (`localStorage`, chave `neverlucky.engine`) e vale para as partidas seguintes. `?engine` liga de novo.
- **Para todo mundo:** trocar `BY_DEFAULT` para `false` em `frontend/src/engine/flag.js` e publicar. Os aplicativos recebem a troca pela atualização normal.
- **Se falhar no meio da partida:** as cartas voltam sozinhas, na mesma partida e com a mesma unidade escolhida, e ficam até a página ser recarregada.
- Quem desligou as figuras 3D nas opções continua com as cartas.

## O que saiu do caminho da partida

Com a engine no campo, a partida não monta nem baixa:

- o canvas do Pixi (`components/CombatFX.jsx`) e o segundo contexto WebGL;
- as fileiras de cartas com framer-motion (`BattlefieldLane.jsx`) e os golpes por GSAP nas cartas;
- `AmbientFX` e os enfeites de tabuleiro em CSS (`BoardFX`), com as suas animações infinitas.

O código continua no repositório porque é o retorno, e é ele que assume se a engine falhar. Nenhuma dependência saiu do `package.json`: o Pixi desenha as prévias da loja, o GSAP é o relógio da partitura (`choreography/director.js`) e o framer-motion move a mão, os menus e as telas.

## Como ver a cena de prova

```
cd frontend
npm run studio
npx vite preview --outDir dist-studio
```

O terceiro comando abre o navegador. O endereço é `http://localhost:4173/?studio&engine`. A barra de baixo:

- troca entre a engine e o campo de hoje;
- escolhe a qualidade: automática, alta, média ou baixa;
- põe em cena unidades que já atacaram, imunes, com escudo e congeladas;
- mira um ataque, uma cura ou uma magia;
- escolhe o tabuleiro de cada lado;
- enche o campo de novo e troca as magias da mão;
- derruba o contexto WebGL, para ver o campo voltar sozinho.

Passar o mouse ou segurar o dedo descreve a unidade. Clicar numa sua escolhe quem age e mostra os alvos. Clicar no alvo ataca de verdade: a prova é uma partida contra a IA, e o campo de hoje continua por baixo, escondido, aplicando as regras. Com "alguns já atacaram", "imune, escudo e gelo" ou uma mira ligada, a cena vira uma cópia e o clique no alvo só desfaz a escolha.

O endereço também aceita a cena: `&q=0`, `1` ou `2` (alta, média, baixa), `&spent` (já atacaram), `&states` (imune, escudo e gelo), `&aim=attack`, `heal` ou `spell`, e `&boards=board_solar,board_astral` (o meu e o do rival).

## O que vale daqui para a frente

- **Um dono só.** A engine é a única que desenha o campo: um canvas, um contexto WebGL, uma câmera.
- **Fronteira.** Entra o estado da partida, sai a intenção do jogador. Nenhuma regra mora na engine. O que ela sabe de cada unidade vem de `utils/combatState.js` e `utils/rules.js`, os mesmos que as cartas usam. Quem pode ser alvo vem de `utils/aim.js`, que lê as mesmas regras do clique.
- **Tempo.** `src/choreography` diz o que acontece e quando. A engine diz como aparece. `onImpact` continua sendo chamado uma vez, no `impactMs`.
- **Receitas de efeito.** São as mesmas nos dois campos (`src/vfx`, `components/SpellFX.js`, as operações da partitura). Elas pedem partículas e pinceladas a dois postos de `vfx/target.js`: no campo das cartas quem os ocupa é o Pixi; com a engine, é ela, que põe cada efeito na profundidade certa do salão. Na fase 4 sai o canvas do Pixi, não as receitas (feito).
- **Quem mostra a luta.** `choreography/presenter.js` guarda um só. Se a engine sai no meio de um golpe, a luta volta às cartas e o resultado chega na hora.
- **Figuras.** São as de `src/holograms/model`, com outro material (`sceneMaterial`). O gerador de arte não muda.
- **Qualidade.** Tudo que custa está em `engine/budget.js` e sobe ou desce junto. Nenhum nível perde miniatura, número ou estado.
- **Se falhar.** A engine nunca prende a partida: quando não consegue continuar, solta tudo e avisa uma vez (`onFail`). Quem a montou volta ao campo das cartas.
- **Portal.** Não carrega a engine. O teste `tests/engine.test.mjs` falha se alguém além do estúdio e de `components/EngineField.jsx` a importar, ou se este deixar de carregá-la só quando a partida pede.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `Battlefield.jsx` | a fronteira com o React: põe o canvas atrás dos painéis, passa o estado da partida e devolve quem o jogador escolheu |
| `index.js` | a classe `Engine`: tamanho, laço de desenho, ciclo de vida, perda de contexto |
| `field.js` | lê o estado da partida e diz quem está onde, com que números, o que ainda pode fazer e o que é para quem está mirando |
| `layout.js` | contas de lugar e câmera: fileiras, heróis e números em cada formato de tela, e quem está sob um ponto |
| `ahead.js` | a engine feita antes da partida, na tela dos dados; o tabuleiro a recebe pronta |
| `area.js` | mede na página o espaço que os painéis deixam livre |
| `pointer.js` | o que mouse e dedo querem dizer: destacar, descrever, escolher |
| `camera.js` | o deslize da câmera com o mouse, que dá a profundidade; parado sem mouse, com movimento reduzido ou na qualidade baixa |
| `light.js` | as tochas e a sombra fria, as mesmas para pedra e figuras |
| `stone.js`, `marks.js`, `props.js`, `arena.js` | chão, parede, marcas entalhadas, tochas e névoa; a pedra é pintada na placa de vídeo ao abrir, sem baixar textura |
| `boards.js`, `motes.js` | os nove tabuleiros à venda e o que flutua no ar de cada um |
| `boardLife.js` | o que se mexe no chão e na parede de cada tabuleiro: lava, aurora, runas, planetas |
| `relics.js` | os objetos 3D de cada tabuleiro e os lugares onde podem ficar |
| `present.js` | assume a luta: responde às operações da partitura e diz onde cada um está |
| `fight.js` | quem age, quem revida, quem acabou de cair e quem está entrando |
| `poses.js`, `actors.js` | os gestos de cada ação, no tempo da partitura |
| `fx/` | partículas, projéteis, pedaços, números, clarão e sombra das magias, dentro da cena |
| `stances.js` | a posição de batalha de cada herói e o que ele faz enquanto espera |
| `breath.js` | a respiração dos heróis: o ritmo de cada um, o atraso entre os elos do corpo e o cansaço |
| `plots.js`, `plotScene.js` | o chão de cada herói: o que tem nele, por tema e por skin, e como é desenhado |
| `miniature.js` | a figura em pé: pose, contorno, sombra projetada, skin |
| `ground.js` | sombra de contato e o que se lê no chão em volta da base |
| `wards.js` | o cristal da imunidade, a redoma do escudo e o gelo |
| `plates.js` | ataque, cura, vida e sinais de efeito, desenhados por cima de tudo |
| `budget.js`, `pace.js` | o que cada qualidade gasta e quem muda de uma para outra |
| `flag.js` | ligada por padrão; `?engine=0` desliga e `?engine` liga de novo |

Fora da pasta, `components/EngineField.jsx` é quem põe a engine no tabuleiro: carrega só quando a partida pede, segura qualquer falha e devolve as cartas. No lugar das fileiras ficam marcas vazias com o `data-card-id` de cada unidade, para que jogadas, sons e tutorial continuem achando quem procuram.

## Como o estado aparece

Pela forma, não só pela cor. A regra é a de `utils/combatState.js`, a mesma das cartas de hoje.

| Estado | No chão | Figura |
|---|---|---|
| pode atacar | anel inteiro | em pé |
| espera a próxima rodada | anel partido | ajoelhada se acabou de chegar, em pé se foi só o gelo |
| já atacou | sem anel | ajoelhada |
| escolhida para agir | dois anéis | erguida, contorno claro |
| alvo de um golpe | mira vermelha, quatro pontas para dentro | contorno vermelho |
| alvo de uma cura ou bênção | a mesma mira, em ouro | contorno dourado |
| primeiro de dois alvos | mira fechada | contorno vermelho |
| do lado mirado, mas a regra não deixa | nada | apagada |
| quem o último suspiro acertaria | anel pontilhado | contorno vermelho |
| imune | – | dentro de um cristal lapidado |
| com escudo | – | sob uma redoma de latão |
| congelada | – | gelo nos pés, tom frio, sem respirar |
| sob o mouse | – | um pouco maior, contorno claro |

Fora da vez do dono, ninguém tem anel. Quem cura mostra o número numa cruz dourada, no lugar do pentágono vermelho de ataque. As fileiras têm uma espada ou um arco gravado no chão, no lugar dos nomes escritos. Os números ficam por cima de tudo, inclusive do cristal, da redoma e do gelo.

O custo da carta aparece na descrição, como hoje. O título e a vida do herói continuam no painel; no celular a vida aparece também aos pés de cada herói (`lifeAt`).

As unidades do jogador encaram o inimigo, em pé e ajoelhadas: a câmera as vê de costas. As do inimigo encaram o jogador. Os dois heróis também encaram o inimigo, em posição de batalha.

## A formação

Inimigos em cima, jogador embaixo. O herói inimigo fica à direita, recuado e um pouco menor, de frente para quem joga; as fileiras dele formam uma guarda rasa à frente e, com menos unidades, se juntam para o lado do senhor. O herói do jogador fica à esquerda das próprias fileiras. As contas estão em `layout.js` (`heroOfSide`, `rowCentre`, `LORD`, `GUARD`), e tudo o que aponta para um herói lê o lugar dele dali: área de toque, mira, marcas, chão temático, números, golpes e balões. Quem corre até um herói passa pelos vãos entre as unidades (`runBetween`).

Onde a aba das próximas compras não cabe ao lado das fileiras (celular), ela fica na coluna que a formação deixa vazia à esquerda (`nookOf`).

### No celular

A regra é uma só, em pé e deitado: **a vida de cada alvo fica sempre à vista, e nada fica por cima de um botão**. O campo muda em `layout.js` (`PHONE`, `platesOf`), e os painéis, os poderes e os comandos em `styles/board-phone.css`, que é o último estilo do tabuleiro.

- **Números:** a vida é a maior das duas placas da unidade e é desenhada por último. As duas nunca encostam nas da unidade vizinha.
- **Deitado:** os comandos e a aba das próximas compras formam uma coluna à direita, e a aba começa fechada.
- **Mão:** a tela do campo termina onde a mão começa (`area.js`). Quando passava uns pixels dela, cobria o topo do custo de mana, e um 6 parecia 0.
- **Botões:** pelo menos 40 px de lado. As cartas da mão podem ficar mais estreitas do que isso quando são mais de cinco.

`npm run build && node scripts/campo/overlaps.mjs` abre o campo cheio em nove tamanhos de tela, mais o computador, e quatro situações (parado, unidade escolhida, mirando, vez do rival), e lista o que está por cima de quê. Termina com erro se uma vida ou um número da mão estiver coberto, se um botão não puder ser tocado ou se a mira não abrir. Com `--looks=skin_mago_sombra,skin_mago_astral` os dois heróis vestem essas skins: rode assim ao criar uma skin alta. A medida é num celular emulado, não num aparelho.

## Os heróis enquanto esperam

Não há pedestal. Cada herói luta de um pedaço de chão seu, e a arma que a figura traz nas costas vai para as mãos. A espera é um laço de gestos leves (`stances.js`); qualquer ação da partida o interrompe, e ele volta à guarda depois.

| Herói | Chão | Espera |
|---|---|---|
| guerreiro | terra com espadas e escudos fincados | ergue o escudo, brande a espada, guarda nas costas e saca de novo |
| arqueiro | relva com flechas cheias de magia | dá pulinhos, mira, baixa o arco |
| mago | névoa, círculo de runas e cristais | faz crescer um orbe na mão, solta raios pequenos do cajado |
| rivais | ossos, pedras, moedas ou armas, conforme quem são | lança, punhos, magia nas mãos ou jeito de fera |

A skin muda a cor da magia e o que cobre o chão: neve, brasas, fumaça, chamas, moedas, raios de sol, estrelas, folhas ou vazio (`OVER` em `plots.js`, pelo tema de `holograms/themes.js`). Com movimento reduzido o herói fica parado na guarda. Na qualidade baixa há menos névoa e menos faíscas; o chão e as armas ficam. O gerador de arte e as prévias da loja continuam com a arma nas costas.

### Respiração

Por baixo da guarda o herói respira (`breath.js`). O peito enche; ombros, cabeça, braços e o que está nas mãos repetem a mesma respiração, cada um um pouco depois do anterior (`LATE`). Os pés não saem do lugar e o peso troca de pé devagar. O ritmo é de cada um (`WAYS`): Godofredo pesado e lento, Zebedelfo curto e já cansado, Robinaldo controlado. A fase vem do id: não há sorteio.

| O que cansa | Efeito |
|---|---|
| vida abaixo de 70% da inicial | respira mais rápido e mais fundo, a guarda baixa aos poucos |
| cada golpe levado, até cair no terceiro | o mesmo, somado; zera quando se levanta |
| golpear, lançar, ser atingido, levantar | alguns segundos ofegante, que passam sozinhos |

Cansado demais, o herói deixa os gestos de espera e só recupera o fôlego. Uma ação toma os braços, o tronco e as pernas de imediato e os devolve depois; o peito continua, também no chão. O vapor sai da boca no começo da expiração, só nas qualidades alta e média, e não sai de quem é morto ou de pedra. Com movimento reduzido nada se move: a postura ainda diz quem está ferido.

## Como as ações aparecem

Os tempos são os da partitura de sempre. A engine só decide como cada coisa é vista.

| Ação | O que se vê |
|---|---|
| corpo a corpo | toma impulso, corre pelo corredor entre as fileiras, encosta na base do alvo no instante do impacto e volta correndo; nunca salta; se o alvo também é corpo a corpo, revida |
| distância | arma o tiro e solta a tempo de a flecha chegar no impacto; não leva revide |
| cura | um gesto e um número só |
| magia em área | cai em cada unidade onde ela está agora, mesmo que o campo tenha mudado de tamanho desde a última jogada |
| morte | cada causa tem a sua; a figura fica no lugar até acabar, não pode ser escolhida, e só então a fileira fecha |
| entrada | cai na base com o peso do custo, e já pode ser escolhida |
| herói atingido | cada golpe abala mais: o primeiro o sacode, o segundo o põe de joelhos, o terceiro o joga no chão, com um grunhido curto: os joelhos cedem, ele tomba, bate duas vezes, tenta se erguer e não consegue; ele se levanta aos poucos quando a vez dele começa, e a conta recomeça |
| golpe final | é visto no herói antes da tela de vitória |

Um estado que chega aparece na hora, mesmo no meio de um golpe. Com movimento reduzido ninguém sai do lugar: aparecem o ferimento e o número.

`tests/engineActs.test.mjs` prende esse contrato com um relógio próprio: impacto uma vez só com a aba oculta, os quadros parados, a engine saindo, o contexto perdido ou as figuras falhando; fila longa que acelera sem pular ninguém; e a mesma partida com sorte e qualidade diferentes. Nele, compare objetos da engine com `same`, nunca com `assert.equal`: ao falhar, o Node escreve a cena inteira e gasta mais de 8 GB.

## Magias, curas e entradas

Cada uma é o que diz ser. Trovão, meteoro, luz e flecha caem do céu; mãos e mortos saem do chão; vida roubada sai da vítima e vai para quem roubou. Só voa da mão de alguém o que alguém de fato atiraria (o espirro, a flecha do arqueiro, a cabeçada).

| Arquivo (`frontend/src`) | O que tem |
|---|---|
| `vfx/wonders.js` | os desenhos: `comes` é de onde vem, `lands` é a chegada |
| `choreography/cues/wonders.js` | qual desenho é de cada magia e poder: com alvo em `AIMED`, em área em `AREA` |
| `hooks/boardMagic.js` | magias e poderes sem alvo, e a entrada das unidades |

A entrada junta o que a carta faz (`ARRIVALS`, um desenho por efeito) com o que ela é (`THEMES`: aço, flechas, trovão, fogo, sagrado, morte, osso, sangue, veneno, teia, arcano, fera, rocha). De 8 de mana para cima o salão escurece, o chão cede e a carta tem um sinal só dela (`SIGN_OF`). Os ferimentos, os números e as mortes esperam a magia chegar.

Efeito novo de unidade precisa de um desenho em `ARRIVALS`; magia nova, de uma linha nas tabelas; unidade nova de 8 ou mais, de um sinal. `tests/magic.test.mjs` cobra os três.

No campo das cartas (`?engine=0`) as magias e as entradas são as mesmas, mas o herói não cai.

## Cosméticos no campo

- **Skin:** é a figura.
- **Moldura:** é o ornamento da base.
- **Tabuleiro:** é a metade do salão de quem o usa: piso, pintura, cor das chamas, o que se mexe no chão (e, no do rival, na parede), objetos 3D nas beiradas e o que flutua no ar. As fileiras, os anéis e o metal de cada lado são iguais em todos, porque dizem o estado da partida.

## Qualidade

A qualidade vem do aparelho e dos quadros que ele faz de verdade. Duas janelas seguidas de 1,5 s abaixo de 30 quadros por segundo, ou com mais de 12 ms de trabalho por quadro, descem um nível. Doze segundos bons sobem de volta. Se cair duas vezes para o mesmo nível, fica nele.

| | Alta | Média | Baixa |
|---|---|---|---|
| Pontos desenhados por ponto da tela | 2 | os do aparelho, até 2 | os do aparelho, até 1,5 |
| Sombra projetada de cada figura | sim | sim | só a mancha sob a base |
| Tochas que iluminam | 4 | 4 | 2 |
| Camadas de névoa | 3 | 1 | nenhuma |
| Partículas no ar | todas | metade | nenhuma |
| Chão e parede vivos dos tabuleiros, pontos por unidade | 30 | 24 | 20, pintados uma vez e parados |
| Parada | respira, 30 quadros por segundo | respira, 30 quadros por segundo | só os heróis respiram, menos fundo, a 12 quadros por segundo |
| Chamadas de desenho, campo cheio | 72 | 70 | 38 |
| Triângulos, campo cheio | 186 mil | 186 mil | 100 mil |

## Prova do ciclo de vida

```
npm run studio && node scripts/perf/lifecycle.mjs desktop
node scripts/perf/lifecycle.mjs phone
```

O script abre a cena num navegador escondido e confere, um por um: as 28 unidades sob o mouse ou o dedo, a descrição inteira na tela, escolher e mirar, as três qualidades, o movimento reduzido, a página fora de vista, o contexto perdido que volta, abrir e fechar seis vezes sem sobrar contexto, ouvinte, nó ou memória, e o contexto perdido de vez, quando o campo das cartas tem de reaparecer. Sai com erro se algum falhar.

## Prova da partida

```
npm run build && node scripts/perf/match.mjs desktop
node scripts/perf/match.mjs phone
```

O script joga uma partida de verdade na build normal, com o mouse ou o dedo sobre o salão: escolher, desistir, clicar três vezes e atacar uma vez só, magia com alvo e cancelada, herói atacado, um desafio, o tutorial, a vez da IA, a engine perdida no meio da partida e a volta por `?engine=0`. Confere também que há um só contexto WebGL, que nada do Pixi foi baixado e que nenhuma animação infinita da página roda no campo. As partidas on-line não são cobertas: não há servidor ali.

## Fotos

As da formação e da respiração, antes e depois, estão em `docs/arte/baseline/campo-natural/fase-1/`. As outras estão em `docs/arte/baseline/engine/`. Todas usam o cenário `?perf`: 28 unidades, os dois heróis, skins e molduras lendárias. A qualidade é a máxima e o instante é sempre o mesmo.

- `antes-*`: o jogo no commit `7c84d60a`, parado, no golpe e no recorte de uma carta em 1×.
- `engine-*`: a cena de prova: parada (`repouso`), com todos os estados (`estados`), mirando um ataque (`mira`), no mesmo recorte (`carta`) e, no computador, os nove tabuleiros (`tabuleiros`).
- `comparacao-*`: as duas lado a lado.
- `partida-*`: a partida de verdade com a engine, com uma unidade escolhida e no meio de um ataque.
- `acoes-*`: quadros em sequência de um ataque, um tiro, uma magia em área e o golpe final na cena de prova, com o tempo de cada um. Filmadas à parte: o comando abaixo não as refaz.

Para refazer, dentro de `frontend`:

```
npm run build  && node scripts/arte/shoot.mjs antes
npm run studio && node scripts/arte/shoot.mjs engine
node scripts/arte/shoot.mjs compare
```

`--dist=<pasta>` fotografa um build guardado e `--out=<pasta>` salva em outro lugar. Nada abre no navegador de quem roda.

## Números da fase 0

Medidos em 28/12/2026, no notebook com GTX 1050 e tela de 75 Hz. Os outros programas usavam de 7% a 25% do processador antes de cada rodada. Cada medida foi feita duas vezes, com o jogo de hoje e a engine alternados. "p95" é o tempo em que 95% dos quadros ficaram prontos.

| | Hoje, 1366×768 | Engine, 1366×768 | Hoje, 390×844 | Engine, 390×844 |
|---|---|---|---|---|
| Parado, quadros por segundo | 75 e 74,2 | 75 e 75 | 74,3 e 74,7 | 75 e 75 |
| Parado, p95 | 13,5 ms | 13,7 ms | 13,5 ms | 13,7 ms |
| Câmera seguindo o mouse | não existe | 75 e 75 | não existe | não se aplica |
| No ataque, quadros por segundo | 58,9 e 58,1 | ainda não ataca | 56,3 e 59,9 | ainda não ataca |
| No ataque, p95 | 26,8 ms | – | 40 ms | – |
| No ataque, pior quadro | 387 ms | – | 307 e 227 ms | – |
| Chamadas de desenho | 103, só nos hologramas | 71, o campo inteiro | 99, só nos hologramas | 71, o campo inteiro |
| Triângulos | 81 a 83 mil | 186 mil | 77 mil | 186 mil |
| Contextos WebGL | 2 | 1 | 2 | 1 |
| Custo de um quadro, mediana e p95 | não medido | 6,2 a 6,6 ms e 8,9 ms | não medido | 4,1 a 5,5 ms e 13,5 ms |

- **Pacote:** a partida de hoje baixa 814 kB de JavaScript e 56 kB de CSS (gzip). A engine acrescenta 17 kB.
- **Impacto dos golpes hoje:** atraso mediano de 13 a 17 ms no computador (pior, 62 ms) e de 10 a 12 ms no celular (pior, 182 ms). É a referência para a fase 2.

Como ler:

- Parados, os dois batem no limite da tela. Esses números não provam que a engine é mais rápida, só que ela não é mais lenta. O que vai decidir é o ataque, na fase 2.
- Em repouso a engine desenha 30 vezes por segundo de propósito. Os 75 são da página inteira.
- A página da prova tem três contextos, porque o campo de hoje continua montado por trás. A engine usa um.
- O celular é emulado na mesma placa de vídeo. Não é um aparelho de verdade.

Para repetir, dentro de `frontend`: `node scripts/perf/measure.mjs desktop` mede o jogo e `ENGINE=1 node scripts/perf/measure.mjs desktop` mede a prova. Troque `desktop` por `phone` para o celular.

**Ligar e desligar a engine.** Em oito trocas seguidas com o campo de hoje, geometrias, texturas, contextos e ouvintes voltaram sempre ao mesmo valor. Criada e descartada 24 vezes, a memória parou de crescer em 16 MB. Com o contexto WebGL tirado e devolvido, o campo voltou inteiro.

## Números da fase 1

Contados em 28/12/2026 na cena de prova, com o campo cheio e tudo o que a fase acrescentou (estados, mira, tabuleiros, partículas do ar):

- **Desenho:** 72 chamadas e 186 mil triângulos em repouso (eram 71 e 186 mil na fase 0). Mirando, com imunes, escudos e gelo em cena, 75 chamadas.
- **Contextos WebGL:** um, o da engine.
- **Pacote:** 22 kB (gzip) da engine, mais o componente que a põe na página. O jogo e o portal continuam sem baixar nada disso.
- **Vazamento:** em seis vezes abrindo e fechando, contextos, ouvintes e nós ficaram iguais; a memória cresceu 0,09 MB por vez no computador e 0,13 MB no celular.
- **Quadros por segundo, parada:** 75 e 74,8 no computador, 75 e 75 no celular emulado, com p95 de 13,6 ms. No mesmo dia, o jogo de hoje fez 74,7 e 71,3 no computador e 71,8 e 72,3 no celular, com p95 de 13,5 a 13,8 ms. Os outros programas usavam de 12% a 23% do processador; duas rodadas com a máquina ocupada foram jogadas fora.
- **Custo de um quadro (mediana e p95):** 3,8 a 4,9 ms e 5,3 a 6,6 ms no computador; 4 a 4,3 ms e 13 a 13,7 ms no celular.
- **O golpe de hoje, para comparar com a fase 2:** 51,1 e 48 quadros por segundo no computador (p95 de 40 e 53 ms) e 52,5 e 50,7 no celular (p95 de 40 e 53 ms).

## Números da fase 2

Medidos em 28/12/2026, com os mesmos seis golpes em cada rodada. "Antes" é o jogo no commit `7c84d60a`; "agora" é o jogo com esta fase, ainda no campo das cartas. Os outros programas usavam de 15% a 23% do processador antes de cada rodada; uma rodada com a máquina ocupada foi jogada fora. No computador foram duas rodadas de cada, no celular emulado uma.

| No ataque | Antes | Agora, nas cartas | Engine |
|---|---|---|---|
| Computador, quadros por segundo | 53,6 e 54,2 | 52,6 e 53,9 | 72,6 e 72,8 |
| Computador, p95 | 39,8 e 39,9 ms | 40,2 e 40 ms | 13,7 e 13,7 ms |
| Computador, pior quadro | 427 e 400 ms | 413 e 413 ms | 40 e 40 ms |
| Celular emulado, quadros por segundo | 54,9 | 54,3 | 72,6 |
| Celular emulado, p95 | 40,1 ms | 40 ms | 13,7 ms |
| Celular emulado, pior quadro | 200 ms | 454 ms | 53 ms |

- **Parado:** 72 a 74 quadros por segundo antes, 71 a 74 agora, 75 com a engine; p95 de 13,5 a 13,7 ms em todos.
- **Custo de um quadro da engine (mediana e p95):** 3,9 a 4,2 ms e 6,3 a 7,1 ms no computador; 5,9 e 10,1 ms no celular.
- **Desenho:** 67 chamadas e 166 mil triângulos ao fim dos golpes. O jogo de hoje faz 92 chamadas só nos hologramas.
- **Atraso do impacto (mediana e pior):** 11 a 14 ms e 62 a 238 ms antes, 13 a 15 ms e 151 a 446 ms agora, 11 ms e 227 a 299 ms com a engine, no computador. O pior caso varia muito de uma rodada para outra nos três.
- **Pacote:** a partida baixa 818 kB de JavaScript (gzip), 4 kB a mais que antes, pela divisão entre receitas e quem as desenha. A engine tem 46 kB e só o estúdio a baixa.
- A engine foi medida com o campo de hoje montado por baixo, escondido, fazendo as jogadas. O custo dele está nesses números e sai na fase 3.
- O estúdio medido é anterior a uma última correção de uma linha em `present.js`, que não mexe no desenho.

## Números da fase 3

Medidos em 28/12/2026 na partida de verdade (`?perf` e `?perf&engine`), com a mesma build e os dois campos alternados, duas rodadas de cada. Os outros programas usavam de 5% a 19% do processador antes de cada rodada.

| | Cartas, 1366×768 | Engine, 1366×768 | Cartas, 390×844 | Engine, 390×844 |
|---|---|---|---|---|
| Parado, quadros por segundo | 74,5 e 74,3 | 75 e 75 | 75 e 75 | 75 e 75 |
| No ataque, quadros por segundo | 52,8 e 53,1 | 73,8 e 74,2 | 61,6 e 60,6 | 74,2 e 74 |
| No ataque, p95 | 40 e 27,1 ms | 13,7 e 13,6 ms | 26,7 e 39,7 ms | 13,7 e 13,7 ms |
| No ataque, pior quadro | 614 e 440 ms | 147 e 107 ms | 187 e 227 ms | 107 e 120 ms |
| Maior travada ao montar o campo | 1658 e 2388 ms | 107 e 110 ms | 605 e 1273 ms | 113 e 108 ms |
| Pior quadro ao jogar uma unidade | 120 e 133 ms | 427 e 440 ms | 107 e 93 ms | 93 e 80 ms |
| Contextos WebGL | 2 | 1 | 2 | 1 |
| Chamadas de desenho ao fim dos golpes | 92, só nos hologramas | 64, o campo inteiro | 92, só nos hologramas | 64, o campo inteiro |
| JavaScript da partida (gzip) | 824 kB | 812 kB | 824 kB | 812 kB |

- O jogo do commit `7c84d60a`, medido no mesmo dia, fez 60,7 e 54,2 quadros por segundo no ataque no computador e 48,8 no celular emulado (uma rodada).
- São seis golpes por rodada nos dois campos, mas os alvos não são todos os mesmos: a vida tirada foi 15 nas cartas e 21 na engine.
- **Montagem:** os shaders compilam à parte, antes do primeiro quadro. Sem isso a página travava 2,3 s.
- **Pixi:** com a engine ligada, a partida não abre o canvas dele. Se a engine cai, ele abre e as cartas seguem com os seus efeitos.
- **Pendente:** no computador, jogar uma unidade da mão ainda custa um quadro longo, que variou de 186 a 440 ms de uma rodada para outra. O tempo é da placa de vídeo, não do código da página. Desenhar os efeitos uma vez antes não resolveu.
- Depois da medição entrou só uma correção em `index.js`, que não muda o desenho: a unidade jogada enquanto outra terminava de morrer derrubava a engine.

## Números da fase 4

Medidos em 28/12/2026 na partida de verdade: o jogo do commit `7c84d60a` (antes de tudo) contra o jogo desta fase, alternados, duas rodadas de cada. Os outros programas usavam de 14% a 27% do processador antes de cada rodada e nenhuma foi descartada.

| | Antes, 1366×768 | Agora, 1366×768 | Antes, 390×844 | Agora, 390×844 |
|---|---|---|---|---|
| Parado, quadros por segundo | 73,8 e 74 | 75 e 75 | 73,2 e 73,5 | 75 e 75 |
| No ataque, quadros por segundo | 53,6 e 52,7 | 73,9 e 73,9 | 56,9 e 55 | 74 e 74,1 |
| No ataque, p95 | 40 e 40 ms | 13,6 e 13,6 ms | 40,1 e 40 ms | 13,6 e 13,6 ms |
| No ataque, pior quadro | 440 e 453 ms | 147 e 147 ms | 227 e 440 ms | 120 e 120 ms |
| Atraso do impacto, mediana | 14 e 12 ms | 7 e 8 ms | 12 e 15 ms | 8 e 7 ms |
| Contextos WebGL | 2 | 1 | 2 | 1 |
| Chamadas de desenho ao fim dos golpes | 92, só nos hologramas | 64, o campo inteiro | 92, só nos hologramas | 64, o campo inteiro |
| Pior quadro ao jogar uma unidade | 133 e 146 ms | **467 e 214 ms** | 120 e 120 ms | **493 e 467 ms** |
| JavaScript da partida (gzip) | 814 kB | 713 kB | 814 kB | 713 kB |

- São seis golpes por rodada nos dois, com alvos que não são todos os mesmos: a vida tirada foi 15 antes e 21 agora.
- O celular é emulado na mesma placa de vídeo. Não é um aparelho de verdade.
- **Pendente:** jogar uma unidade da mão ainda custa um quadro longo, pior do que nas cartas. O resto da entrada é liso (p95 de 13,5 a 13,7 ms, contra 40 a 54 antes).

## Ajustes depois da fase 4

- **Abertura:** a engine é feita na tela dos dados e o tabuleiro já a recebe pronta. Do tabuleiro aparecer ao campo pronto: de 6,8 e 6,5 s para 1,6 e 1,7 s (1366×768, duas rodadas de cada). O processador estava entre 98% e 100%, ocupado por outros programas: vale a comparação, não o número sozinho.
- **Quadro longo ao jogar uma unidade:** vinha de duas coisas. Quando a mão esvaziava, a faixa dela encolhia e o campo inteiro era refeito; e o salão antigo soltava os programas de vídeo antes de o novo usá-los, então todos eram compilados de novo. A mão vazia agora ocupa o mesmo espaço, e o salão antigo só sai depois do primeiro desenho do novo. Pior quadro ao jogar unidades caras: de 203 a 609 ms antes (quatro jogadas), no máximo 76 ms depois (três jogadas).

## Fases

| Fase | O que entrega | Situação |
|---|---|---|
| 0 | "antes" guardado, flag e cena de prova | aprovada pelo dono em 28/12/2026 |
| 1 | núcleo: ciclo de vida completo, qualidade automática, todos os estados, texto no campo | na master (`e8cb6d26`) |
| 2 | golpes, flechas, curas, magias, mortes e entradas pela partitura que já existe | na master (`1ab6468d`) |
| 3 | no tabuleiro, em todos os modos, atrás da flag | aprovada pelo dono em 28/12/2026 (`62206011`) |
| 4 | retirada do que foi substituído e prova em produção | é o padrão; números abaixo da fase 3 |

## Medições da formação e da respiração

Medidos em 29/12/2026 na partida de verdade (`FIELD=1`), a 1366×768: o jogo do commit `52e7f7ae` contra o jogo com a formação e a respiração, alternados, duas rodadas de cada. Os outros programas usavam de 1% a 7% do processador antes de cada rodada. A tela é de 75 Hz: nenhuma medida passa disso, e por isso elas dizem que nada piorou, não quanto sobra.

| | Antes | Agora |
|---|---|---|
| Parado, quadros por segundo | 75 e 75 | 75 e 75 |
| Parado, p95 | 13,8 e 13,8 ms | 13,7 e 13,8 ms |
| No ataque, quadros por segundo | 74,2 e 74,2 | 74,2 e 74,2 |
| No ataque, p95 | 13,7 e 13,7 ms | 13,8 e 13,8 ms |
| No ataque, pior quadro | 106,6 e 106,6 ms | 106,6 e 106,7 ms |
| Chamadas de desenho, parado | 73 | 73 |
| JavaScript da partida (gzip) | 755,7 KB | 759,7 KB |

Na qualidade baixa há um custo novo: parado, o campo antes não desenhava nada; agora desenha cerca de 11 quadros por segundo, só para os heróis respirarem. Com movimento reduzido continua sem desenhar. O gasto de bateria disso num celular de verdade não foi medido.

## Vento, tecido e respiração das unidades

- **Um vento só** (`engine/wind.js`): sopra sempre para a direita e um pouco para o jogador, com rajadas que atravessam o campo. Sai da hora e do lugar, sem sorteio, e a mesma conta existe em JavaScript e no shader (um teste compara as duas).
- **Tecido** (`blown`, em `holograms/model/material.js`): capa presa no ombro, manto e saia presos na cintura, soltos na ponta. A capa nunca é empurrada para dentro do corpo; de joelhos, o pano mexe menos. As figuras esculpidas não têm pano de bandeira desenhado, então não há estandarte para mover.
- **Unidades** (`unitBreath`, em `engine/breath.js`): peito, ombros, cabeça e braços, um depois do outro, com menos amplitude que qualquer herói, ritmo pela voz da carta e fase própria. Pedra e ferro quase não se mexem.
- **Parado** (movimento reduzido, qualidade baixa, unidade congelada): o pano fica caído, sem se mexer.

Medição de 29/12/2026 (1366×768, fase 1 contra fase 2, duas rodadas alternadas): **inválida**, porque outros programas usavam de 11% a 45% do processador. Sem valor de prova, os números foram 75 quadros por segundo parado nos dois e, no ataque, 71,4 e 74,1 antes contra 68,4 e 73,9 depois. O que não depende da máquina: 73 chamadas de desenho nos dois e 1 KB a mais de JavaScript (776,9 para 777,9 KB, gzip, na build de teste).

## Tabuleiros vivos

Desde 01/01/2027 cada tabuleiro à venda tem três camadas novas:

- **Chão e parede** (`engine/boardLife.js`): dois trechos de GLSL por tabuleiro, pintados em duas imagens pequenas a cada quadro e postos sobre a pedra, **por baixo** do metal das fileiras e dos anéis. A parede é a do tabuleiro do rival. No computador só se vê a parede até a altura 2,3: o que importa fica abaixo disso. Um nome reservado do GLSL (`long`, `half`) derruba a engine; há teste para isso.
- **Objetos** (`engine/relics.js`): um grande e um pequeno por tabuleiro, numa malha só. Ficam onde ninguém fica: um teste confere que não tocam casa, chão de herói nem ficam na frente de uma figura, em doze tamanhos de tela. Num celular em pé não cabe nenhum na tela; deitado, aparecem os das pontas.
- **Ar** (`engine/motes.js`): até quatro tipos de partícula por tabuleiro (neve, pétalas, névoas de luz, brasas).

Custo na cena de prova com os dois lados vestidos: 77 chamadas de desenho contra 76, e de 3 a 14 mil triângulos a mais sobre 201 mil. O tempo por quadro num celular de verdade não foi medido.

## Poeira, cinza, brasas e neblina

- **Tudo no mesmo vento** (`engine/wind.js`): chamas, capas, faíscas, brasas, poeira, cinza, neblina e o bafo dos heróis se inclinam para o mesmo lado e na mesma rajada. O que só flutua anda por uma distância que nunca volta atrás (`carriedAt`), então nada recua quando a rajada passa.
- **Partículas** (`engine/motes.js`): poeira perto do chão, cinza no alto e algumas brasas que escapam do fogo, tudo numa única chamada de desenho. Poeira e cinza são foscas, da cor da pedra, para não parecerem alvo, dano ou efeito de carta. Os números do campo são desenhados por cima.
- **Neblina baixa** (`engine/arena.js`): fiapos rentes ao chão, atrás das figuras. A primeira versão acinzentava o piso inteiro e foi trocada.
- **Faíscas** de fogueira continuam só nas fogueiras, e as de golpe só no impacto.
- **Qualidade e pausa**: a quantidade segue o nível (`budget.js`); no mais leve não há nenhuma. Movimento reduzido mostra a cena parada e completa. Com a aba escondida, a engine não desenha.

Medição de 29/12/2026 (1366×768, fase 2 contra fase 3, uma rodada cada): **inválida**, porque outros programas usavam de 85% a 88% do processador antes de começar. Sem valor de prova: parado, 66,2 antes e 66,4 depois; no ataque, 37,8 antes e 49,4 depois. O que não depende da máquina: 73 chamadas de desenho antes e 74 depois, com a cena parada.

No teste da partida (`scripts/perf/match.mjs`) mudaram duas esperas, não o que é exigido. A do canvas dos efeitos das cartas, depois de derrubar a engine, passou de 20 para 60 segundos: com a máquina ocupada ele demorou de 13 a 23 segundos, e uma vez mais de 60, tanto na fase 2 quanto na 3. A do tabuleiro de cartas com a engine desligada era um tempo fixo de 2,5 segundos e agora espera as 28 cartas. Com isso: 25 de 25 no computador (rodada anterior à segunda mudança) e 24 de 24 no celular.
