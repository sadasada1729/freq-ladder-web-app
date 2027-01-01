const measurementId = 'G-YSL8Y5KMGZ'
const origins = new Set(['https://freq-ladder.web.app', 'https://freq-ladder.firebaseapp.com'])
const operations = ['tone_start', 'tone_pause', 'tone_reset', 'tone_complete']

// No third-party script or consent ping before opt-in. The player never awaits the tag.
export function createMetrics(browser) {
  const { document, location } = browser
  if (!origins.has(location.origin)) return { available: false, setConsent() {} }

  const disableKey = 'ga-disable-' + measurementId
  let enabled = false
  let state = 'idle'
  let configured = false
  const pending = []

  function gtag() {
    browser.dataLayer.push(arguments)
  }

  function configure() {
    if (!enabled || configured) return
    gtag('js', new Date())
    // GA sends a page_view automatically. Do not send URL parameters or fragments.
    gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: location.hostname,
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : '',
    })
    configured = true
    for (const name of pending) gtag('event', name)
    pending.length = 0
  }

  function loadTag() {
    state = 'loading'
    browser.dataLayer ??= []
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    })
    const script = document.createElement('script')
    script.async = true
    script.referrerPolicy = 'origin'
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId
    script.onload = () => {
      state = 'ready'
      configure()
    }
    script.onerror = () => {
      state = 'idle'
      pending.length = 0
    }
    document.head.append(script)
  }

  function setConsent(allowed) {
    if (enabled === allowed && (!allowed || state !== 'idle')) return
    browser[disableKey] = !allowed
    if (state !== 'idle') {
      gtag('consent', 'update', { analytics_storage: allowed ? 'granted' : 'denied' })
    }
    enabled = allowed
    if (!allowed) {
      pending.length = 0
      try {
        for (const name of ['_ga', '_ga_' + measurementId.slice(2)]) {
          document.cookie = name + '=; Max-Age=0; Path=/; Domain=' + location.hostname + '; Secure'
        }
      } catch {
        // Cookie access can be blocked. The opt-out flag above still blocks sending.
      }
    } else if (state === 'idle') {
      loadTag()
    } else if (state === 'ready') {
      configure()
    }
  }

  // Only event names pass through. Drop pending events on withdrawal or load failure.
  for (const name of operations) {
    browser.addEventListener(name, () => {
      if (!enabled) return
      if (configured) gtag('event', name)
      else if (state === 'loading' && pending.length < 50) pending.push(name)
    })
  }
  return { available: true, setConsent }
}
