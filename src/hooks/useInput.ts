import { useEffect } from 'react'
import { isDriving, useParkStore } from '../store/useParkStore'
import { playSound, toggleSound } from '../audio/sound'
import { input, releaseControls } from '../world/state'
import { switchMode } from '../world/switchMode'

const WHEEL_ZOOM = 0.015
const PINCH_ZOOM = 0.06

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && target.closest('input, textarea, select') !== null
}

function isOnButton(target: EventTarget | null) {
  return target instanceof HTMLElement && target.closest('button, a') !== null
}

/** Whether dragging the view should turn it: on foot, and from the Ferris wheel and zip line. */
function canLookAround() {
  const { tour, mode } = useParkStore.getState()
  return tour === 'ferris-wheel' || tour === 'zip-line' || (mode === 'walk' && isDriving())
}

/** Opens the attraction the visitor is next to, if there is one. */
export function visitNearby() {
  const { nearby, visit } = useParkStore.getState()
  if (nearby && isDriving()) visit(nearby)
}

/** M and P open the map and passport, and close them again. */
function toggleOverlay(name: 'map' | 'passport') {
  const { overlay, closeOverlay, openOverlay } = useParkStore.getState()
  if (overlay === name) closeOverlay()
  else if (isDriving()) openOverlay(name)
}

export function toggleNight() {
  const { night, setNight } = useParkStore.getState()
  setNight(!night)
}

/** Walking, driving and shortcut keys, dragging to look around, and scroll or pinch to zoom. */
export function useInput() {
  useEffect(() => {
    const touches = new Map<number, { x: number; y: number }>()

    function pinchDistance() {
      const [a, b] = [...touches.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return
      input.keys.add(event.code)
      if (event.repeat) return

      if (event.code === 'KeyM') toggleOverlay('map')
      else if (event.code === 'KeyP') toggleOverlay('passport')
      else if (event.code === 'KeyO') toggleSound()
      else if (!isDriving()) return
      else if (event.code === 'KeyE') visitNearby()
      else if (event.code === 'Enter' && !isOnButton(event.target)) {
        // Otherwise the same key press would go on to press the panel's Close button.
        event.preventDefault()
        visitNearby()
      } else if (event.code === 'KeyH') playSound('horn')
      else if (event.code === 'KeyJ') input.jump = true
      else if (event.code === 'KeyR') input.reset = true
      else if (event.code === 'KeyV') switchMode()
      else if (event.code === 'KeyN') toggleNight()
    }

    /** The mouse or finger turning the view. */
    let looking: { id: number; x: number; y: number } | null = null

    function onPointerDown(event: PointerEvent) {
      if (event.pointerType === 'touch') useParkStore.getState().markTouch()
      // The mini games are played on a canvas too, so check that the park is in use.
      if (!(event.target instanceof HTMLCanvasElement)) return
      if (canLookAround()) {
        looking ??= { id: event.pointerId, x: event.clientX, y: event.clientY }
      } else if (event.pointerType === 'touch' && isDriving()) {
        touches.set(event.pointerId, { x: event.clientX, y: event.clientY })
      }
    }

    function onPointerMove(event: PointerEvent) {
      if (looking?.id === event.pointerId) {
        // A finger covers less of the screen than a mouse does.
        const reach = event.pointerType === 'touch' ? 1.5 : 1
        input.lookX += (event.clientX - looking.x) * reach
        input.lookY += (event.clientY - looking.y) * reach
        looking.x = event.clientX
        looking.y = event.clientY
        return
      }
      if (!touches.has(event.pointerId)) return
      const point = { x: event.clientX, y: event.clientY }
      if (touches.size !== 2) {
        touches.set(event.pointerId, point)
        return
      }
      const before = pinchDistance()
      touches.set(event.pointerId, point)
      input.zoom += (before - pinchDistance()) * PINCH_ZOOM
    }

    function onPointerEnd(event: PointerEvent) {
      touches.delete(event.pointerId)
      if (looking?.id === event.pointerId) looking = null
    }

    function onWheel(event: WheelEvent) {
      // Not while a panel is open: the mini games are played on a canvas too.
      if (event.target instanceof HTMLCanvasElement && isDriving()) input.zoom += event.deltaY * WHEEL_ZOOM
    }

    const controller = new AbortController()
    const { signal } = controller
    window.addEventListener('keydown', onKeyDown, { signal })
    window.addEventListener('keyup', (event) => input.keys.delete(event.code), { signal })
    // Keys released in another window never send keyup, so let go of them here.
    window.addEventListener('blur', releaseControls, { signal })
    window.addEventListener('pointerdown', onPointerDown, { signal })
    window.addEventListener('pointermove', onPointerMove, { signal })
    window.addEventListener('pointerup', onPointerEnd, { signal })
    window.addEventListener('pointercancel', onPointerEnd, { signal })
    window.addEventListener('wheel', onWheel, { signal, passive: true })

    return () => {
      controller.abort()
      releaseControls()
    }
  }, [])
}
