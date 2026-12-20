import React, { useEffect, useRef } from 'react'

let script = null

/** Google's script, once, and only when the first allowed and answered banner is on screen. */
function loadScript(client) {
  if (script) return
  script = document.createElement('script')
  script.async = true
  script.crossOrigin = 'anonymous'
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`
  script.onerror = () => { script.remove(); script = null } // blocked or offline: the space stays empty
  document.head.appendChild(script)
}

/** One AdSense unit, at the size of the banner. A new one for each screen that shows it. */
export default function AdSenseSlot({ provider, personalized, size }) {
  const asked = useRef(false)

  useEffect(() => {
    if (asked.current) return
    asked.current = true
    const queue = (window.adsbygoogle = window.adsbygoogle || [])
    queue.requestNonPersonalizedAds = personalized ? 0 : 1
    loadScript(provider.client)
    try { queue.push({}) } catch { /* the ad fails alone, the game goes on */ }
  }, [])

  return (
    <ins className="adsbygoogle" style={{ display: 'inline-block', width: size.width, height: size.height }}
      data-ad-client={provider.client} data-ad-slot={provider.slot} data-adtest={provider.test ? 'on' : undefined} />
  )
}
