import React from 'react'
import ReactDOM from 'react-dom/client'

import App from './App.tsx'
import { markTouchInput } from './controllers'
import { SpaceDoorProvider } from './components/ui/SpaceDoor'
import { ASSAULT_ICON_PATH, REBORNS_ICONS, TRANS_AM_ICON_PATH, LIFTER_ICON_PATH, DRAGOON_ICON_PATH, FULL_BURST_ICON_PATH, MECH_SPECIALS_PATH } from './components/games/raid/mechArtwork'
import { getPublicAssetUrl } from './components/games/sound'
import { prepareAndroidAssets } from './androidAssetDownload'

import './index.css'
import './game-ui.css'
import './landscape-ui.css'
import './coop-ui.css'
import './compact-screens.css'
import './flightDeckUpdate.css'

const root = document.getElementById('root')!

// Keep keyboard and controller focus visible through programmatic focus changes.
document.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'touch' || event.pointerType === 'pen') markTouchInput()
  if (event.isTrusted) document.documentElement.dataset.menuInput = 'pointer'
}, true)
document.addEventListener('keydown', (event) => {
  if (event.isTrusted) document.documentElement.dataset.menuInput = 'navigation'
}, true)

// CSS image URLs must be absolute before insertion into a custom property.
// A relative url("./assets/ui/...") can otherwise be interpreted relative to
// the generated /assets/*.css stylesheet instead of the app document, producing
// /assets/assets/ui/... (404) on Netlify and packaged Android WebView.
// Resolve once against the actual document base; this also supports Electron
// file:// and deployment under a subdirectory.
function getUiArtworkCssUrl(path: string) {
  const assetUrl = new URL(getPublicAssetUrl(path), document.baseURI).href
  return `url("${assetUrl}")`
}

root.style.setProperty('--ui-hangar-art', getUiArtworkCssUrl('assets/ui/orbital-hangar-v1.png'))
root.style.setProperty('--ui-full-burst', getUiArtworkCssUrl(FULL_BURST_ICON_PATH))
REBORNS_ICONS.forEach((url,i)=>root.style.setProperty('--ui-reborns-'+['cannon','gundam','burst'][i],getUiArtworkCssUrl(url)))
root.style.setProperty('--ui-trans-am', getUiArtworkCssUrl(TRANS_AM_ICON_PATH))
root.style.setProperty('--ui-lifter', getUiArtworkCssUrl(LIFTER_ICON_PATH))
root.style.setProperty('--ui-assault', getUiArtworkCssUrl(ASSAULT_ICON_PATH))
root.style.setProperty('--ui-dragoons', getUiArtworkCssUrl(DRAGOON_ICON_PATH))
root.style.setProperty('--ui-mech-specials', getUiArtworkCssUrl(MECH_SPECIALS_PATH))
root.style.setProperty('--ui-console-texture', getUiArtworkCssUrl('assets/ui/console-plate-v1.png'))

void prepareAndroidAssets().then(() => {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <SpaceDoorProvider><App /></SpaceDoorProvider>
    </React.StrictMode>,
  )
})

function isAndroidWebView() {
  if (typeof navigator === 'undefined') return false
  const userAgent = navigator.userAgent.toLowerCase()
  return userAgent.includes('; wv') || userAgent.includes('version/4.0 chrome')
}

if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  window.isSecureContext &&
  (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
) {
  if (isAndroidWebView()) {
    window.addEventListener('load', () => {
      void navigator.serviceWorker.getRegistrations()
        .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
        .catch((error) => {
          console.warn('Service worker cleanup failed:', error)
        })
    })
  } else {
    window.addEventListener('load', () => {
      void import('virtual:pwa-register')
        .then(({ registerSW }) => {
          registerSW({
            immediate: true,
            onRegisterError(error) {
              console.warn('Service worker registration failed:', error)
            },
          })
        })
        .catch((error) => {
          console.warn('PWA registration module failed:', error)
        })
    })
  }
}
