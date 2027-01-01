import { MathUtils } from 'three'
import { buggy, input } from '../world/state'

export interface Controls {
  /** -1 (reverse) to 1 (forward). */
  throttle: number
  /** -1 (right) to 1 (left). */
  steer: number
  brake: boolean
  boost: boolean
}

const isDown = (...codes: string[]) => codes.some((code) => input.keys.has(code))
const axis = (positive: boolean, negative: boolean) => Number(positive) - Number(negative)

/** Pulling the joystick further round than this from a standstill reverses instead of turning. */
const REVERSE_ANGLE = 2.4

/** Combines the keyboard, gamepad and joystick into one set of controls. */
export function readControls(): Controls {
  const { pad, stick } = input
  const controls: Controls = {
    throttle: axis(isDown('KeyW', 'ArrowUp'), isDown('KeyS', 'ArrowDown')) + pad.throttle,
    steer: axis(isDown('KeyA', 'ArrowLeft'), isDown('KeyD', 'ArrowRight')) - pad.steer,
    brake: isDown('Space') || pad.brake,
    boost: isDown('ShiftLeft', 'ShiftRight') || pad.boost || input.touchBoost,
  }

  const push = Math.min(Math.hypot(stick.x, stick.y), 1)
  if (push > 0.1) {
    // The camera angle is fixed, so "up" on the joystick is always north.
    const wanted = Math.atan2(stick.x, -stick.y)
    const turn = MathUtils.euclideanModulo(wanted - buggy.heading + Math.PI, Math.PI * 2) - Math.PI
    if (Math.abs(turn) > REVERSE_ANGLE && buggy.speed < 3) {
      controls.throttle = -push
      controls.steer = 0
    } else {
      controls.throttle = push
      controls.steer = turn * 1.6
    }
  }

  controls.throttle = MathUtils.clamp(controls.throttle, -1, 1)
  controls.steer = MathUtils.clamp(controls.steer, -1, 1)
  return controls
}
