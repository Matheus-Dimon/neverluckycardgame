# Direção de animação

Complementa `direcao-de-arte.md` (identidade e orçamento). Só a animação do tabuleiro em 2D: os
movimentos dos bonecos 3D são uma segunda fase.

## 1. O que estava errado (quadros capturados antes da mudança)

- **Corpo a corpo sem contato.** A carta anda meio caminho, volta para casa e só então o corte
  aparece sobre o alvo. O golpe não parece ser de ninguém.
- **Tempo morto no tiro.** Flecha, pedra e poder chegam aos ~500 ms; o impacto só aos 800 ms.
- **Efeito maior que a mesa.** Os filmes entram a 3×: 190 a 240 px sobre cartas de 70 px. Morte,
  maldição e invocação tapam três ou quatro vizinhas, inclusive os números.
- **Alvo não reage.** Só um tremor horizontal de poucos px; sem recuo, clarão ou pausa de contato.
- **Golpe final invisível.** A tela de vitória cobre o campo ~100 ms depois do impacto.
- **Troca de vez muda.** Só a cor do medalhão central.
- **Entrada sem peso.** A carta desliza até o lugar e um círculo dourado gigante a cobre.

## 2. Regras de tempo e curva deste jogo

Três fases sempre, nesta ordem: **antecipação** (quem vai agir recua ou se ergue), **contato** (pico
de luz e forma, curto) e **dissipação** (lascas e pó que somem logo). Peso se diz com tempo, recuo e
tremor, não com tamanho de efeito. Tom sério: a graça fica na pose, nada de borracha.

| momento | antecipação | ação e contato | depois |
|---|---|---|---|
| corpo a corpo | 130 ms, `power2.out`, recua 16% da carta; pó onde o pé empurra | 170 ms, `power3.in`, encosta aos 300 ms; corte largo e faíscas na direção do golpe | segura 70 a 140 ms (mais dano, mais tempo), volta 240 ms `back.out(1.2)`; onda baixa no chão, lascas e pó |
| flecha | 520 ms armando: o ar se junta na ponta e um fio de luz mostra o caminho | voo 280 ms linear, chega aos 800; risco claro, fios de ar e anéis atravessados | crava e treme 400 ms; farpas e faíscas para trás, onda e pouca fumaça |
| pedra | 300 ms | 500 ms em arco | poeira |
| luz (clérigo, cura) | 340 ms, a luz se junta na mão | 460 a 660 ms, `sine.in`, dois fios em volta | coluna e dois fios de luz que sobem pelo corpo, feridas que fecham, brilho que fica por 1,3 s |
| poder do herói | 280 ms inclinando | voo até os 800 ms | como o impacto |
| impacto | — | clarão ≤ 100 ms no alvo; recuo de 6 a 14 px em 50 ms | volta 260 ms `back.out(2.5)`; lascas 350–500 ms |
| tremor da tela | — | 2 px + 0,7 por dano (teto 8), na direção do golpe | decai em 240 ms |
| morte | racha até 140 ms | vira pedra até 450 ms | desmorona aos 550 ms com lascas e pó; sai em 1,1 s |
| entrada | voo da mão ou queda, 280 ms | pousa e achata 1,08 × 0,90 | 240 ms + pó; tremor só com custo 5+ |
| compra / magia jogada | — | 420 ms em arco / 320 ms subindo | — |
| troca de vez | 180 ms a placa se abre | 800 ms parada | 220 ms saindo; medalhão gira 450 ms |
| fim de partida | golpe final no herói | 650 ms visível | a tela entra em 450 ms |

Curvas: sair de repouso `power2.out`; bater `power3.in`; assentar `back.out` baixo; nada linear fora
de projétil. Trajetória em arco para o que é lançado. Contato é sempre o instante de `duration`, que
é quando a regra aplica o dano e o som toca: **os tempos de som não mudam**.

**Tamanho:** sobre uma carta o filme entra a 2× (1,5× em cartas muito pequenas), no herói a 3×.
Vizinhas e números continuam legíveis. Só a chegada lendária pode tomar mais espaço.

**Movimento reduzido:** nada se desloca, gira ou treme e não há lascas; ficam os filmes curtos, os
números parados e transições só de opacidade.

## 3. Plano (arquivos)

1. `utils/combatAnimation.js`: investida com contato, armar do tiro, gesto do herói, `launchDelay`.
2. `components/AnimationLayer.jsx` e `CombatFX.jsx`: voo que termina no impacto, filmes na medida do
   alvo, recuo e clarão, tremor direcional, rastro de flecha.
3. `components/SpellFX.js`: lascas, pó e aviso de área, no motor de partículas que já existe.
4. `hooks/useBoardFX.js`: pouso, desmoronar, contra-ataque na volta, placa de vez, golpe final.
5. `BattlefieldLane.jsx`, `Hand.jsx`, `board.css`, `game-over.css`, `turn.css` (dado).

## 4. Critérios de aceite (conferidos em quadros com relógio virtual)

1. Aos 300 ms o atacante toca o alvo; o corte sai no ponto de contato.
2. O projétil chega no quadro do impacto (±1 quadro). Nenhum intervalo vazio.
3. Nenhum filme de impacto, morte ou entrada comum passa de ~2 larguras de carta.
4. Golpe fatal visível por ≥ 600 ms antes da tela de fim.
5. A vez se lê na placa em até 200 ms; nada bloqueia clique (`pointer-events: none`).
6. Com movimento reduzido, os quadros não mostram deslocamento nem partículas.
7. A jogada continua sendo enviada ao servidor antes de qualquer animação.

## 5. Orçamento de desempenho

- Nenhum canvas, contexto WebGL ou filtro do Pixi novo; o ticker continua dormindo parado.
- Por golpe ou cura, ≤ 115 partículas no nível de qualidade cheio, ≤ 75 no médio e ≤ 40 no mais leve
  (`tests/spellFX.test.mjs`); ≤ 60 por morte. Os enfeites (`rich` e `extra` em `vfx/kit.js`) somem no
  mais leve, que não pode ficar mais pesado.
- Filtro CSS só na carta atingida, por ≤ 200 ms. Animar `transform` e `opacity`.
- Metas de `direcao-de-arte.md` §4: ataque p95 ≤ 18 ms (desktop e celular), parado sem piora.

## 6. Fontes (lidas) e o que veio de cada uma

- Doze princípios (antecipação, continuação, entrada e saída suaves, arcos, tempo, exagero contido):
  https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation
- Guia de efeitos do LoL, resumido: três fases, pico no primeiro quarto, dissipar logo, peso visual
  igual à importância, evitar branco e preto puros:
  https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips
- Pichlmair e Johansen, *Designing Game Feel*: o “polimento” serve para dizer o peso de cada evento:
  https://arxiv.org/abs/2011.09201
- Pausa de contato (~40–70 ms), tremor curto que entra rápido e sai devagar, forte só no golpe
  decisivo: https://uhiyama-lab.com/en/notes/ue/game-feel-hit-feedback/
- PixiJS v8 (agrupar texturas e modos de mistura, `Graphics` parados, evitar filtros):
  https://pixijs.com/8.x/guides/concepts/performance-tips
- GSAP (preferir `transform` e `opacity`; `filter` e sombras custam):
  https://gsap.com/resources/get-started/
- Movimento reduzido: https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using_for_accessibility
  e WCAG 2.3.3, https://w3c.github.io/wcag/understanding/animation-from-interactions

## Figuras 3D

- Repouso: a unidade que entra em campo sem poder atacar (aura amarela: recém-chegada, roubada ou
  ressuscitada) já sai da carta de joelhos e se levanta quando pode atacar; com Investida entra de pé.
  Depois de atacar (ou de curar) ajoelha quando o gesto termina e se levanta ao voltar a poder agir, no
  começo da vez do dono. Congelada sem ter atacado continua de pé. A regra está em `utils/combatState.js`.
- Morte: a figura vira pedra junto da carta, cede em 380 ms e se estilhaça aos 550 ms (antes o estilhaço nunca tocava em partida).
- Entrada: pousa no pedestal com um baque (achata 11% e volta). Herói derrotado vira pedra e afunda no altar.
- Aceitação: nenhuma figura volta a subir enquanto a carta sai; movimento reduzido só esmaece.
