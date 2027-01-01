import { useFrame } from '@react-three/fiber'
import { MathUtils } from 'three'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import { useParkStore } from '../store/useParkStore'
import { lightNeon } from './neon'
import { terrain } from './terrain'

const SECONDS = 3

/** Moves the shared `uNight` value between evening (0) and night (1). Everything else follows it. */
export function DayNight() {
  useFrame((_, delta) => {
    const wanted = useParkStore.getState().night ? 1 : 0
    const { uNight } = terrain
    if (uNight.value !== wanted) {
      const step = prefersReducedMotion() ? 1 : Math.min(delta, 0.1) / SECONDS
      uNight.value = MathUtils.clamp(uNight.value + (wanted ? step : -step), 0, 1)
    }
    lightNeon(uNight.value)
  }, -1)
  return null
}
