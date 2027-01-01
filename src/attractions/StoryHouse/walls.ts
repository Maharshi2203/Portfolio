import { HOUSE } from './rooms'
import { box, part } from './shapes'
import type { Part } from '../../world/Merged'

/** A door or window, measured along its wall. Doors have no `bottom`. */
export interface Opening {
  centre: number
  width: number
  bottom?: number
  top: number
}

export interface Wall {
  /** Which way the wall runs. */
  along: 'x' | 'z'
  /** Where it stands on the other axis. */
  at: number
  from: number
  to: number
  openings?: Opening[]
  /** Colours of the lower and higher side on the other axis, such as west and east. */
  colors: [low: string, high: string]
  height?: number
}

export const THICKNESS = 0.24
const TRIM = '#fffaf0'

type Box = { position: [number, number, number]; size: [number, number, number] }

/** A block of wall from one end to the other, in whichever direction the wall runs. */
function block(
  { along, at }: Wall,
  from: number,
  to: number,
  bottom: number,
  top: number,
  deep: number,
  shift = 0,
): Box {
  const [middle, length] = [(from + to) / 2, to - from]
  const [y, tall] = [(bottom + top) / 2, top - bottom]
  return along === 'x'
    ? { position: [middle, y, at + shift], size: [length, tall, deep] }
    : { position: [at + shift, y, middle], size: [deep, tall, length] }
}
const draw = ({ position, size }: Box, color: string): Part => part(box, color, position, size)

/** The pieces of a wall around its doors and windows, with their frames. */
export function buildWall(wall: Wall): Part[] {
  const { from, to, openings = [], colors, height = HOUSE.floor + HOUSE.ceiling } = wall
  const sorted = [...openings].sort((a, b) => a.centre - b.centre)
  const parts: Part[] = []
  const side = (bottom: number, top: number, start: number, end: number) => {
    if (end - start < 0.01 || top - bottom < 0.01) return
    colors.forEach((color, index) =>
      parts.push(
        draw(block(wall, start, end, bottom, top, THICKNESS / 2, (index ? 1 : -1) * (THICKNESS / 4)), color),
      ),
    )
  }
  let reached = from
  for (const { centre, width, bottom = 0, top } of sorted) {
    const [left, right] = [centre - width / 2, centre + width / 2]
    side(0, height, reached, left)
    side(0, bottom, left, right)
    side(top, height, left, right)
    reached = right

    // The frame stands a little proud of the wall, on both sides.
    const deep = THICKNESS + 0.1
    const frame = (start: number, end: number, low: number, high: number, depth = deep) =>
      parts.push(draw(block(wall, start, end, low, high, depth), TRIM))
    frame(left - 0.1, left, bottom, top + 0.1)
    frame(right, right + 0.1, bottom, top + 0.1)
    frame(left - 0.14, right + 0.14, top, top + 0.13, deep + 0.06)
    if (bottom > 0) {
      frame(left - 0.2, right + 0.2, bottom - 0.09, bottom, deep + 0.18)
      // Glazing bars
      frame(centre - 0.025, centre + 0.025, bottom, top, 0.06)
      const middle = bottom + (top - bottom) * 0.6
      frame(left, right, middle - 0.025, middle + 0.025, 0.06)
    }
  }
  side(0, height, reached, to)
  return parts
}

/** What stops visitors: everything but the doorways. */
export function wallColliders(wall: Wall): Box[] {
  const { from, to, openings = [], height = HOUSE.floor + HOUSE.ceiling } = wall
  const doors = openings.filter(({ bottom }) => !bottom).sort((a, b) => a.centre - b.centre)
  const result: Box[] = []
  let reached = from
  for (const { centre, width } of doors) {
    result.push(block(wall, reached, centre - width / 2, 0, height, THICKNESS))
    reached = centre + width / 2
  }
  result.push(block(wall, reached, to, 0, height, THICKNESS))
  return result
}

/** The glass in each window. */
export const panes = (wall: Wall): Part[] =>
  (wall.openings ?? [])
    .filter(({ bottom }) => bottom)
    .map(({ centre, width, bottom = 0, top }) =>
      draw(block(wall, centre - width / 2, centre + width / 2, bottom, top, 0.02), '#cfeaf2'),
    )
