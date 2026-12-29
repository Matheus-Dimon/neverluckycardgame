# Desempenho das animações e dos hologramas

Medido em 2026-12-19. Todos os números abaixo saíram do script `frontend/scripts/perf/measure.mjs`. Nenhum foi estimado.

## Como medir

```
cd frontend
npx vite build
node scripts/perf/measure.mjs desktop <rótulo>    # 1366×768, dpr 1
node scripts/perf/measure.mjs phone <rótulo>      # 390×844, dpr 3, toque
PROFILE=appear,attack,summon node scripts/perf/measure.mjs desktop <rótulo>   # onde vai o tempo
```

O script faz o seguinte:
- Serve o `dist` em `localhost:4178` e abre o Edge headless com a GPU de verdade (`--use-angle=d3d11`). Todo host fora do localhost fica bloqueado.
- Abre `/?perf`, uma partida local sem login e sem servidor (`src/utils/perfScenario.js`). Nela, os dois campos ficam cheios: 7 unidades corpo a corpo e 7 à distância de cada lado, 28 hologramas. Há 3 unidades e 3 magias na mão, 10 de mana, e skins lendárias e molduras nos dois heróis.
- Com `&story=1` a `&story=10` (`/?perf&story=6`), abre a partida daquele capítulo da História, desde o sorteio de quem começa: serve para ver e ouvir cada rival sem vencer os anteriores.
- Mede quatro momentos:
  - **appear**: do campo enchendo até todas as figuras de pé.
  - **idle**: 8 s parado.
  - **attack**: 9 s de ataques, corpo a corpo e flecha.
  - **summon**: 2,5 s de uma invocação.
- Em cada momento registra fps médio, p95 do tempo de quadro, pior quadro e long tasks (tarefas de mais de 50 ms na thread principal). Registra também o diagnóstico dos hologramas (nível, motivos de cada troca, programas, draw calls, triângulos), os canvases e o número de contextos WebGL.

Máquina: notebook com 8 GB e GTX 1050 (ANGLE D3D11), Windows 10.

**Cuidados ao ler os números:**
- Cada rodada usa um perfil novo do navegador. O cache de shaders do disco começa vazio, então o resultado é o pior caso: a primeira partida de alguém num computador novo. O Chrome e o Edge guardam os shaders compilados entre visitas.
- A mesma medida varia muito entre rodadas nesta máquina. A chegada deu 17 s numa rodada e 38 s em outra, com o mesmo código. Compare ordens de grandeza, não décimos.
- O celular é emulado (tamanho, densidade e toque) na mesma GPU. Não é um celular de verdade.

## Resultados (desktop)

| | antes | fase 1 | fase 2 |
|---|---|---|---|
| Contextos WebGL | 3 | 2 | 2 |
| Canvas dos efeitos de fundo | 1185×737 WebGL | 395×246, 2D | 395×246, 2D |
| Canvas dos hologramas | 1366×768 | 1024×576 (nível 2) | 1024×576 a 1161×652 |
| idle: fps (p95) | 1,7 (972 ms) | 58,3 (27,1 ms) | 53,8 a 59,3 (27 a 33 ms) |
| idle: maior long task | 814 ms | 78 ms | 74 a 113 ms |
| attack: fps (p95) | 1,1 (2.988 ms) | 41 (67 ms) | 10,7 a 32,9 (66 a 187 ms) |
| attack: maior long task | 2.560 ms | 225 ms | 146 a 182 ms |
| summon: maior long task | 672 ms | 2.748 ms | 192 a 278 ms |
| appear: maior long task | não medido | 5.524 ms | 6.293 a 8.879 ms |
| Draw calls dos hologramas | 693 (nível 0) | 189 (nível 2) | 189 a 196 (nível 2) |
| Pacote inicial (gzip) | 741 kB | 741 kB | 263 kB |

A coluna "fase 2" junta as rodadas `fase2a`, `fase2b` e `fase2d`. Há uma faixa porque os números mudaram de uma rodada para outra.

**Celular emulado, fase 2:**
- Primeira rodada: appear 56 s, com uma tarefa de 28,6 s.
- Depois de o Pixi liberar os hologramas antes de carregar as imagens: appear 32,6 s, maior tarefa 8,1 s.
- Ficou em idle 50,6 fps (p95 39,9 ms), attack 10,4 fps, summon com maior tarefa de 256 ms.
- Não houve medida do celular antes das mudanças.

**O que sobrou:**
- No attack e no summon aparecem quadros de 2,8 a 5,9 s sem nenhuma long task. A thread principal está livre, e quem segura o quadro é o processo da GPU. No D3D11, o ANGLE monta parte dos shaders na hora do primeiro desenho de cada combinação.
- Não há como pedir isso antes pelo JavaScript. Com o cache de shaders cheio, a partir da segunda partida, isso não deve se repetir. Não foi medido com cache cheio.
- Neste notebook o watchdog leva os hologramas ao nível 2 em todas as rodadas, por "cpu 9,5 a 31,8 ms/frame". Por isso as draw calls das fases 1 e 2 são do nível 2 e não dá para compará-las com os 693 do nível 0 de antes.

## Onde o tempo ia

Perfis da thread principal (`PROFILE=`):
- **Primeiro desenho de cada figura:** compilar os shaders dos hologramas no primeiro desenho levava 6,5 s de 8 (`getProgramInfoLog`). Agora a figura só aparece depois de `compileAsync`.
- **Contexto do Pixi:** o `getContext` do contexto de teste do Pixi esperava 11,5 s na fila da GPU, atrás da compilação dos hologramas. Agora o Pixi abre primeiro e avisa (`utils/gpuTurn.js`); os hologramas esperam esse aviso, no máximo 5 s.
- **Primeiro golpe:** o shader de lote do Pixi era compilado no primeiro golpe da partida (2,9 s). Agora é compilado na chegada, com um pixel invisível. O lote vai até 4 texturas em vez de 16, então o shader fica com um quarto dos ramos.
- **Primeira flecha:** flecha, rastro e faíscas usavam shaders que nenhuma figura usa, e eram compilados na primeira flecha (1,4 s). Agora são compilados no tempo livre, assim que a primeira figura fica de pé.

## O que cada fase fez

**Fase 1:**
- **Efeitos de fundo:** brasas e poeira saíram do Pixi e foram para um canvas 2D a 1/3 da resolução, a 30 fps, com a mesma conta. As duas luzes viraram CSS. Com isso há um contexto WebGL a menos.
- **Pixi dos golpes:** resolução 1. O ticker para quando a tela fica vazia e volta quando algo é adicionado.
- **Molduras e loja:**
  - o giro do `::before` cônico (`--fx-ang`) virou um anel (`.fx-rim`) que gira por `transform`;
  - os pulsos de `box-shadow` viraram opacidade de um elemento (`.fx-glow`);
  - o `will-change` deixou de ser permanente.
- **react-spring removido:** não era usado.
- **Hologramas:** cache dos retângulos (uma leitura por quadro, renovada a cada 100 ms) e teste de "coberto" uma vez por segundo. O `compileAsync` entrou junto, porque a medida da fase 1 foi feita com ele.

**Fase 2:**
- **Enfeites das figuras:** viraram uma geometria só por tipo (`mergeGeometries`). Estilhaços e fios usam `InstancedMesh`.
- **Partículas:** só a parte desenhada vai para a GPU (`addUpdateRange`).
- **Relevos:** preparados no tempo livre para as cartas da mão (`holograms.prefetch`).
- **Pacote dividido:** Board, Loja, História, TurnResult e CombatFX são carregados quando chegam à tela. O canvas dos golpes só existe no tabuleiro, na escolha e no resultado do turno e na loja.
- **PNGs como arquivos:** as artes saíram do pacote em base64 e viraram arquivos (eram 428 kB). Pacote inicial: de 1.636 kB / 741 kB gzip para 777 kB / 263 kB gzip.
- **WebP sem perda (2026-12-22):** as 338 artes de `public/holo` e `src/images` passaram de PNG para WebP sem perda, com os pixels escondidos guardados também (`exact`). Foram de 7.492.969 para 4.744.952 bytes (36,7% menos). Todos os pixels foram comparados com os do PNG, e nenhum mudou. Ícones, favicon e Android continuam em PNG, incluindo a folha `icones.png`. Os scripts escrevem WebP por `scripts/pixel-art/webp.mjs`, usando o libwebp do `@jsquash/webp`, em todos os núcleos. O `npm run pixel-art` leva uns 3,5 minutos.
- **Ordem dos contextos e pré-compilação:** conforme "Onde o tempo ia".

**Fase 3:** não foi feita. As travadas que sobram são do processo da GPU com o cache frio, e só uma medição com cache cheio ou num aparelho de verdade diria se vale mexer no shader dos hologramas.

## Depois, em 2026-12-22

- **Brilho da borda do retrato do herói:**
  - **O que mudou:**
    - Antes, o `fx-rim-glow` animava o `box-shadow` do retrato, e o navegador pintava de novo, a cada quadro e nos dois heróis, uma sombra com até 22 px de desfoque.
    - Agora o desenho fica pronto em três camadas atrás do retrato: `.portrait-rim` e os seus `::before` e `::after`. Só a opacidade de duas delas muda, e isso é feito pela GPU.
    - A paleta das skins saiu do retrato e foi para a caixa que guarda o retrato e a luz juntos (`.portrait-lit`). Assim ela continua pintando a luz também.
    - O teste `tests/animations.test.mjs` falha se uma animação voltar a mexer num `box-shadow`.
  - **Comparação dos pixels:** no Edge sem janela, antes e depois, congelando a animação em sete momentos, com densidade 1 e 2.
    - Com movimento reduzido, nada mudou.
    - Na prévia da loja, nada mudou no começo nem no meio do compasso.
    - Nos heróis do tabuleiro sobra uma costura de antialiasing nas bordas dos anéis, de até 35 de 255.
    - Com a GPU, alguns pixels da arte do retrato trocam com o pixel vizinho, porque o retrato passou a ser desenhado numa camada própria. Sem a GPU, essa diferença some.
    - Entre o começo e o meio do compasso, o brilho pequeno some enquanto o grande aparece, em vez de uma sombra que cresce. A diferença fica em até 11 de 255.
  - **Ganho:** não foi medido com o `measure.mjs`.
- **SpellFX (a luz das skins nos poderes):**
  - **Nível compartilhado:** `utils/quality.js` guarda o nível dos hologramas (0, 1 ou 2), que o `stage.js` atualiza quando começa e a cada troca do watchdog. Sem hologramas, o nível fica 0.
  - **Teto por nível:** 1.100, 800 e 500 partículas vivas, nos níveis 0, 1 e 2.
    - O nível 0 continua como antes.
    - Um poder lendário inteiro, com rastro, fica abaixo de 500. O teto só corta quando muitas coisas acendem juntas, como um poder sobre um campo inteiro.
    - A quantidade de cada efeito não muda com o nível, porque o celular já começa no nível 1 dos hologramas e mudaria de visual sem estar lento.
  - **Reaproveitamento:**
    - O sprite de uma partícula que morre sai do canvas e espera em `free` pela próxima.
    - Os desenhos de anéis e tingimentos fazem o mesmo em `spare`, até 16.
    - Fora do canvas, o ticker do CombatFX ainda dorme quando nada está aceso.
  - **Teste:** `tests/spellFX.test.mjs` roda o motor no Node, com o Pixi sem GPU, e falha com o código antigo.
  - **Ganho:** não foi medido. O cenário do `measure.mjs` tem ataques de unidade e uma invocação, mas nenhum poder, então o SpellFX não acende nele.
- **Pernas dos hologramas: nada a reduzir.**
  - A nota de 2026-12-19 dizia que as pernas custavam até 4 draw calls por figura. Valia naquele dia: a coxa e a bota de cada lado eram meshes à parte (`buildLegs`), e o manto era um cone.
  - Desde 2026-12-20 (`60a89991`), a figura inteira, com pernas, manto ou cauda, é uma mesh só. Quem move as pernas é o shader de vértice (na época `FIGURE_VERT`, em `stage.js`; hoje são os ossos do modelo, em `holograms/model/material.js`). As pernas não têm draw call própria.
  - Em pé, o corpo é opaco e custa 1 draw call. Na entrada e na saída ele fica translúcido, e o three.js desenha um material translúcido de dois lados em duas passadas: primeiro o verso, depois a frente. Juntar as duas mudaria o que se vê através da figura enquanto ela aparece ou some, então ficou como está.
  - **Medido** com `node scripts/perf/measure.mjs desktop item25`, numa rodada só: 118 draw calls para 30 figuras no nível 0, parado e no ataque. Dá cerca de 3,9 por figura, dentro da meta de no máximo 6. Não dá para comparar com os 189 de 2026-12-19, que eram de 28 figuras no nível 2.

## Itens do pedido que não foram feitos

- **Partículas:** a conta continua na CPU. Só o envio foi reduzido.

## Correções A a E (bugs)

**A. Hologramas que se desligavam sozinhos.**
- O que mudou:
  - O watchdog (`holograms/watchdog.js`) desce no máximo até o nível 2, e as figuras continuam visíveis.
  - Ele volta a subir depois de quadros bons seguidos e a cada partida nova.
  - Cada troca é anotada com o motivo.
  - Perder o contexto WebGL reconstrói tudo. Só três perdas em 120 s desligam os hologramas, e isso aparece como aviso na tela.
  - Arte que falha é tentada de novo e depois troca por uma figura reserva.
- **Roteiro manual:**
  1. Entrar numa partida e encher o campo.
  2. Deixar parado alguns minutos.
  3. No console, rodar `nlHolograms()`.
  4. Conferir que `off` é `false` e que `changes` traz o motivo de cada troca de nível.

**B. Hologramas em todos os modos.** Solo, amigos, ranqueada, História, Desafio, Calabouço e tutorial: todos desenham o campo por Board → BattlefieldLane → Card (`isField`), e é ali que o holograma é pedido. Faltava em cartas sem arte conhecida, que agora usam a figura reserva do lado. Os hologramas só ficam desligados pela chave do jogador ou quando não há WebGL.

**C. Magia lançada de novo sem efeito.**
- Jogar a carta limpa a mira.
- `AIM_SPELL` exige que a magia esteja na mão, mana suficiente e nenhuma animação em curso.
- O tabuleiro ignora cliques durante a animação.
- No online, a trava é por carta em voo.

**D. Tooltip.**
- Mostra o nome, o custo, o tipo de alvo e o texto inteiro, em PT e EN.
- Mostra a linha do bônus de poder de magia.
- Para unidades com "ao morrer", mostra quem seria atingido agora e destaca essa unidade.
- O clique do mouse não fecha mais o tooltip; o toque continua fechando.

**E. "Ao morrer, causa X de dano ao inimigo com menos vida".**
- Mesma escolha no front e no back:
  1. menor defesa atual;
  2. no empate, corpo a corpo antes de à distância;
  3. depois, a ordem no campo;
  4. sem unidades, o herói.
- Mortes em cadeia recalculam o alvo. Os testes de paridade estão em `DeathrattleParityTest.java` e em `frontend/tests/rules.test.mjs`.
- Decisões tomadas, iguais nos dois lados:
  - dano em área não dispara "ao morrer";
  - imunidade não impede o "ao morrer";
  - no online, as animações continuam tocando antes da resposta do servidor.

## Combate cinematográfico (branch feat/combate-cinematico, 2026-12-27)

**Base válida.** O `measure.mjs` da fase 0 errava os ataques: todos eram recusados pela regra de corpo a corpo, então os números de ataque da fase 0 não mediam nada. A base certa é o código antigo (d6210843) medido com o medidor consertado, com a máquina livre:

| Perfil | Parado | Ataque (fps / p95 / pior) | Invocação (fps / p95) | Holograma | Heap em 50 jogadas |
| --- | --- | --- | --- | --- | --- |
| desktop | 73 | 60,5 / 26,6 / 600 | 62,5 / 13,5 | 0 | — |
| phone | 74,9 | 53,5 / 40 / 708 | 57,3 / 26,7 | 1 | — |
| nível baixo (Q=2, STRESS) | 74,2 | 45,9 / 40,2 / 640 | 2,6 / 388 | 2 | 15,6 → 18,9 MB |
| phone no nível baixo | 73 | 46,6 / 40 / 894 | 30,6 / 213 | 2 | — |

A fase 1, com a máquina livre, mediu no desktop: parado 74,2 fps e ataque 59,7 fps. O impacto chegou com atraso mediano de −4 ms e pior de +17 ms (cerca de 1 quadro).

**Fases 2 a 4: medição inválida.** Nas fases 2 a 4, o navegador do dono ficou entre 85% e 100% da CPU durante horas. Medido nessa mesma carga, o código antigo também caiu para 37–41 fps parado e 1–14 fps em ataque.

Por isso o código antigo e o novo foram medidos em pares, um logo depois do outro. Nessa carga:

- os dois ficaram na mesma faixa: parado 33–41 fps, ataque 1–15 fps;
- os 50 movimentos seguidos fizeram o heap crescer igual nos dois: antigo 16 → 17,4 MB, novo 16,1 → 17,8 MB;
- as seis telas do estúdio (360×640, 390×844, 844×390, 768×1024, 1366×768, 1920×1080) rodaram sem erro, e os ataques acertaram em todas.

O critério "nível baixo até 10% pior que a base" **não pôde ser conferido**. Para refazer a medição com a máquina livre, dentro de `frontend`:

```
npm run build
node scripts/perf/measure.mjs desktop
Q=2 STRESS=1 node scripts/perf/measure.mjs desktop
```

**KTX2, avaliado e não adotado.**

- A arte das cartas são 136 imagens pixel art de 128×180 em `<img>`, que o KTX2 não atende.
- O que vai para a GPU é gerado em código: o atlas de partículas (1024×512, 2 MB) e as texturas pequenas dos hologramas.
- O KTX2 economizaria no máximo cerca de 1,5 MB de memória de vídeo e nada de download.
- Em troca, exigiria um transcodificador de cerca de 500 KB e borraria as bordas do pixel art.

## O medidor passou a conferir os cosméticos (2026-12-28)

**O defeito.** O `measure.mjs` enchia o campo antes de o tabuleiro terminar de carregar. Quando o tabuleiro chegava depois, ele apagava as skins e as molduras do cenário. O mesmo build deu 31 chamadas de desenho numa rodada sem cosméticos e 103 com eles. Não dá para saber quais das medidas acima saíram sem.

**Agora:**

- O medidor espera o tabuleiro e a vez do jogador, enche o campo e para com erro se a moldura do cenário não estiver lá (`fillBoard`, em `scripts/perf/browser.mjs`).
- O resultado traz `machine.busyBefore`: quanto os outros programas usavam do processador antes da rodada.
- `DIST=<pasta>` mede um build guardado. `ENGINE=1` mede a cena de prova da engine do campo e `FIELD=1`, a partida jogada nela.

Os números do jogo no commit `7c84d60a`, medidos assim, estão em `docs/arte/engine-do-campo.md`, ao lado dos da engine.
