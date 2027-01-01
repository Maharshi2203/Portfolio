import { useEffect, useMemo } from 'react'
import { CanvasTexture, Color, SRGBColorSpace } from 'three'

const PIXELS_PER_METRE = 96
const FONT = "'Fredoka Variable', system-ui, sans-serif"

interface SignProps {
  text: string
  width: number
  height: number
  color?: string
  background?: string
  /** Multiplies the brightness. Lit-up lettering uses more than 1, so it glows. */
  brightness?: number
}

/** A flat signboard facing +z. The text shrinks to fit. */
export function Sign({
  text,
  width,
  height,
  color = '#2b2340',
  background = '#fff6e0',
  brightness = 0.86,
}: SignProps) {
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
    const canvas = texture.image as HTMLCanvasElement
    const draw = () => {
      const context = canvas.getContext('2d')!
      const room = canvas.width * 0.88
      context.fillStyle = background
      context.fillRect(0, 0, canvas.width, canvas.height)
      let size = canvas.height * 0.62
      context.font = `700 ${size}px ${FONT}`
      const measured = context.measureText(text).width
      if (measured > room) size *= room / measured
      context.font = `700 ${size}px ${FONT}`
      context.fillStyle = color
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      context.fillText(text, canvas.width / 2, canvas.height * 0.53)
      texture.needsUpdate = true
    }
    draw()
    // Draw again once the heading font has arrived.
    let active = true
    void document.fonts.load(`700 40px ${FONT}`, text).then(() => active && draw())
    return () => {
      active = false
    }
  }, [texture, text, color, background])

  useEffect(() => () => texture.dispose(), [texture])
  const dim = useMemo(() => new Color(brightness, brightness, brightness), [brightness])

  return (
    <mesh>
      <planeGeometry args={[width, height]} />
      {/* Unlit, so the lettering stays readable in sun and shade. */}
      <meshBasicMaterial map={texture} color={dim} />
    </mesh>
  )
}
