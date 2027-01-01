import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useMemo } from 'react'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Project } from '../../data/types'
import { useParkStore } from '../../store/useParkStore'
import { Instances, type Placement } from '../../world/Instances'
import { SignBoard } from '../../world/SignBoard'
import type { AttractionProps } from '../AttractionModel'
import { useClickable } from '../useClickable'
import { useProjectCard } from '../useProjectCard'
import { demos } from './demos'

interface ScreenSpot {
  position: [number, number, number]
  turn: number
  width: number
}
const middle: ScreenSpot = { position: [0, 3.15, -0.6], turn: 0, width: 5 }
/** One screen per demo, up to three. The panel lists every demo, however many there are. */
const LAYOUTS: Record<1 | 2 | 3, ScreenSpot[]> = {
  1: [middle],
  2: [
    { position: [-2.75, 3, -0.3], turn: 0.18, width: 4.7 },
    { position: [2.75, 3, -0.3], turn: -0.18, width: 4.7 },
  ],
  3: [
    middle,
    { position: [-4.7, 2.7, 0.3], turn: 0.5, width: 3.6 },
    { position: [4.7, 2.7, 0.3], turn: -0.5, width: 3.6 },
  ],
}
const screens = LAYOUTS[demos.length === 1 || demos.length === 2 ? demos.length : 3]
const ASPECT = 16 / 10

const footlights: Placement[] = Array.from({ length: 15 }, (_, index) => ({
  position: [(index - 7) * 0.82, 0.56, 2.62],
}))

/** An open-air cinema. Each screen shows a live demo, and clicking one opens it. */
export default function DemoPavilion({ attraction }: AttractionProps) {
  const [x, z] = attraction.position
  const stage = useMemo(() => new RoundedBoxGeometry(13, 0.5, 5.6, 3, 0.14), [])

  return (
    <RigidBody type="fixed" colliders={false} position={[x, 0, z]}>
      <CuboidCollider args={[6.5, 1.5, 2.8]} position={[0, 1.5, 0]} friction={0.1} />
      <mesh castShadow receiveShadow geometry={stage} position={[0, 0.25, 0]}>
        <meshStandardMaterial color="#c98a58" roughness={0.65} />
      </mesh>
      <Instances placements={footlights} shadows={false}>
        <sphereGeometry args={[0.12, 10, 8]} />
        <meshStandardMaterial color="#fff1cf" emissive="#ffb347" emissiveIntensity={2.4} />
      </Instances>

      {screens.map(({ position, turn, width }, index) => (
        <group key={turn} position={position} rotation={[-0.08, turn, 0]}>
          <Screen project={demos[index]} index={index} width={width} />
        </group>
      ))}

      {/* Curtain rail and striped awning over the middle screen */}
      {[-3, 3].map((side) => (
        <mesh key={side} castShadow position={[side, 2.9, -0.7]}>
          <cylinderGeometry args={[0.13, 0.17, 5.4, 12]} />
          <meshStandardMaterial color="#fff1d8" roughness={0.45} />
        </mesh>
      ))}
      {Array.from({ length: 9 }, (_, index) => (
        <mesh key={index} castShadow position={[(index - 4) * 0.74, 5.6, 0.15]} rotation-x={0.42}>
          <boxGeometry args={[0.74, 0.07, 2.1]} />
          <meshStandardMaterial color={index % 2 ? '#fff1d8' : attraction.color} roughness={0.65} />
        </mesh>
      ))}
      {/* Loudspeakers */}
      {[-6, 6].map((side) => (
        <group key={side} position={[side, 1.15, 1.7]}>
          <mesh castShadow>
            <boxGeometry args={[0.85, 1.3, 0.7]} />
            <meshStandardMaterial color="#2b2340" roughness={0.6} />
          </mesh>
          {[-0.28, 0.32].map((y) => (
            <mesh key={y} position={[0, y, 0.36]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[y < 0 ? 0.28 : 0.17, 0.12, 0.06, 18]} />
              <meshStandardMaterial color="#ffc93c" roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}

      <SignBoard text={attraction.name} color={attraction.color} position={[0, 6.7, 0.5]} />
    </RigidBody>
  )
}

function Screen({ project, index, width }: { project: Project | undefined; index: number; width: number }) {
  const visit = useParkStore((state) => state.visit)
  const clickable = useClickable(() => visit('demo-pavilion', project?.id))
  const card = useProjectCard(project, index, ASPECT, '[ADD A LIVE LINK]')
  const height = width / ASPECT

  return (
    <group {...clickable}>
      <mesh castShadow position={[0, 0, -0.12]}>
        <boxGeometry args={[width + 0.3, height + 0.3, 0.22]} />
        <meshStandardMaterial color="#2b2340" roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={card} color="#ebe6e0" />
      </mesh>
      <mesh castShadow position={[0, -height / 2 - 0.7, -0.15]}>
        <boxGeometry args={[0.3, 1.4, 0.2]} />
        <meshStandardMaterial color="#2b2340" roughness={0.4} metalness={0.2} />
      </mesh>
    </group>
  )
}
