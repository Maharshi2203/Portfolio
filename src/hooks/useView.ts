import { useSyncExternalStore } from 'react'

export type View = 'park' | 'quick'

/** The view is kept in the URL so it can be shared: "/" or "/quick". */
export const VIEW_URLS: Record<View, string> = {
  park: import.meta.env.BASE_URL,
  quick: `${import.meta.env.BASE_URL}quick`,
}

function readView(): View {
  return /\/quick\/?$/.test(window.location.pathname) ? 'quick' : 'park'
}

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  return () => window.removeEventListener('popstate', onChange)
}

export function useView(): View {
  return useSyncExternalStore(subscribe, readView)
}

export function goToView(view: View) {
  window.history.pushState(null, '', VIEW_URLS[view])
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo({ top: 0, behavior: 'instant' })
}
