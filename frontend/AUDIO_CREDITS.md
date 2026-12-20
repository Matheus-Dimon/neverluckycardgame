# Créditos de áudio

Os efeitos sonoros são só gravações **CC0 1.0** (domínio público), em `public/sfx`. A origem de cada arquivo está em [`public/sfx/LICENSES.md`](public/sfx/LICENSES.md). Nenhum som é sintetizado; o navegador só acrescenta a reverberação de pedra.

| Som | Origem | Licença |
| --- | --- | --- |
| `public/sfx/*` | RPG Audio, Interface Sounds e UI Audio (Kenney), RPG Sound Pack (artisticdude), 80 CC0 RPG SFX (rubberduck) | CC0 1.0 |
| `src/SoundEffects/battle.mp3` | Música do campo de batalha: "Epic Boss Battle [Seamlessly Looping]", de Juhani Junkala (SubspaceAudio), https://opengameart.org/content/boss-battle-music, baixada em 2026-12-20. Convertida de WAV para MP3 128 kbps, 1,5 dB mais baixa | CC0 1.0 |
| `src/SoundEffects/background.mp3` | Já fazia parte do projeto; música de fundo. Origem e licença não registradas no repositório | ? |

Os pacotes não ficam no repositório. Para gerar os arquivos de novo: baixar os cinco das páginas citadas em `LICENSES.md`, descompactar cada um numa pasta (`ken`, `int`, `ui`, `art`, `rub`) e rodar `npm run sounds -- <pasta dos pacotes> <ffmpeg>`.

Ao incluir um arquivo novo: só licença CC0 1.0, pelo script, que anota a origem sozinho.
