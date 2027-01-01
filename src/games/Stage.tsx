import { useEffect, useRef, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react'
import { useFrameLoop } from './useFrameLoop'

/** The drawing area in its own units. CSS scales it to fit the screen. */
export interface StageSize {
  width: number
  height: number
}

export interface StagePoint {
  x: number
  y: number
}

const LANDSCAPE: StageSize = { width: 960, height: 540 }
const PORTRAIT: StageSize = { width: 540, height: 720 }
/** Drawing sharper than this costs a lot and shows little. */
const MAX_PIXEL_RATIO = 2

const upright = window.matchMedia('(max-width: 40rem) and (orientation: portrait)')
const watchUpright = (onChange: () => void) => {
  upright.addEventListener('change', onChange)
  return () => upright.removeEventListener('change', onChange)
}

/** A taller stage on phones held upright. */
export function useStageSize() {
  return useSyncExternalStore(watchUpright, () => upright.matches) ? PORTRAIT : LANDSCAPE
}

interface StageProps {
  size: StageSize
  playing: boolean
  /** Describes the game to screen readers, including its keys. */
  label: string
  onFrame: (delta: number) => void
  draw: (context: CanvasRenderingContext2D) => void
  onPress?: (point: StagePoint) => void
  onDrag?: (point: StagePoint) => void
  onRelease?: () => void
  /** The press was interrupted, for example by a system gesture. */
  onCancel?: () => void
  /** Return true for keys the game uses, so the page doesn't scroll. */
  onKey?: (key: string, down: boolean) => boolean
}

/** A canvas that handles sizing, sharpness, input and the frame loop for a game. */
export function Stage({
  size,
  playing,
  label,
  onFrame,
  draw,
  onPress,
  onDrag,
  onRelease,
  onCancel,
  onKey,
}: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  /** The finger or mouse button in use. Extra fingers are ignored. */
  const pointer = useRef<number | null>(null)
  const latestDraw = useRef(draw)

  function paint() {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context) return
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
    const width = Math.round(element.clientWidth * ratio)
    if (width === 0) return
    const height = Math.round((width * size.height) / size.width)
    if (element.width !== width || element.height !== height) {
      element.width = width
      element.height = height
    }
    const scale = width / size.width
    context.setTransform(scale, 0, 0, scale, 0, 0)
    latestDraw.current(context)
  }

  // Keeps the picture right while the game is still, too.
  useEffect(() => {
    latestDraw.current = draw
    paint()
  })
  useEffect(() => {
    const observer = new ResizeObserver(() => paint())
    observer.observe(canvas.current!)
    let active = true
    void document.fonts.load("600 20px 'Fredoka Variable'").then(() => active && paint())
    return () => {
      active = false
      observer.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- paint only reads refs and the size
  }, [size])

  useEffect(() => {
    if (playing) canvas.current?.focus({ preventScroll: true })
    else pointer.current = null
  }, [playing])

  useFrameLoop(playing, (delta) => {
    onFrame(delta)
    paint()
  })

  function toStage(event: PointerEvent): StagePoint {
    const bounds = canvas.current!.getBoundingClientRect()
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * size.width,
      y: ((event.clientY - bounds.top) / bounds.height) * size.height,
    }
  }

  function handleKey(event: KeyboardEvent, down: boolean) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (playing && onKey?.(event.key, down)) event.preventDefault()
  }

  return (
    <canvas
      ref={canvas}
      className="game-canvas"
      style={{ aspectRatio: `${size.width} / ${size.height}` }}
      role="application"
      aria-label={label}
      tabIndex={playing ? 0 : -1}
      onPointerDown={(event) => {
        if (!playing || pointer.current !== null || event.button !== 0) return
        pointer.current = event.pointerId
        event.currentTarget.setPointerCapture(event.pointerId)
        onPress?.(toStage(event))
      }}
      onPointerMove={(event) => {
        if (playing && event.pointerId === pointer.current) onDrag?.(toStage(event))
      }}
      onPointerUp={(event) => {
        if (event.pointerId !== pointer.current) return
        pointer.current = null
        if (playing) onRelease?.()
      }}
      onPointerCancel={(event) => {
        if (event.pointerId !== pointer.current) return
        pointer.current = null
        onCancel?.()
      }}
      onKeyDown={(event) => handleKey(event, true)}
      onKeyUp={(event) => handleKey(event, false)}
    />
  )
}
