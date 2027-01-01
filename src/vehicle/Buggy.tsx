import type { DynamicRayCastVehicleController } from '@dimforge/rapier3d-compat'
import { useFrame } from '@react-three/fiber'
import {
  CuboidCollider,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
  type RapierRigidBody,
} from '@react-three/rapier'
import { useEffect, useRef } from 'react'
import { MathUtils, Quaternion, Vector3, type Group } from 'three'
import { BUGGY_START, isInPond, isInsidePark, SPAWN_HEADING, surfaceHeight, type Point } from '../data/park'
import { isDriving, useParkStore } from '../store/useParkStore'
import { updateNearby } from '../world/nearby'
import { buggy, input } from '../world/state'
import { BuggyModel, TRACK, Wheel, WHEEL_RADIUS, WHEELBASE } from './BuggyModel'
import { readControls } from './controls'

// Driving feel. These are the numbers to change to make it faster or calmer.
const TOP_SPEED = 14
const BOOST_SPEED = 23
const REVERSE_SPEED = 6
const ENGINE_FORCE = 320
const BOOST_FORCE = 520
const BRAKE_FORCE = 9
/** Slows the buggy when nothing is pressed. */
const ROLLING_BRAKE = 1.2
const STEER_ANGLE = 0.62
/** Steering is gentler at speed, so the buggy doesn't spin or tip. */
const STEER_ANGLE_FAST = 0.16
const JUMP_SPEED = 5.5
const MASS = 100

const REST_LENGTH = 0.32
const WHEELS = [
  { x: TRACK, z: WHEELBASE, steers: true },
  { x: -TRACK, z: WHEELBASE, steers: true },
  { x: TRACK, z: -WHEELBASE, steers: false },
  { x: -TRACK, z: -WHEELBASE, steers: false },
]

/** Height of the body above the ground when parked. */
const RIDE_HEIGHT = 0.66
const FALLEN_BELOW = -6
const FLIPPED_SECONDS = 1.5

const UP = new Vector3(0, 1, 0)
const quaternion = new Quaternion()
const forward = new Vector3()
const up = new Vector3()

export function Buggy() {
  const { world } = useRapier()
  const body = useRef<RapierRigidBody>(null)
  const wheels = useRef<(Group | null)[]>([])
  const vehicle = useRef<DynamicRayCastVehicleController | null>(null)
  const steering = useRef(0)
  const flippedFor = useRef(0)
  /** The last place the buggy was driving normally, for when it falls out of the park. */
  const safe = useRef<{ point: Point; heading: number }>({ point: BUGGY_START, heading: SPAWN_HEADING })
  // Returning from Quick View puts the visitor back where they were.
  const start = useRef({ x: buggy.position.x, z: buggy.position.z, heading: buggy.heading })

  useEffect(() => {
    const chassis = body.current
    if (!chassis) return
    // A low centre of mass keeps the buggy on its wheels.
    chassis.setAdditionalMassProperties(
      MASS,
      { x: 0, y: -0.15, z: 0 },
      { x: 50, y: 60, z: 30 },
      { x: 0, y: 0, z: 0, w: 1 },
      true,
    )
    const controller = world.createVehicleController(chassis)
    controller.indexUpAxis = 1
    controller.setIndexForwardAxis = 2
    WHEELS.forEach(({ x, z }, index) => {
      controller.addWheel(
        { x, y: 0, z },
        { x: 0, y: -1, z: 0 },
        { x: -1, y: 0, z: 0 },
        REST_LENGTH,
        WHEEL_RADIUS,
      )
      controller.setWheelSuspensionStiffness(index, 32)
      controller.setWheelSuspensionCompression(index, 3.2)
      controller.setWheelSuspensionRelaxation(index, 4)
      controller.setWheelMaxSuspensionTravel(index, 0.3)
      controller.setWheelFrictionSlip(index, 2.4)
    })
    vehicle.current = controller
    return () => {
      vehicle.current = null
      world.removeVehicleController(controller)
    }
  }, [world])

  useBeforePhysicsStep((stepWorld) => {
    const chassis = body.current
    const controller = vehicle.current
    if (!chassis || !controller) return

    const { x, y, z, w } = chassis.rotation()
    forward.set(0, 0, 1).applyQuaternion(quaternion.set(x, y, z, w))
    const velocity = chassis.linvel()
    const speed = forward.x * velocity.x + forward.y * velocity.y + forward.z * velocity.z
    buggy.speed = speed

    const driving = isDriving() && useParkStore.getState().mode === 'buggy'
    const { throttle, steer, brake, boost } = driving
      ? readControls()
      : { throttle: 0, steer: 0, brake: true, boost: false }

    let engine = 0
    let braking = ROLLING_BRAKE
    if (brake) braking = BRAKE_FORCE
    else if (throttle > 0) {
      braking = 0
      if (speed < (boost ? BOOST_SPEED : TOP_SPEED)) engine = throttle * (boost ? BOOST_FORCE : ENGINE_FORCE)
    } else if (throttle < 0) {
      if (speed > 1) braking = BRAKE_FORCE
      else {
        braking = 0
        if (speed > -REVERSE_SPEED) engine = throttle * ENGINE_FORCE * 0.7
      }
    }

    const limit = MathUtils.lerp(STEER_ANGLE, STEER_ANGLE_FAST, Math.min(Math.abs(speed) / BOOST_SPEED, 1))
    steering.current = MathUtils.damp(steering.current, steer * limit, 9, stepWorld.timestep)

    WHEELS.forEach(({ steers }, index) => {
      if (steers) controller.setWheelSteering(index, steering.current)
      controller.setWheelEngineForce(index, engine)
      controller.setWheelBrake(index, braking)
    })
    controller.updateVehicle(stepWorld.timestep)

    const grounded = WHEELS.some((_, index) => controller.wheelIsInContact(index))
    buggy.grounded = grounded
    buggy.braking = brake || (throttle < 0 && speed > 1)
    if (input.jump && driving && grounded) {
      chassis.setLinvel({ x: velocity.x, y: JUMP_SPEED, z: velocity.z }, true)
    }
    if (driving) input.jump = false

    if (driving && throttle !== 0 && !useParkStore.getState().hasDriven) useParkStore.getState().markDriven()
  })

  useFrame((_, rawDelta) => {
    const chassis = body.current
    const controller = vehicle.current
    if (!chassis || !controller) return
    const delta = Math.min(rawDelta, 0.1)

    const position = chassis.translation()
    const rotation = chassis.rotation()
    quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w)
    forward.set(0, 0, 1).applyQuaternion(quaternion)
    up.copy(UP).applyQuaternion(quaternion)
    buggy.position.set(position.x, position.y, position.z)
    buggy.heading = Math.atan2(forward.x, forward.z)

    WHEELS.forEach(({ x, z, steers }, index) => {
      const wheel = wheels.current[index]
      if (!wheel) return
      wheel.position.set(x, -(controller.wheelSuspensionLength(index) ?? REST_LENGTH), z)
      wheel.rotation.set(controller.wheelRotation(index) ?? 0, steers ? steering.current : 0, 0, 'YXZ')
    })

    // Put the buggy back when it falls off, stays flipped, or the visitor asks.
    const upright = up.y > 0.4
    flippedFor.current = upright ? 0 : flippedFor.current + delta
    if (upright && Math.abs(position.y - RIDE_HEIGHT) < 0.3 && isInsidePark([position.x, position.z], 2)) {
      safe.current = { point: [position.x, position.z], heading: buggy.heading }
    }
    if (position.y < FALLEN_BELOW || (position.y < 0.9 && isInPond([position.x, position.z], -0.5)))
      buggy.placeAt = safe.current
    else if (
      (input.reset && useParkStore.getState().mode === 'buggy') ||
      flippedFor.current > FLIPPED_SECONDS
    ) {
      buggy.placeAt = { point: [position.x, position.z], heading: buggy.heading }
    }
    if (useParkStore.getState().mode === 'buggy') input.reset = false

    if (buggy.placeAt) {
      const { point, heading } = buggy.placeAt
      quaternion.setFromAxisAngle(UP, heading)
      chassis.setTranslation(
        { x: point[0], y: RIDE_HEIGHT + 0.5 + surfaceHeight(point[0], point[1]), z: point[1] },
        true,
      )
      chassis.setRotation(quaternion, true)
      chassis.setLinvel({ x: 0, y: 0, z: 0 }, true)
      chassis.setAngvel({ x: 0, y: 0, z: 0 }, true)
      buggy.position.set(point[0], RIDE_HEIGHT, point[1])
      buggy.heading = heading
      buggy.placeAt = null
      flippedFor.current = 0
    }

    if (useParkStore.getState().mode === 'buggy') updateNearby(buggy.position)
  })

  return (
    <RigidBody
      ref={body}
      name="buggy"
      colliders={false}
      canSleep={false}
      ccd
      angularDamping={0.8}
      position={[start.current.x, RIDE_HEIGHT + 0.1, start.current.z]}
      rotation={[0, start.current.heading, 0]}
    >
      <CuboidCollider args={[0.78, 0.28, 1.6]} position={[0, 0.25, 0]} density={0} friction={0.3} />
      <CuboidCollider args={[0.55, 0.3, 0.6]} position={[0, 0.85, -0.3]} density={0} friction={0.3} />
      <BuggyModel />
      {WHEELS.map((_, index) => (
        <Wheel
          key={index}
          ref={(group) => {
            wheels.current[index] = group
          }}
        />
      ))}
    </RigidBody>
  )
}
