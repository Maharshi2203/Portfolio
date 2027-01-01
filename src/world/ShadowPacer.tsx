import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { useParkStore } from '../store/useParkStore'

/**
 * Redraws shadows only on some frames, because they cost as much as the picture itself.
 * Most often when driving, where a late shadow would trail behind the car.
 */
export function ShadowPacer() {
  const gl = useThree((state) => state.gl)
  const frame = useRef(0)

  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    return () => {
      gl.shadowMap.autoUpdate = true
    }
  }, [gl])

  useFrame(() => {
    const { quality, mode, room } = useParkStore.getState()
    const pace = room ? 12 : quality === 0 ? 4 : mode === 'walk' ? 3 : 2
    if (frame.current++ % pace === 0) gl.shadowMap.needsUpdate = true
  })

  return null
}
