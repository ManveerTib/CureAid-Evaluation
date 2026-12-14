import "@fontsource-variable/atkinson-hyperlegible-next/index.css";   // self-hosted (OFL); no request to Google
import "@fontsource-variable/manrope/index.css";   // wordmark font (self-hosted, OFL)
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './cureaid/App.jsx'
import { DEMO } from './demo/mode.js'
import { installLinkGuard } from './demo/guard.js'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Service worker only in production builds, so the dev server never serves stale code.
// Skipped inside Capacitor, where assets are already bundled with the native app.
// The evaluation build never installs a service worker: it must not cache anything or share a cache with the production site.
if (DEMO) installLinkGuard()
if (!DEMO && import.meta.env.PROD && 'serviceWorker' in navigator && !window.Capacitor) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  })
}
