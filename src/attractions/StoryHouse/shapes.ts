import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Part } from '../../world/Merged'

export const box = new BoxGeometry(1, 1, 1)
export const soft = new RoundedBoxGeometry(1, 1, 1, 3, 0.12)
export const round = new CylinderGeometry(0.5, 0.5, 1, 20)
export const shade = new CylinderGeometry(0.28, 0.5, 1, 20)
export const ball = new SphereGeometry(0.5, 16, 12)
export const leaves = new IcosahedronGeometry(0.5, 1)
export const cone = new ConeGeometry(0.5, 1, 20)
export const hoop = new TorusGeometry(0.5, 0.045, 8, 28)

export type Triple = readonly [number, number, number]
export const part = (
  geometry: Part['geometry'],
  color: string,
  position: Triple,
  scale: Triple,
  rotation?: Triple,
): Part => ({ geometry, color, position, scale, rotation })

/** Moves parts drawn around the origin to a spot, turned by quarter turns or any angle. */
export function placed(parts: Part[], [x, y, z]: Triple, turn = 0): Part[] {
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)]
  return parts.map((item) => {
    const [a, b, c] = item.position!
    const [tiltX, tiltY, tiltZ] = item.rotation ?? [0, 0, 0]
    return {
      ...item,
      position: [x + a * cos + c * sin, y + b, z - a * sin + c * cos],
      // Only upright pieces, or ones that aren't turned, keep their own tilt.
      rotation: [tiltX, tiltY + turn, tiltZ],
    }
  })
}
