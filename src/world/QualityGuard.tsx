import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { useParkStore } from '../store/useParkStore'

const FRAMES_PER_CHECK = 90
/** Below this many frames per second, twice in a row, some effects are switched off. */
const SLOW = 40
/** A frame this long, in seconds, is a pause such as a hidden tab. Several in a row are a computer in trouble. */
const GAP = 0.2
const GAPS = 4

/** Whether the park is being drawn for the visitor, from the gate onward. */
function isShowing() {
  const { status, overlay, travellingTo } = useParkStore.getState()
  return status !== 'loading' && overlay === null && travellingTo === null
}

/** Watches how smoothly the park runs and simplifies the picture if it struggles. */
export function QualityGuard() {
  const sample = useRef({ frames: 0, seconds: 0, slowChecks: 0, gaps: 0 })

  useFrame((_, delta) => {
    const current = sample.current
    const showing = isShowing()
    if (!showing || delta > GAP) {
      current.frames = current.seconds = 0
      current.gaps = showing ? current.gaps + 1 : 0
      if (current.gaps >= GAPS) {
        current.gaps = 0
        useParkStore.getState().lowerQuality()
      }
      return
    }
    current.gaps = 0
    current.frames++
    current.seconds += delta
    if (current.frames < FRAMES_PER_CHECK) return

    const slow = current.frames / current.seconds < SLOW
    current.slowChecks = slow ? current.slowChecks + 1 : 0
    current.frames = current.seconds = 0
    if (current.slowChecks >= 2) {
      current.slowChecks = 0
      useParkStore.getState().lowerQuality()
    }
  })

  return null
}
