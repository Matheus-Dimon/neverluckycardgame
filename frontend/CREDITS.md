# Créditos

## Vozes

As falas dos heróis (só eles falam) foram geradas neste computador com o **Kokoro-82M**, de hexgrad (https://huggingface.co/hexgrad/Kokoro-82M), sob a licença **Apache-2.0**. Nenhuma voz de pessoa real foi copiada ou imitada.

- Vozes do modelo usadas em português: `pf_dora`, `pm_alex` e `pm_santa`.
- Vozes do modelo usadas em inglês: `af_heart`, `am_michael`, `am_fenrir`, `bm_george` e `bf_emma`.

O script transforma cada voz em um personagem: muda a altura, a velocidade, o eco e a aspereza conforme [src/audio/casting.js](src/audio/casting.js).

O texto, o personagem, o momento, a voz, os ajustes e a licença de cada fala estão em [src/audio/voiceManifest.js](src/audio/voiceManifest.js). A mesma lista existe em formato de planilha em [scripts/voices/lines.csv](scripts/voices/lines.csv). Os arquivos ficam em `public/voices/<idioma>/`.

Antes de cada build, `scripts/voices/check.mjs` confere os arquivos de voz. O build para se algum arquivo não estiver no manifesto com licença Apache-2.0 ou CC0-1.0.

Para gerar as falas de novo:

```
node scripts/voices/csv.mjs
scripts/voices/.venv/Scripts/python scripts/voices/generate.py
```

O ambiente `scripts/voices/.venv` não fica no repositório. Ele contém `torch` (versão só para CPU), `kokoro`, `soundfile` e `scipy`, e ocupa cerca de 1,5 GB.

## Gritos e efeitos

Quando uma fala ainda não tem gravação, toca o grito do personagem. Os gritos e todos os outros efeitos são gravações CC0 1.0 da pasta `public/sfx`. A origem de cada uma está em [AUDIO_CREDITS.md](AUDIO_CREDITS.md) e em [public/sfx/LICENSES.md](public/sfx/LICENSES.md).

## Bibliotecas do combate

| Biblioteca | Uso | Licença |
| --- | --- | --- |
| GSAP 3 (com GSDevTools, só no estúdio) | Linha do tempo das partituras | Licença padrão da GSAP, sem custo, também para uso comercial |
| PixiJS 8 | Partículas e luzes do combate | MIT |
| three.js | Hologramas | MIT |
| framer-motion | Entrada e saída das cartas no campo | MIT |
