import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { CatmullRomCurve3, MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { GATE } from '../data/park'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import { useParkStore } from '../store/useParkStore'
import { walkingFov, walkingPose } from './cameraPose'
import { walker } from './state'

const FLIGHT_SECONDS = 5
const GATE_FOV = 45

const position = new Vector3()
const lookAt = new Vector3()

/** Frames the entrance gate, then glides down to eye level, where the greeter is waiting. */
export function IntroCamera() {
  const status = useParkStore((state) => state.status)
  const finishIntro = useParkStore((state) => state.finishIntro)
  const aspect = useThree((state) => state.viewport.aspect)
  const flight = useRef({ progress: 0 })
  const curves = useRef<{ position: CatmullRomCurve3; lookAt: CatmullRomCurve3 } | null>(null)

  useEffect(() => {
    // Narrow screens stand further back so the whole gate fits.
    const back = Math.min(24 * Math.max(1, 1.15 / aspect), 56)
    walkingPose(walker.position, walker.heading, walker.pitch, position, lookAt)
    // Coming back from Quick View, the visitor may be anywhere, so fly over the rooftops.
    const far = Math.abs(position.z - GATE[1]) > 25
    const over = far
      ? new Vector3(position.x * 0.5, 34, (position.z + GATE[1]) / 2)
      : new Vector3(position.x + 3.4, 3.1, position.z + 8)
    curves.current = {
      position: new CatmullRomCurve3([new Vector3(0, 6.5, GATE[1] + back), over, position.clone()]),
      lookAt: new CatmullRomCurve3([
        new Vector3(0, 6, GATE[1]),
        far ? new Vector3(position.x, 2, position.z) : new Vector3(-0.6, 3.4, GATE[1]),
        lookAt.clone(),
      ]),
    }
  }, [aspect])

  useEffect(() => {
    if (status !== 'intro') return
    if (prefersReducedMotion()) {
      finishIntro()
      return
    }
    const tween = gsap.to(flight.current, {
      progress: 1,
      duration: FLIGHT_SECONDS,
      ease: 'power2.inOut',
      onComplete: finishIntro,
    })
    return () => {
      tween.kill()
    }
  }, [status, finishIntro])

  useFrame(({ camera }) => {
    if (useParkStore.getState().status === 'driving' || !curves.current) return
    const { progress } = flight.current
    const lens = camera as PerspectiveCamera
    curves.current.position.getPoint(progress, lens.position)
    camera.up.set(0, 1, 0)
    camera.lookAt(curves.current.lookAt.getPoint(progress, lookAt))
    lens.fov = MathUtils.lerp(GATE_FOV, walkingFov(lens.aspect), progress)
    lens.updateProjectionMatrix()
  })

  return null
}
