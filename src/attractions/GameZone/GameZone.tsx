import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useRef, type ReactNode } from 'react'
import {
  CapsuleGeometry,
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  type Group,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { getGame, type GameId } from '../../games/games'
import { useParkStore } from '../../store/useParkStore'
import { neon, NEON } from '../../world/neon'
import { Merged, type Part } from '../../world/Merged'
import { SignBoard } from '../../world/SignBoard'
import { terrain } from '../../world/terrain'
import type { AttractionProps } from '../AttractionModel'
import { useClickable } from '../useClickable'

const box = new BoxGeometry(1, 1, 1)
const soft = new RoundedBoxGeometry(1, 1, 1, 3, 0.1)
const round = new CylinderGeometry(0.5, 0.5, 1, 20)
const taper = new CylinderGeometry(0.18, 0.5, 1, 16)
const ball = new SphereGeometry(0.5, 18, 12)
const hoop = new TorusGeometry(0.5, 0.09, 8, 24)

type Triple = readonly [number, number, number]
const part = (
  geometry: Part['geometry'],
  color: string,
  position: Triple,
  scale: Triple,
  rotation?: Triple,
): Part => ({ geometry, color, position, scale, rotation })

const CREAM = '#fff1d8'
const WOOD = '#8a5a3a'
const PALE_WOOD = '#d9a06a'
const GOLD = '#ffc93c'
const RED = '#c8243f'
const TEAL = '#128a8c'
const INK = '#2b2340'

const WIDTH = 3.9
const DEPTH = 3
const SPACING = 4.7
const FRONT = DEPTH / 2
const EAVES = 3.35
const STRIPES = 8

/** The frame, counter and sloping awning shared by every stall. */
const stall = (color: string): Part[] => [
  part(box, '#e9c79a', [0, 0.1, 0.2], [WIDTH + 0.4, 0.2, DEPTH + 0.8]),
  // Back and side walls, open at the front
  part(box, CREAM, [0, 1.9, -FRONT + 0.1], [WIDTH, 3.4, 0.2]),
  ...[-1, 1].map((side) =>
    part(box, color, [side * (WIDTH / 2 - 0.08), 1.6, -0.2], [0.16, 2.8, DEPTH - 0.4]),
  ),
  ...[-1, 1].map((side) => part(round, WOOD, [side * (WIDTH / 2 - 0.1), 1.6, FRONT], [0.2, 3, 0.2])),
  // Counter
  part(box, color, [0, 0.62, FRONT - 0.1], [WIDTH - 0.1, 0.95, 0.35]),
  ...[-1, 0, 1].map((spot) => part(box, CREAM, [spot * 1.15, 0.62, FRONT + 0.08], [0.75, 0.55, 0.04])),
  part(soft, PALE_WOOD, [0, 1.14, FRONT], [WIDTH + 0.15, 0.13, 0.7]),
  // Awning, higher at the back
  ...Array.from({ length: STRIPES }, (_, index) => {
    const wide = (WIDTH + 0.5) / STRIPES
    const x = (index - (STRIPES - 1) / 2) * wide
    const tint = index % 2 ? CREAM : color
    return [
      part(box, tint, [x, EAVES + 0.24, -0.25], [wide, 0.1, DEPTH + 0.1], [0.16, 0, 0]),
      part(round, tint, [x, EAVES, FRONT - 0.2], [wide, 0.07, wide], [Math.PI / 2, 0, 0]),
    ]
  }).flat(),
]

const bulbs: Part[] = Array.from({ length: 7 }, (_, index) =>
  part(ball, '#ffcf87', [(index - 3) * 0.62, EAVES - 0.3, FRONT - 0.12], [0.17, 0.17, 0.17]),
)

const balloon = (color: string, [x, y, z]: Triple, size: number): Part =>
  part(ball, color, [x, y, z], [size, size * 1.18, size])

const balloonStall: Part[] = [
  ...stall(RED),
  ...Array.from({ length: 12 }, (_, index) =>
    balloon(
      [RED, GOLD, TEAL, '#e88a2d', '#8a5bb0'][(index * 3) % 5],
      [((index % 4) - 1.5) * 0.84, 1.45 + Math.floor(index / 4) * 0.62, -FRONT + 0.42],
      0.5,
    ),
  ),
  // Darts laid out on the counter
  ...[-0.5, -0.2, 0.1].flatMap((x) => [
    part(round, INK, [x, 1.25, FRONT + 0.05], [0.07, 0.4, 0.07], [Math.PI / 2, 0, 0]),
    part(box, RED, [x, 1.26, FRONT + 0.24], [0.18, 0.02, 0.14]),
  ]),
]

const bottle = (color: string, x: number, y: number, z: number): Part[] => [
  part(round, color, [x, y + 0.26, z], [0.36, 0.52, 0.36]),
  part(taper, color, [x, y + 0.66, z], [0.36, 0.3, 0.36]),
  part(round, GOLD, [x, y + 0.86, z], [0.14, 0.12, 0.14]),
]

const ringStall: Part[] = [
  ...stall(TEAL),
  part(box, PALE_WOOD, [0, 0.75, 0.1], [WIDTH - 0.4, 1.2, 0.8]),
  part(box, WOOD, [0, 1, -0.75], [WIDTH - 0.4, 1.75, 0.9]),
  ...bottle(RED, -1.1, 1.35, 0.1),
  ...bottle('#e88a2d', 0, 1.35, 0.1),
  ...bottle('#8a5bb0', 1.1, 1.35, 0.1),
  ...bottle(GOLD, -0.6, 1.88, -0.75),
  ...bottle('#3f8f4f', 0.6, 1.88, -0.75),
  part(hoop, RED, [0, 1.75, 0.1], [0.62, 0.62, 0.62], [Math.PI / 2, 0, 0]),
  ...[0, 1, 2].map((index) =>
    part(
      hoop,
      index % 2 ? GOLD : RED,
      [1.2, 1.25 + index * 0.08, FRONT],
      [0.6, 0.6, 0.6],
      [Math.PI / 2, 0, 0],
    ),
  ),
]

const bugStall: Part[] = [
  ...stall('#8a5bb0'),
  // A giant screen of code, with nests for the bugs below it
  part(soft, INK, [0, 2.2, -FRONT + 0.35], [3, 1.5, 0.2]),
  ...[0.9, 1.7, 1.2, 0.7].map((length, row) =>
    part(
      box,
      [GOLD, '#7fd1c7', '#f08a97', '#7fd1c7'][row],
      [-1.2 + length / 2 + (row % 3) * 0.2, 2.62 - row * 0.28, -FRONT + 0.47],
      [length, 0.12, 0.04],
    ),
  ),
  part(soft, INK, [0, 1, 0.2], [WIDTH - 0.5, 0.7, 1.2]),
  ...[-1, 0, 1].map((spot) => part(round, '#7b6d9e', [spot * 1.05, 1.36, 0.3], [0.8, 0.05, 0.8])),
  // Mallet on the counter
  part(round, WOOD, [0.6, 1.27, FRONT + 0.05], [0.09, 0.8, 0.09], [0, 0, Math.PI / 2]),
  part(round, RED, [1.05, 1.36, FRONT + 0.05], [0.32, 0.5, 0.32], [Math.PI / 2, 0, 0]),
]

const bug: Part[] = [
  part(ball, RED, [0, 0.3, 0], [0.62, 0.7, 0.62]),
  part(ball, INK, [0, 0.58, 0.05], [0.46, 0.36, 0.46]),
  ...[-1, 1].flatMap((side) => [
    part(ball, '#ffffff', [side * 0.11, 0.64, 0.24], [0.15, 0.17, 0.1]),
    part(ball, INK, [side * 0.11, 0.64, 0.29], [0.07, 0.08, 0.05]),
    part(round, INK, [side * 0.13, 0.84, 0.05], [0.04, 0.26, 0.04], [0, 0, side * -0.4]),
  ]),
]

const floating: Part[] = [
  balloon(RED, [-0.32, 1.3, 0], 0.62),
  balloon(GOLD, [0.3, 1.5, 0.05], 0.62),
  balloon(TEAL, [0, 1.9, -0.05], 0.62),
  part(round, INK, [-0.16, 0.5, 0], [0.025, 1.05, 0.025], [0, 0, 0.3]),
  part(round, INK, [0.15, 0.6, 0], [0.025, 1.25, 0.025], [0, 0, -0.24]),
  part(round, INK, [0, 0.8, 0], [0.025, 1.6, 0.025]),
]

/** Neon around the open front of each stall. */
const frame = mergeGeometries([
  new CapsuleGeometry(0.045, WIDTH + 0.4, 4, 8).rotateZ(Math.PI / 2).translate(0, EAVES + 0.98, FRONT + 0.02),
  ...[-1, 1].map((side) =>
    new CapsuleGeometry(0.045, EAVES + 0.55, 4, 8).translate(
      side * (WIDTH / 2 + 0.2),
      EAVES / 2 + 0.7,
      FRONT + 0.02,
    ),
  ),
])
const FRAME_COLORS: Record<GameId, string> = {
  'balloon-burst': NEON.pink,
  'ring-toss': NEON.teal,
  'bug-whack': NEON.violet,
}

/** One clickable stall with its name on the awning. */
function Stall({ id, x, parts, children }: { id: GameId; x: number; parts: Part[]; children?: ReactNode }) {
  const visit = useParkStore((state) => state.visit)
  const clickable = useClickable(() => visit('game-zone', id))
  const { title, color } = getGame(id)
  return (
    <group position-x={x} {...clickable}>
      <Merged parts={parts} roughness={0.6} />
      <Merged parts={bulbs} glow />
      <mesh geometry={frame} material={neon(FRAME_COLORS[id])} />
      <SignBoard text={title} color={color} position={[0, EAVES + 0.5, FRONT - 0.1]} scale={0.54} />
      {children}
    </group>
  )
}

/** Three open-fronted stalls in a row. Clicking one opens its game. */
export default function GameZone({ attraction }: AttractionProps) {
  const [x, z] = attraction.position
  const bugs = useRef<(Group | null)[]>([])
  const bunch = useRef<Group>(null)

  useFrame(() => {
    const time = terrain.uTime.value
    bugs.current.forEach((group, index) => {
      // Each bug spends about half its time hiding.
      if (group)
        group.position.y = 0.72 + Math.min(Math.max(Math.sin(time * 1.6 + index * 2.1) * 1.5, -0.4), 0.66)
    })
    if (bunch.current) bunch.current.rotation.z = Math.sin(time * 1.1) * 0.07
  })

  return (
    <RigidBody type="fixed" colliders={false} position={[x, 0, z]}>
      {[-1, 0, 1].map((spot) => (
        <CuboidCollider
          key={spot}
          args={[WIDTH / 2 + 0.2, 2, DEPTH / 2 + 0.35]}
          position={[spot * SPACING, 2, 0.2]}
          friction={0.1}
        />
      ))}
      <Stall id="balloon-burst" x={-SPACING} parts={balloonStall}>
        <group ref={bunch} position={[0, EAVES + 0.3, -0.6]} scale={1.35}>
          <Merged parts={floating} roughness={0.3} />
        </group>
      </Stall>
      <Stall id="ring-toss" x={0} parts={ringStall} />
      <Stall id="bug-whack" x={SPACING} parts={bugStall}>
        {[-1, 0, 1].map((spot, index) => (
          <group
            key={spot}
            ref={(group) => {
              bugs.current[index] = group
            }}
            position={[spot * 1.05, 0.72, 0.3]}
          >
            <Merged parts={bug} roughness={0.35} />
          </group>
        ))}
        {/* A giant one on the roof, to be seen from the road */}
        <group position={[0, EAVES + 0.35, -0.6]} scale={2.1}>
          <Merged parts={bug} roughness={0.35} />
        </group>
      </Stall>
      <SignBoard text={attraction.name} color={attraction.color} position={[0, EAVES + 2.35, -0.6]} />
      {[-1, 1].map((side) => (
        <mesh key={side} castShadow position={[side * 2.3, EAVES / 2 + 0.9, -1.1]}>
          <cylinderGeometry args={[0.11, 0.11, EAVES + 1.8, 12]} />
          <meshStandardMaterial color={WOOD} roughness={0.7} />
        </mesh>
      ))}
    </RigidBody>
  )
}
