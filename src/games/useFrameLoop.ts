import { useEffect, useRef } from 'react'

/** The longest step a game takes at once, so nothing leaps after a hiccup. */
const LONGEST_STEP = 0.1

/**
 * Calls `onFrame` before every screen refresh while `running`. Browsers stop
 * this in hidden tabs, which pauses the round too.
 */
export function useFrameLoop(running: boolean, onFrame: (delta: number) => void) {
  const latest = useRef(onFrame)
  useEffect(() => {
    latest.current = onFrame
  })

  useEffect(() => {
    if (!running) return
    let previous = performance.now()
    let request = requestAnimationFrame(function frame(now) {
      const delta = Math.min(Math.max(now - previous, 0) / 1000, LONGEST_STEP)
      previous = now
      request = requestAnimationFrame(frame)
      latest.current(delta)
    })
    return () => cancelAnimationFrame(request)
  }, [running])
}
