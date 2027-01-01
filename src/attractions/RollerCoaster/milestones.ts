import { content } from '../../data/content'
import { distanceAfter, lapSeconds } from './track'

/** Seconds to read each milestone. The ride adds laps until there is enough time. */
const READING_SECONDS = 4.5

/** In the order of content.ts: experience, then education. */
export const milestones = content.timeline

const laps = Math.max(1, Math.ceil((milestones.length * READING_SECONDS) / lapSeconds))
export const rideSeconds = laps * lapSeconds

/** The milestone being passed after riding for some seconds. */
export const milestoneAt = (seconds: number) =>
  Math.min(Math.floor((seconds / rideSeconds) * milestones.length), milestones.length - 1)

/** Where each milestone's board stands: reached a little after its turn begins. */
export const boardDistances = milestones.map((_, index) =>
  distanceAfter(((index + 0.5) / milestones.length) * rideSeconds),
)
