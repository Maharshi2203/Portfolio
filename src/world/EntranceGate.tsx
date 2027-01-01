import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useRef } from 'react'
import {
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  MathUtils,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type Group,
  type MeshStandardMaterial,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { content } from '../data/content'
import { GATE } from '../data/park'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import { Instances, type Placement } from './Instances'
import { Merged, type Part } from './Merged'
import { useParkStore } from '../store/useParkStore'
import { neon, NEON } from './neon'
import { Sign } from './Sign'

const TOWER_X = 7
const SIGN = { width: 12.5, height: 2.6, y: 8 }

/** Light bulbs around the edge of the sign, split into two sets that glow in turn. */
const bulbs: [Placement[], Placement[]] = [[], []]
const across = 21
const down = 5
for (let column = 0; column < across; column++) {
  for (let row = 0; row < down; row++) {
    if (row > 0 && row < down - 1 && column > 0 && column < across - 1) continue
    bulbs[(column + row) % 2].push({
      position: [
        (column / (across - 1) - 0.5) * (SIGN.width + 0.5),
        SIGN.y + (row / (down - 1) - 0.5) * (SIGN.height + 0.5),
        0.45,
      ],
    })
  }
}

const block = (width: number, height: number, depth: number, bevel = 0.06) =>
  new RoundedBoxGeometry(width, height, depth, 2, bevel)
const CREAM = '#f3e6cc'
const STONE = '#cdbd9f'
const RED = '#b3223a'
const TEAL = '#17686b'

/** A brick-striped tower on a stone base, with a cornice, windows and a slate-green roof. */
const tower: Part[] = [
  { geometry: block(3, 0.7, 3, 0.1), color: STONE, position: [0, 0.35, 0] },
  { geometry: block(2.8, 0.25, 2.8), color: '#b9a888', position: [0, 0.8, 0] },
  { geometry: block(2.45, 5.9, 2.45), color: CREAM, position: [0, 3.7, 0] },
  ...[1.35, 2.55, 3.75, 4.95, 6.1].map((y): Part => ({
    geometry: block(2.52, 0.5, 2.52, 0.04),
    color: RED,
    position: [0, y, 0],
  })),
  // Corner stones
  ...[-1.18, 1.18].flatMap((x) =>
    [-1.18, 1.18].flatMap((z) =>
      Array.from({ length: 7 }, (_, row): Part => ({
        geometry: block(0.44, 0.38, 0.44, 0.04),
        color: STONE,
        position: [x, 1.2 + row * 0.84, z],
      })),
    ),
  ),
  { geometry: block(3, 0.28, 3), color: STONE, position: [0, 6.75, 0] },
  { geometry: block(2.1, 2.7, 1.95), color: CREAM, position: [0, 8.2, 0] },
  { geometry: block(2.5, 0.24, 2.4), color: STONE, position: [0, 9.6, 0] },
  { geometry: new ConeGeometry(2, 2.9, 4).rotateY(Math.PI / 4), color: TEAL, position: [0, 11.1, 0] },
  { geometry: new SphereGeometry(0.2, 16, 12), color: '#e8b43a', position: [0, 12.65, 0] },
  // Window frames, front and back
  ...[-1, 1].flatMap((side): Part[] => [
    { geometry: block(0.9, 1.5, 0.12, 0.04), color: STONE, position: [0, 3.15, side * 1.27] },
    { geometry: block(0.8, 1.1, 0.12, 0.04), color: STONE, position: [0, 8.3, side * 1] },
  ]),
]
const towerLights: Part[] = [-1, 1].flatMap((side): Part[] => [
  { geometry: block(0.62, 1.2, 0.06, 0.02), color: '#ffc876', position: [0, 3.15, side * 1.33] },
  { geometry: block(0.55, 0.82, 0.06, 0.02), color: '#ffc876', position: [0, 8.3, side * 1.06] },
])

/** Neon framing the sign and climbing the towers. */
const outline = (width: number, height: number, y: number, z: number) => {
  const shape = new CatmullRomCurve3(
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, side]) => new Vector3((x * width) / 2, y + (side * height) / 2, z)),
    true,
    'catmullrom',
    0.02,
  )
  return new TubeGeometry(shape, 120, 0.06, 8, true)
}
const signNeon = mergeGeometries(
  [-0.42, 0.42].map((z) => outline(SIGN.width + 1.25, SIGN.height + 1.25, SIGN.y, z)),
)
const towerNeon = mergeGeometries(
  [-1.34, 1.34].flatMap((x) =>
    [-1.34, 1.34].map((z) => new CylinderGeometry(0.045, 0.045, 5.5, 8).translate(x, 3.75, z)),
  ),
)

/** The way in, with the visitor's first sight of your name in lights. */
export function EntranceGate() {
  const materials = useRef<(MeshStandardMaterial | null)[]>([])

  const overhead = useRef<Group>(null)

  useFrame(({ clock, camera }) => {
    // While driving near the gate, the sign would come between the camera and the buggy.
    const { status, mode } = useParkStore.getState()
    const inTheWay = status === 'driving' && mode === 'buggy' && camera.position.z > GATE[1] - 5
    if (overhead.current) overhead.current.visible = !inTheWay

    if (prefersReducedMotion()) return
    const wave = Math.sin(clock.elapsedTime * 2.2)
    materials.current.forEach((material, index) => {
      if (material) material.emissiveIntensity = MathUtils.lerp(0.5, 1.7, 0.5 + (index ? -wave : wave) / 2)
    })
  })

  return (
    <RigidBody type="fixed" colliders={false} position={[GATE[0], 0, GATE[1]]}>
      {[-TOWER_X, TOWER_X].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <CuboidCollider args={[1.5, 4, 1.5]} position={[0, 4, 0]} friction={0.1} />
          <Merged parts={tower} roughness={0.7} />
          <Merged parts={towerLights} glow />
          <mesh geometry={towerNeon} material={neon(NEON.teal)} />
        </group>
      ))}

      <group ref={overhead}>
        <mesh geometry={signNeon} material={neon(NEON.pink)} />
        <mesh castShadow position={[0, SIGN.y, 0]}>
          <boxGeometry args={[SIGN.width + 1.1, SIGN.height + 1.1, 0.7]} />
          <meshStandardMaterial color="#c8243f" />
        </mesh>
        {[0, Math.PI].map((turn) => (
          <group key={turn} rotation-y={turn}>
            <group position={[0, SIGN.y, 0.37]}>
              <Sign
                text={content.profile.name}
                width={SIGN.width}
                height={SIGN.height}
                color="#ffe08a"
                background="#2b2340"
                brightness={1.5}
              />
            </group>
          </group>
        ))}
        {bulbs.map((placements, index) => (
          <Instances key={index} placements={placements} shadows={false}>
            <sphereGeometry args={[0.15, 8, 6]} />
            <meshStandardMaterial
              ref={(material) => {
                materials.current[index] = material
              }}
              color="#fff1c2"
              emissive="#ffc93c"
              emissiveIntensity={1.1}
            />
          </Instances>
        ))}
      </group>
    </RigidBody>
  )
}
