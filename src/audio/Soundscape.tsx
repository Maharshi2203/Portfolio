import { useFrame } from '@react-three/fiber'
import { useEffect } from 'react'
import { audio, pauseSound, resumeSound } from './sound'

/** Moves the visitor's ears around the park with the camera. */
export function Soundscape() {
  useEffect(() => {
    resumeSound()
    return pauseSound
  }, [])
  useFrame(({ camera }, delta) => audio.engine?.update(camera, Math.min(delta, 0.1)))
  return null
}
