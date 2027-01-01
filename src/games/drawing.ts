/** Shapes and colours shared by the canvas games. */
export const INK = '#2b2340'
export const CREAM = '#fffaf0'
export const CHERRY = '#c8243f'
export const YELLOW = '#ffc93c'
export const TEAL = '#128a8c'

const FONT = "'Fredoka Variable', system-ui, sans-serif"

interface TextOptions {
  size: number
  color?: string
  /** Shrinks the text, then shortens it, to stay within this width. */
  maxWidth?: number
  /** A border that keeps the text readable over anything. */
  outline?: string
}

/** Draws text centred on a point. */
export function drawText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  { size, color = INK, maxWidth, outline }: TextOptions,
) {
  let shown = text
  context.font = `600 ${size}px ${FONT}`
  if (maxWidth) {
    const smallest = size * 0.72
    const width = context.measureText(shown).width
    if (width > maxWidth) {
      context.font = `600 ${Math.max((size * maxWidth) / width, smallest)}px ${FONT}`
      while (shown.length > 1 && context.measureText(shown).width > maxWidth) {
        shown = `${shown.replace(/…$/, '').slice(0, -1).trimEnd()}…`
      }
    }
  }
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  if (outline) {
    context.strokeStyle = outline
    context.lineWidth = size * 0.28
    context.lineJoin = 'round'
    context.strokeText(shown, x, y)
  }
  context.fillStyle = color
  context.fillText(shown, x, y)
}

export function fillEllipse(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  color: string,
  rotation = 0,
) {
  context.fillStyle = color
  context.beginPath()
  context.ellipse(x, y, Math.max(radiusX, 0), Math.max(radiusY, 0), rotation, 0, Math.PI * 2)
  context.fill()
}

export function fillRounded(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  color: string,
) {
  context.fillStyle = color
  context.beginPath()
  context.roundRect(x, y, width, height, radius)
  context.fill()
}

/** The scalloped, striped canopy along the top of a stall. */
export function drawAwning(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
  stripes: number,
) {
  const stripe = width / stripes
  for (let index = 0; index < stripes; index++) {
    context.fillStyle = index % 2 ? '#ffdfae' : color
    context.beginPath()
    context.rect(index * stripe, 0, stripe + 0.5, height)
    context.arc((index + 0.5) * stripe, height, stripe / 2, 0, Math.PI)
    context.fill()
  }
}

/** A score that floats up from where it was earned. */
export interface Popup {
  text: string
  x: number
  y: number
  age: number
  color: string
}

const POPUP_SECONDS = 0.9

export function drawPopups(context: CanvasRenderingContext2D, popups: Popup[]) {
  for (const { text, x, y, age, color } of popups) {
    context.globalAlpha = 1 - Math.max(age / POPUP_SECONDS - 0.6, 0) / 0.4
    drawText(context, text, x, y - age * 46, { size: 32, color, outline: CREAM })
  }
  context.globalAlpha = 1
}

export function agePopups(popups: Popup[], delta: number) {
  for (const popup of popups) popup.age += delta
  return popups.filter(({ age }) => age < POPUP_SECONDS)
}

/** Copies a list in random order. */
export function shuffled<T>(items: readonly T[]) {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    ;[copy[index], copy[other]] = [copy[other], copy[index]]
  }
  return copy
}
