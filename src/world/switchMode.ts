import { isInsidePark, type Point } from '../data/park'
import { isDriving, useParkStore } from '../store/useParkStore'
import { buggy, releaseMovement, walker } from './state'

/** Closer than this, you climb into the buggy where it stands. Otherwise it comes to you. */
const REACH = 5

/** Swaps between walking and driving. */
export function switchMode() {
  if (!isDriving()) return
  const { mode, setMode } = useParkStore.getState()
  releaseMovement()

  if (mode === 'walk') {
    const away = Math.hypot(buggy.position.x - walker.position.x, buggy.position.z - walker.position.z)
    if (away > REACH) {
      // It can't wait outside the gate, where there is no room to turn.
      const point: Point = [walker.position.x, Math.min(walker.position.z, 68)]
      buggy.placeAt = { point, heading: walker.heading }
    }
    setMode('buggy')
    return
  }

  // Step out on whichever side is clear of the fence.
  const { x, z } = buggy.position
  const beside = [1.7, -1.7].map((side): Point => [
    x + Math.cos(buggy.heading) * side,
    z - Math.sin(buggy.heading) * side,
  ])
  walker.placeAt = {
    point: beside.find((point) => isInsidePark(point, 0.8)) ?? [x, z],
    heading: buggy.heading,
  }
  walker.position.set(walker.placeAt.point[0], 0, walker.placeAt.point[1])
  walker.heading = buggy.heading
  setMode('walk')
}
