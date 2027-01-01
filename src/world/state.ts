import { Vector3 } from 'three'
import { BUGGY_START, SPAWN, SPAWN_HEADING, type Point } from '../data/park'

/**
 * Values that change every frame. They are plain objects rather than React or
 * Zustand state, because re-rendering 60 times a second would be slow.
 */

/** On foot, `forward` comes from the left stick and `lookX` and `lookY` from the right one. */
const noPad = { steer: 0, throttle: 0, forward: 0, lookX: 0, lookY: 0, brake: false, boost: false }

/** Written by the keyboard, touch and gamepad code, read by Walker, Buggy and FollowCamera. */
export const input = {
  keys: new Set<string>(),
  /** Touch joystick: a direction on the screen. x is right, y is up, each -1 to 1. */
  stick: { x: 0, y: 0 },
  /** Gamepad: steer is positive to the right, throttle is negative in reverse. */
  pad: { ...noPad },
  /** The run button on foot, and boost in the buggy. */
  touchBoost: false,
  /** Pixels dragged since the camera last turned. */
  lookX: 0,
  lookY: 0,
  /** Metres to move the camera back since it last read them. */
  zoom: 0,
  /** One-off actions, cleared by the buggy once done. */
  jump: false,
  reset: false,
}

/** Lets go of everything that moves the visitor. */
export function releaseMovement() {
  input.keys.clear()
  input.stick.x = input.stick.y = 0
  input.pad = { ...noPad }
  input.touchBoost = input.jump = input.reset = false
}

export function releaseControls() {
  releaseMovement()
  input.zoom = input.lookX = input.lookY = 0
}

/** The visitor on foot. */
export const walker = {
  /** Where their feet are. */
  position: new Vector3(SPAWN[0], 0, SPAWN[1]),
  /** Direction they face, in radians. 0 is south, and turning left is positive. */
  heading: SPAWN_HEADING,
  /** How far they look up (positive) or down. */
  pitch: 0,
  /** Metres per second. */
  speed: 0,
  /** Set to move them somewhere else at the next step. */
  placeAt: null as { point: Point; heading: number } | null,
}

/** The front car of the coaster, for its sound. */
export const train = { position: new Vector3(-19, 1.7, -51), speed: 0 }

/** The timed lap in progress. `time` is in seconds and stands still while a panel is open. */
export const lap = { time: 0, next: 0 }

export const buggy = {
  position: new Vector3(BUGGY_START[0], 0.6, BUGGY_START[1]),
  /** Direction the buggy faces, in radians. 0 is south, and turning left is positive. */
  heading: SPAWN_HEADING,
  /** Whether any wheel is touching something. */
  grounded: true,
  braking: false,
  /** Metres per second. Negative in reverse. */
  speed: 0,
  /** Set to move the buggy somewhere else at the next frame. */
  placeAt: null as { point: Point; heading: number } | null,
}
