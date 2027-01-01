import { useEffect, useState } from 'react'
import type { Quality } from '../store/useParkStore'

/** The most pixels to draw per frame at each quality. Large windows are drawn smaller and enlarged. */
const MAX_PIXELS: Record<Quality, number> = { 2: 1_600_000, 1: 1_600_000, 0: 1_000_000 }
const MAX_RATIO = 1.5

function resolutionFor(quality: Quality) {
  const fit = Math.sqrt(MAX_PIXELS[quality] / (window.innerWidth * window.innerHeight))
  return Math.min(window.devicePixelRatio, quality === 0 ? 1 : MAX_RATIO, fit)
}

/** Drawn pixels per screen pixel, so a big monitor doesn't slow the park down. */
export function useResolution(quality: Quality) {
  const [resolution, setResolution] = useState(() => resolutionFor(quality))
  useEffect(() => {
    const update = () => setResolution(resolutionFor(quality))
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [quality])
  return resolution
}
