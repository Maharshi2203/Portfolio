import { useFrame } from '@react-three/fiber'
import { Vector3 } from 'three'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import { useParkStore } from '../store/useParkStore'
import { buggy } from './state'
import { terrain } from './terrain'

const direction = new Vector3()

/** Updates the values shared by everything that sways or grows around the camera. */
export function Wind() {
  useFrame(({ camera }, delta) => {
    if (!prefersReducedMotion()) terrain.uTime.value += Math.min(delta, 0.1)
    terrain.uBuggy.value.copy(buggy.position)
    // Where the camera's line of sight meets the ground, but never too far off.
    camera.getWorldDirection(direction)
    const onFoot = useParkStore.getState().mode === 'walk'
    if (onFoot && camera.position.y < 4) {
      // At eye level, grass grows from the visitor's feet onwards.
      const flat = Math.hypot(direction.x, direction.z) || 1
      const ahead = terrain.uPatch.value * 0.36
      terrain.uFocus.value.set(
        camera.position.x + (direction.x / flat) * ahead,
        camera.position.z + (direction.z / flat) * ahead,
      )
      return
    }
    const reach = Math.min(camera.position.y / Math.max(-direction.y, 0.01), 45)
    terrain.uFocus.value.set(
      camera.position.x + direction.x * reach,
      camera.position.z + direction.z * reach - 8,
    )
  })
  return null
}
