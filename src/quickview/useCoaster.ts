import { useEffect, useRef, type RefObject } from 'react'

const STEP = 3
const CAR_GAP = 37
/** Where the chain drags the train up the big hill, and the height of its top. */
const LIFT = { from: 360, to: 655, speed: 130 }
const TOP_Y = 110
const GRAVITY = 420
const REST_SECONDS = 1.2

/** Runs the train along the track: slow up the lift, then as fast as gravity makes it. */
export function useCoaster(
  track: RefObject<SVGPathElement | null>,
  train: RefObject<SVGGElement | null>,
  moving: boolean,
) {
  // Kept between pauses, so the train carries on from where it stopped.
  const ride = useRef({ distance: 560, speed: LIFT.speed })

  useEffect(() => {
    const path = track.current
    const cars = train.current?.children
    if (!path || !cars) return

    // Measured once, because asking the browser for points on every frame is slow.
    const length = path.getTotalLength()
    const points = Array.from({ length: Math.ceil(length / STEP) + 1 }, (_, i) => {
      const { x, y } = path.getPointAtLength(Math.min(i * STEP, length))
      return { x, y }
    })
    const at = (distance: number) => {
      const place = Math.min(Math.max(distance / STEP, 0), points.length - 1.001)
      const a = points[Math.floor(place)]
      const b = points[Math.floor(place) + 1]
      const t = place % 1
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
      }
    }
    const draw = () => {
      for (let i = 0; i < cars.length; i++) {
        const { x, y, angle } = at(ride.current.distance - i * CAR_GAP)
        cars[i].setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`)
      }
    }
    draw()
    if (!moving) return

    let frame = 0
    let last = performance.now()
    let rest = 0
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const state = ride.current
      if (rest > 0) {
        rest -= dt
        return
      }
      const { x, y } = at(state.distance - CAR_GAP * 1.5)
      const target =
        x > LIFT.from && x < LIFT.to
          ? LIFT.speed
          : Math.sqrt(LIFT.speed ** 2 + 2 * GRAVITY * Math.max(y - TOP_Y, 0))
      state.speed += (target - state.speed) * Math.min(dt * 6, 1)
      state.distance += state.speed * dt
      if (state.distance > length + CAR_GAP) {
        state.distance = 0
        rest = REST_SECONDS
      }
      draw()
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [track, train, moving])
}
