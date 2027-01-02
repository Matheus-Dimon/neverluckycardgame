/* Texts of the shop, the collection and the cosmetics in a match, merged into translations.js. */
export const SHOP_TEXTS = {
  pt: {
    shop: {
      menu: "Loja",
      title: "Loja do Calabouço",
      tab: { shop: "Loja", collection: "Minha coleção" },
      promise: "Tudo aqui é só aparência: nada muda dano, cura, mana, cartas, a ordem do baralho nem o acesso a heróis e à ranqueada. Sem caixas aleatórias: você vê e escolhe o item exato.",
      soonNote: "As compras ainda não estão abertas. Nenhum valor é cobrado nesta tela.",
      appNote: "No app, a loja mostra os itens e a sua coleção, e o que já é seu é escolhido na edição do deck. Compras não são feitas aqui e nada é cobrado nesta tela.",
      soon: "Em breve",
      loading: "Abrindo a loja...",
      emptyCollection: "Você ainda não tem nenhum item. Os que ganhar ou comprar aparecem aqui e na edição dos seus decks.",
      owned: "Já possui",
      free: "Grátis para todos",
      emoteUse: "Use na partida, no botão da máscara",
      slotsUse: "Já liberados em Decks salvos",
      wearing: "Em uso",
      shelf: {
        count: "{{count}} itens",
        one: "1 item",
        owned: "você tem {{count}}",
        from: "a partir de {{price}}",
        support: "Apoio e nome de jogador"
      },
      wearWhere: "A loja é só para ver e comprar. O visual de cada herói é escolhido na edição do deck.",
      toDecks: "Escolher nos decks",
      buy: "Comprar · {{price}}",
      type: {
        CARD_FRAME: "Molduras",
        HERO_SKIN: "Visuais de herói",
        HERO_WEAPON: "Armas de herói",
        BOARD: "Tabuleiros",
        TITLE: "Títulos",
        BADGE: "Selos",
        VICTORY_ANIMATION: "Animações de vitória",
        EMOTE: "Emotes",
        DECK_SLOTS: "Espaços de deck"
      },
      rarity: { COMMON: "Comum", RARE: "Rara", EPIC: "Épica", LEGENDARY: "Lendária", MYTHIC: "Mítica" },
      priceUnset: "Preço a definir",
      weapon: {
        replaces: "Substitui a arma do herói em todos os modos, dos dois lados do campo",
        shield: "O grande escudo muda junto, do mesmo feitio e com a mesma luz",
        fx: {
          weapon_guerreiro_lava: {
            a: "Lava pulsante nas fissuras da lâmina",
            b: "Brasas subindo sem parar",
            c: "Rastro de fogo no arco do golpe"
          },
          weapon_guerreiro_juizo: {
            a: "Núcleo de fogo preso dentro da pedra",
            b: "Faíscas e brasas a cada balanço",
            c: "Impacto com tremor e explosão de brasas"
          },
          weapon_guerreiro_amanhecer: {
            a: "Raios de luz girando atrás da guarda",
            b: "Brilho dourado que varre a lâmina",
            c: "Rastro de luz branca no golpe"
          },
          weapon_mago_abismo: {
            a: "Cristal gigante pulsante",
            b: "Partículas arcanas orbitando a ponta",
            c: "Projétil roxo com cauda luminosa"
          },
          weapon_mago_alma: {
            a: "Alma verde se debatendo no crânio",
            b: "Chamas espectrais pelos olhos",
            c: "Espíritos orbitando o topo do cajado"
          },
          weapon_mago_tempestade: {
            a: "Raios vivos estalando na esfera",
            b: "Nuvens de tempestade em volta do topo",
            c: "Projétil elétrico com cauda de luz"
          },
          weapon_arqueiro_chifre: {
            a: "Corda de fogo tremulando",
            b: "Pontas de chifre em brasa",
            c: "Flecha incendiária com rastro de brasas"
          },
          weapon_arqueiro_muralhas: {
            a: "Engrenagens e braços de cerco detalhados",
            b: "Virote-lança com ponta em brasa",
            c: "Recuo pesado ao disparar"
          },
          weapon_arqueiro_aurora: {
            a: "Gelo translúcido com brilho interno",
            b: "Aurora ondulando entre as pontas",
            c: "Flecha de luz com rastro de neve"
          },
          weapon_guerreiro_frigideira: {
            a: "Ovo que nunca para de fritar",
            b: "Vapor e respingos de gordura a cada balanço",
            c: "Pancada surda que treme o chão"
          },
          weapon_guerreiro_geada: {
            a: "Duas lâminas de geleira translúcida",
            b: "Coração azul que bate entre elas",
            c: "Neve e lascas de gelo no arco do golpe"
          },
          weapon_guerreiro_mangual: {
            a: "Uma estrela rachada na ponta da corrente",
            b: "Labaredas que não apagam nem paradas",
            c: "Queda pesada com explosão de fogo"
          },
          weapon_mago_torre: {
            a: "Torre partida flutuando sobre o cabo",
            b: "Pedras que caem para cima",
            c: "Janelas acesas: alguém ainda mora lá"
          },
          weapon_mago_braseiro: {
            a: "Bacia de carvão vivo entre chifres",
            b: "Brasas subindo sem parar",
            c: "Projétil de fogo com cauda de cinzas"
          },
          weapon_mago_planetario: {
            a: "Sol em miniatura no centro dos anéis",
            b: "Planetas em órbita, cada um no seu tempo",
            c: "Projétil estelar com rastro de estrelas"
          },
          weapon_arqueiro_taverna: {
            a: "Lanternas acesas nas duas pontas",
            b: "Aros de ferro e tábuas de barril",
            c: "Flecha que sai espumando"
          },
          weapon_arqueiro_galhada: {
            a: "Galhada viva com esmeraldas acesas",
            b: "Folhas que caem em volta dele",
            c: "Flecha com rastro de folhas e vaga-lumes"
          },
          weapon_arqueiro_dragoes: {
            a: "Dois dragões de ouro com escamas e asas",
            b: "Um rubi aceso entre as bocas",
            c: "Flecha dourada que deixa moedas no ar"
          },
          weapon_sacerdotisa_sino: {
            a: "Sino de bronze com a viga e a corda",
            b: "Ramos de ouro subindo pelo báculo",
            c: "Raios de luz a cada badalada"
          },
          weapon_sacerdotisa_rosas: {
            a: "Rosa gigante com pétalas acesas por dentro",
            b: "Espinhos do tamanho de um dedo",
            c: "Pétalas caindo e rastro carmim no golpe"
          },
          weapon_sacerdotisa_turibulo: {
            a: "Brasa acesa atrás das janelas do turíbulo",
            b: "Correntes que balançam com ela",
            c: "Incenso e fumaça em volta do báculo"
          },
          weapon_sacerdotisa_lua: {
            a: "Lua crescente com crateras de verdade",
            b: "Estrelas penduradas por fios",
            c: "Projétil de luar com cauda prateada"
          },
          weapon_sacerdotisa_mares: {
            a: "Tridente de coral e prata",
            b: "O mar girando em volta das pontas",
            c: "Jato de maré com espuma no rastro"
          },
          weapon_sacerdotisa_serafim: {
            a: "Seis asas de penas douradas",
            b: "Um olho aceso que olha para o rival",
            c: "Anel de luz e penas caindo no golpe"
          },
          weapon_encantadora_alaude: {
            a: "Costelas de duas madeiras e rosácea acesa",
            b: "Fitas coloridas penduradas no braço",
            c: "Notas de luz saindo das cordas"
          },
          weapon_encantadora_violino: {
            a: "Leque de penas de pavão atrás do violino",
            b: "Máscara dourada sobre as cordas",
            c: "Notas verdes e douradas no ar"
          },
          weapon_encantadora_lira: {
            a: "Cordas de fogo entre dois chifres",
            b: "Brasas que sobem no compasso",
            c: "Acorde em chamas com rastro de cinza"
          },
          weapon_encantadora_bandolim: {
            a: "Corpo cortado de uma estrela",
            b: "Duas estrelas menores em órbita",
            c: "Nota que risca o ar como um cometa"
          },
          weapon_encantadora_harpa: {
            a: "Harpa de gelo mais alta que ela",
            b: "Aurora ondulando entre as cordas",
            c: "Neve e luz verde a cada acorde"
          },
          weapon_encantadora_violoncelo: {
            a: "Cordas que são raios vivos",
            b: "Uma nuvem de tempestade sobre a voluta",
            c: "Acorde elétrico que estala no alvo"
          }
        }
      },
      peek: {
        title: "Como fica na partida",
        ownPortrait: "Retrato próprio, desenhado só para este visual",
        palette: "O retrato do herói em outra paleta de cores",
        dress: {
          skin_guerreiro_inverno: "Panela congelada com cristais, manto de neve nos ombros e escudo de gelo",
          skin_guerreiro_solar: "Elmo do sol, armadura clara e escudo com o sol em relevo",
          skin_guerreiro_cinzas: "Elmo de ferro fundido, manto de carvão em brasa e escudo rachado de fogo",
          skin_mago_cinzas: "Barba em chamas, coroa de galhos queimados e cajado que virou braseiro",
          skin_arqueiro_cinzas: "Crista de fogo, máscara de ferro e aljava em chamas",
          skin_arqueiro_ouro: "Coroa de louros, asas e placas de ouro, capuz e capa carmim",
          skin_arqueiro_esmeralda: "Galhada viva, armadura de folhas, aljava acesa e uma árvore de luz atrás dele",
          skin_mago_sombra: "Capuz vazio com chifres, barba de fumaça e um eclipse no alto do cajado",
          skin_mago_astral: "Lua no alto do capuz, manto de estrelas e um planetário no cajado",
          skin_sacerdotisa_rosas: "Hábito carmim, coroa de rosas e um báculo que dá flor",
          skin_sacerdotisa_mares: "Coroa de coral, cabelo de maré e o tridente do templo submerso",
          skin_sacerdotisa_cinzas: "Hábito queimado, coroa de ferro em brasa e um turíbulo aceso na corrente",
          skin_encantadora_baile: "Vestido de pavão, máscara dourada e um violino envernizado",
          skin_encantadora_aurora: "Cabelo branco, coroa de gelo e uma harpa com a aurora nas cordas",
          skin_encantadora_cinzas: "Vestido de fuligem com a barra em brasa e uma lira de ferro com cordas de fogo"
        },
        frame: "Moldura {{rarity}}: {{look}}",
        rim: {
          COMMON: "borda e gemas de pedra",
          RARE: "borda e gemas azuis",
          EPIC: "borda e gemas roxas",
          LEGENDARY: "gemas de ouro e borda na cor da aura",
          MYTHIC: "gemas carmesim e borda em ouro"
        },
        sheen: "Um brilho atravessa o retrato, a borda respira em luz e as gemas dos cantos piscam",
        particles: "Luz própria girando atrás do retrato e partículas em volta dele",
        aura: "Raios de luz atrás do retrato, um clarão em estrela na moldura e um reflexo que corre pelo nicho do herói",
        entrance: "No começo da partida o retrato entra girando, com um clarão",
        gesture: "O gesto do poder ({{power}}) com o novo visual",
        spell: "Poderes com efeito próprio: a luz se junta no herói, o disparo deixa um rastro de partículas e explode no alvo com anéis de choque",
        hologram: "O holograma 3D do herói, de corpo inteiro, e os das suas unidades, na luz deste visual e com partículas próprias",
        looksOnly: "Só aparência: o poder e o dano continuam os mesmos."
      },
      origin: {
        SHOP: "Fora da loja",
        PASS: "Vem com o passe de temporada",
        FOUNDER: "Vem com o pacote de fundador",
        SUPPORTER: "Vem com o apoio ao jogo",
        EVENT: "Prêmio de evento"
      }
    },
    emotes: {
      title: "Emotes",
      mute: "Não ver os emotes do rival",
      unmute: "Voltar a ver os emotes do rival",
      free: { emote_aceno: "Aceno", emote_aplauso: "Aplauso", emote_reverencia: "Reverência" }
    },
    checkout: {
      title: "Comprar com Pix",
      close: "Fechar",
      testMode: "MODO DE TESTE: este Pix não cobra nada e não pode ser pago.",
      pixOnly: "Pix, em reais",
      how: "Você recebe um código Pix válido por 30 minutos. O item fica seu quando o banco confirmar o pagamento ao nosso servidor, em geral em segundos.",
      email: "E-mail para o recibo",
      emailFromAccount: "O e-mail da sua conta. Pode trocar só para este recibo.",
      emailWhy: "O recibo vai para ele. O provedor de pagamento também pede um e-mail.",
      generate: "Gerar Pix",
      creating: "Gerando...",
      retry: "Tentar de novo",
      orderNumber: "Pedido",
      qrAlt: "QR Code do Pix",
      noQr: "Use o código abaixo no app do seu banco (Pix copia e cola).",
      copyPaste: "Pix copia e cola",
      copy: "Copiar código",
      copied: "Copiado",
      waiting: "Aguardando a confirmação do banco. Pode deixar esta janela aberta.",
      expiresIn: "Vence em {{time}}",
      paid: "Pagamento confirmado",
      granted: "Já é seu:",
      whereToEquip: "Escolha em Decks, no botão Editar visual. Guarde o número do pedido para o suporte.",
      toCollection: "Ver minha coleção",
      newPix: "Gerar outro Pix",
      providerDown: "O provedor de pagamento não respondeu. Nada foi cobrado. Tente de novo em instantes.",
      status: {
        EXPIRED: "Este Pix venceu sem pagamento. Nada foi cobrado.",
        CANCELED: "Este pagamento foi cancelado ou recusado. Nada foi cobrado.",
        REFUNDED: "Este pedido foi reembolsado; os itens dele foram retirados."
      }
    },
    sets: {
      title: "Conjuntos",
      text: "Visual, moldura e tabuleiro nas mesmas cores, por menos do que os três separados. Cada peça também é vendida sozinha.",
      apart: "Separados: {{price}}",
      has: "Você já tem {{count}} de {{total}} peças: o preço do conjunto continua o mesmo.",
      names: {
        set_solar: "Conjunto Solar",
        set_astral: "Conjunto Astral",
        set_esmeralda: "Conjunto Esmeralda",
        set_inverno: "Conjunto do Inverno",
        set_sombras: "Conjunto das Sombras",
        set_ouro: "Conjunto do Tesouro",
        set_rosas: "Conjunto das Rosas",
        set_mares: "Conjunto das Marés",
        set_baile: "Conjunto do Baile",
        set_aurora: "Conjunto da Aurora"
      }
    },
    founder: {
      title: "Pacote de Fundador",
      text: "Para quem quer apoiar o NeverLucky desde o começo. Só aparência, como tudo na loja.",
      credits: "Seu nome nos créditos dos fundadores",
      count: "{{count}} fundador(es) até agora",
      remaining: "Restam {{count}} de {{limit}}",
      startsOn: "À venda a partir de {{date}}",
      endsOn: "À venda até {{date}}",
      noEnd: "Sem data para sair da loja por enquanto",
      notOnSale: "Fora de venda",
      youAre: "Você é fundador",
      seeCredits: "Ver os créditos"
    },
    orders: {
      title: "Meus pedidos",
      help: "Para falar com o suporte sobre uma compra, informe o número do pedido.",
      adminTitle: "Administração",
      adminOpen: "Abrir pedidos",
      status: {
        CREATED: "Criado",
        PENDING: "Aguardando pagamento",
        PAID: "Pago",
        EXPIRED: "Vencido",
        CANCELED: "Cancelado",
        REFUNDED: "Reembolsado"
      }
    },
    cosmetics: {
      deckPile: "Cartas no baralho",
      handPile: "Cartas na mão"
    },
    server: {
      "Item not owned": "Você não possui esse item",
      "Unknown item": "Esse item não existe mais",
      "Admins only": "Só administradores",
      "Shop closed": "As compras estão fechadas agora. Nada foi cobrado.",
      "Already owned": "Você já tem isso",
      "Not for sale": "Isso não está à venda agora",
      "Sold out": "Esgotado",
      "Only Pix in reais for now": "Por enquanto só aceitamos Pix, em reais",
      "Email required for the receipt": "Informe um e-mail para o recibo",
      "Invalid email": "E-mail inválido",
      "Payment provider unavailable": "O provedor de pagamento não respondeu. Nada foi cobrado. Tente de novo.",
      "Order not found": "Pedido não encontrado"
    }
  },
  en: {
    shop: {
      menu: "Shop",
      title: "Dungeon Shop",
      tab: { shop: "Shop", collection: "My collection" },
      promise: "Everything here is looks only: nothing changes damage, healing, mana, cards, the order of the deck or access to heroes and ranked. No random boxes: you see and pick the exact item.",
      soonNote: "Purchases are not open yet. Nothing is charged on this screen.",
      appNote: "In the app, the shop shows the items and your collection, and what is yours is chosen when editing a deck. Nothing is bought here and nothing is charged on this screen.",
      soon: "Coming soon",
      loading: "Opening the shop...",
      emptyCollection: "You have no items yet. The ones you earn or buy show up here and when editing your decks.",
      owned: "Owned",
      free: "Free for everyone",
      emoteUse: "Use it in a match, on the mask button",
      slotsUse: "Already open in Saved decks",
      wearing: "In use",
      shelf: {
        count: "{{count}} items",
        one: "1 item",
        owned: "you have {{count}}",
        from: "from {{price}}",
        support: "Support and player name"
      },
      wearWhere: "The shop is only for seeing and buying. The look of each hero is chosen when editing a deck.",
      toDecks: "Choose in the decks",
      buy: "Buy · {{price}}",
      type: {
        CARD_FRAME: "Frames",
        HERO_SKIN: "Hero looks",
        HERO_WEAPON: "Hero weapons",
        BOARD: "Boards",
        TITLE: "Titles",
        BADGE: "Seals",
        VICTORY_ANIMATION: "Victory animations",
        EMOTE: "Emotes",
        DECK_SLOTS: "Deck slots"
      },
      rarity: { COMMON: "Common", RARE: "Rare", EPIC: "Epic", LEGENDARY: "Legendary", MYTHIC: "Mythic" },
      priceUnset: "Price to be set",
      weapon: {
        replaces: "Replaces the hero's weapon in every mode, on both sides of the field",
        shield: "The great shield changes with it, of the same make and the same light",
        fx: {
          weapon_guerreiro_lava: {
            a: "Pulsing lava in the cracks of the blade",
            b: "Embers that never stop rising",
            c: "A trail of fire along the arc of the swing"
          },
          weapon_guerreiro_juizo: {
            a: "A core of fire trapped inside the stone",
            b: "Sparks and embers at every swing",
            c: "A blow that shakes the ground and bursts into embers"
          },
          weapon_guerreiro_amanhecer: {
            a: "Rays of light turning behind the guard",
            b: "A golden gleam that sweeps the blade",
            c: "A trail of white light on the swing"
          },
          weapon_mago_abismo: {
            a: "A giant pulsing crystal",
            b: "Arcane particles orbiting the tip",
            c: "A purple bolt with a glowing tail"
          },
          weapon_mago_alma: {
            a: "A green soul thrashing inside the skull",
            b: "Ghostly flames from its eyes",
            c: "Spirits orbiting the head of the staff"
          },
          weapon_mago_tempestade: {
            a: "Living lightning crackling in the sphere",
            b: "Storm clouds around the head",
            c: "An electric bolt with a tail of light"
          },
          weapon_arqueiro_chifre: {
            a: "A flickering string of fire",
            b: "Smouldering horn tips",
            c: "A burning arrow that leaves a trail of embers"
          },
          weapon_arqueiro_muralhas: {
            a: "Detailed gears and siege arms",
            b: "A lance-sized bolt with a smouldering tip",
            c: "A heavy recoil on every shot"
          },
          weapon_arqueiro_aurora: {
            a: "Translucent ice glowing from within",
            b: "An aurora rippling between the tips",
            c: "An arrow of light with a trail of snow"
          },
          weapon_guerreiro_frigideira: {
            a: "An egg that never stops frying",
            b: "Steam and spatter at every swing",
            c: "A dull thud that shakes the floor"
          },
          weapon_guerreiro_geada: {
            a: "Two blades of see-through glacier",
            b: "A blue heart beating between them",
            c: "Snow and splinters of ice on the swing"
          },
          weapon_guerreiro_mangual: {
            a: "A cracked star at the end of a chain",
            b: "Flames that do not go out even at rest",
            c: "A heavy fall that bursts into fire"
          },
          weapon_mago_torre: {
            a: "A broken tower floating over the shaft",
            b: "Stones that fall upwards",
            c: "Lit windows: somebody still lives there"
          },
          weapon_mago_braseiro: {
            a: "A bowl of live coals between horns",
            b: "Embers rising all the time",
            c: "A bolt of fire with a tail of ash"
          },
          weapon_mago_planetario: {
            a: "A miniature sun in the middle of the rings",
            b: "Planets in orbit, each in its own time",
            c: "A star bolt that leaves stars behind"
          },
          weapon_arqueiro_taverna: {
            a: "Lit lanterns at both tips",
            b: "Iron hoops and barrel staves",
            c: "An arrow that leaves foaming"
          },
          weapon_arqueiro_galhada: {
            a: "Living antlers with lit emeralds",
            b: "Leaves falling around it",
            c: "An arrow with a trail of leaves and fireflies"
          },
          weapon_arqueiro_dragoes: {
            a: "Two golden dragons with scales and wings",
            b: "A lit ruby between their jaws",
            c: "A golden arrow that leaves coins in the air"
          },
          weapon_sacerdotisa_sino: {
            a: "A bronze bell with its beam and rope",
            b: "Golden leaves climbing the crozier",
            c: "Rays of light at every toll"
          },
          weapon_sacerdotisa_rosas: {
            a: "A giant rose, its petals lit from within",
            b: "Thorns as long as a finger",
            c: "Falling petals and a crimson trail"
          },
          weapon_sacerdotisa_turibulo: {
            a: "Embers burning behind the censer windows",
            b: "Chains that sway along with her",
            c: "Incense and smoke around the crozier"
          },
          weapon_sacerdotisa_lua: {
            a: "A crescent moon with real craters",
            b: "Stars hanging by threads",
            c: "A moonlight bolt with a silver tail"
          },
          weapon_sacerdotisa_mares: {
            a: "A trident of coral and silver",
            b: "The sea going round its prongs",
            c: "A jet of tide with foam in its trail"
          },
          weapon_sacerdotisa_serafim: {
            a: "Six wings of golden feathers",
            b: "A lit eye that looks at the rival",
            c: "A ring of light and falling feathers"
          },
          weapon_encantadora_alaude: {
            a: "Ribs of two woods and a lit sound hole",
            b: "Coloured ribbons hanging from its neck",
            c: "Notes of light leaving the strings"
          },
          weapon_encantadora_violino: {
            a: "A fan of peacock feathers behind the violin",
            b: "A golden mask over the strings",
            c: "Green and golden notes in the air"
          },
          weapon_encantadora_lira: {
            a: "Strings of fire between two horns",
            b: "Embers that rise on the beat",
            c: "A chord in flames with a trail of ash"
          },
          weapon_encantadora_bandolim: {
            a: "A body cut from a star",
            b: "Two smaller stars in orbit",
            c: "A note that crosses the air like a comet"
          },
          weapon_encantadora_harpa: {
            a: "A harp of ice taller than she is",
            b: "The aurora waving between the strings",
            c: "Snow and green light at every chord"
          },
          weapon_encantadora_violoncelo: {
            a: "Strings that are living lightning",
            b: "A storm cloud over its scroll",
            c: "An electric chord that cracks on the target"
          }
        }
      },
      peek: {
        title: "How it looks in a match",
        ownPortrait: "A portrait of its own, drawn only for this look",
        palette: "The hero's portrait in another palette",
        dress: {
          skin_guerreiro_inverno: "A frozen pot with crystals, a mantle of snow on the shoulders and a shield of ice",
          skin_guerreiro_solar: "The helmet of the sun, pale armour and a shield with the sun in relief",
          skin_guerreiro_cinzas: "A cast iron helmet, a mantle of burning coal and a shield cracked by fire",
          skin_mago_cinzas: "A beard in flames, a crown of burnt branches and a staff turned into a brazier",
          skin_arqueiro_cinzas: "A crest of fire, an iron mask and a quiver in flames",
          skin_arqueiro_ouro: "A crown of laurels, wings and plates of gold, a crimson hood and cape",
          skin_arqueiro_esmeralda: "Living antlers, an armour of leaves, a glowing quiver and a tree of light behind him",
          skin_mago_sombra: "An empty hood with horns, a beard of smoke and an eclipse on top of the staff",
          skin_mago_astral: "A moon on top of the hood, a mantle of stars and an orrery on the staff",
          skin_sacerdotisa_rosas: "A crimson habit, a crown of roses and a crozier in flower",
          skin_sacerdotisa_mares: "A coral crown, hair like the tide and the trident of the sunken temple",
          skin_sacerdotisa_cinzas: "A burnt habit, a crown of glowing iron and a lit censer on its chain",
          skin_encantadora_baile: "A peacock gown, a golden mask and a varnished violin",
          skin_encantadora_aurora: "White hair, a crown of ice and a harp strung with the aurora",
          skin_encantadora_cinzas: "A gown of soot with a smouldering hem and an iron lyre with strings of fire"
        },
        frame: "{{rarity}} frame: {{look}}",
        rim: {
          COMMON: "stone rim and gems",
          RARE: "blue rim and gems",
          EPIC: "purple rim and gems",
          LEGENDARY: "gold gems and a rim in the aura's colour",
          MYTHIC: "crimson gems and a gold rim"
        },
        sheen: "A gleam crosses the portrait, the rim breathes light and the corner gems glint",
        particles: "Its own light turning behind the portrait and particles around it",
        aura: "Rays of light behind the portrait, a star flash on the frame and a shine running across the hero's niche",
        entrance: "When the match starts the portrait turns in, with a flash",
        gesture: "The power's gesture ({{power}}) in the new look",
        spell: "Powers with their own effect: light gathers on the hero, the shot leaves a trail of particles and bursts on the target in shock rings",
        hologram: "The hero's full-body 3D hologram, and your units' ones, in this look's light and with its own particles",
        looksOnly: "Looks only: the power and its damage stay the same."
      },
      origin: {
        SHOP: "Out of the shop",
        PASS: "Comes with the season pass",
        FOUNDER: "Comes with the founder pack",
        SUPPORTER: "Comes with supporting the game",
        EVENT: "Event prize"
      }
    },
    emotes: {
      title: "Emotes",
      mute: "Hide the rival's emotes",
      unmute: "Show the rival's emotes again",
      free: { emote_aceno: "Wave", emote_aplauso: "Applause", emote_reverencia: "Bow" }
    },
    checkout: {
      title: "Buy with Pix",
      close: "Close",
      testMode: "TEST MODE: this Pix charges nothing and cannot be paid.",
      pixOnly: "Pix, in Brazilian reais",
      how: "You get a Pix code valid for 30 minutes. The item is yours when the bank confirms the payment to our server, usually within seconds.",
      email: "E-mail for the receipt",
      emailFromAccount: "Your account's e-mail. You can change it just for this receipt.",
      emailWhy: "The receipt goes there. The payment provider also asks for an e-mail.",
      generate: "Generate Pix",
      creating: "Generating...",
      retry: "Try again",
      orderNumber: "Order",
      qrAlt: "Pix QR code",
      noQr: "Use the code below in your bank's app (Pix copy and paste).",
      copyPaste: "Pix copy and paste",
      copy: "Copy code",
      copied: "Copied",
      waiting: "Waiting for the bank to confirm. You can keep this window open.",
      expiresIn: "Expires in {{time}}",
      paid: "Payment confirmed",
      granted: "Now yours:",
      whereToEquip: "Choose it in Decks, on the Edit look button. Keep the order number for support.",
      toCollection: "See my collection",
      newPix: "Generate another Pix",
      providerDown: "The payment provider did not answer. Nothing was charged. Try again in a moment.",
      status: {
        EXPIRED: "This Pix expired unpaid. Nothing was charged.",
        CANCELED: "This payment was canceled or refused. Nothing was charged.",
        REFUNDED: "This order was refunded; its items were taken back."
      }
    },
    sets: {
      title: "Sets",
      text: "A hero look, a frame and a board in the same colours, for less than the three apart. Each piece is also sold alone.",
      apart: "Apart: {{price}}",
      has: "You already own {{count}} of {{total}} pieces: the price of the set stays the same.",
      names: {
        set_solar: "Solar Set",
        set_astral: "Astral Set",
        set_esmeralda: "Emerald Set",
        set_inverno: "Winter Set",
        set_sombras: "Shadow Set",
        set_ouro: "Treasure Set",
        set_rosas: "Rose Set",
        set_mares: "Tide Set",
        set_baile: "Masquerade Set",
        set_aurora: "Aurora Set"
      }
    },
    founder: {
      title: "Founder Pack",
      text: "For those who want to support NeverLucky from the start. Looks only, like everything in the shop.",
      credits: "Your name in the founders' credits",
      count: "{{count}} founder(s) so far",
      remaining: "{{count}} of {{limit}} left",
      startsOn: "On sale from {{date}}",
      endsOn: "On sale until {{date}}",
      noEnd: "No date to leave the shop for now",
      notOnSale: "Not on sale",
      youAre: "You are a founder",
      seeCredits: "See the credits"
    },
    orders: {
      title: "My orders",
      help: "To ask support about a purchase, give the order number.",
      adminTitle: "Administration",
      adminOpen: "Open orders",
      status: {
        CREATED: "Created",
        PENDING: "Waiting for payment",
        PAID: "Paid",
        EXPIRED: "Expired",
        CANCELED: "Canceled",
        REFUNDED: "Refunded"
      }
    },
    cosmetics: {
      deckPile: "Cards in the deck",
      handPile: "Cards in hand"
    },
    server: {
      "Item not owned": "You do not own that item",
      "Unknown item": "That item no longer exists",
      "Admins only": "Admins only",
      "Shop closed": "Purchases are closed right now. Nothing was charged.",
      "Already owned": "You already have this",
      "Not for sale": "This is not on sale now",
      "Sold out": "Sold out",
      "Only Pix in reais for now": "For now we only take Pix, in Brazilian reais",
      "Email required for the receipt": "Give an e-mail for the receipt",
      "Invalid email": "Invalid e-mail",
      "Payment provider unavailable": "The payment provider did not answer. Nothing was charged. Try again.",
      "Order not found": "Order not found"
    }
  }
};
