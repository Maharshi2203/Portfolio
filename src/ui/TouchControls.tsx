import { useRef, type PointerEvent } from 'react'
import { useParkStore } from '../store/useParkStore'
import { playSound } from '../audio/sound'
import { input } from '../world/state'

/** How far the knob travels from the centre, in pixels. */
const REACH = 44

/** Joystick and buttons for touch screens. */
export function TouchControls() {
  const usingTouch = useParkStore((state) => state.usingTouch)
  const onFoot = useParkStore((state) => state.mode === 'walk')
  if (!usingTouch) return null

  return (
    <>
      <Joystick />
      <div className="touch-buttons">
        {!onFoot && (
          <button type="button" onPointerDown={() => (input.reset = true)}>
            Reset
          </button>
        )}
        <button type="button" onPointerDown={() => (input.jump = true)}>
          Jump
        </button>
        {!onFoot && (
          <button type="button" onPointerDown={() => playSound('horn')}>
            Horn
          </button>
        )}
        <button
          type="button"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            input.touchBoost = true
          }}
          onPointerUp={() => (input.touchBoost = false)}
          onPointerCancel={() => (input.touchBoost = false)}
        >
          {onFoot ? 'Run' : 'Boost'}
        </button>
      </div>
    </>
  )
}

function Joystick() {
  const knob = useRef<HTMLDivElement>(null)
  const activePointer = useRef<number | null>(null)

  function setStick(x: number, y: number) {
    input.stick.x = x
    input.stick.y = -y
    if (knob.current) knob.current.style.transform = `translate(${x * REACH}px, ${y * REACH}px)`
  }

  function follow(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerId !== activePointer.current) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left - box.width / 2) / REACH
    const y = (event.clientY - box.top - box.height / 2) / REACH
    const length = Math.max(Math.hypot(x, y), 1)
    setStick(x / length, y / length)
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerId !== activePointer.current) return
    activePointer.current = null
    setStick(0, 0)
  }

  return (
    <div
      className="joystick"
      aria-hidden="true"
      onPointerDown={(event) => {
        if (activePointer.current !== null) return
        activePointer.current = event.pointerId
        event.currentTarget.setPointerCapture(event.pointerId)
        follow(event)
      }}
      onPointerMove={follow}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div ref={knob} className="joystick-knob" />
    </div>
  )
}
