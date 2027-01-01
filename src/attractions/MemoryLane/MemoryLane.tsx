import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { BoxGeometry, CylinderGeometry, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { content } from '../../data/content'
import type { Memory } from '../../data/types'
import { useParkStore } from '../../store/useParkStore'
import { Merged, type Part } from '../../world/Merged'
import { SignBoard } from '../../world/SignBoard'
import type { AttractionProps } from '../AttractionModel'
import { useClickable } from '../useClickable'
import { useProjectCard } from '../useProjectCard'

/** More than this would not fit along the lane. The panel always shows every memory. */
const MOST_FRAMES = 5
const FRAME = { width: 2.5, height: 1.75, gap: 3.05 }
const STRIP = { width: 1.05, height: 0.74 }
const PHOTOS_PER_STRIP = 3

const { memories } = content
const cards = new Map(memories.map((memory) => [memory.id, { title: memory.caption, image: memory.photo }]))
const framed = memories.slice(0, MOST_FRAMES)
/** The strips start with memories that didn't get a frame, then repeat the others. */
const forStrips = [...memories.slice(MOST_FRAMES), ...framed]
const strips = [0, 1].map((strip) =>
  Array.from(
    { length: PHOTOS_PER_STRIP },
    (_, index) => forStrips[(strip * PHOTOS_PER_STRIP + index) % forStrips.length],
  ),
)
const frameX = (index: number) => (index - (framed.length - 1) / 2) * FRAME.gap
const stripX = (framed.length * FRAME.gap) / 2 + 0.75

/** The lane's edges, measured from the middle of the attraction. */
const BACK = -1.1
const FRONT = 6.1
const HALF = Math.max(stripX + 1.2, 6.5)

const post = new CylinderGeometry(0.09, 0.12, 1, 10)
const knob = new SphereGeometry(0.17, 12, 8)
const wire = new CylinderGeometry(0.025, 0.025, 1, 5)
const bulb = new SphereGeometry(0.13, 10, 8)
const board = new RoundedBoxGeometry(1, 1, 1, 2, 0.04)
const beam = new BoxGeometry(1, 1, 1)

const LIGHT_HEIGHT = 4.4
const poles = [-HALF, 0, HALF]
/** Low lanterns mark the front edge, where tall lights would hide the photos. */
const lanterns = Array.from({ length: 6 }, (_, index) => (index / 5 - 0.5) * HALF * 2)

const LINKS = 12
/** Lights hang above the frames, sagging between the poles. */
const hanging = (from: number, to: number, t: number) =>
  new Vector3(from + (to - from) * t, LIGHT_HEIGHT - Math.sin(t * Math.PI) * 0.75, BACK - 0.5)
const spans = [
  [poles[0], poles[1]],
  [poles[1], poles[2]],
]

/** Stretches an upright cylinder between two points. */
function wireBetween(from: Vector3, to: Vector3) {
  const direction = to.clone().sub(from)
  const length = direction.length()
  return new Matrix4().compose(
    from.clone().add(to).multiplyScalar(0.5),
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.divideScalar(length)),
    new Vector3(1, length, 1),
  )
}

const lane: Part[] = [
  ...poles.flatMap((x): Part[] => [
    {
      geometry: post,
      color: '#8a5bb0',
      position: [x, LIGHT_HEIGHT / 2, BACK - 0.5],
      scale: [1, LIGHT_HEIGHT, 1],
    },
    { geometry: knob, color: '#ffc93c', position: [x, LIGHT_HEIGHT + 0.1, BACK - 0.5] },
  ]),
  ...lanterns.flatMap((x): Part[] => [
    { geometry: post, color: '#8a5bb0', position: [x, 0.35, FRONT], scale: [1, 0.7, 1] },
    { geometry: knob, color: '#ffc93c', position: [x, 1.08, FRONT], scale: [1, 0.4, 1] },
  ]),
  ...spans.flatMap(([from, to]) =>
    Array.from({ length: LINKS }, (_, index): Part => ({
      geometry: wire,
      color: '#2b2340',
      matrix: wireBetween(hanging(from, to, index / LINKS), hanging(from, to, (index + 1) / LINKS)),
    })),
  ),
  // Easel legs behind every frame and strip
  ...framed.flatMap((_, index) =>
    [-0.95, 0.95].map((side): Part => ({
      geometry: post,
      color: '#7a4a3c',
      position: [frameX(index) + side, 1.45, BACK - 0.36],
      scale: [0.9, 2.9, 0.9],
    })),
  ),
  ...[-stripX, stripX].map((x): Part => ({
    geometry: post,
    color: '#7a4a3c',
    position: [x, 1.7, BACK - 0.36],
    scale: [1, 3.4, 1],
  })),
]
const bulbs: Part[] = [
  ...spans.flatMap(([from, to]) =>
    Array.from({ length: LINKS - 1 }, (_, index): Part => {
      const { x, y, z } = hanging(from, to, (index + 1) / LINKS)
      return { geometry: bulb, color: '#ffcf87', position: [x, y - 0.12, z] }
    }),
  ),
  ...lanterns.map((x): Part => ({
    geometry: bulb,
    color: '#ffcf87',
    position: [x, 0.87, FRONT],
    scale: 1.4,
  })),
]

/** Framed photos and photo booth strips along a lane under a string of lights. */
export default function MemoryLane({ attraction }: AttractionProps) {
  const [x, z] = attraction.position
  return (
    <RigidBody type="fixed" colliders={false} position={[x, 0, z]}>
      <CuboidCollider args={[stripX + 0.7, 1.5, 0.35]} position={[0, 1.5, BACK]} friction={0.1} />
      {lanterns.map((lantern) => (
        <CylinderCollider key={lantern} args={[0.6, 0.15]} position={[lantern, 0.6, FRONT]} />
      ))}
      <Merged parts={lane} />
      <Merged parts={bulbs} glow />
      {framed.map((memory, index) => (
        <group key={memory.id} position={[frameX(index), 2.05, BACK]} rotation-x={-0.12}>
          <Photo memory={memory} index={index} width={FRAME.width} height={FRAME.height} frame="#ffc93c" />
        </group>
      ))}
      {memories.length > 0 &&
        strips.map((strip, side) => (
          <group
            key={side}
            position={[side ? stripX : -stripX, 2, BACK + 0.05]}
            rotation={[-0.12, side ? -0.2 : 0.2, 0]}
          >
            <mesh
              castShadow
              geometry={board}
              position={[0, 0, -0.05]}
              scale={[STRIP.width + 0.24, 2.72, 0.07]}
            >
              <meshStandardMaterial color="#fffaf0" roughness={0.5} />
            </mesh>
            {strip.map((memory, index) => (
              <group key={index} position={[0, (1 - index) * (STRIP.height + 0.1), 0]}>
                <Photo memory={memory} index={index + side + 1} width={STRIP.width} height={STRIP.height} />
              </group>
            ))}
          </group>
        ))}
      <SignBoard text={attraction.name} color={attraction.color} position={[0, 5.9, BACK - 0.6]} />
    </RigidBody>
  )
}

interface PhotoProps {
  memory: Memory
  index: number
  width: number
  height: number
  frame?: string
}

function Photo({ memory, index, width, height, frame }: PhotoProps) {
  const visit = useParkStore((state) => state.visit)
  const clickable = useClickable(() => visit('memory-lane', memory.id))
  const card = useProjectCard(cards.get(memory.id), index, width / height)

  return (
    <group {...clickable}>
      {frame && (
        <mesh castShadow geometry={beam} position={[0, 0, -0.08]} scale={[width + 0.28, height + 0.28, 0.12]}>
          <meshStandardMaterial color={frame} roughness={0.35} metalness={0.2} />
        </mesh>
      )}
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={card} color="#ebe6e0" />
      </mesh>
    </group>
  )
}
