import { analytics } from '../../utils/analytics'

/*
 * What the portal counts, through the game's own analytics (utils/analytics.js): nothing is sent when
 * the build has analytics off, and no other tracker exists. Only what was done, never who.
 */
export const portalEvents = {
  arrived: (section) => analytics.track('portal_arrival', { section: section || 'top' }),
  play: (where) => analytics.track('portal_play', { where }),
  download: (platform) => analytics.track('portal_download', { platform }),
  voted: () => analytics.track('portal_vote'),
  social: (network) => analytics.track('portal_social', { network }),
}
