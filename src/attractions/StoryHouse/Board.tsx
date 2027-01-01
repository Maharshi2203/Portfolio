import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'

const HEADING_FONT = "'Fredoka Variable', system-ui, sans-serif"
const TEXT_FONT = "system-ui, 'Segoe UI', sans-serif"
const PIXELS_PER_METRE = 320

export interface BoardBlock {
  heading?: string
  /** A quieter line under the heading. */
  note?: string
  text?: string
}

interface BoardProps {
  title: string
  blocks: BoardBlock[]
  /** Side by side, for lists. */
  columns?: number
  width: number
  height: number
  color: string
  position: [number, number, number]
  turn: number
}

/** Writes the blocks at one size. Returns how far down they reach. */
function write(
  context: CanvasRenderingContext2D,
  { title, blocks, columns = 1 }: Pick<BoardProps, 'title' | 'blocks' | 'columns'>,
  size: number,
  paint: boolean,
) {
  const pad = 52
  const gap = 44
  const room = (context.canvas.width - pad * 2 - gap * (columns - 1)) / columns
  let left = pad
  let y = pad
  const line = (text: string, font: string, color: string, height: number) => {
    context.font = font
    let row = ''
    const flush = () => {
      if (paint) {
        context.fillStyle = color
        context.fillText(row, left, y)
      }
      y += height
      row = ''
    }
    for (const word of text.split(' ')) {
      if (row && context.measureText(`${row} ${word}`).width > room) flush()
      row = row ? `${row} ${word}` : word
    }
    if (row) flush()
  }
  line(title, `600 ${size * 1.9}px ${HEADING_FONT}`, '#0c5c5e', size * 2.35)
  const top = y
  let lowest = y
  const perColumn = Math.ceil(blocks.length / columns)
  blocks.forEach(({ heading, note, text }, index) => {
    if (index > 0 && index % perColumn === 0) {
      y = top
      left += room + gap
    }
    if (heading) line(heading, `600 ${size * 1.16}px ${HEADING_FONT}`, '#2b2340', size * 1.42)
    if (note) line(note, `${size * 0.86}px ${TEXT_FONT}`, '#5d5470', size * 1.2)
    if (text) line(text, `${size}px ${TEXT_FONT}`, '#2b2340', size * 1.34)
    lowest = Math.max(lowest, y)
    y += size * 0.5
  })
  return lowest + pad * 0.6
}

/** A framed board on the wall. The text is as large as fits. */
export function Board({ title, blocks, columns, width, height, color, position, turn }: BoardProps) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * PIXELS_PER_METRE)
    canvas.height = Math.round(height * PIXELS_PER_METRE)
    const result = new CanvasTexture(canvas)
    result.colorSpace = SRGBColorSpace
    result.anisotropy = 8
    return result
  }, [width, height])

  useEffect(() => {
    let active = true
    const draw = () => {
      if (!active) return
      const context = (texture.image as HTMLCanvasElement).getContext('2d')!
      const { canvas } = context
      context.textBaseline = 'top'
      let size = 50
      while (size > 18 && write(context, { title, blocks, columns }, size, false) > canvas.height) size -= 1
      context.fillStyle = '#fff8e8'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.fillStyle = color
      context.fillRect(0, 0, canvas.width, 14)
      write(context, { title, blocks, columns }, size, true)
      texture.needsUpdate = true
    }
    draw()
    void document.fonts.load(`600 40px ${HEADING_FONT}`).then(draw)
    return () => {
      active = false
    }
  }, [texture, title, blocks, columns, color])
  useEffect(() => () => texture.dispose(), [texture])

  return (
    <group position={position} rotation-y={turn}>
      <mesh castShadow position={[0, 0, -0.035]}>
        <boxGeometry args={[width + 0.18, height + 0.18, 0.07]} />
        <meshStandardMaterial color="#7a4a30" roughness={0.55} />
      </mesh>
      <mesh position-z={0.006}>
        <planeGeometry args={[width, height]} />
        {/* Unlit, so it reads just as well at night. */}
        <meshBasicMaterial map={texture} color="#e6e0d8" />
      </mesh>
    </group>
  )
}
