import { useEffect, useRef } from 'react'
import { getAttraction, LAP_GATES } from '../data/park'
import { useParkStore } from '../store/useParkStore'
import { lap } from '../world/state'

const NOTICE_MS = 6500

/** News that fades by itself: secrets found and laps finished. */
export function Notice() {
  const notice = useParkStore((state) => state.notice)
  const setNotice = useParkStore((state) => state.setNotice)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice, setNotice])

  return (
    <div role="status" className="notice-area">
      {notice && <p className="notice">{notice}</p>}
    </div>
  )
}

/** Who the visitor is following, with a way to stop. */
export function GuideStatus() {
  const guidingTo = useParkStore((state) => state.guidingTo)
  const setGuidingTo = useParkStore((state) => state.setGuidingTo)
  if (!guidingTo) return null
  return (
    <div className="park-status">
      <span>Following your guide to the {getAttraction(guidingTo).name}</span>
      <button type="button" className="link-button" onClick={() => setGuidingTo(null)}>
        Stop
      </button>
    </div>
  )
}

/** The stopwatch during a timed lap. */
export function LapStatus() {
  const lapping = useParkStore((state) => state.lapping)
  const bestLap = useParkStore((state) => state.bestLap)
  const finishLap = useParkStore((state) => state.finishLap)
  const clock = useRef<HTMLElement>(null)
  const gate = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!lapping) return
    let frame = 0
    // Written straight to the page: re-rendering sixty times a second would be wasteful.
    const tick = () => {
      if (clock.current) clock.current.textContent = lap.time.toFixed(1)
      if (gate.current) gate.current.textContent = String(lap.next - 1)
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [lapping])

  if (!lapping) return null
  return (
    <div className="park-status lap-status">
      <strong>
        <span ref={clock} /> s
      </strong>
      <span>
        Gate <span ref={gate} /> of {LAP_GATES.length}
      </span>
      {bestLap !== null && <span>Best {bestLap.toFixed(1)} s</span>}
      <button type="button" className="link-button" onClick={() => finishLap(null)}>
        Give up
      </button>
    </div>
  )
}
