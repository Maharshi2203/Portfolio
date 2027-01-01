import type { Vector3 } from 'three'

/** The park is always seen from the south, looking down at this angle. */
export const DEFAULT_PITCH = 0.68
const LOOK_HEIGHT = 1
export const DEFAULT_DISTANCE = 22

/** Portrait screens see less to the sides, so the camera sits further back. */
export function portraitScale(aspect: number) {
  return aspect < 1 ? 1.3 : 1
}

/** Works out where the driving camera sits, and what it looks at, for a target on the ground. */
export function drivingPose(
  target: Vector3,
  distance: number,
  position: Vector3,
  lookAt: Vector3,
  pitch = DEFAULT_PITCH,
) {
  lookAt.copy(target)
  lookAt.y += LOOK_HEIGHT
  position.copy(lookAt)
  position.y += Math.sin(pitch) * distance
  position.z += Math.cos(pitch) * distance
}

export const EYE_HEIGHT = 1.64

/** Upright phones need a wider lens to see anything to the sides. */
export const walkingFov = (aspect: number) => (aspect < 1 ? 74 : 62)

/** Works out what someone standing at `feet` sees. Heading 0 is south; a positive pitch looks up. */
export function walkingPose(
  feet: Vector3,
  heading: number,
  pitch: number,
  position: Vector3,
  lookAt: Vector3,
) {
  position.copy(feet)
  position.y += EYE_HEIGHT
  lookAt.set(
    position.x + Math.sin(heading) * Math.cos(pitch) * 10,
    position.y + Math.sin(pitch) * 10,
    position.z + Math.cos(heading) * Math.cos(pitch) * 10,
  )
}
