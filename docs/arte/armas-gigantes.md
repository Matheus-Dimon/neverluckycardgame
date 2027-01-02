# Armas, escudos e skins dos heróis

Trinta skins de arma (as "armas gigantes"), seis por herói, duas de cada raridade (Épica, Lendária e Mítica). São só visual: nenhuma regra lê a arma, e ela não muda número, alvo nem o momento em que um golpe acontece. Entram no mesmo sistema de cosméticos das skins de herói, num lugar próprio por herói (`HERO_WEAPON:<herói>`).

## O que existe

Cada skin de herói, e o herói original, tem pelo menos uma arma que combina com ela (campo `suits` em `holograms/weapons.js`; o teste confere). Na edição do deck ela aparece primeiro, com a marca "Combina com a skin".

| Arma (PT / EN) | Id | Herói | Raridade | Combina com |
| --- | --- | --- | --- | --- |
| Espadão Coração de Lava / Lavaheart Greatsword | `weapon_guerreiro_lava` | Sir Godofredo | Épica | Godofredo das Cinzas |
| Martelo Juízo de Pedra Negra / Blackstone Judgement Hammer | `weapon_guerreiro_juizo` | Sir Godofredo | Lendária | o original |
| Lâmina do Amanhecer Eterno / Blade of the Everlasting Dawn | `weapon_guerreiro_amanhecer` | Sir Godofredo | Mítica | Godofredo, Paladino Solar |
| Frigideira da Mãe de Todas / Mother of All Pans | `weapon_guerreiro_frigideira` | Sir Godofredo | Épica | o original |
| Machado do Coração Glacial / Glacierheart Axe | `weapon_guerreiro_geada` | Sir Godofredo | Lendária | Godofredo do Inverno |
| Mangual da Estrela Caída / Fallen Star Flail | `weapon_guerreiro_mangual` | Sir Godofredo | Mítica | Godofredo das Cinzas |
| Cajado Cristal do Abismo / Abyssal Crystal Staff | `weapon_mago_abismo` | Zebedelfo | Épica | Zebedelfo das Sombras |
| Cajado da Alma Presa / Staff of the Bound Soul | `weapon_mago_alma` | Zebedelfo | Lendária | Zebedelfo das Sombras |
| Cajado Fúria da Tempestade / Stormfury Staff | `weapon_mago_tempestade` | Zebedelfo | Mítica | o original |
| Cajado da Terceira Torre / Staff of the Third Tower | `weapon_mago_torre` | Zebedelfo | Épica | o original |
| Braseiro dos Chifres / Horned Brazier | `weapon_mago_braseiro` | Zebedelfo | Lendária | Zebedelfo das Cinzas |
| Planetário de Bolso / Pocket Orrery | `weapon_mago_planetario` | Zebedelfo | Mítica | Zebedelfo Astral |
| Arco Chifre Flamejante / Flaming Horn Bow | `weapon_arqueiro_chifre` | Dom Robinaldo | Épica | Robinaldo das Cinzas |
| Besta Domadora de Muralhas / Wallbreaker Crossbow | `weapon_arqueiro_muralhas` | Dom Robinaldo | Lendária | o original |
| Arco Aurora Glacial / Glacial Aurora Bow | `weapon_arqueiro_aurora` | Dom Robinaldo | Mítica | o original |
| Arco da Última Rodada / Last Round Bow | `weapon_arqueiro_taverna` | Dom Robinaldo | Épica | o original |
| Galhada do Rei do Bosque / Antlers of the Grove King | `weapon_arqueiro_galhada` | Dom Robinaldo | Lendária | Robinaldo, Lorde Esmeralda |
| Arco dos Dragões Gêmeos / Twin Dragons Bow | `weapon_arqueiro_dragoes` | Dom Robinaldo | Mítica | Robinaldo Dourado |
| Sino da Catedral / Cathedral Bell | `weapon_sacerdotisa_sino` | Sacerdotisa | Épica | o original |
| Rosa Devoradora / Devouring Rose | `weapon_sacerdotisa_rosas` | Sacerdotisa | Épica | Serafina das Rosas |
| Turíbulo da Cúpula / Censer of the Dome | `weapon_sacerdotisa_turibulo` | Sacerdotisa | Lendária | Serafina das Cinzas |
| Lua Emprestada / Borrowed Moon | `weapon_sacerdotisa_lua` | Sacerdotisa | Lendária | o original |
| Tridente das Marés / Trident of the Tides | `weapon_sacerdotisa_mares` | Sacerdotisa | Mítica | Serafina, Voz das Marés |
| Olho do Serafim / Seraph's Eye | `weapon_sacerdotisa_serafim` | Sacerdotisa | Mítica | o original |
| Alaúde do Mais Uma / One More Lute | `weapon_encantadora_alaude` | Encantadora | Épica | o original |
| Violino Mascarado / Masked Violin | `weapon_encantadora_violino` | Encantadora | Épica | Lira do Baile de Máscaras |
| Lira do Último Ato / Last Act Lyre | `weapon_encantadora_lira` | Encantadora | Lendária | Lira das Cinzas |
| Bandolim Estelar / Star Mandolin | `weapon_encantadora_bandolim` | Encantadora | Lendária | o original |
| Harpa Boreal / Boreal Harp | `weapon_encantadora_harpa` | Encantadora | Mítica | Lira, Soprano Boreal |
| Violoncelo da Trovoada / Thunder Cello | `weapon_encantadora_violoncelo` | Encantadora | Mítica | o original |

As da Encantadora são todas instrumentos de corda (`kind: 'strings'`); a dela de sempre é uma harpa. As nove primeiras, em detalhe:

| Arma (PT / EN) | Id | Herói | Raridade | Rastro ou cauda | No impacto |
| --- | --- | --- | --- | --- | --- |
| Espadão Coração de Lava / Lavaheart Greatsword | `weapon_guerreiro_lava` | Sir Godofredo | Épica | rastro da lâmina em fogo escuro, com brasas | clarão, anel, brasas e faíscas |
| Martelo Juízo de Pedra Negra / Blackstone Judgement Hammer | `weapon_guerreiro_juizo` | Sir Godofredo | Lendária | rastro da cabeça em fogo, com brasas | o mesmo, mais brasas subindo, rachadura no chão, poeira e tremor |
| Lâmina do Amanhecer Eterno / Blade of the Everlasting Dawn | `weapon_guerreiro_amanhecer` | Sir Godofredo | Mítica | rastro de luz dourada, com estrelas | clarão, anel, estrelas e faíscas |
| Cajado Cristal do Abismo / Abyssal Crystal Staff | `weapon_mago_abismo` | Zebedelfo | Épica | cauda roxa com pontos de luz rodando | clarão, anel, pontos de luz e faíscas |
| Cajado da Alma Presa / Staff of the Bound Soul | `weapon_mago_alma` | Zebedelfo | Lendária | cauda verde com fiapos de alma | clarão, anel, almas e faíscas |
| Cajado Fúria da Tempestade / Stormfury Staff | `weapon_mago_tempestade` | Zebedelfo | Mítica | cauda elétrica com estilhaços e raios | clarão, anel, estilhaços e faíscas |
| Arco Chifre Flamejante / Flaming Horn Bow | `weapon_arqueiro_chifre` | Dom Robinaldo | Épica | cauda de fogo na flecha, com brasas | versão menor: clarão, anel, brasas e faíscas |
| Besta Domadora de Muralhas / Wallbreaker Crossbow | `weapon_arqueiro_muralhas` | Dom Robinaldo | Lendária | virote e cauda maiores; coice e tremor ao disparar | clarão, anel, brasas e faíscas |
| Arco Aurora Glacial / Glacial Aurora Bow | `weapon_arqueiro_aurora` | Dom Robinaldo | Mítica | cauda de gelo com flocos e duas fitas onduladas | versão menor: clarão, anel, flocos e faíscas |

Os arcos de Robinaldo foram refeitos em 01/01/2027 (`holograms/model/bows.js`): forma, textura, corda e flecha próprias para cada arma e também para cada skin dele sem arma da loja (guerra, brasa, dourado e bosque). Cada um tem o seu ar parado em `plotScene.js` (`BOW_AIR` em `holograms/weapons.js`).

Além disso, cada arma tem o que vive em volta dela parada: brilho que pulsa, um halo e partículas próprias. O Amanhecer tem raios atrás da guarda e a Aurora tem uma cortina de luz entre as pontas.

A lâmina ou cabeça deixa o rastro só quando Godofredo vai golpear, e só com a engine do campo ligada. A cauda do que voa e o impacto também aparecem no campo das cartas.

## Onde está cada coisa

Caminhos a partir de `frontend/src/`, salvo o catálogo.

| O quê | Arquivo |
| --- | --- |
| Catálogo (nomes, descrições, raridade, preço) | `backend/.../cosmetics/CosmeticCatalog.java` |
| Dados visuais de cada arma e o que o herói segura | `holograms/weapons.js` |
| Modelos 3D | `holograms/model/arsenal.js`; os arcos, `holograms/model/bows.js` |
| Posturas (o espadão descansa no ombro) | `engine/stances.js` |
| O que vive em volta da arma parada | `engine/plotScene.js` (`ROUND`) |
| Rastro da lâmina | `engine/trail.js` |
| Cauda, impacto e coice | `vfx/weapons.js` |
| Coice do herói com a besta | `engine/poses.js` |
| Partículas sobre os hologramas | `holograms/stage.js` (`PARTICLES`) |
| Cartão da loja e prévia ampliada | `components/CosmeticPreview.jsx`, `components/SkinPeek.jsx` |
| Escolha da arma (só na edição do deck) | `components/DeckLookPicker.jsx`, na tela `components/LookSetup.jsx` (prévia grande: `DeckLookStage.jsx`) |
| O que cada skin muda no corpo | `holograms/dress.js`, `holograms/model/dye.js`, `holograms/model/regalia.js` |
| Grande escudo do Godofredo | `holograms/model/bulwark.js` |
| Tiras animadas da loja | `studio/weaponStrips.js`, `frontend/scripts/arte/weapons.mjs`, `frontend/public/holo/weapons/`, `frontend/public/holo/skins/` |
| Textos da loja (três linhas por arma) | `utils/translationsShop.js` (`shop.weapon.fx`) |

## Como a arma entra na figura

- `armsOf(card, id, skin)` troca a arma original pela da loja: nada da antiga fica nas costas ou na mão. O escudo de Godofredo muda junto (campo `shield` da arma).
- Nos arcos, a flecha passa a ser a do arco novo (`<id>_arrow`). A besta é `heavy` e não leva flecha na outra mão.
- A arma só vale para o herói dela (`weaponOf`), em qualquer skin desse herói. Unidades não usam.
- Na História, o seu lado não usa skin nem arma, porque quem joga é John.

## Escala e leitura

As de Zebedelfo e Robinaldo são grandes de propósito. As de Godofredo encolheram a pedido do dono (30/12/2026): `SIZE = 0.72` em `arsenal.js`, contra 1,14 antes, para o escudo ser o que mais aparece nele. O que segura a leitura:

- a arma sai reta do antebraço, com os dedos fechados no cabo (`fist` em `holograms/model/gear.js`); o que a afasta do rosto é a pose do braço (`engine/stances.js`), não a mão torta;
- o campo `way`, `from`, `to` de cada arma diz para onde ela aponta e até onde vai, e o teste confere o modelo contra `to`;
- cada modelo tem um teto de triângulos sobre a figura sem arma (`frontend/tests/weapons.test.mjs`).

Nenhum teste confere se ela cobre número ou anel de estado. Ao mudar tamanho ou pose, olhe o campo cheio no celular e no computador. A prova no estúdio aceita as armas no endereço: `?studio&engine&weapons=weapon_guerreiro_juizo,weapon_mago_alma` (a minha e a do rival; `-` para nenhuma). Para abrir o estúdio, ver `engine-do-campo.md`.

## Skins: roupa, elmo e escudo

As quinze skins mudam o corpo, não só a luz (`DRESS` em `holograms/dress.js`): Inverno, Solar e Cinzas do Godofredo; Sombras, Astral e Cinzas do Zebedelfo; Cinzas, Dourado e Esmeralda do Robinaldo; Rosas, Cinzas e Marés da Serafina; Baile, Cinzas e Aurora da Lira. A Esmeralda tem galhada, manto de folhas, aljava acesa e, atrás, uma árvore de luz.

Sombras, Astral e Esmeralda têm também retrato próprio (`mago-sombra`, `mago-astral` e `arqueiro-esmeralda` em `scripts/pixel-art/heroes.mjs`). O que no retrato é halo, chifre ou lua não entra na figura esculpida (`trace.on`): no campo, são peças de `REGALIA`. Depois de mudar o desenho: `npm run pixel-art -- mago-sombra mago-astral` e `npm run holo-art -- hero-mago-sombra hero-mago-astral`.

- **Tinta** (`dye`): a figura é esculpida do pixel art. Quem usa o retrato do herói é o mesmo desenho pintado de novo por classe (metal, pano, ouro); `keep` deixa o rosto como foi desenhado e `burn` abre brasas no escuro.
- **Peças** (`wears`): elmos, mantos, barba em chamas, coroas e aljava em `REGALIA`. `off` esconde a parte do desenho que a peça substitui.
- **Escudo:** cada skin do Godofredo e cada arma dele tem um `look` próprio em `bulwark.js`. Com as duas, manda a arma.
- **Força do efeito:** `loud` em `holograms/themes.js` diz quanto do efeito aparece no campo.
- **Aura:** o que vive em volta do corpo de Sombras, Astral e Esmeralda no campo é `AURA` em `engine/plotScene.js` (tipo, quantos são fixos, quantos a qualidade baixa dispensa). Acompanha o herói e some antes de chegar ao rosto. Nos retratos é `SKIN_FX` em `components/CosmeticFX.jsx`.

## Orçamento, qualidade baixa e movimento reduzido

- **Partículas:** são as mesmas do resto do jogo. O que sai no golpe encolhe com `load()` (`vfx/target.js`), que depende da qualidade e do tamanho da tela. Em volta da arma parada, `engine/budget.js` (`motes`) decide quanto do que é dispensável aparece; no nível baixo fica só o que é fixo, parado, e a arma continua inteira.
- **Qualidade baixa:** sem as fitas da Aurora e sem os raios estalando na cauda da Tempestade. Sobre os hologramas, a arma não ganha partículas.
- **`prefers-reduced-motion`:** sem rastro, cauda, impacto nem faíscas e tremor do disparo; o que vive em volta da arma fica parado, e a tira da loja fica parada no primeiro quadro. A arma continua na mão.

## Como adicionar mais uma arma

1. **Catálogo:** um `item(...)` com `CosmeticType.HERO_WEAPON` em `CosmeticCatalog.java`, com nome e descrição em PT e EN, raridade, preço `0, 0`, `Origin.SHOP` e o herói. O teste do front lê essa linha como texto, então siga o formato das outras.
2. **Dados:** a entrada em `WEAPONS` (`holograms/weapons.js`). `ramp` tem de existir em `vfx/textures.js` e `particles` em `PARTICLES` de `holograms/stage.js`. Use um `air` que já exista; um novo pede entrada em `ROUND` (`engine/plotScene.js`) e em `SHEDS` (`vfx/weapons.js`).
3. **Modelo:** a função em `holograms/model/arsenal.js` e a linha em `ARSENAL`. Arco que não seja `heavy` precisa também de `<id>_arrow`.
4. **Textos:** `shop.weapon.fx.<id>` com `a`, `b` e `c`, em `pt` e `en` (`utils/translationsShop.js`).
5. **Tira da loja:** gerar como abaixo.
6. **Testes:** hoje eles exigem trinta armas, seis por herói, duas de cada raridade, e uma que combine com cada skin. Ajuste `frontend/tests/weapons.test.mjs`, `frontend/tests/weaponShop.test.mjs` e `CosmeticsTest.java`. Depois, `npm test` em `frontend/` e os testes do backend.

## Refazer as tiras da loja

A loja e os decks não carregam a engine: mostram uma tira de 16 quadros por arma, por skin e por herói original, e uma de 12 por tabuleiro (`studio/boardViews.js`, `public/holo/boards/`). Sempre que um modelo, cor ou efeito parado mudar:

```
cd frontend
npm run studio && node scripts/arte/weapons.mjs
```

Para uma só, em outra pasta: `node scripts/arte/weapons.mjs weapon_mago_alma --out=<pasta>` (depois do `npm run studio`).

## Preço e publicação

- Preços simbólicos, a pedido do dono: Épica R$ 4,90, Lendária R$ 7,90 e Mítica R$ 9,90, abaixo dos visuais de herói (R$ 14,90 a R$ 24,90). Mudam em `CosmeticCatalog.java`. Uma arma com preço `0` volta a mostrar "Preço a definir" e não é vendida.
- Cada arma é vendida sozinha, fora dos conjuntos e do pacote de fundador. A cobrança continua desligada.
- São escolhidas só na edição do deck: as que a conta tem (ou provou por um dia) podem ser escolhidas, e as outras mostram o preço.
- O catálogo mora no servidor. Publique a nova versão do servidor **junto** com o front.

## Capturas

As imagens ficam em `docs/arte/baseline/skins-armas/`: cada arma ao lado da original (`antes`), ampliada, com o herói a 75 px e no campo cheio, no computador e no celular, mais os golpes e a loja.

Para ver no estúdio o herói com a arma de sempre, use o nome dele no lugar da arma: `&weapons=guerreiro,mago`.

## Medição

Antes dos escudos e das roupas novas. Campo cheio no estúdio, alternando com e sem armas dos dois lados (30/12/2026, navegador oculto numa máquina 50 a 65% ocupada, então só os números que não dependem dela valem como prova):

| | Sem armas | Amanhecer e Aurora |
| --- | --- | --- |
| Chamadas de desenho, computador | 76 | 76 |
| Triângulos, computador | 199.488 | 202.986 |
| Chamadas de desenho, celular na qualidade baixa | 41 | 41 |
| Triângulos, celular na qualidade baixa | 98.860 | 100.314 |

Com movimento reduzido a engine desenha zero quadros com o campo parado.
