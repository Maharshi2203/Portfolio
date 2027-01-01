import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { CapsuleGeometry, CylinderGeometry } from 'three'
import { benches, fencePosts, lamps } from '../data/park'
import { Foliage } from './Foliage'
import { Fountain } from './Fountain'
import { Instances, TiledInstances, type Placement } from './Instances'

const PANEL_WIDTH = 5
const railGeometry = new CapsuleGeometry(0.06, PANEL_WIDTH, 3, 8).rotateZ(Math.PI / 2)
const picketGeometry = new CylinderGeometry(0.03, 0.03, 1.35, 6)

/** Straight panels from post to post. */
const panels = fencePosts.slice(1).map(([x, z], index) => {
  const [fromX, fromZ] = fencePosts[index]
  const length = Math.hypot(x - fromX, z - fromZ)
  return { x: (x + fromX) / 2, z: (z + fromZ) / 2, length, angle: Math.atan2(-(z - fromZ), x - fromX) }
})
const rails = [0.3, 1.5].flatMap((y) =>
  panels
    .filter(({ length }) => length > PANEL_WIDTH * 0.9)
    .map(({ x, z, angle }): Placement => ({ position: [x, y, z], rotationY: angle })),
)
const PICKETS = 13
const pickets = panels.flatMap(({ x, z, angle, length }) =>
  Array.from({ length: PICKETS }, (_, index): Placement => {
    const along = ((index + 0.5) / PICKETS - 0.5) * length
    return { position: [x + Math.cos(angle) * along, 0.95, z - Math.sin(angle) * along] }
  }),
)
const posts = fencePosts.map(([x, z]): Placement => ({ position: [x, 0.95, z] }))
const postCaps = fencePosts.map(([x, z]): Placement => ({ position: [x, 1.98, z] }))
/** Unseen walls that keep visitors on the forecourt outside the gate. */
const forecourtWalls: [number, number, number, number][] = [
  [-9.5, 88, 0.3, 12],
  [9.5, 88, 0.3, 12],
  [0, 97, 10, 0.3],
]

function Fence() {
  return (
    <>
      <TiledInstances placements={rails} geometry={railGeometry}>
        <meshStandardMaterial color="#fff6e0" roughness={0.6} />
      </TiledInstances>
      <TiledInstances placements={pickets} geometry={picketGeometry} shadows={false}>
        <meshStandardMaterial color="#fff6e0" roughness={0.6} />
      </TiledInstances>
      <Instances placements={posts}>
        <cylinderGeometry args={[0.13, 0.16, 1.9, 10]} />
        <meshStandardMaterial color="#c8243f" roughness={0.5} />
      </Instances>
      <Instances placements={postCaps} shadows={false}>
        <sphereGeometry args={[0.18, 12, 8]} />
        <meshStandardMaterial color="#ffc93c" roughness={0.35} />
      </Instances>
      <RigidBody type="fixed" colliders={false}>
        {panels.map(({ x, z, angle, length }, index) => (
          <CuboidCollider
            key={index}
            args={[length / 2 + 0.05, 1.5, 0.15]}
            position={[x, 1.5, z]}
            rotation={[0, angle, 0]}
            friction={0.1}
          />
        ))}
        {forecourtWalls.map(([x, z, across, deep]) => (
          <CuboidCollider key={`${x},${z}`} args={[across, 3, deep]} position={[x, 3, z]} friction={0.1} />
        ))}
      </RigidBody>
    </>
  )
}

const at = (points: readonly (readonly [number, number])[], y: number): Placement[] =>
  points.map(([x, z]) => ({ position: [x, y, z] }))

function Lamps() {
  return (
    <>
      <Instances placements={at(lamps, 0.25)}>
        <cylinderGeometry args={[0.2, 0.32, 0.5, 10]} />
        <meshStandardMaterial color="#0c5c5e" roughness={0.45} />
      </Instances>
      <Instances placements={at(lamps, 1.7)}>
        <cylinderGeometry args={[0.07, 0.1, 2.6, 10]} />
        <meshStandardMaterial color="#0c5c5e" roughness={0.45} />
      </Instances>
      <Instances placements={at(lamps, 3.02)} shadows={false}>
        <cylinderGeometry args={[0.24, 0.1, 0.14, 12]} />
        <meshStandardMaterial color="#ffc93c" roughness={0.35} />
      </Instances>
      <Instances placements={at(lamps, 3.36)} shadows={false}>
        <sphereGeometry args={[0.31, 16, 12]} />
        <meshStandardMaterial color="#fff1cf" emissive="#ffb65c" emissiveIntensity={1.9} />
      </Instances>
      <RigidBody type="fixed" colliders={false}>
        {lamps.map(([x, z]) => (
          <CylinderCollider key={`${x},${z}`} args={[1.7, 0.2]} position={[x, 1.7, z]} />
        ))}
      </RigidBody>
    </>
  )
}

/** Turns one bench part, given in the bench's own space, into a placement per bench. */
const benchPart = (across: number, y: number, back: number): Placement[] =>
  benches.map(({ point: [x, z], heading }) => ({
    position: [
      x + Math.cos(heading) * across - Math.sin(heading) * back,
      y,
      z - Math.sin(heading) * across - Math.cos(heading) * back,
    ],
    rotationY: heading,
  }))
const benchSlats = [
  ...[-0.22, 0, 0.22].flatMap((back) => benchPart(0, 0.52, back)),
  ...[0.78, 1.0].flatMap((y) => benchPart(0, y, 0.36)),
]
const benchLegs = [-0.75, 0.75].flatMap((across) => benchPart(across, 0.5, 0.05))

function Benches() {
  return (
    <>
      <Instances placements={benchSlats}>
        <boxGeometry args={[1.9, 0.08, 0.17]} />
        <meshStandardMaterial color="#d98a4a" roughness={0.7} />
      </Instances>
      <Instances placements={benchLegs}>
        <boxGeometry args={[0.1, 1, 0.62]} />
        <meshStandardMaterial color="#0c5c5e" roughness={0.45} />
      </Instances>
      <RigidBody type="fixed" colliders={false}>
        {benches.map(({ point: [x, z], heading }) => (
          <CuboidCollider
            key={`${x},${z}`}
            args={[0.95, 0.5, 0.35]}
            position={[x, 0.5, z]}
            rotation={[0, heading, 0]}
          />
        ))}
      </RigidBody>
    </>
  )
}

export function Scenery() {
  return (
    <>
      <Foliage />
      <Fence />
      <Lamps />
      <Benches />
      <Fountain />
    </>
  )
}
