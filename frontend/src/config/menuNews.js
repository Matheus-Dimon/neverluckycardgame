/*
 * The banner of the main menu, one entry per slide: change, add or take out lines here and nothing else.
 * Only what is really in the roadmap (utils/translationsPortal.js), without dates. kind: 'soon' (what is
 * coming) or 'notice' (a word from the game). While an ad may be shown (ads/adRules.js), it takes the place
 * of the notices (menu/NewsBanner.jsx). icon: a name of components/icons.jsx.
 */
export const MENU_NEWS = [
  {
    kind: 'soon', icon: 'gate',
    pt: { title: 'Novos modos e cartas', text: 'Mais jeitos de lutar e mais cartas para o seu deck, que continua na ordem que você montar.' },
    en: { title: 'New modes and cards', text: 'More ways to fight and more cards for your deck, still in the order you build it.' },
  },
  {
    kind: 'soon', icon: 'flag',
    pt: { title: 'Temporadas', text: 'Disputas por temporada, com prêmios só de aparência. Poder não se compra.' },
    en: { title: 'Seasons', text: 'Rivalries by the season, with prizes of looks alone. Power is not for sale.' },
  },
  {
    kind: 'soon', icon: 'shield',
    pt: { title: 'Teste na Play Store', text: 'O teste fechado do NeverLucky na loja do Android está no caminho.' },
    en: { title: 'Play Store test', text: 'The closed test of NeverLucky on the Android store is on its way.' },
  },
  {
    kind: 'soon', icon: 'swords',
    pt: { title: 'Lançamento na Steam', text: 'O calabouço também vai abrir os portões na Steam.' },
    en: { title: 'Launch on Steam', text: 'The dungeon will open its gates on Steam too.' },
  },
  {
    kind: 'notice', icon: 'scroll',
    pt: { title: 'Avisos do reino', text: 'Atualizações e recados do NeverLucky aparecem aqui.' },
    en: { title: 'Word of the realm', text: 'Updates and messages from NeverLucky show up here.' },
  },
]
