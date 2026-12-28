# Engine do campo de batalha

A engine é a camada que vai desenhar o campo inteiro da partida: masmorra, miniaturas, luz, névoa, números e, mais adiante, os golpes. Mora em `frontend/src/engine/` e usa o Three.js que o jogo já tinha. Mão, painéis, menus e portal continuam no React.

**Situação: fase 0, prova da cena.** O campo está parado: não aceita clique e não ataca. Só abre no estúdio. A partida de verdade ainda usa o campo de hoje.

## Como ver a prova

```
cd frontend
npm run studio
npx vite preview --outDir dist-studio
```

O segundo comando abre o navegador. O endereço é `http://localhost:4173/?studio&engine`. A barra de baixo troca entre a engine e o campo de hoje, muda a qualidade e mostra unidades que já atacaram.

Parâmetros: `&q=0`, `1` ou `2` escolhe a qualidade (alta, média, baixa) e `&spent` abre com algumas unidades já gastas.

## O que vale daqui para a frente

- **Um dono só.** A engine é a única que desenha o campo: um canvas, um contexto WebGL, uma câmera.
- **Fronteira.** Entra o estado da partida, sai a intenção do jogador. Nenhuma regra mora na engine. O que ela sabe de cada unidade vem de `utils/combatState.js`, o mesmo que as cartas usam.
- **Tempo.** `src/choreography` diz o que acontece e quando. A engine diz como aparece. `onImpact` continua sendo chamado uma vez, no `impactMs`.
- **Figuras.** São as de `src/holograms/model`, com outro material (`sceneMaterial`). O gerador de arte não muda.
- **Qualidade.** Tudo que custa está em `engine/budget.js` e sobe ou desce junto. Nenhum nível perde miniatura, número ou estado.
- **Portal.** Não carrega a engine. O teste `tests/engine.test.mjs` falha se alguém fora do estúdio a importar (na fase 3, o tabuleiro entra nessa lista).

## Arquivos

| Arquivo | O que faz |
|---|---|
| `flag.js` | liga a engine por `?engine`; nunca por padrão |
| `layout.js` | contas de lugar e câmera, sem Three.js: onde fica cada fileira, herói e número em cada formato de tela |
| `field.js` | lê o estado da partida e diz quem está onde, com que números e o que ainda pode fazer |
| `camera.js` | o deslize da câmera com o mouse, que dá a profundidade; parado sem mouse, com movimento reduzido ou na qualidade baixa |
| `light.js` | as tochas e a sombra fria, as mesmas para pedra e figuras |
| `stone.js`, `marks.js`, `props.js`, `arena.js` | chão, parede, marcas entalhadas, altares, tochas e névoa; a pedra é pintada na placa de vídeo ao abrir, sem baixar textura |
| `miniature.js` | a figura em pé: pose, contorno, sombra projetada, skin |
| `ground.js` | sombra de contato e anel de estado |
| `plates.js` | ataque, cura, vida e sinais de efeito, desenhados por cima de tudo |
| `budget.js` | alta, média e baixa |
| `index.js` | a classe `Engine`: tamanho, ciclo de vida, laço de desenho |

## Como o estado aparece

Pela forma, não só pela cor. A regra é a de `utils/combatState.js`, a mesma das cartas de hoje:

| Estado | No chão | Figura |
|---|---|---|
| pode atacar | anel inteiro | em pé |
| espera a próxima rodada | anel partido | ajoelhada se acabou de chegar, em pé se foi só o gelo |
| já atacou | sem anel | ajoelhada |

Fora da vez do dono, ninguém tem anel.

Quem cura mostra o número numa cruz dourada, no lugar do pentágono vermelho de ataque. As fileiras têm uma espada ou um arco gravado no chão, no lugar dos nomes escritos.

## Fotos

Estão em `docs/arte/baseline/engine/`. Todas usam o cenário `?perf`: 28 unidades, os dois heróis, skins e molduras lendárias. A qualidade é a máxima e o instante é sempre o mesmo.

- `antes-*`: o jogo no commit `7c84d60a`, parado, no golpe e no recorte de uma carta em 1×.
- `engine-*`: a cena de prova, parada (`repouso`), com unidades gastas (`estados`) e no mesmo recorte.
- `comparacao-*`: as duas lado a lado.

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

## Fases

| Fase | O que entrega | Situação |
|---|---|---|
| 0 | "antes" guardado, flag e cena de prova | pronta, esperando o "aprovado" do dono |
| 1 | núcleo: ciclo de vida completo, qualidade automática, todos os estados, texto de magia no campo | não começou |
| 2 | golpes, flechas, curas, magias, mortes e entradas pela partitura que já existe | não começou |
| 3 | no tabuleiro, em todos os modos, atrás da flag | não começou |
| 4 | retirada do que foi substituído e prova em produção | não começou |
