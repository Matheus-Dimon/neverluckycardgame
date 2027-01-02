/*
 * The heroes as the portal shows them: their pixel portrait (PixelArt.jsx), name, story and
 * line, in Portuguese (tr() translates them, as everywhere). A copy of what utils/constants.js says,
 * in the order of the menu (MenuHeroes.jsx), so the portal does not download the cards that file brings; tests/portal.test.mjs keeps the two equal.
 */
export const HERO_FACES = [
  {
    id: 'WARRIOR', portrait: 'guerreiro', mood: 'smug', name: 'Sir Godofredo',
    story: 'Usa uma panela como elmo desde que a taverna lhe negou o segundo prato. Nunca perdeu uma briga, embora várias tenham discordado.',
    quote: 'Plano? O plano é a minha testa!',
  },
  {
    id: 'PRIESTESS', portrait: 'sacerdotisa', mood: 'calm', name: 'Irmã Serafina',
    story: 'Entrou no convento pelo silêncio e foi posta no sino. Já benzeu exércitos, pontes e uma galinha que hoje se recusa a morrer.',
    quote: 'Fique quieto. Milagre também arde.',
  },
  {
    id: 'MAGE', portrait: 'mago', mood: 'calm', name: 'Zebedelfo',
    story: 'Estuda o fogo há duzentos anos e a barba ainda não se apagou. Três torres já levaram o seu nome; nenhuma continua de pé.',
    quote: 'Calma, era exatamente isso que devia explodir.',
  },
  {
    id: 'ENCHANTRESS', portrait: 'encantadora', mood: 'smug', name: 'Lira Semitom',
    story: 'Afina a harpa com o grito dos inimigos, porque a nota é sempre a mesma. Foi expulsa de onze cortes; nove ainda cantam o refrão.',
    quote: 'Essa é nova. Vocês vão morrer de ouvir.',
  },
  {
    id: 'ARCHER', portrait: 'arqueiro', mood: 'happy', name: 'Dom Robinaldo',
    story: 'Sempre acerta o alvo, desde que lhe contem depois qual era. A flecha no chapéu é dele mesmo, e ele prefere não falar disso.',
    quote: 'Duas flechas: uma é talento, a outra é garantia.',
  },
]
