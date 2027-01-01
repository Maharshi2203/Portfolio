import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { useParkStore } from '../store/useParkStore'

/** Frames to draw behind the ticket first, so the gate appears without a stutter. */
const WARM_UP_FRAMES = 12

/** Mounted once physics has started. Finishes printing the ticket; the ticket booth then opens the gate. */
export function ReadySignal() {
  const frames = useRef(0)

  useFrame(() => {
    if (frames.current >= WARM_UP_FRAMES) return
    frames.current++
    useParkStore.getState().setProgress(0.7 + 0.3 * (frames.current / WARM_UP_FRAMES))
  })

  return null
}
