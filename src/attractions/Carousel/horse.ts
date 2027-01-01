import { CapsuleGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import type { Part } from '../../world/Merged'

const body = new CapsuleGeometry(0.34, 0.75, 6, 14)
const neck = new CapsuleGeometry(0.17, 0.5, 5, 12)
const head = new CapsuleGeometry(0.14, 0.3, 5, 12)
const legPart = new CapsuleGeometry(0.085, 0.3, 4, 8)
const hoof = new CylinderGeometry(0.09, 0.11, 0.12, 10)
const tuft = new SphereGeometry(0.13, 10, 8)
const ear = new CylinderGeometry(0, 0.055, 0.16, 8)
const saddle = new TorusGeometry(0.33, 0.075, 8, 20)
const pole = new CylinderGeometry(0.045, 0.045, 4.3, 10)

/** Front legs tucked up and back legs stretched out, as if galloping. Faces +z. */
const legs = [
  { x: 0.18, z: 0.42, upper: -0.95, lower: 0.75 },
  { x: -0.18, z: 0.42, upper: -0.45, lower: 1.15 },
  { x: 0.18, z: -0.45, upper: 0.75, lower: 1.15 },
  { x: -0.18, z: -0.45, upper: 0.4, lower: 0.85 },
]

export function createHorse(coat: string, mane: string, trim: string): Part[] {
  return [
    { geometry: body, color: coat, position: [0, 0, 0], rotation: [Math.PI / 2, 0, 0] },
    { geometry: neck, color: coat, position: [0, 0.42, 0.62], rotation: [0.55, 0, 0] },
    { geometry: head, color: coat, position: [0, 0.76, 0.98], rotation: [1.95, 0, 0] },
    ...[-0.07, 0.07].map((x): Part => ({ geometry: ear, color: coat, position: [x, 0.98, 0.8] })),
    ...[0, 1, 2, 3, 4].map((index): Part => ({
      geometry: tuft,
      color: mane,
      position: [0, 0.96 - index * 0.16, 0.7 - index * 0.1],
      scale: [0.75, 1, 1],
    })),
    ...[0, 1, 2, 3].map((index): Part => ({
      geometry: tuft,
      color: mane,
      position: [0, 0.16 - index * 0.14, -0.76 - Math.sin(index * 0.9) * 0.14],
      scale: 1.1 - index * 0.15,
    })),
    ...legs.flatMap(({ x, z, upper, lower }): Part[] => {
      // The lower leg starts where the upper one ends.
      const kneeY = -0.2 - Math.cos(upper) * 0.4
      const kneeZ = z - Math.sin(upper) * 0.4
      const footY = kneeY - Math.cos(lower) * 0.42
      const footZ = kneeZ - Math.sin(lower) * 0.42
      return [
        {
          geometry: legPart,
          color: coat,
          position: [x, (-0.2 + kneeY) / 2, (z + kneeZ) / 2],
          rotation: [upper, 0, 0],
        },
        {
          geometry: legPart,
          color: coat,
          position: [x, (kneeY + footY) / 2, (kneeZ + footZ) / 2],
          rotation: [lower, 0, 0],
          scale: [0.8, 0.9, 0.8],
        },
        { geometry: hoof, color: '#5a3d2e', position: [x, footY, footZ], rotation: [lower, 0, 0] },
      ]
    }),
    { geometry: saddle, color: trim, position: [0, 0.02, 0.08], scale: [1.05, 1.05, 2.4] },
    { geometry: tuft, color: '#ffc93c', position: [0, 0.4, -0.12], scale: [2, 0.7, 1.6] },
    { geometry: pole, color: '#ffc93c', position: [0, 0.75, 0.05] },
  ]
}
