import { useParkStore } from '../store/useParkStore'

/** Explains the controls until the visitor sets off. */
export function ControlsHint() {
  const hasDriven = useParkStore((state) => state.hasDriven)
  const usingTouch = useParkStore((state) => state.usingTouch)
  const onFoot = useParkStore((state) => state.mode === 'walk')
  const listening = useParkStore((state) => state.saying !== null)
  // The greeter goes first.
  if (hasDriven || listening) return null

  if (usingTouch) {
    return (
      <p className="controls-hint">
        {onFoot
          ? 'Walk with the joystick, and drag anywhere else to look around. The map takes you straight to a ride.'
          : 'Push the joystick where you want to go. Pinch to zoom, or open the map to travel.'}
      </p>
    )
  }
  if (onFoot) {
    return (
      <p className="controls-hint">
        Walk with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> and drag the mouse to look around.{' '}
        <kbd>Shift</kbd> runs, <kbd>V</kbd> brings the buggy, <kbd>M</kbd> opens the map, <kbd>N</kbd> brings
        the night.
      </p>
    )
  }
  return (
    <p className="controls-hint">
      Drive with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or the arrow keys. <kbd>Shift</kbd>{' '}
      boosts, <kbd>Space</kbd> brakes, <kbd>J</kbd> jumps, <kbd>H</kbd> honks, <kbd>R</kbd> resets.{' '}
      <kbd>V</kbd> gets out, <kbd>M</kbd> opens the map.
    </p>
  )
}
