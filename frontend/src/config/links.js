/*
 * Community and support links: this is the only place they are written. An empty one is not shown,
 * and with all empty the block does not appear at all. Never put an address here that you do not own.
 * Only the public address of each profile goes here (the Discord one is a permanent invite).
 * They appear on the home page, the main menu and the account screen; never during a match.
 */
export const COMMUNITY_LINKS = {
  discord: '',
  instagram: '',
  facebook: '',
  youtube: '',
  x: '',
  tiktok: '',
  support: '', // Apoia.se, Ko-fi...
}

/*
 * Where the game is downloaded. windows: always the newest installer of the GitHub releases, which
 * .github/workflows/desktop.yml publishes. play: the game's page on Google Play, once it is there
 * (https://play.google.com/store/apps/details?id=com.neverlucky.cardgame); empty is not shown.
 */
export const DOWNLOAD_LINKS = {
  windows: 'https://github.com/Matheus-Dimon/neverluckycardgame/releases/latest/download/NeverLucky-Setup.exe',
  play: '',
}
