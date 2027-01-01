import { Color, MeshBasicMaterial } from 'three'

export const NEON = { pink: '#ff3d81', teal: '#2ff3e0', amber: '#ffb52e', violet: '#a56bff' }

interface Tube {
  material: MeshBasicMaterial
  off: Color
  on: Color
}
const tubes = new Map<string, Tube>()

/** Glass tubing that is pale by day and glows at night. One material per colour, shared by the whole park. */
export function neon(color: string) {
  let tube = tubes.get(color)
  if (!tube) {
    const on = new Color(color)
    const off = new Color('#e9dfd2').lerp(on, 0.35).multiplyScalar(0.8)
    // Brighter than white, so it glows. Teal looks far brighter than pink, so it needs less.
    const brightness = on.r * 0.21 + on.g * 0.72 + on.b * 0.07
    tube = {
      material: new MeshBasicMaterial({ color: off }),
      off,
      on: on.clone().multiplyScalar(1.45 / (brightness + 0.28)),
    }
    tubes.set(color, tube)
  }
  return tube.material
}

/** Called each frame while evening turns to night, or back. */
export function lightNeon(night: number) {
  for (const { material, off, on } of tubes.values()) material.color.lerpColors(off, on, night)
}
