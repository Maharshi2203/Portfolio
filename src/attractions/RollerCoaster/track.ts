import { CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import { COASTER_TRACK } from '../../data/park'

const UP = new Vector3(0, 1, 0)
const SAMPLES = 700
/** Metres per second on the chain lift, and the least anywhere outside the station. */
const LIFT_SPEED = 4.6
const TOP_SPEED = 12.5
const STATION_SPEED = 1.6
const GRAVITY = 9.8
/** Less than 1 is gentler than real life. */
const FALL = 0.55
/** How far the track leans into bends. */
const BANKING = 2.6

const curve = new CatmullRomCurve3(
  COASTER_TRACK.map(([x, y, z]) => new Vector3(x, y, z)),
  true,
  'centripetal',
)
curve.arcLengthDivisions = 1500
export const trackLength = curve.getLength()

interface Sample {
  position: Vector3
  forward: Vector3
  up: Vector3
}

const step = trackLength / SAMPLES
const wrap = (index: number) => ((index % SAMPLES) + SAMPLES) % SAMPLES
const points = Array.from({ length: SAMPLES }, (_, index) => curve.getPointAt(index / SAMPLES))
const directions = Array.from({ length: SAMPLES }, (_, index) =>
  curve.getTangentAt(index / SAMPLES).normalize(),
)
const samples: Sample[] = points.map((position, index) => {
  const forward = directions[index]
  // Which way the track is turning, measured over a few metres so it changes smoothly.
  const reach = Math.round(3 / step)
  const turning = directions[wrap(index + reach)].clone().sub(directions[wrap(index - reach)])
  turning.y = 0
  turning.divideScalar(reach * 2 * step)
  const lean = turning.multiplyScalar(BANKING).clampLength(0, 0.55)
  const up = UP.clone().add(lean)
  up.addScaledVector(forward, -up.dot(forward)).normalize()
  return { position, forward, up }
})

/** The track at a distance along it. Distances past the end carry on around the loop. */
export function trackAt(distance: number, target: Sample) {
  const place = ((((distance / trackLength) % 1) + 1) % 1) * SAMPLES
  const from = samples[Math.floor(place) % SAMPLES]
  const to = samples[(Math.floor(place) + 1) % SAMPLES]
  const t = place % 1
  target.position.lerpVectors(from.position, to.position, t)
  target.forward.lerpVectors(from.forward, to.forward, t).normalize()
  target.up.lerpVectors(from.up, to.up, t).normalize()
  return target
}

export const createSample = (): Sample => ({
  position: new Vector3(),
  forward: new Vector3(),
  up: new Vector3(),
})

const left = new Vector3()
/** Turns something that faces +z to follow the track, `rise` metres above it. */
export function trackMatrix(sample: Sample, target: Matrix4, rise = 0) {
  left.crossVectors(sample.up, sample.forward)
  target.makeBasis(left, sample.up, sample.forward)
  return target.setPosition(sample.position.clone().addScaledVector(sample.up, rise))
}

/** Where the train waits, measured to its front car. */
export const STATION = 10

/** Seconds since leaving the station at every sample of one lap. */
const times = (() => {
  const top = points.reduce((best, point, index) => (point.y > points[best].y ? index : best), 0)
  const speeds = points.map((_, index) => {
    const travelled = index * step
    const { y } = points[wrap(index + Math.round(STATION / step))]
    const climbing = wrap(index + Math.round(STATION / step)) < top
    let speed = climbing
      ? LIFT_SPEED
      : Math.min(Math.sqrt(LIFT_SPEED ** 2 + 2 * GRAVITY * FALL * Math.max(points[top].y - y, 0)), TOP_SPEED)
    // Ease out of the station and brake on the way back in.
    speed = Math.min(speed, STATION_SPEED + travelled * 0.6)
    return Math.min(speed, STATION_SPEED + (trackLength - travelled) * 0.55)
  })
  const smooth = speeds.map((_, index) => {
    let total = 0
    for (let offset = -6; offset <= 6; offset++) {
      total += speeds[Math.min(Math.max(index + offset, 0), SAMPLES - 1)]
    }
    return total / 13
  })
  const result = [0]
  for (const speed of smooth) result.push(result[result.length - 1] + step / speed)
  return result
})()

export const lapSeconds = times[SAMPLES]

/** Distance along the track after riding for some seconds, over as many laps as it takes. */
export function distanceAfter(seconds: number) {
  const laps = Math.floor(seconds / lapSeconds)
  const rest = seconds - laps * lapSeconds
  let low = 0
  let high = SAMPLES
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (times[middle] <= rest) low = middle
    else high = middle
  }
  const t = (rest - times[low]) / (times[high] - times[low])
  return STATION + (laps * SAMPLES + low + t) * step
}
