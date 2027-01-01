import type { Graphics, Quality } from '../store/useParkStore'

/**
 * Why the 3D park isn't showing: the browser won't draw 3D right now, the
 * graphics card dropped out during the visit, or something in the park failed.
 */
export type ParkProblem = 'blocked' | 'interrupted' | 'error'

/** Whether this browser can draw the 3D park right now. It can refuse for a while after a graphics problem. */
export function supportsWebGL(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return gl !== null
}

const KEY = 'park-interruptions'

/** Kept for this tab only, so the next visit gets the full picture again. */
function interruptions() {
  try {
    return Number(sessionStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
}

export function rememberInterruption() {
  try {
    sessionStorage.setItem(KEY, String(interruptions() + 1))
  } catch {
    // Storage can be switched off. The park still works, just without the lighter restart.
  }
}

/** The full picture, or a lighter one if chosen, on phones, and after the graphics card has dropped out. */
export function startingQuality(graphics: Graphics = 'auto'): Quality {
  if (graphics === 'light') return 0
  const best = graphics === 'auto' && window.matchMedia('(pointer: coarse)').matches ? 1 : 2
  return Math.max(best - interruptions(), 0) as Quality
}
