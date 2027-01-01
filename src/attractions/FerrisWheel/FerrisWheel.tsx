import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import {
  LineCurve3,
  TorusGeometry,
  TubeGeometry,
  CylinderGeometry,
  MathUtils,
  Vector3,
  type Group,
  type PerspectiveCamera,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { content } from '../../data/content'
import type { Project } from '../../data/types'
import { useParkStore } from '../../store/useParkStore'
import { Instances, type Placement } from '../../world/Instances'
import { Merged, type Part } from '../../world/Merged'
import { SignBoard } from '../../world/SignBoard'
import { input } from '../../world/state'
import { terrain } from '../../world/terrain'
import type { AttractionProps } from '../AttractionModel'
import { useClickable } from '../useClickable'
import { useProjectCard } from '../useProjectCard'
import { neon, NEON } from '../../world/neon'
import { useTour } from '../useTour'

const RADIUS = 6.6
const HUB_HEIGHT = 9.9
/** Distance of each rim from the middle of the wheel. */
const RIM_OFFSET = 1.15
/** Radians per second: about one turn a minute. */
const TURN_SPEED = 0.11
const SPOKES = 12
const BULBS = 48

const CABIN_COLORS = ['#c8243f', '#ffc93c', '#128a8c', '#e88a2d']
const CARD = { width: 1.5, height: 1.01 }

const bulbs = [-1, 1].flatMap((side) =>
  Array.from({ length: BULBS }, (_, index): Placement => {
    const angle = (index / BULBS) * Math.PI * 2
    return { position: [Math.cos(angle) * RADIUS, Math.sin(angle) * RADIUS, side * (RIM_OFFSET + 0.16)] }
  }),
)

const { projects } = content
/** One cabin for each project, and plain ones to fill the wheel. */
const cabinCount = Math.max(projects.length, 8)
const cabinScale = Math.min(1.2, (Math.PI * 2 * RADIUS) / cabinCount / 2.6)

/** One full turn. */
const RIDE_SECONDS = 38
/** Where a rider's eyes are, measured from the cabin's pivot. */
const EYE = { y: -0.56, z: -0.28 }
const ahead = new Vector3()

/** Eases gently away from the platform and back to it, turning steadily in between. */
function rideProgress(t: number) {
  const ease = 0.12
  const top = 1 / (1 - ease)
  if (t < ease) return (top * t * t) / (2 * ease)
  if (t > 1 - ease) return 1 - (top * (1 - t) ** 2) / (2 * ease)
  return top * (t - ease / 2)
}

/** A star of neon across the front and back of the wheel, inside a ring of its own. */
const neonRing = new TorusGeometry(RADIUS + 0.17, 0.05, 8, 96)
const neonStar = mergeGeometries(
  Array.from({ length: SPOKES }, (_, index) => {
    const spot = (step: number) => {
      const angle = (step / SPOKES) * Math.PI * 2
      const radius = step % 2 ? RADIUS * 0.93 : RADIUS * 0.6
      return new Vector3(Math.sin(angle) * radius, Math.cos(angle) * radius, 0)
    }
    return new TubeGeometry(new LineCurve3(spot(index), spot(index + 1)), 1, 0.045, 6)
  }),
)

/** The projects ride. Visitors can take a seat, or click a project's cabin to open it. */
export default function FerrisWheel({ attraction }: AttractionProps) {
  const [x, z] = attraction.position
  const wheel = useRef<Group>(null)
  const cabins = useRef<(Group | null)[]>([])

  const riding = useTour('ferris-wheel')
  const turn = useRef(0)
  const lastTime = useRef(terrain.uTime.value)
  const ride = useRef({ clock: 0, from: 0, cabin: 0, yaw: 0, pitch: 0 })

  // The cabin nearest the platform is the one you board, and it starts at the bottom.
  useEffect(() => {
    if (!riding) return
    const step = (Math.PI * 2) / cabinCount
    const cabin = MathUtils.euclideanModulo(Math.round((-Math.PI - turn.current) / step), cabinCount)
    const from = -Math.PI - cabin * step
    ride.current = { clock: 0, from, cabin, yaw: 0, pitch: -0.06 }
    turn.current = from
    input.lookX = input.lookY = 0
  }, [riding])

  useFrame(({ camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    const now = ride.current
    if (riding) {
      now.clock = Math.min(now.clock + delta, RIDE_SECONDS)
      turn.current = now.from + rideProgress(now.clock / RIDE_SECONDS) * Math.PI * 2
    } else {
      // The shared park clock already stands still for visitors who prefer less motion.
      turn.current += (terrain.uTime.value - lastTime.current) * TURN_SPEED
    }
    lastTime.current = terrain.uTime.value

    if (wheel.current) wheel.current.rotation.z = turn.current
    cabins.current.forEach((cabin, index) => {
      if (!cabin) return
      const angle = turn.current + (index / cabinCount) * Math.PI * 2 + Math.PI / 2
      cabin.position.set(Math.cos(angle) * RADIUS, Math.sin(angle) * RADIUS, 0)
      cabin.rotation.z =
        Math.sin(terrain.uTime.value * 1.1 + index) * (riding && index === now.cabin ? 0.014 : 0.045)
    })
    const seat = cabins.current[now.cabin]
    if (!riding || !seat) return

    // Riders face south, over the whole park, and can look around.
    now.yaw = MathUtils.clamp(now.yaw - input.lookX * 0.0036 - input.pad.lookX * 2 * delta, -2.6, 2.6)
    now.pitch = MathUtils.clamp(now.pitch - input.lookY * 0.0036 - input.pad.lookY * 1.4 * delta, -0.9, 0.9)
    input.lookX = input.lookY = 0
    seat.updateWorldMatrix(true, false)
    camera.position.set(0, EYE.y * cabinScale, EYE.z * cabinScale).applyMatrix4(seat.matrixWorld)
    camera.up.set(0, 1, 0)
    ahead.set(
      camera.position.x + Math.sin(now.yaw) * Math.cos(now.pitch),
      camera.position.y + Math.sin(now.pitch),
      camera.position.z + Math.cos(now.yaw) * Math.cos(now.pitch),
    )
    camera.lookAt(ahead)
    const lens = camera as PerspectiveCamera
    const wide = lens.aspect < 1 ? 76 : 66
    if (lens.fov !== wide || lens.near !== 0.12) {
      lens.fov = wide
      lens.near = 0.12
      lens.updateProjectionMatrix()
    }

    const { tourStop, setTourStop, endTour } = useParkStore.getState()
    // Each project gets an equal share of the ride.
    const stop = Math.min(Math.floor((now.clock / RIDE_SECONDS) * projects.length), projects.length - 1)
    if (stop >= 0 && stop !== tourStop) setTourStop(stop)
    if (now.clock >= RIDE_SECONDS) endTour()
  })

  return (
    <RigidBody type="fixed" colliders={false} position={[x, 0, z]}>
      <CuboidCollider args={[5.2, 1.2, 2.5]} position={[0, 1.2, 0]} friction={0.1} />
      <Base />

      <group position={[0, HUB_HEIGHT, 0]}>
        <group ref={wheel}>
          {[-RIM_OFFSET, RIM_OFFSET].map((offset) => (
            <group key={offset} position={[0, 0, offset]}>
              <mesh geometry={neonRing} material={neon(NEON.pink)} />
              <mesh geometry={neonStar} material={neon(NEON.teal)} position-z={Math.sign(offset) * 0.12} />
              <mesh castShadow>
                <torusGeometry args={[RADIUS, 0.09, 10, 96]} />
                <meshStandardMaterial color="#fff1d8" roughness={0.35} metalness={0.2} />
              </mesh>
              <mesh castShadow>
                <torusGeometry args={[RADIUS * 0.55, 0.08, 8, 48]} />
                <meshStandardMaterial color="#128a8c" roughness={0.35} metalness={0.2} />
              </mesh>
              {Array.from({ length: SPOKES }, (_, index) => (
                <group key={index} rotation-z={(index / SPOKES) * Math.PI * 2}>
                  <mesh castShadow position={[0, RADIUS / 2, 0]}>
                    <cylinderGeometry args={[0.055, 0.055, RADIUS, 6]} />
                    <meshStandardMaterial color="#fff1d8" roughness={0.35} metalness={0.2} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
          <Instances placements={bulbs} shadows={false}>
            <sphereGeometry args={[0.13, 10, 8]} />
            <meshStandardMaterial color="#fff1cf" emissive="#ffb347" emissiveIntensity={2.4} />
          </Instances>
          <mesh castShadow rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.85, 0.85, 3, 28]} />
            <meshStandardMaterial color="#c8243f" roughness={0.35} />
          </mesh>
          <mesh rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.5, 0.5, 3.1, 28]} />
            <meshStandardMaterial
              color="#ffc93c"
              emissive="#ffa63c"
              emissiveIntensity={0.8}
              roughness={0.3}
            />
          </mesh>
        </group>

        {Array.from({ length: cabinCount }, (_, index) => (
          <group
            key={index}
            ref={(group) => {
              cabins.current[index] = group
            }}
          >
            <Cabin project={projects[index]} index={index} />
          </group>
        ))}
      </group>

      <SignBoard text={attraction.name} color={attraction.color} position={[0, 1.55, 3]} scale={0.95} />
    </RigidBody>
  )
}

/** Platform and the two A-shaped supports. */
function Base() {
  const platform = useMemo(() => new RoundedBoxGeometry(10.4, 0.5, 5, 3, 0.12), [])
  const lean = Math.atan2(4, HUB_HEIGHT)
  const length = Math.hypot(4, HUB_HEIGHT)

  return (
    <>
      <mesh castShadow receiveShadow geometry={platform} position={[0, 0.25, 0]}>
        <meshStandardMaterial color="#e9c79a" roughness={0.8} />
      </mesh>
      {[-2, 2].flatMap((depth) =>
        [-1, 1].map((side) => (
          <mesh
            key={`${depth}${side}`}
            castShadow
            position={[side * 2, HUB_HEIGHT / 2, depth]}
            rotation-z={side * lean}
          >
            <cylinderGeometry args={[0.2, 0.32, length, 12]} />
            <meshStandardMaterial color="#c8243f" roughness={0.4} />
          </mesh>
        )),
      )}
      <mesh castShadow position={[0, HUB_HEIGHT, 0]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.3, 0.3, 4.6, 16]} />
        <meshStandardMaterial color="#fff1d8" roughness={0.35} metalness={0.3} />
      </mesh>
    </>
  )
}

const cabinFloor = new RoundedBoxGeometry(1.7, 0.2, 1.4, 3, 0.09)

/** Everything in the cabin that has no project on it: tub, bench, rail, posts and hanger. */
const cabinShape = (color: string): Part[] => {
  const cream = '#fff1d8'
  const wall = (position: [number, number, number], size: [number, number, number]): Part => ({
    geometry: new RoundedBoxGeometry(...size, 2, 0.05),
    color,
    position,
  })
  return [
    {
      geometry: new CylinderGeometry(0.045, 0.045, 2.3 / cabinScale, 10),
      color: '#e9dfd2',
      rotation: [Math.PI / 2, 0, 0],
    },
    { geometry: cabinFloor, color: cream, position: [0, -1.78, 0] },
    // An open tub with real walls, so there is room to sit inside
    wall([0, -1.38, 0.78], [2, 0.74, 0.12]),
    wall([0, -1.38, -0.78], [2, 0.74, 0.12]),
    wall([-0.94, -1.38, 0], [0.12, 0.74, 1.56]),
    wall([0.94, -1.38, 0], [0.12, 0.74, 1.56]),
    {
      geometry: new RoundedBoxGeometry(1.7, 0.12, 0.46, 2, 0.05),
      color: '#8a5a3a',
      position: [0, -1.3, -0.45],
    },
    {
      geometry: new CylinderGeometry(0.035, 0.035, 1.8, 10),
      color: '#ffc93c',
      position: [0, -0.94, 0.78],
      rotation: [0, 0, Math.PI / 2],
    },
    ...[-0.88, 0.88].flatMap((x) =>
      [-0.72, 0.72].map((z): Part => ({
        geometry: new CylinderGeometry(0.035, 0.035, 1.3, 8),
        color: cream,
        position: [x, -0.5, z],
      })),
    ),
  ]
}
const cabinShapes = CABIN_COLORS.map(cabinShape)

function Cabin({ project, index }: { project: Project | undefined; index: number }) {
  const visit = useParkStore((state) => state.visit)
  const clickable = useClickable(() => visit('ferris-wheel', project?.id))
  const color = CABIN_COLORS[index % CABIN_COLORS.length]

  return (
    <group scale={cabinScale} {...clickable}>
      {/* An invisible target that is easier to hit than the cabin itself. */}
      <mesh position={[0, -0.9, 0]} visible={false}>
        <sphereGeometry args={[1.7, 8, 6]} />
      </mesh>
      <mesh castShadow position={[0, -0.12, 0]}>
        <sphereGeometry args={[1.24, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.75]} />
        <meshStandardMaterial color={color} roughness={0.35} side={2} />
      </mesh>
      <Merged parts={cabinShapes[index % cabinShapes.length]} roughness={0.35} />
      {project && <ProjectCard project={project} index={index} />}
    </group>
  )
}

function ProjectCard({ project, index }: { project: Project; index: number }) {
  const card = useProjectCard(project, index, CARD.width / CARD.height)
  return (
    <group position={[0, -1.56, 0.88]}>
      <mesh castShadow>
        <boxGeometry args={[CARD.width + 0.14, CARD.height + 0.12, 0.05]} />
        <meshStandardMaterial color="#fff1d8" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[CARD.width, CARD.height]} />
        <meshBasicMaterial map={card} color="#ebe6e0" />
      </mesh>
    </group>
  )
}
