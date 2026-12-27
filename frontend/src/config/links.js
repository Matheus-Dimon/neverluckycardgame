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
  steam: '', // the game's store page, once it is there
  support: '', // Apoia.se, Ko-fi...
}

/*
 * The handle planned for every network, so whoever creates the profiles uses the same one. It is
 * never shown as an address: a network stays "coming soon" until its real link is above.
 */
export const PLANNED_HANDLE = 'neverluckycardgame'

/*
 * Where the game is downloaded. windows: always the newest installer of the GitHub releases, which
 * .github/workflows/desktop.yml publishes. apk: the Android beta, installed outside the Play Store
 * (the phone asks to allow an unknown source). play: the game's page on Google Play, once it is there
 * (https://play.google.com/store/apps/details?id=com.neverlucky.cardgame); empty is "coming soon" on
 * the portal and not shown elsewhere. The Steam page goes in COMMUNITY_LINKS.steam.
 */
export const DOWNLOAD_LINKS = {
  windows: 'https://github.com/Matheus-Dimon/neverluckycardgame/releases/latest/download/NeverLucky-Setup.exe',
  apk: 'https://github.com/Matheus-Dimon/neverluckycardgame/raw/apk/NeverLucky.apk',
  play: '',
}
