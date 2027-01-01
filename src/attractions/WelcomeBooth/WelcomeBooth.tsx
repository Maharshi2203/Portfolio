import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useRef } from 'react'
import { CapsuleGeometry, CylinderGeometry, MathUtils, SphereGeometry, type Group } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { prefersReducedMotion } from '../../hooks/reducedMotion'
import { useParkStore } from '../../store/useParkStore'
import { Merged, type Part } from '../../world/Merged'
import { neon, NEON } from '../../world/neon'
import { SignBoard } from '../../world/SignBoard'
import { buggy, walker } from '../../world/state'
import { terrain } from '../../world/terrain'
import type { AttractionProps } from '../AttractionModel'
import { useClickable } from '../useClickable'

const box = new RoundedBoxGeometry(1, 1, 1, 3, 0.05)
const ball = new SphereGeometry(1, 28, 20)
const tube = new CylinderGeometry(1, 1, 1, 24)
const capsule = new CapsuleGeometry(1, 2, 6, 18)

type Triple = readonly [number, number, number]
const part = (
  geometry: Part['geometry'],
  color: string,
  position: Triple,
  scale: Triple | number = 1,
  rotation?: Triple,
): Part => ({ geometry, color, position, scale, rotation })

const CREAM = '#fff1d8'
const PLASTER = '#f7e6c6'
const RED = '#c8243f'
const TEAL = '#128a8c'
const DARK_TEAL = '#0c5c5e'
const WOOD = '#8a5a3a'
const BRASS = '#d9a227'
const INK = '#2b2340'

const WIDTH = 4.4
const DEPTH = 2.9
const FRONT = DEPTH / 2
const COUNTER = 1.12
const EAVES = 2.75
const STRIPES = 11

/** The same ticket counter that visitors meet while the park loads. Its front faces +z. */
const kiosk: Part[] = [
  part(box, '#cdbd9f', [0, 0.09, 0], [WIDTH + 0.5, 0.18, DEPTH + 0.5]),
  // Back and side walls
  part(box, PLASTER, [0, EAVES / 2 + 0.1, -FRONT + 0.08], [WIDTH, EAVES, 0.16]),
  ...[-1, 1].flatMap((side): Part[] => [
    part(box, PLASTER, [side * (WIDTH / 2 - 0.08), EAVES / 2 + 0.1, 0], [0.16, EAVES, DEPTH]),
    // Posts framing the window
    part(box, WOOD, [side * (WIDTH / 2 - 0.1), EAVES / 2 + 0.1, FRONT - 0.02], [0.24, EAVES, 0.24]),
    part(box, DARK_TEAL, [side * (WIDTH / 2 + 0.005), 0.55, 0], [0.04, 0.72, DEPTH - 0.5]),
    part(box, RED, [side * (WIDTH / 2 + 0.01), 1.9, 0], [0.05, 1.05, 1.2]),
    part(box, CREAM, [side * (WIDTH / 2 + 0.03), 1.9, 0], [0.05, 0.88, 1.03]),
  ]),
  // Counter: teal panels with a brass frame, and a worn wooden top
  part(box, TEAL, [0, COUNTER / 2 + 0.1, FRONT - 0.12], [WIDTH - 0.3, COUNTER, 0.22]),
  part(box, WOOD, [0, COUNTER + 0.14, FRONT - 0.02], [WIDTH - 0.24, 0.1, 0.72]),
  part(box, DARK_TEAL, [0, 0.25, FRONT + 0.01], [WIDTH - 0.3, 0.2, 0.06]),
  ...[-1.2, 0, 1.2].flatMap((x): Part[] => [
    part(box, BRASS, [x, 0.95, FRONT + 0.005], [1, 0.035, 0.03]),
    part(box, BRASS, [x, 0.45, FRONT + 0.005], [1, 0.035, 0.03]),
    part(box, BRASS, [x - 0.5, 0.7, FRONT + 0.005], [0.035, 0.53, 0.03]),
    part(box, BRASS, [x + 0.5, 0.7, FRONT + 0.005], [0.035, 0.53, 0.03]),
  ]),
  // On the counter: a bell, a roll of tickets and a rack of maps
  part(ball, BRASS, [1.42, COUNTER + 0.2, FRONT + 0.05], [0.1, 0.075, 0.1]),
  part(ball, INK, [1.42, COUNTER + 0.285, FRONT + 0.05], 0.018),
  part(tube, RED, [-0.95, COUNTER + 0.3, FRONT], [0.12, 0.11, 0.12], [0, 0, Math.PI / 2]),
  part(box, RED, [-0.95, COUNTER + 0.205, FRONT + 0.16], [0.1, 0.012, 0.3]),
  part(box, WOOD, [-1.6, COUNTER + 0.33, FRONT - 0.06], [0.42, 0.3, 0.2]),
  ...[-0.11, 0.02, 0.13].map((x, index) =>
    part(
      box,
      ['#fffaf0', '#ffc93c', '#9fd0c8'][index],
      [-1.6 + x, COUNTER + 0.45, FRONT - 0.06],
      [0.1, 0.3, 0.05],
      [-0.12, 0, 0],
    ),
  ),
  // Shelf of prizes on the back wall
  part(box, WOOD, [0, 1.75, -FRONT + 0.3], [3.4, 0.06, 0.32]),
  ...[RED, '#e88a2d', TEAL, '#7a4a9c', '#ffc93c'].flatMap((color, index): Part[] => {
    const x = -1.35 + index * 0.68
    // Small bears
    return [
      part(ball, color, [x, 1.9, -FRONT + 0.3], [0.11, 0.13, 0.1]),
      part(ball, color, [x, 2.09, -FRONT + 0.31], 0.09),
      part(ball, color, [x - 0.065, 2.165, -FRONT + 0.3], 0.034),
      part(ball, color, [x + 0.065, 2.165, -FRONT + 0.3], 0.034),
      part(ball, CREAM, [x, 2.075, -FRONT + 0.385], [0.04, 0.03, 0.025]),
    ]
  }),
  // Roof with a red ridge, and a striped awning over the counter
  part(box, DARK_TEAL, [0, EAVES + 0.18, -0.05], [WIDTH + 0.4, 0.16, DEPTH + 0.3]),
  part(box, RED, [0, EAVES + 0.32, -0.05], [WIDTH + 0.1, 0.16, DEPTH]),
  ...Array.from({ length: STRIPES }, (_, index): Part[] => {
    const wide = (WIDTH + 0.4) / STRIPES
    const x = (index - (STRIPES - 1) / 2) * wide
    const color = index % 2 ? CREAM : RED
    return [
      part(box, color, [x, EAVES - 0.08, FRONT + 0.45], [wide, 0.05, 1.1], [0.42, 0, 0]),
      part(tube, color, [x, EAVES - 0.31, FRONT + 0.95], [wide / 2, 0.035, wide / 2], [Math.PI / 2, 0, 0]),
    ]
  }).flat(),
]
const lit: Part[] = [
  ...Array.from({ length: 10 }, (_, index) =>
    part(ball, '#ffcf87', [(index - 4.5) * 0.44, EAVES - 0.24, FRONT + 0.72], 0.05),
  ),
  // A lamp inside
  part(ball, '#ffd9a0', [0, EAVES - 0.28, -0.2], [0.17, 0.14, 0.17]),
]

const SKIN = '#e0ad84'
/** The clerk, from the waist up. The counter hides the rest. */
const clerk: Part[] = [
  part(capsule, RED, [0, 1.22, 0], [0.17, 0.13, 0.12]),
  part(capsule, '#fffaf0', [0, 1.33, 0.045], [0.07, 0.07, 0.085]),
  part(box, INK, [0, 1.47, 0.115], [0.12, 0.045, 0.03]),
  part(ball, INK, [0, 1.47, 0.13], 0.02),
  part(tube, SKIN, [0, 1.52, 0], [0.05, 0.1, 0.05]),
  part(ball, SKIN, [0, 1.67, 0.005], [0.098, 0.122, 0.104]),
  part(ball, SKIN, [0, 1.655, 0.11], [0.014, 0.019, 0.016]),
  ...[-1, 1].flatMap((side): Part[] => [
    part(ball, SKIN, [side * 0.098, 1.665, 0], [0.016, 0.028, 0.02]),
    part(ball, '#f7f0e8', [side * 0.036, 1.69, 0.092], [0.016, 0.011, 0.01]),
    part(ball, '#3a2417', [side * 0.036, 1.69, 0.1], [0.0085, 0.009, 0.005]),
    part(
      capsule,
      '#6b4a2c',
      [side * 0.038, 1.716, 0.097],
      [0.0045, 0.0075, 0.005],
      [0, 0, Math.PI / 2 - side * 0.1],
    ),
    part(ball, '#e2967c', [side * 0.058, 1.645, 0.08], [0.018, 0.012, 0.008]),
    // Smile
    part(
      capsule,
      '#8a4a3a',
      [side * 0.014, 1.613, 0.099],
      [0.0045, 0.006, 0.005],
      [0, 0, Math.PI / 2 + side * 0.38],
    ),
  ]),
  // Hair under a teal cap with a brass badge
  part(ball, '#6b4a2c', [0, 1.695, -0.022], [0.104, 0.1, 0.1]),
  part(ball, TEAL, [0, 1.765, -0.005], [0.112, 0.062, 0.114]),
  part(tube, DARK_TEAL, [0, 1.742, -0.003], [0.114, 0.03, 0.116]),
  part(ball, DARK_TEAL, [0, 1.738, 0.1], [0.075, 0.012, 0.06]),
  part(ball, BRASS, [0, 1.77, 0.1], [0.018, 0.018, 0.012]),
  // The arm resting on the counter
  part(capsule, '#fffaf0', [0.22, 1.3, 0.06], [0.05, 0.075, 0.05], [-0.5, 0, 0.18]),
  part(capsule, '#fffaf0', [0.2, 1.2, 0.27], [0.042, 0.07, 0.042], [-1.35, 0.2, 0]),
  part(ball, SKIN, [0.17, 1.19, 0.42], [0.045, 0.03, 0.055]),
]
/** The other arm, hanging from its shoulder. */
const wavingArm: Part[] = [
  part(capsule, '#fffaf0', [0, -0.13, 0], [0.05, 0.075, 0.05]),
  part(capsule, '#fffaf0', [0, -0.36, 0], [0.042, 0.075, 0.042]),
  part(ball, SKIN, [0, -0.53, 0], [0.04, 0.06, 0.024]),
]

const neonLine = new CapsuleGeometry(0.035, WIDTH + 0.3, 4, 8).rotateZ(Math.PI / 2)

/** Tickets, maps and the prize counter, just inside the gate. */
export default function WelcomeBooth({ attraction }: AttractionProps) {
  const { position, arrival, name, color } = attraction
  const facing = Math.atan2(arrival[0] - position[0], arrival[1] - position[1])
  const visit = useParkStore((state) => state.visit)
  const clickable = useClickable(() => visit('welcome-booth'))
  const arm = useRef<Group>(null)
  const person = useRef<Group>(null)

  useFrame((_, delta) => {
    if (!arm.current || !person.current) return
    const visitor = useParkStore.getState().mode === 'walk' ? walker.position : buggy.position
    const close = Math.hypot(visitor.x - arrival[0], visitor.z - arrival[1]) < 9
    const time = terrain.uTime.value
    const wave = close && !prefersReducedMotion() ? Math.sin(time * 8.5) * 0.28 : 0
    arm.current.rotation.z = MathUtils.damp(arm.current.rotation.z, (close ? -2.5 : -0.16) + wave, 9, delta)
    person.current.rotation.z = Math.sin(time * 0.8) * 0.012
    person.current.rotation.y = Math.sin(time * 0.35) * 0.18
  })

  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={[position[0], 0, position[1]]}
      rotation={[0, facing, 0]}
    >
      <CuboidCollider args={[WIDTH / 2 + 0.1, 1.7, DEPTH / 2 + 0.2]} position={[0, 1.7, 0]} friction={0.1} />
      <group {...clickable}>
        <Merged parts={kiosk} roughness={0.55} />
        <Merged parts={lit} glow />
        <mesh geometry={neonLine} material={neon(NEON.amber)} position={[0, EAVES + 0.3, FRONT + 0.12]} />
        <group ref={person} position={[0, 0.22, 0.72]} scale={1.06}>
          <Merged parts={clerk} roughness={0.65} />
          <group ref={arm} position={[-0.21, 1.42, 0]}>
            <Merged parts={wavingArm} roughness={0.65} />
          </group>
        </group>
        <SignBoard text={name} color={color} position={[0, EAVES + 1.05, FRONT - 0.5]} scale={0.7} />
      </group>
    </RigidBody>
  )
}
