import { useFrame } from '@react-three/fiber'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  MathUtils,
  Matrix4,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type Group,
  type PerspectiveCamera,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { TimelineEntry } from '../../data/types'
import { prefersReducedMotion } from '../../hooks/reducedMotion'
import { useParkStore } from '../../store/useParkStore'
import { Merged, type Part } from '../../world/Merged'
import { neon, NEON } from '../../world/neon'
import { train } from '../../world/state'
import { isOnGrass } from '../../world/planting'
import { SignBoard } from '../../world/SignBoard'
import type { AttractionProps } from '../AttractionModel'
import { useClickable } from '../useClickable'
import { useTour } from '../useTour'
import { datesOf } from '../../data/dates'
import { boardDistances, milestoneAt, milestones, rideSeconds } from './milestones'
import { createSample, distanceAfter, lapSeconds, STATION, trackAt, trackLength, trackMatrix } from './track'

const GAUGE = 0.5
const CARS = 3
const CAR_SPACING = 2.05
/** Rest between the laps the train makes on its own. */
const PAUSE_SECONDS = 7
const SEAT_HEIGHT = 1.75
const LOOK_AHEAD = 7

/** A tube that follows the track, set to one side of it and above or below. */
function createRail(across: number, rise: number, radius: number) {
  const rings = 520
  const sides = 6
  const positions: number[] = []
  const normals: number[] = []
  const indices: number[] = []
  const sample = createSample()
  const matrix = new Matrix4()
  const point = new Vector3()
  const normal = new Vector3()
  for (let ring = 0; ring <= rings; ring++) {
    trackMatrix(trackAt((ring / rings) * trackLength, sample), matrix)
    for (let side = 0; side < sides; side++) {
      const angle = (side / sides) * Math.PI * 2
      normal.set(Math.cos(angle), Math.sin(angle), 0)
      point.set(across, rise, 0).addScaledVector(normal, radius).applyMatrix4(matrix)
      normal.transformDirection(matrix)
      positions.push(...point.toArray())
      normals.push(...normal.toArray())
      if (ring === rings) continue
      const a = ring * sides + side
      const b = ring * sides + ((side + 1) % sides)
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
  geometry.setIndex(indices)
  return geometry
}

/** Neon along both sides of the spine. */
const neonLeft = createRail(0.24, -0.42, 0.055)
const neonRight = createRail(-0.24, -0.42, 0.055)

const structure: Part[] = [
  { geometry: createRail(GAUGE, 0, 0.09), color: '#fff1d8' },
  { geometry: createRail(-GAUGE, 0, 0.09), color: '#fff1d8' },
  { geometry: createRail(0, -0.42, 0.17), color: '#128a8c' },
]
const tie = new BoxGeometry(GAUGE * 2 + 0.1, 0.09, 0.14)
const tieStem = new BoxGeometry(0.1, 0.4, 0.1)
const sample = createSample()
for (let distance = 0; distance < trackLength; distance += 1.05) {
  trackAt(distance, sample)
  structure.push({ geometry: tie, color: '#128a8c', matrix: trackMatrix(sample, new Matrix4(), -0.07) })
  structure.push({ geometry: tieStem, color: '#128a8c', matrix: trackMatrix(sample, new Matrix4(), -0.25) })
}

/** Legs wherever they stand on grass and don't cut through track lower down. */
const legs: { x: number; z: number; height: number }[] = []
const leg = new CylinderGeometry(0.14, 0.22, 1, 10)
for (let distance = 0; distance < trackLength; distance += 5) {
  const { x, y, z } = trackAt(distance, sample).position
  if (y < 1.6 || !isOnGrass([x, z], 0.6)) continue
  const other = createSample()
  let blocked = false
  for (let below = 0; below < trackLength; below += 1) {
    const { position } = trackAt(below, other)
    if (position.y < y - 1 && Math.hypot(position.x - x, position.z - z) < 1.7) blocked = true
  }
  if (blocked) continue
  const height = y - 0.45
  legs.push({ x, z, height })
  structure.push({ geometry: leg, color: '#c8243f', position: [x, height / 2, z], scale: [1, height, 1] })
}

const plank = new RoundedBoxGeometry(1, 1, 1, 2, 0.06)
const post = new CylinderGeometry(0.11, 0.13, 1, 12)
/** Platform behind the track, so the train stays in view, with a striped canopy above. */
const station: Part[] = [
  { geometry: plank, color: '#c98a58', position: [-19.5, 0.65, -53.3], scale: [13, 1.3, 2.6] },
  { geometry: plank, color: '#fff1d8', position: [-19.5, 1.36, -53.3], scale: [13.3, 0.16, 2.9] },
  ...[-25, -19.5, -14].flatMap((x): Part[] => [
    { geometry: post, color: '#fff1d8', position: [x, 3.3, -54.2], scale: [1, 4, 1] },
  ]),
  ...Array.from({ length: 13 }, (_, index): Part => ({
    geometry: plank,
    color: index % 2 ? '#fff1d8' : '#128a8c',
    position: [-25.5 + index, 5.2, -52.9],
    rotation: [0.24, 0, 0],
    scale: [1.02, 0.12, 3.6],
  })),
  // Benches and a ticket booth for people waiting
  { geometry: plank, color: '#d98a4a', position: [-22.3, 1.9, -53.8], scale: [2, 0.12, 0.5] },
  { geometry: plank, color: '#0c5c5e', position: [-22.3, 1.65, -53.8], scale: [1.7, 0.5, 0.3] },
  { geometry: plank, color: '#c8243f', position: [-16.2, 2.1, -53.8], scale: [1.3, 1.5, 0.9] },
  { geometry: plank, color: '#ffc93c', position: [-16.2, 2.95, -53.8], scale: [1.6, 0.16, 1.2] },
]
const bulb = new SphereGeometry(0.11, 10, 8)
const stationLights: Part[] = Array.from({ length: 14 }, (_, index) => ({
  geometry: bulb,
  color: '#ffcf87',
  position: [-26 + index, 4.72, -51.1],
}))

const wheel = new CylinderGeometry(0.17, 0.17, 0.12, 14)
const carParts = (front: boolean): Part[] => [
  { geometry: plank, color: front ? '#c8243f' : '#128a8c', position: [0, 0.42, 0], scale: [1.25, 0.42, 1.8] },
  ...[-0.58, 0.58].map((x): Part => ({
    geometry: plank,
    color: front ? '#c8243f' : '#128a8c',
    position: [x, 0.72, -0.1],
    scale: [0.12, 0.5, 1.5],
  })),
  { geometry: plank, color: '#fff1d8', position: [0, 0.95, -0.72], scale: [1.15, 0.8, 0.16] },
  { geometry: plank, color: '#7a4a3c', position: [0, 0.7, -0.38], scale: [1, 0.16, 0.6] },
  {
    geometry: post,
    color: '#ffc93c',
    position: [0, 0.98, 0.32],
    rotation: [0, 0, Math.PI / 2],
    scale: [0.4, 1, 0.4],
  },
  ...[-GAUGE, GAUGE].flatMap((x) =>
    [-0.6, 0.6].map((z): Part => ({
      geometry: wheel,
      color: '#2b2340',
      position: [x, 0.17, z],
      rotation: [0, 0, Math.PI / 2],
    })),
  ),
  ...(front
    ? ([
        { geometry: plank, color: '#c8243f', position: [0, 0.55, 1.1], scale: [1.05, 0.5, 0.7] },
        { geometry: new SphereGeometry(0.16, 12, 8), color: '#ffc93c', position: [0, 0.62, 1.47] },
      ] satisfies Part[])
    : []),
]
const frontCar = carParts(true)
const otherCar = carParts(false)

const eye = new Vector3()
const ahead = new Vector3()

/** The ride through the timeline. Runs empty until a visitor climbs aboard. */
export default function RollerCoaster({ attraction }: AttractionProps) {
  const riding = useTour('roller-coaster')
  const visit = useParkStore((state) => state.visit)
  const clickable = useClickable(() => visit('roller-coaster'))
  const cars = useRef<(Group | null)[]>([])
  const clock = useRef(0)

  // Every ride starts from the station, and leaves the train there afterwards.
  useEffect(() => {
    clock.current = 0
  }, [riding])

  useFrame(({ camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    if (riding || !prefersReducedMotion()) clock.current += delta

    let distance = STATION
    if (riding) distance = distanceAfter(Math.min(clock.current, rideSeconds))
    else {
      const seconds = (clock.current % (lapSeconds + PAUSE_SECONDS)) - PAUSE_SECONDS
      if (seconds > 0) distance = distanceAfter(seconds)
    }
    cars.current.forEach((car, index) => {
      if (car) trackMatrix(trackAt(distance - index * CAR_SPACING, sample), car.matrix)
    })
    trackAt(distance, sample)
    const moved = train.position.distanceTo(sample.position)
    train.speed = delta > 0 && moved < 5 ? MathUtils.damp(train.speed, moved / delta, 8, delta) : 0
    train.position.copy(sample.position)
    if (!riding) return

    trackAt(distance - 0.35, sample)
    eye.copy(sample.position).addScaledVector(sample.up, SEAT_HEIGHT)
    // Only part of the lean, which is easier on the stomach.
    camera.up.set(0, 1, 0).lerp(sample.up, 0.45).normalize()
    trackAt(distance + LOOK_AHEAD, sample)
    ahead.copy(sample.position).addScaledVector(sample.up, SEAT_HEIGHT - 0.55)
    camera.position.lerp(eye, clock.current < 0.05 ? 1 : 1 - Math.exp(-24 * delta))
    camera.lookAt(ahead)
    const lens = camera as PerspectiveCamera
    const wide = lens.aspect < 1 ? 78 : 62
    if (Math.abs(lens.fov - wide) > 0.01) {
      lens.fov = MathUtils.damp(lens.fov, wide, 4, delta)
      lens.updateProjectionMatrix()
    }

    const { tourStop, setTourStop, endTour } = useParkStore.getState()
    const stop = milestoneAt(clock.current)
    if (stop >= 0 && stop !== tourStop) setTourStop(stop)
    if (clock.current >= rideSeconds) endTour()
  })

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[7, 1.5, 2.1]} position={[-19.5, 1.5, -52.6]} friction={0.1} />
        {legs.map(({ x, z }) => (
          <CylinderCollider key={`${x},${z}`} args={[1.5, 0.24]} position={[x, 1.5, z]} />
        ))}
      </RigidBody>
      <Merged parts={structure} roughness={0.4} />
      <Merged parts={station} />
      <Merged parts={stationLights} glow />
      <mesh geometry={neonLeft} material={neon(NEON.teal)} />
      <mesh geometry={neonRight} material={neon(NEON.pink)} />
      <group {...clickable}>
        {Array.from({ length: CARS }, (_, index) => (
          <group
            key={index}
            matrixAutoUpdate={false}
            ref={(group) => {
              cars.current[index] = group
            }}
          >
            <Merged parts={index === 0 ? frontCar : otherCar} roughness={0.35} />
          </group>
        ))}
      </group>
      {milestones.map((entry, index) => (
        <MilestoneBoard key={entry.id} entry={entry} distance={boardDistances[index]} />
      ))}
      <SignBoard text={attraction.name} color={attraction.color} position={[-19.5, 6.6, -52]} />
    </>
  )
}

/** Metres before a board at which it faces the train squarely. */
const READING_DISTANCE = 11
const BOARD = { width: 3.6, height: 1.9 }
const FONT = "'Fredoka Variable', system-ui, sans-serif"

/** A sign beside the track that faces the approaching train. */
function MilestoneBoard({ entry, distance }: { entry: TimelineEntry; distance: number }) {
  const { position, turn } = useMemo(() => {
    const { position, forward } = trackAt(distance, createSample())
    const riders = trackAt(distance - READING_DISTANCE, createSample()).position
    const right = new Vector3(-forward.z, 0, forward.x).normalize()
    const spot = position.clone().addScaledVector(right, 3.1)
    spot.y += 1.9
    // Faces the riders as they come towards it, wherever the track bends.
    return { position: spot, turn: Math.atan2(riders.x - spot.x, riders.z - spot.z) }
  }, [distance])

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 720
    canvas.height = 380
    const result = new CanvasTexture(canvas)
    result.colorSpace = SRGBColorSpace
    result.anisotropy = 8
    return result
  }, [])

  useEffect(() => {
    let active = true
    const draw = () => {
      if (!active) return
      const canvas = texture.image as HTMLCanvasElement
      const context = canvas.getContext('2d')!
      context.fillStyle = '#fff6e0'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      const write = (text: string, y: number, size: number, color: string) => {
        context.font = `600 ${size}px ${FONT}`
        const room = canvas.width * 0.9
        const measured = context.measureText(text).width
        if (measured > room) context.font = `600 ${(size * room) / measured}px ${FONT}`
        context.fillStyle = color
        context.fillText(text, canvas.width / 2, y)
      }
      write(datesOf(entry) || (entry.kind === 'education' ? 'Education' : 'Experience'), 80, 46, '#0c5c5e')
      write(entry.title, 190, 80, '#2b2340')
      write(entry.organisation, 300, 54, '#5d5470')
      texture.needsUpdate = true
    }
    draw()
    void document.fonts.load(`600 40px ${FONT}`).then(draw)
    return () => {
      active = false
    }
  }, [texture, entry])
  useEffect(() => () => texture.dispose(), [texture])

  const height = position.y - BOARD.height / 2
  return (
    <group position={position} rotation-y={turn}>
      <mesh castShadow position={[0, 0, -0.08]}>
        <boxGeometry args={[BOARD.width + 0.26, BOARD.height + 0.26, 0.12]} />
        <meshStandardMaterial color="#c8243f" roughness={0.45} />
      </mesh>
      <mesh>
        <planeGeometry args={[BOARD.width, BOARD.height]} />
        <meshBasicMaterial map={texture} color="#ebe6e0" />
      </mesh>
      <mesh castShadow position={[0, -BOARD.height / 2 - height / 2, -0.1]}>
        <cylinderGeometry args={[0.1, 0.15, height, 10]} />
        <meshStandardMaterial color="#c8243f" roughness={0.45} />
      </mesh>
    </group>
  )
}
