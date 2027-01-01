import { content } from '../data/content'
import { getAttraction, GREETER, type PlaceId, type Point } from '../data/park'
import { useParkStore } from '../store/useParkStore'
import { buggy, walker } from '../world/state'
import { findRoute } from './route'
import { say } from './speech'

/** Where the greeter is, and the way they are walking. */
export const guide = {
  x: GREETER[0],
  z: GREETER[1],
  /** Metres per second. */
  speed: 0,
  /** Points still ahead. */
  route: [] as Point[],
  /** Away from the gate, having shown someone the way. */
  away: false,
  /** Seconds left of facing the visitor before setting off. */
  greeting: 0,
}

const START_AHEAD = 3

/** The greeter joins the visitor and sets off towards an attraction. */
export function startGuide(id: PlaceId) {
  const { mode, setGuidingTo } = useParkStore.getState()
  const visitor = mode === 'walk' ? walker : buggy
  const route = findRoute([visitor.position.x, visitor.position.z], id)
  // Appears a few steps ahead, already on the way. The map hides the moment.
  let left = START_AHEAD
  while (route.length > 2) {
    const [from, to] = route
    const length = Math.hypot(to[0] - from[0], to[1] - from[1])
    if (length > left) {
      const t = left / length
      route[0] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
      break
    }
    left -= length
    route.shift()
  }
  ;[guide.x, guide.z] = route[0]
  // Stops just short of the arrival spot, to leave it for the visitor.
  guide.route = route.slice(1)
  guide.away = true
  guide.speed = 0
  guide.greeting = 2
  // On foot, turn to face them.
  if (mode === 'walk') {
    walker.heading = Math.atan2(guide.x - walker.position.x, guide.z - walker.position.z)
    walker.pitch = 0
  }
  setGuidingTo(id)
  say(content.greeter.lead.replace('{place}', getAttraction(id).name))
}

const FAR = 8
const HOME = 30

/** Moves the guide for one frame. Returns the direction they walk, or null when standing. */
export function moveGuide(delta: number): number | null {
  const { mode, guidingTo, setGuidingTo } = useParkStore.getState()
  const visitor = mode === 'walk' ? walker : buggy
  const behind = Math.hypot(visitor.position.x - guide.x, visitor.position.z - guide.z)

  if (!guidingTo) {
    guide.speed = 0
    // Goes back to the gate once nobody is near enough to see it.
    if (
      guide.away &&
      behind > HOME &&
      Math.hypot(visitor.position.x - GREETER[0], visitor.position.z - GREETER[1]) > HOME
    ) {
      ;[guide.x, guide.z] = GREETER
      guide.away = false
    }
    return null
  }
  const target = guide.route[0]
  if (!target) {
    if (behind < 6) {
      say(content.greeter.arrive.replace('{place}', getAttraction(guidingTo).name))
      setGuidingTo(null)
    }
    guide.speed = 0
    return null
  }
  guide.greeting -= delta
  if (guide.greeting > 0) return null
  // Waits for anyone who falls behind, and hurries when they are at the guide's heels.
  const wanted = behind > FAR ? 0 : behind < 3.4 ? Math.max(Math.abs(visitor.speed) + 1, 3) : 3.4
  guide.speed += (Math.min(wanted, 13) - guide.speed) * Math.min(delta * 5, 1)
  if (guide.speed < 0.15) return null

  const dx = target[0] - guide.x
  const dz = target[1] - guide.z
  const left = Math.hypot(dx, dz)
  const step = guide.speed * delta
  const last = guide.route.length === 1
  if (left <= Math.max(step, last ? 1.5 : 0.4)) guide.route.shift()
  else {
    guide.x += (dx / left) * step
    guide.z += (dz / left) * step
  }
  return Math.atan2(dx, dz)
}
