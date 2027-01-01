import type { KinematicCharacterController } from '@dimforge/rapier3d-compat'
import { useFrame } from '@react-three/fiber'
import {
  CapsuleCollider,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
  type RapierCollider,
  type RapierRigidBody,
} from '@react-three/rapier'
import { useEffect, useRef } from 'react'
import { surfaceHeight } from '../data/park'
import { isDriving, useParkStore } from '../store/useParkStore'
import { updateNearby } from './nearby'
import { input, walker } from './state'

// Walking feel. These are the numbers to change to make it brisker or calmer.
const WALK_SPEED = 4.2
const RUN_SPEED = 8
/** Radians per second, for the arrow keys. */
const TURN_SPEED = 1.9
const JUMP_SPEED = 4.4
const GRAVITY = 12
/** How quickly you reach full speed and stop again. */
const EASE = 11

const HALF_HEIGHT = 0.55
const RADIUS = 0.32
/** From the ground to the middle of the body, with a sliver of air so nothing snags. */
const CENTRE = HALF_HEIGHT + RADIUS + 0.02

const UNDERGROUND = -60
/** Set down from a little above, so nobody lands inside a floor or step. */
const LIFT = 0.25

const isDown = (...codes: string[]) => codes.some((code) => input.keys.has(code))
const axis = (positive: boolean, negative: boolean) => Number(positive) - Number(negative)

/** The visitor on foot. Nothing is drawn: the park is seen through their eyes. */
export function Walker() {
  const { world } = useRapier()
  const body = useRef<RapierRigidBody>(null)
  const collider = useRef<RapierCollider>(null)
  const controller = useRef<KinematicCharacterController | null>(null)
  const velocity = useRef({ x: 0, y: 0, z: 0 })
  const onFoot = useParkStore((state) => state.mode === 'walk')

  useEffect(() => {
    const steps = world.createCharacterController(0.03)
    steps.enableAutostep(0.4, 0.15, true)
    steps.enableSnapToGround(0.35)
    // Cones and crates can be nudged out of the way.
    steps.setApplyImpulsesToDynamicBodies(true)
    steps.setCharacterMass(60)
    controller.current = steps
    return () => {
      controller.current = null
      world.removeCharacterController(steps)
    }
  }, [world])

  // The buggy mustn't bump into an invisible person, so their body waits underground meanwhile.
  useEffect(() => {
    const { x, z } = walker.position
    const y = onFoot ? CENTRE + surfaceHeight(x, z) + LIFT : UNDERGROUND
    body.current?.setTranslation({ x, y, z }, true)
  }, [onFoot])

  useBeforePhysicsStep((stepWorld) => {
    if (!onFoot || !body.current || !collider.current || !controller.current) return
    const step = stepWorld.timestep

    if (walker.placeAt) {
      const { point, heading } = walker.placeAt
      walker.placeAt = null
      const ground = surfaceHeight(point[0], point[1]) + LIFT
      walker.position.set(point[0], ground, point[1])
      walker.heading = heading
      walker.pitch = 0
      velocity.current = { x: 0, y: 0, z: 0 }
      body.current.setTranslation({ x: point[0], y: CENTRE + ground, z: point[1] }, true)
      return
    }

    let forward = 0
    let right = 0
    let run = false
    if (isDriving()) {
      forward =
        axis(isDown('KeyW', 'ArrowUp'), isDown('KeyS', 'ArrowDown')) + input.stick.y + input.pad.forward
      right = axis(isDown('KeyD'), isDown('KeyA')) + input.stick.x + input.pad.steer
      run = isDown('ShiftLeft', 'ShiftRight') || input.touchBoost || input.pad.boost
      walker.heading += axis(isDown('ArrowLeft'), isDown('ArrowRight')) * TURN_SPEED * step
    }
    const push = Math.hypot(forward, right)
    if (push > 1) {
      forward /= push
      right /= push
    }
    if (push > 0.1 && !useParkStore.getState().hasDriven) useParkStore.getState().markDriven()

    const speed = run ? RUN_SPEED : WALK_SPEED
    const sin = Math.sin(walker.heading)
    const cos = Math.cos(walker.heading)
    const ease = 1 - Math.exp(-EASE * step)
    const moving = velocity.current
    moving.x += ((sin * forward - cos * right) * speed - moving.x) * ease
    moving.z += ((cos * forward + sin * right) * speed - moving.z) * ease

    const steps = controller.current
    if (steps.computedGrounded() && moving.y <= 0) {
      moving.y = input.jump && isDriving() ? JUMP_SPEED : -1
    } else moving.y -= GRAVITY * step
    input.jump = input.reset = false

    steps.computeColliderMovement(collider.current, {
      x: moving.x * step,
      y: moving.y * step,
      z: moving.z * step,
    })
    const moved = steps.computedMovement()
    const at = body.current.translation()
    const next = { x: at.x + moved.x, y: Math.max(at.y + moved.y, CENTRE - 0.1), z: at.z + moved.z }
    body.current.setNextKinematicTranslation(next)
    walker.speed = Math.hypot(moved.x, moved.z) / step
    walker.position.set(next.x, next.y - CENTRE, next.z)
  })

  useFrame(() => {
    if (onFoot) updateNearby(walker.position)
  })

  return (
    <RigidBody
      ref={body}
      name="walker"
      type="kinematicPosition"
      colliders={false}
      position={[walker.position.x, CENTRE, walker.position.z]}
    >
      <CapsuleCollider ref={collider} args={[HALF_HEIGHT, RADIUS]} friction={0} />
    </RigidBody>
  )
}
