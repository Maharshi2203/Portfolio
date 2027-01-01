import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from 'three'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import { getAttraction } from '../data/park'
import { useParkStore } from '../store/useParkStore'
import {
  DEFAULT_DISTANCE,
  DEFAULT_PITCH,
  drivingPose,
  portraitScale,
  walkingFov,
  walkingPose,
} from './cameraPose'
import { buggy, input, walker } from './state'

const MIN_DISTANCE = 12
const MAX_DISTANCE = 34
/** Extra metres back for each metre per second. */
const SPEED_ZOOM = 0.22

/** Seconds to glide back after a ride, or between walking and driving. */
const RETURN_SECONDS = 1.2
const DRIVING_FOV = 45
/** Radians to turn for each pixel dragged. */
const LOOK_SPEED = 0.0036
const MAX_LOOK_UP = 1.2
const MAX_LOOK_DOWN = -1

const lookAt = new Vector3()
const goal = new Vector3()

/** On foot, the visitor's own eyes. In the buggy, a view from above that draws back at speed. */
export function FollowCamera() {
  const target = useRef(buggy.position.clone())
  const eyes = useRef(walker.position.clone())
  const stride = useRef(0)
  const bounce = useRef(0)
  const chosenDistance = useRef(DEFAULT_DISTANCE)
  const distance = useRef<number | null>(null)
  const pitch = useRef(DEFAULT_PITCH)
  const visiting = useRef(false)
  const lastMode = useRef(useParkStore.getState().mode)
  /** Where the camera is gliding back from. `progress` runs from 0 to 1 on the way. */
  const glide = useRef({
    position: new Vector3(),
    rotation: new Quaternion(),
    fov: DRIVING_FOV,
    progress: 1,
  })

  useFrame(({ camera }, rawDelta) => {
    const { status, tour, overlay, mode } = useParkStore.getState()
    if (status !== 'driving') return
    const lens = camera as PerspectiveCamera
    const back = glide.current
    if (tour) {
      back.progress = 0
      return
    }
    // Stay put behind the panel that follows a ride.
    if (back.progress === 0 && overlay) return
    const delta = Math.min(rawDelta, 0.1)
    const starting = back.progress === 0 || mode !== lastMode.current
    lastMode.current = mode
    if (starting) {
      back.progress = 0
      back.position.copy(camera.position)
      back.rotation.copy(camera.quaternion)
      back.fov = lens.fov
    }

    if (mode === 'walk') followOnFoot(lens, delta)
    else followBuggy(lens, delta)

    let fov = mode === 'walk' ? walkingFov(lens.aspect) : DRIVING_FOV
    if (back.progress < 1) {
      back.progress = prefersReducedMotion() ? 1 : Math.min(back.progress + delta / RETURN_SECONDS, 1)
      const left = 1 - MathUtils.smootherstep(back.progress, 0, 1)
      camera.position.lerp(back.position, left)
      camera.quaternion.slerp(back.rotation, left)
      fov = MathUtils.lerp(fov, back.fov, left)
    }
    // Close up, a nearer cut-off stops walls and leaves being sliced open.
    const near = mode === 'walk' ? 0.12 : 0.5
    if (Math.abs(lens.fov - fov) > 0.001 || lens.near !== near) {
      lens.fov = fov
      lens.near = near
      lens.updateProjectionMatrix()
    }
  })

  function followOnFoot(camera: PerspectiveCamera, delta: number) {
    walker.heading -= input.lookX * LOOK_SPEED
    walker.pitch = MathUtils.clamp(walker.pitch - input.lookY * LOOK_SPEED, MAX_LOOK_DOWN, MAX_LOOK_UP)
    input.lookX = input.lookY = input.zoom = 0
    walker.heading -= input.pad.lookX * 2.4 * delta
    walker.pitch = MathUtils.clamp(walker.pitch - input.pad.lookY * 1.6 * delta, MAX_LOOK_DOWN, MAX_LOOK_UP)

    if (eyes.current.distanceTo(walker.position) > 6) eyes.current.copy(walker.position)
    else eyes.current.lerp(walker.position, 1 - Math.exp(-22 * delta))

    // The gentle rise and fall of footsteps.
    stride.current += walker.speed * delta * 1.55
    const steps = prefersReducedMotion() ? 0 : Math.min(walker.speed / 5, 1)
    bounce.current = MathUtils.damp(bounce.current, steps, 8, delta)
    walkingPose(eyes.current, walker.heading, walker.pitch, camera.position, lookAt)
    camera.position.y += Math.sin(stride.current * 2) * 0.026 * bounce.current
    const sway = Math.sin(stride.current) * 0.02 * bounce.current
    camera.position.x += Math.cos(walker.heading) * sway
    camera.position.z -= Math.sin(walker.heading) * sway
    camera.up.set(0, 1, 0)
    camera.lookAt(lookAt)
  }

  function followBuggy(camera: PerspectiveCamera, delta: number) {
    chosenDistance.current = MathUtils.clamp(chosenDistance.current + input.zoom, MIN_DISTANCE, MAX_DISTANCE)
    input.zoom = input.lookX = input.lookY = 0

    // Parked by a tall attraction, look up at it. Driving off returns to the usual view.
    const { nearby } = useParkStore.getState()
    const attraction = nearby && getAttraction(nearby)
    const slowEnough = Math.abs(buggy.speed) < (visiting.current ? 7 : 3)
    const view = attraction && slowEnough ? attraction.view : undefined
    visiting.current = view !== undefined
    goal.copy(buggy.position)
    if (attraction && view) {
      goal.x = (goal.x + attraction.position[0]) / 2
      goal.z = (goal.z + attraction.position[1]) / 2
      goal.y += view.lift
    }
    pitch.current = MathUtils.damp(pitch.current, view?.pitch ?? DEFAULT_PITCH, 2.5, delta)

    const speedZoom = prefersReducedMotion() ? 0 : Math.abs(buggy.speed) * SPEED_ZOOM
    const { aspect } = camera
    const usual = ((view?.distance ?? chosenDistance.current) + speedZoom) * portraitScale(aspect)
    const wanted = (aspect < 1 && view?.portraitDistance) || usual
    distance.current = MathUtils.damp(distance.current ?? wanted, wanted, 2.5, delta)

    // Jump straight there after fast travel or a reset, rather than flying across the park.
    if (target.current.distanceTo(goal) > 15) target.current.copy(goal)
    else target.current.lerp(goal, 1 - Math.exp(-(view ? 3 : 7) * delta))

    drivingPose(target.current, distance.current, camera.position, lookAt, pitch.current)
    camera.up.set(0, 1, 0)
    camera.lookAt(lookAt)
  }

  return null
}
