/*
 * The animation studio (?studio) exists only in the build of its own, `npm run studio`
 * (vite build --mode studio). In the production build MODE is 'production': this is false there,
 * and everything behind it is left out of the bundle.
 */
export const STUDIO = import.meta.env.MODE === 'studio' && typeof window !== 'undefined' && !!window.location && new URLSearchParams(window.location.search).has('studio')
