import { embedded } from './assetPath'
interface InstallPrompt extends Event {
  prompt: () => Promise<{ outcome: string }>
}
export const offline: {
  status: 'off' | 'saving' | 'cached' | 'failed' | 'packaged'
  install?: InstallPrompt
  version: string
} = { status: embedded ? 'packaged' : 'off', version: '' }
export function prepareOffline(update: () => void) {
  const events = new AbortController()
  const { signal } = events
  const network = () => update()
  window.addEventListener('online', network, { signal })
  window.addEventListener('offline', network, { signal })
  window.addEventListener(
    'beforeinstallprompt',
    e => {
      e.preventDefault()
      offline.install = e as InstallPrompt
      update()
    },
    { signal },
  )
  window.addEventListener(
    'appinstalled',
    () => {
      offline.install = undefined
      update()
    },
    { signal },
  )
  if (
    !embedded &&
    location.protocol !== 'file:' &&
    import.meta.env.PROD &&
    window.isSecureContext &&
    'serviceWorker' in navigator
  ) {
    offline.status = 'saving'
    const sync = () => navigator.serviceWorker.controller?.postMessage('offline-status')
    navigator.serviceWorker.addEventListener('controllerchange', sync, { signal })
    navigator.serviceWorker.addEventListener(
      'message',
      e => {
        if (
          e.data?.type === 'cache-version' &&
          typeof e.data.version === 'string' &&
          e.data.version.startsWith('solar-observatory-')
        ) {
          offline.status = 'cached'
          offline.version = e.data.version.slice(-8)
          update()
        }
      },
      { signal },
    )
    const timer = window.setTimeout(() => {
      if (offline.status === 'saving') {
        offline.status = 'failed'
        update()
      }
    }, 45000)
    signal.addEventListener('abort', () => clearTimeout(timer))
    navigator.serviceWorker
      .register('/observatory-sw.js', { scope: '/', updateViaCache: 'none' })
      .then(() => navigator.serviceWorker.ready)
      .then(sync)
      .catch(() => {
        offline.status = 'failed'
        update()
      })
  }
  return () => events.abort()
}
