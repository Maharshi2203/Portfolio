import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import type { ContentImage } from '../data/types'

const WIDTH = 512
const FONT = "'Fredoka Variable', system-ui, sans-serif"
const BACKGROUNDS = ['#128a8c', '#c8243f', '#e88a2d', '#8a5bb0']

/** Splits text into at most `limit` lines that fit the width. */
function wrap(context: CanvasRenderingContext2D, text: string, room: number, limit: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const longer = line ? `${line} ${word}` : word
    if (line && context.measureText(longer).width > room) {
      lines.push(line)
      line = word
    } else line = longer
  }
  lines.push(line)
  if (lines.length > limit) {
    lines.length = limit
    lines[limit - 1] += '…'
  }
  return lines
}

interface Card {
  title: string
  image: ContentImage | null
}

/** A picture for a cabin, screen or frame: the image if there is one, with its title. */
export function useProjectCard(project: Card | undefined, index: number, aspect: number, emptyText = '') {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = Math.round(WIDTH / aspect)
    const result = new CanvasTexture(canvas)
    result.colorSpace = SRGBColorSpace
    result.anisotropy = 8
    return result
  }, [aspect])

  useEffect(() => {
    let active = true
    let picture: HTMLImageElement | null = null

    function draw() {
      if (!active) return
      const canvas = texture.image as HTMLCanvasElement
      const context = canvas.getContext('2d')!
      const { width, height } = canvas
      context.fillStyle = BACKGROUNDS[index % BACKGROUNDS.length]
      context.fillRect(0, 0, width, height)
      if (picture) {
        const scale = Math.max(width / picture.naturalWidth, height / picture.naturalHeight)
        const drawnWidth = picture.naturalWidth * scale
        const drawnHeight = picture.naturalHeight * scale
        context.drawImage(
          picture,
          (width - drawnWidth) / 2,
          (height - drawnHeight) / 2,
          drawnWidth,
          drawnHeight,
        )
      }

      // Under a picture there is room for two smaller lines.
      const size = picture ? 35 : 58
      context.font = `600 ${size}px ${FONT}`
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      const lines = wrap(context, project?.title ?? emptyText, width * 0.88, picture ? 2 : 3)
      const block = lines.length * size * 1.15
      const middle = picture ? height - block / 2 - 16 : height / 2
      if (picture) {
        context.fillStyle = 'rgb(43 35 64 / 0.85)'
        context.fillRect(0, height - block - 32, width, block + 32)
      }
      context.fillStyle = '#ffffff'
      lines.forEach((line, row) => {
        context.fillText(line, width / 2, middle - block / 2 + (row + 0.5) * size * 1.15, width * 0.94)
      })
      texture.needsUpdate = true
    }

    draw()
    void document.fonts.load(`600 40px ${FONT}`).then(draw)
    if (project?.image) {
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.onload = () => {
        picture = image
        draw()
      }
      image.src = project.image.src
    }
    return () => {
      active = false
    }
  }, [texture, project, index, emptyText])

  useEffect(() => () => texture.dispose(), [texture])
  return texture
}
