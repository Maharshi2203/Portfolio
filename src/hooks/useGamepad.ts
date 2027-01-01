import { useEffect } from 'react'
import { isDriving, useParkStore } from '../store/useParkStore'
import { playSound } from '../audio/sound'
import { input } from '../world/state'
import { switchMode } from '../world/switchMode'
import { visitNearby } from './useInput'

const DEAD_ZONE = 0.15
/** Sticks never rest at exactly zero. */
const steady = (value = 0) => (Math.abs(value) > DEAD_ZONE ? value : 0)
// Button numbers from the browser's standard gamepad layout.
const A = 0
const B = 1
const X = 2
const Y = 3
const LEFT_TRIGGER = 6
const RIGHT_TRIGGER = 7
const VIEW = 8
const MENU = 9
const LEFT_STICK = 10

/**
 * On foot the left stick walks and the right one looks around. Driving, the
 * left stick steers, right trigger drives, left trigger reverses. A opens,
 * B boosts (or closes a panel), X brakes, Y jumps, View resets, pressing the
 * left stick honks, and Menu gets in or out of the buggy.
 */
export function useGamepad() {
  useEffect(() => {
    let frame = 0
    let held: boolean[] = []

    function poll() {
      const pad = navigator.getGamepads().find((candidate) => candidate?.connected)
      if (!pad) {
        frame = 0
        return
      }
      const pressed = pad.buttons.map((button) => button.pressed)
      const justPressed = (index: number) => pressed[index] && !held[index]

      input.pad = {
        steer: steady(pad.axes[0]),
        throttle: (pad.buttons[RIGHT_TRIGGER]?.value ?? 0) - (pad.buttons[LEFT_TRIGGER]?.value ?? 0),
        forward: -steady(pad.axes[1]),
        lookX: steady(pad.axes[2]),
        lookY: steady(pad.axes[3]),
        brake: pressed[X] ?? false,
        boost: pressed[B] ?? false,
      }
      if (justPressed(B)) {
        const { tour, endTour, closeOverlay } = useParkStore.getState()
        if (tour) endTour()
        else closeOverlay()
      }
      if (isDriving()) {
        if (justPressed(A)) visitNearby()
        if (justPressed(Y)) input.jump = true
        if (justPressed(VIEW)) input.reset = true
        if (justPressed(LEFT_STICK)) playSound('horn')
        if (justPressed(MENU)) switchMode()
      }
      held = pressed
      frame = requestAnimationFrame(poll)
    }

    const startPolling = () => {
      if (!frame) frame = requestAnimationFrame(poll)
    }
    startPolling()
    window.addEventListener('gamepadconnected', startPolling)
    return () => {
      window.removeEventListener('gamepadconnected', startPolling)
      cancelAnimationFrame(frame)
    }
  }, [])
}
