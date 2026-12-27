import { PUBLIC_SITE_URL } from '../../native/platform'

/*
 * The title, description and canonical address of each address of the portal (/portal, /news,
 * /roadmap, /download; "/" counts as the portal), in the language in use. index.html has the
 * portal's own for those who read the page without running it; this keeps them right for each route.
 */
export const ROUTE_PATHS = { home: '/', portal: '/portal', news: '/news', roadmap: '/roadmap', download: '/download' }

function meta(selector, attribute, name) {
  let element = document.head.querySelector(selector)
  if (!element) {
    element = document.createElement(attribute === 'rel' ? 'link' : 'meta')
    element.setAttribute(attribute, name)
    document.head.appendChild(element)
  }
  return element
}

/** Sets the head for a route of the portal; t: the texts (portal.seo.*). */
export function setPortalHead(route, t) {
  if (typeof document === 'undefined') return
  const key = route === 'home' || !ROUTE_PATHS[route] ? 'portal' : route
  const title = t(`portal.seo.${key}.title`)
  const description = t(`portal.seo.${key}.description`)
  const url = `${PUBLIC_SITE_URL}${ROUTE_PATHS[route] || '/'}`
  document.title = title
  meta('meta[name="description"]', 'name', 'description').setAttribute('content', description)
  meta('meta[property="og:title"]', 'property', 'og:title').setAttribute('content', title)
  meta('meta[property="og:description"]', 'property', 'og:description').setAttribute('content', description)
  meta('meta[property="og:url"]', 'property', 'og:url').setAttribute('content', url)
  meta('meta[name="twitter:title"]', 'name', 'twitter:title').setAttribute('content', title)
  meta('meta[name="twitter:description"]', 'name', 'twitter:description').setAttribute('content', description)
  meta('link[rel="canonical"]', 'rel', 'canonical').setAttribute('href', url)
}
