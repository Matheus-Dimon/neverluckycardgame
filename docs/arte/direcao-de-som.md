# Direção de som: masmorra de pedra, com um toque cômico

Só gravações CC0 já em `frontend/public/sfx`; refino por camada, mixagem e variação, sem síntese.

## O que estava fraco (medido, volumes padrão)
- "Limitador" com o ganho automático do compressor e joelho de 30 dB: aumentava o som em vez de segurar.
- Fim de turno e tiro de arco sumiam sob a música (−1 e +1 dB sobre ela); 31 dB entre o evento mais fraco e o mais forte.
- A música abaixava de uma vez e um duck curto encurtava um longo.
- Sons fora do tempo das animações (flecha saía aos 120 ms, a carta arma até 420 ms; a morte soava antes de desmoronar).

## Direção
- **Pedra e peso:** menos brilho (−3 dB acima de 6,5 kHz), mais corpo (+2 dB abaixo de 160 Hz), nada abaixo de 38 Hz; salas que perdem agudos ao morrer, com 12 ms antes das primeiras paredes.
- **Hierarquia:** interface < cartas < golpes < magias grandes < fim de partida. A música recua mais quanto maior o momento.
- **Humor raro e seco:** elmo amassado quicando, guincho, ossos chocalhando; no máximo um a cada 9 s. Na derrota, um elmo que assenta. Silêncio e tempo fazem a piada, não efeitos de desenho.
- **No tempo da imagem:** a corda solta quando a flecha sai; o golpe no contato; morte = vira pedra e desmorona (0,55 s); o herói cai e só então a fanfarra (0,75 s); carta cara bate no chão.

## Falas dos heróis
Só em cinco momentos: a partida começa, o turno começa, o turno é passado, a derrota e a vitória. Nenhuma jogada tem fala. Lentas, com pausa em cada ponto, e **uma por vez**: a seguinte espera a anterior acabar e mais 350 ms (`src/audio/voices.js`). Fala de turno que esperou mais de 6 s, ou cujo turno já passou, não é dita; o fim da partida interrompe quem estiver falando. A partida nunca espera por uma fala. Na **História** falam o John (não o herói que lhe emprestou o golpe) e o rival do capítulo, cada um com textos e voz próprios: `src/audio/lines/story.js`, elenco em `STORY` de `src/audio/casting.js` (as vozes são misturas das do Kokoro; os Gêmeos dizem uma frase cada um), quem fala em `src/audio/speakers.js`. Só se baixam as falas dos dois da partida. Os rivais do Desafio e da Masmorra não falam. Textos dos heróis em `src/audio/lines/heroes.js`; gravar: `node scripts/voices/csv.mjs` e `scripts/voices/generate.py`.

**Grunhido da queda.** Não é fala: um gemido de menos de 1 s, sem palavra e sem balão, quando o terceiro golpe joga o herói no chão (`voices.grunt`, `src/audio/lines/grunts.js`). Sai a 80% do volume das falas, nunca por cima de uma, e a fala que chegar nesse instante espera ele acabar. São dois por personagem, com a voz de cada um, inclusive o John e os rivais da História.

**Grunhido das unidades.** Quem morre no campo solta um gemido curto do seu tipo (`src/audio/cries.js`), no momento em que a morte já existente acontece; não muda o tempo que a carta fica. São 17 famílias, 3 gravações cada: guerreiros, arqueiros, clérigos, magos, mortos-vivos, brutos, feras, goblins, criança e construtos. Construto não tem voz: range (`creak-iron`, `creak-stone`). O material do corpo soa bem mais baixo, por baixo do gemido. Numa morte em área, soam no máximo dois por vez, os mais fortes e depois os mais próximos, para não virar coro. Segue o mudo e o volume dos efeitos. As 51 gravações vêm de pacotes CC0 e estão registradas uma a uma em `LICENSES.md` e `scripts/sound/cries.json`; gerar: `scripts/sound/cries.py`.

Antes e depois, nas 25 cenas de morte: as que tinham um tilintar metálico caíram de 15 para 2 (`area-so-as-mortes` e `esqueleto`, este com 1%). Um classificador de áudio local não achou metal em nenhum gemido (≈ 0,00) e não achou voz em nenhum rangido (até 0,01). Reconheceu voz com 0,50 a 0,66 nos melhores; os mais fracos são `grunt-beast-shrill-01` (0,02), `grunt-goblin-02` (0,09), `grunt-archer-03` (0,14), `grunt-mage-woman-01` (0,14) e `grunt-kid-01` (0,15). Isso mede, não substitui o ouvido: quem aprova é quem joga. Os gemidos somam meio MB; o limite do pacote de sons subiu de 3 para 3,5 MB por causa deles.

**Locutor do menu.** Zebedelfo, o mago, num salão de pedra, diz o nome do jogo e o slogan ao chegar ao menu, uma vez por login (`src/audio/welcome.js`, `src/audio/lines/narrator.js`): "NeverLucky. Nunca sorte, apenas poder." e "NeverLucky. Only power.". Sai a 75% do volume das falas, no canal das vozes (o mudo vale), para se o jogador sai do menu e nunca toca em partida. Se o navegador ainda não deixa tocar, espera o primeiro toque; se esse toque leva a outra tela, é descartado. A sala (`hall`) é feita na geração, sempre a mesma.

## Cadeia (`utils/sfxMix.js`)
barramento → passa-altas → graves → agudos → limitador (−4 dB, joelho 0, 12:1) → desfaz o ganho automático → volume → proteção suave (teto −1 dBFS). Ajustes por evento em `TRIM` (`sfxRecipes.js`). Vozes: 40 gravações ao mesmo tempo (24 em aparelho fraco, que também usa só a sala curta).

As falas dos heróis começam em 32% (eram 85%). Quem nunca mexeu no controle de vozes é levado ao novo volume uma vez; quem escolheu outro valor fica com ele.

## Critérios de aceite e orçamento
- Nenhuma amostra em 0 dBFS; pico real ≤ −1 dBFS, também com tudo junto.
- Todo momento da partida ≥ +3 dB sobre a música (LUFS, 400 ms mais altos).
- Motor de áudio ≤ 60 ms de CPU por segundo de som no pior caso (notebook i5-7300HQ) e ≤ 12 parado.
- Gravações decodificadas ≤ 20 MB; nenhum som atrasa uma jogada.

Medir: `node scripts/sound/measure.mjs` (`--src` mede outra cópia, para antes/depois). Depois de mudar receitas: `node scripts/sound/build.mjs --events`.

## Fontes (lidas)
- Web Audio, compressor e seu ganho automático: https://webaudio.github.io/web-audio-api/#DynamicsCompressorNode
- Paul Adenot, custo dos nós (convolução cara, ganho quase de graça): https://padenot.github.io/web-audio-perf/
- web.dev, áudio de jogos (variação, compressor, salas): https://web.dev/articles/webaudio-games
- Boom Box Post, graça sem virar desenho (tempo e altura, poucas camadas): https://boombox-post.squarespace.com/blog/2022/2/16/how-to-design-a-funny-sound-effect-without-getting-toony
