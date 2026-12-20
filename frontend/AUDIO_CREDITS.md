# Créditos de áudio

Nada vem de outro jogo ou filme. Todo som gravado é de pacotes com licença **CC0** (domínio público), baixados do OpenGameArt.

| Som | Origem | Licença |
| --- | --- | --- |
| `src/sounds/sons.mp3` (gravações recortadas e niveladas; o mapa de cada uma está em `sons.json`) | Montado por `scripts/sound/build.mjs` a partir dos pacotes abaixo | CC0 |
| — pancadas, sinos, gongo, vidro, explosão, papel, portas | "100 CC0 SFX", rubberduck, https://opengameart.org/content/100-cc0-sfx | CC0 |
| — madeira, pedras, metal, ar, trovão | "100 CC0 SFX #2", rubberduck, https://opengameart.org/content/100-cc0-sfx-2 | CC0 |
| — feitiços, fogo, correntes, gemas, moedas, rugidos, gosma | "80 CC0 RPG SFX", rubberduck, https://opengameart.org/content/80-cc0-rpg-sfx | CC0 |
| — vozes de criaturas (tosse, grunhido, inseto, troll, monstro...) | "80 CC0 creature SFX", rubberduck, https://opengameart.org/content/80-cc0-creature-sfx | CC0 |
| — passos, lâminas, livro, pano, couro, rangidos, trincos | "50 RPG sound effects", Kenney, https://opengameart.org/content/50-rpg-sound-effects | CC0 |
| — cartas, baralho e dados | "54 Casino sound effects (cards, dice, chips)", Kenney, https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips | CC0 |
| Camadas sintetizadas (trompa, coro, cordas de arco, sinos, sopros e ruídos branco, rosa e marrom, escolas de magia, reverberação de pedra e de salão) | Geradas em tempo real com WebAudio em `src/utils/sfx.js` | — |
| `src/SoundEffects/background.mp3` | Já fazia parte do projeto; música de fundo. Origem e licença não registradas no repositório | ? |

Os pacotes não ficam no repositório. Para gerar o arquivo de novo: baixar os seis, pôr cada um numa pasta (`100`, `v2`, `rpg`, `crt`, `ken`, `cas`) e rodar `node scripts/sound/build.mjs <pasta dos pacotes> <ffmpeg>`.

Ao incluir um arquivo novo: só licença CC0, com nome, autor, link e licença anotados nesta tabela.
