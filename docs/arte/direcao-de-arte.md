# Direção de arte e plano técnico: gráficos

Só gráficos (o som vem depois). Linha de base: commit 34ff5816. Cada etapa da seção 5 compila e
fica publicável sozinha.

## 0. O que está errado hoje (capturas em `arte/baseline/`, na pasta temporária da sessão)

- O holograma é o relevo do desenho da carta: de lado vira uma lâmina, de costas mostra a frente
  espelhada (rosto na nuca), em 3/4 as bordas viram listras. É o "3D achatado" rejeitado.
- Mago, Fortuna e necromante são o mesmo manto roxo: não há silhueta própria.
- No celular, a base neon do holograma cobre os números de ataque e vida.
- Os 45 poderes usam só 31 traços de linha, repetidos.
- As magias são quase sempre um objeto solto num degradê.

## 1. Direção: "miniaturas pintadas de masmorra"

1. **Sólido e pintado.** Miniatura pintada sobre pedestal de pedra, não holograma. Uma tocha no alto
   à esquerda (como nas cartas), sombra fria e nunca preto puro, contorno fino de tinta, rampas de
   cor com pontilhado Bayer (a mesma linguagem do pixel art).
2. **Sombrio.** Base dessaturada, escuros fundos, bordas duras; acentos só em ouro, brasa e sangue.
   Sem ciano/rosa neon: jogador `--gold-light` #e0c078, inimigo `--blood-light` #c4483a. Cosméticos
   pagos mantêm as cores e efeitos deles.
3. **Comédia leve.** Uma piada por personagem, em adereço ou pose, nunca em deformação de desenho
   animado. Sobrancelha pesada, cara fechada; a graça está no detalhe.
   - Godofredo: o elmo é uma **panela amassada** com o cabo para o lado (está na história dele).
   - Zebedelfo: a ponta da barba ainda solta brasa; fuligem no nariz.
   - Robinaldo: a própria flecha atravessada no capuz; um olho apertado.
   - Unidades: esqueleto segurando o queixo, recruta com elmo grande demais, e assim por diante.
4. **Silhueta primeiro.** Identidade = chapéu + arma + porte, legível em preto chapado a 75 px.
   Dois heróis nunca têm a mesma silhueta.
5. **Valor.** Mais escuro nos pés, mais claro no peito e no rosto; um único acento vivo por figura;
   alternar áreas cheias de detalhe com áreas de descanso.

## 2. Corpos 3D (prioridade máxima)

### 2.1 Método: loft procedural em código

Não há ferramenta de modelagem: as malhas saem de JS, de seções transversais.
Pasta nova `frontend/src/holograms/model/`:

| arquivo | conteúdo |
|---|---|
| `loft.js` | anéis superelípticos → geometria indexada; aresta dura = anel duplicado; tampas |
| `parts.js` | tronco, quadril, perna, bota, braço, mão, cabeça, cabelo, barba, chapéus, capa, armas, objetos |
| `bodies.js` | montadores por arquétipo |
| `roster.js` | 1 linha por carta/herói: arquétipo, porte, rampas, cabeça, tronco, arma, mão esquerda, piada |
| `palette.js` | rampas do `card-kit` num módulo puro (navegador e Node) |
| `material.js`, `face.js` | shader único; atlas de rostos |

- **Simetria por construção:** montar um lado e espelhar em X (invertendo a ordem dos triângulos).
  Assimetria só em adereços (arma, livro, panela).
- **Corpo inteiro**, das botas (y = 0) à cabeça, com joelho, cotovelo, pescoço e mãos.
- **Proporção:** unidades com 4 cabeças (goblin/criança 3, orc/troll 4,5), heróis com 5. Mãos,
  botas e armas 1,2× maiores, para ler pequeno.
- **Medidas atuais mantidas** (o palco posiciona por elas): carta ≈ 1,29 de altura, herói ≈ 1,30
  depois da escala, quadril ≈ 0,40 da altura, largura ≤ 0,8.
- **Descartado:** SDF + marching cubes (pesado em execução, arredonda a armadura), voxelizar o
  desenho (continua chapado), modelos externos (não há como fazer).

Arquétipos (as 97 cartas de unidade de `lower.mjs`, com os 2 recrutas, e os 29 heróis):

| arquétipo | em `lower.mjs` | cartas | heróis |
|---|---|---|---|
| biped (couro, placa) | leather, plate | 41 | guerreiros, arqueiros, orc, gente da história |
| robed (manto, faixas) | robe, wraps | 29 | magos, fortuna, necromante, vampiro, lich |
| ghost (sem pernas, ponta rasgada) | ghost | 6 | |
| skeleton | bone | 2 | esqueleto, zumbis |
| quadruped / cavaleiro | beast, horse | 6 | |
| winged | dragon, bird | 5 | dragão |
| serpent / tentáculo / raízes | serpent, tentacles, roots | 3 | hidra |
| golem (blocos, fendas acesas) | stone | 1 | golem |
| engine (máquina de cerco) | engine | 1 | |
| whole (aranha, cogumelo, mariposa) | whole | 3 | aranha |

`biped` + `robed` cobrem 70 das 97 cartas e quase todos os heróis: comece por eles. A figura 3D tem
de ser reconhecida como a mesma pessoa da carta (ler os adereços em `cards-light/dark.mjs`).

### 2.2 Ossos: reaproveitar o contrato de animação

- Um osso por vértice (atributo), sem pesos: tronco, cabeça, braços e antebraços, coxas e canelas,
  capa/barra, cauda, asas, base fixa. Pontas arredondadas sobrepostas, ombreiras e joelheiras
  escondem as juntas (acabam o `vCut` e a pele esticada).
- O vertex shader usa **os mesmos uniforms e fórmulas de hoje**: `uArmL/R` (frente, fora,
  cotovelo), `uLegs` e `uWalk` (ângulos de coxa e joelho de `BODY_GLSL`), `uPose` (shift, dip, tilt,
  nod), `uBend/uTwist/uSway/uBreath`, `uDrift/uLimp/uWag` (peso só em pano e cauda). No `dip` os
  joelhos dobram para os pés ficarem no chão.
- `body.js`, `dances.js` e `GAITS` continuam; só `jointsOf` é trocado pelas juntas do montador.
- O montador devolve o formato de `relief()`: `{ geometry, joints, height, hip, shatter }`. A troca
  fica em `dress()` e `prefetch()` de `stage.js`, sem `loadArt`.

### 2.3 Material (um só `ShaderMaterial`, um programa)

- Atributos: `position`, `normal`, `aHull` (normal suavizada, para o contorno) e `aData` = (osso,
  rampa, material, sombra assada: axilas, sob o capuz, degradê pés → cabeça).
- Cor: `DataTexture` (tons × rampas), `NearestFilter`, `texelFetch`. Sombras puxam para azul/violeta,
  saturação máxima no meio, nada de rampa reta.
- Luz: `L = normalize(-0.5, 0.6, 0.62)` no espaço da câmera;
  `faixa = (N·L*0.5+0.5)*sombra + (bayer - 0.5)/tons` → índice na rampa (célula de ~2 px).
- Materiais com textura procedural em coordenadas do objeto ou do loft (nenhum arquivo): pele; pano
  (dobras verticais); couro (grão, costura); metal (brilho em degrau duro, arranhão); osso (rachas);
  pedra (manchas, fendas acesas); escama; emissivo (olhos, brasa).
- Rim light estreito na cor do lado, só na borda de cima da silhueta.
- **Contorno por casco invertido** na mesma geometria (mesmo draw call): vértices duplicados,
  triângulos invertidos, empurrados por `aHull` ≈ 1,5 px de tela (uniform calculado de `H`), na cor
  mais escura da rampa; descartado enquanto a figura esmaece. `FrontSide`; capas e asas têm as duas
  faces na geometria.
- **Rostos:** a frente da cabeça tem UV num atlas único pintado por código (24×24 por rosto,
  espelhado: sobrancelha, olhos, boca, marcas). Nariz, testa, orelhas, barba e cabelo são geometria.
- Preservar `uReveal`, `uDissolve`, `uFlash`, `uCharge`, modos de skin 1–9 e o estilhaço (~400 pontos
  com a cor da rampa). A linha de varredura sai do visual padrão (fica só na moldura `scan`).

### 2.4 Pedestal (ganho grande e barato)

Trocar o ladrilho neon e os quatro feixes por um disco de pedra baixo e chanfrado (raio ≤ 0,26) com
anel de runas apagado na cor do lado; uma malha compartilhada (instanciar se for simples).
Ornamentos de moldura continuam. Pedestal e figura **nunca** cobrem ataque, vida ou custo.

### 2.5 LOD, cache e reserva

- `buildBody(spec, lod)`: lod 0 (herói, prévia ≥ 150 px) com dedos, fivelas e rebites; lod 1
  (campo) sem miudezas. Sem contar o casco: ≤ 7.000 triângulos no herói, ≤ 2.500 na carta. Nível ≥ 1
  do watchdog usa sempre lod 1.
- Cache por `id|lod` (LRU ~40); ≤ 8 ms por figura no desktop; `prefetch` em `requestIdleCallback`;
  manter `compileAsync`.
- Com o roster incompleto, carta sem spec usa o relevo atual. Completo: apagar o relevo e
  `public/holo/p*.webp` (~2,1 MB; `holo.mjs` deixa de gravá-las). Os `hero-*.webp` **ficam** (imagem de
  reserva em `HeroStage.jsx` e `SkinPeek.jsx`); `gaits.js` também.

### 2.6 Ganchos de qualidade

- O palco respeita `data-holo-yaw` (radianos) num `HoloSpot`; `diagnostics()` mantém o campo
  `reliefs` (corpos em cache).
- `frontend/scripts/holo-check.mjs` (Node; o montador não pode usar DOM): para cada entrada confere
  simetria das partes não-adereço (1e-3), pés em y = 0, altura, teto de triângulos e índices de
  osso/rampa; imprime tabela e sai com erro se falhar.

## 3. Artes de magia, poder e herói

- **3.1 Magias (40, 20 por lado):** mesmo formato (64×90 unidades, 128×180 px) e motor. Três planos:
  fundo (lugar escuro: arcos, muralha, céu), meio (o acontecimento mágico, com luz própria caindo no
  entorno), frente (silhueta escura que emoldura: velas, coluna quebrada, mão do conjurador).
  Partículas com direção e uma testemunha cômica por carta (rato de guarda-chuva sob o meteoro).
  No máximo 40% de degradê vazio; ≤ 16 KB por arquivo.
- **3.2 Poderes (45 emblemas únicos):** 32×32 unidades (64×64 px) na tira de `icons.mjs`; rampa da
  escola (`SCHOOLS`), um objeto central, uma luz, contorno; legível a 22 px. Em `constants.js`,
  adicionar `art` a cada poder (`AbilityIcon` já aceita) e trocar `<Icon name={power.icon}/>` por
  `<AbilityIcon of={power}/>` em `HeroSetup`, `HeroPowerSetup`, `PresetCard` e `TalentTree`. O
  coordenador mexe nas telas de preparação: reler antes e fazer só essa troca.
- **3.3 Retratos:** 3 classes + 3 skins lendárias iguais aos corpos novos (panela, brasa, flecha),
  com mais camadas: correias, rebites, dobras, luz de recorte. Mesmo formato 96×112 e humores.
- **3.4 Efeitos (opcional, por último):** `explosion`, `cast-luz`, `cast-trevas`, `curse`, `drain`,
  `arrow` com antecipação → impacto → fumaça, mesmas dimensões, sem filtros novos.

## 4. Critérios de aceite (o supervisor confere)

Capturas com a ferramenta do supervisor (`arte/tools/shoot.mjs`, na pasta temporária da sessão):
`build`, depois `preview <pasta> turntable units heroes`; para o jogo, `npx vite build` e `app <pasta>`.

**Imagem**
1. Turntable 0°/45°/90°/180° (guerreiro, mago, p1_010, p2_001): a 90° o tronco tem ≥ 45% da largura
   de frente; costas são costas; sem listras, lâminas, buracos ou juntas abertas, parado e atacando.
2. Folha com **todas** as cartas e heróis (frente e 3/4): pés no chão (salvo fantasmas), corpo
   simétrico, cada um reconhecível pela silhueta e parecido com a sua carta.
3. Jogo em desktop e celular: nada cobre ataque, vida ou custo; o lado se lê de imediato.
4. Folhas de arte: magias com três planos e piada; 45 emblemas distintos e legíveis a 22 px.
5. Identidade: zero emoji, paleta, sem neon nem brilho pulsante na interface comum, sem canto
   arredondado nem `backdrop-filter`. Tudo original, nada copiado de outros jogos.

**Comportamento (nada regride):** entrada, ataques (melee, bow, cast, slam), dano, morte (dissolver e
estilhaçar), sigilo, danças, partículas de skin, ornamentos de moldura, prévias da loja, movimento
reduzido, níveis do watchdog, perda de contexto WebGL.

**Números** (`node scripts/perf/measure.mjs desktop|phone <rótulo>` após o build; mediana de 3)

| medida | desktop hoje | meta | celular hoje | meta |
|---|---|---|---|---|
| parado: fps · p95 | 74,6 · 13,5 ms | ≥ 70 · ≤ 16,7 | 72,5 · 14,7 (nível 1) | ≥ 66 · ≤ 17 |
| ataque: fps · p95 | 72,1 · 13,7 | ≥ 65 · ≤ 18 | 66,7 · 14,6 | ≥ 60 · ≤ 18 |
| invocação: fps · p95 · pior | 48,1 · 26,7 · 575 | ≥ 48 · ≤ 27 · ≤ 250 | 19,3 · 120 · 614 | não piorar; alvo ≥ 30 fps |
| aparecer: maior long task · total | 2081 · 4061 ms | ≤ hoje | 2403 · 4332 ms | ≤ hoje |
| draw calls · triângulos | 118 · 206 mil | ≤ 118 (alvo 95) · ≤ 206 mil | 114 · 176 mil | ≤ 114 · ≤ 176 mil |

Também: nível 0 no desktop, ≤ 7 programas, chunk do palco ≤ 660 kB e ≤ 175 kB gzip (hoje 602,7 e
158,4), nenhum erro no console. O `appear.ms` do celular (61 s) é o tempo limite do script: comparar
só as long tasks.

## 5. Ordem e tamanho honesto (~3.500 linhas no total)

1. Núcleo (`loft`, `parts`, material, rostos, pedestal, `holo-check`), `biped`, `robed`, os três
   heróis de classe e as skins lendárias: **~1.300 linhas, o ganho mais visível.**
2. Demais arquétipos e roster completo (97 + 29); remover o relevo das cartas: ~900 linhas.
3. Magias, começando pelas 41–48 dos dois lados: ~700 linhas.
4. Emblemas dos poderes e troca dos ícones: ~500 linhas.
5. Retratos e, se sobrar, efeitos.

Se o orçamento apertar, parar no fim de uma etapa, nunca no meio.

## 6. Fontes (e o que tirar de cada uma)

- Valve, TF2: silhueta, degradê pés → peito, rim light, sombra fria. https://cdn.fastly.steamstatic.com/apps/valve/2007/NPAR07_IllustrativeRenderingInTeamFortress2_Slides.pdf
- Valve, arte de personagens do Dota 2: hierarquia de valor, descanso. https://help.steampowered.com/faqs/view/0688-7692-4D5A-1935
- Arc System Works, linha no toon shading: casco invertido e normais próprias. https://www.docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng
- Dead Cells: 3D em baixa resolução, toon, sem suavização, poses-chave. https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-
- Red Hook, Darkest Dungeon: pretos empoçados, bordas duras, um toque de fofura. https://80.lv/articles/red-hook-studios-talks-about-the-creation-of-darkest-dungeon
- Forma e leitura: formas grandes primeiro, detalhe não distorce a silhueta. https://80.lv/articles/character-design-shape-language-and-readability/
- Rampas com troca de matiz. https://www.slynyrd.com/blog/2018/1/10/pixelblog-1-color-palettes
- three.js `LoftGeometry` (vem em `examples/jsm/geometries`): referência de seções. https://threejs.org/docs/pages/LoftGeometry.html.md
- MDN, WebGL: agrupar draw calls, compilar fora da thread, poupar `highp`. https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
- PixiJS v8: spritesheets, blend modes agrupados, filtros são caros. https://pixijs.com/8.x/guides/concepts/performance-tips.md
