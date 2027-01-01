import { CylinderCollider, RigidBody } from '@react-three/rapier'
import type { ParkAttraction } from '../data/park'
import { SignBoard } from '../world/SignBoard'
import { StripedRoof } from '../world/StripedRoof'

/** Stands in for an attraction until its real version is built. */
export function PlaceholderBuilding({ attraction }: { attraction: ParkAttraction }) {
  const { name, color, position, arrival, scale } = attraction
  const facing = Math.atan2(arrival[0] - position[0], arrival[1] - position[1])

  return (
    <RigidBody type="fixed" colliders={false} position={[position[0], 0, position[1]]}>
      <CylinderCollider args={[2 * scale, 4.1 * scale]} position={[0, 2 * scale, 0]} friction={0.1} />
      <group scale={scale} rotation-y={facing}>
        <mesh castShadow receiveShadow position={[0, 0.15, 0]}>
          <cylinderGeometry args={[4.4, 4.6, 0.3, 32]} />
          <meshStandardMaterial color="#e9c79a" roughness={0.8} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 1.8, 0]}>
          <cylinderGeometry args={[3.7, 3.7, 3.1, 32]} />
          <meshStandardMaterial color="#fff1d8" roughness={0.7} />
        </mesh>
        <mesh castShadow position={[0, 0.62, 0]}>
          <cylinderGeometry args={[3.78, 3.78, 0.7, 32]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        {/* Arched doorway with a warm light inside */}
        <group position={[0, 0.3, 3.72]}>
          <mesh position={[0, 0.95, 0]}>
            <boxGeometry args={[1.5, 1.9, 0.16]} />
            <meshStandardMaterial color="#ffcf87" emissive="#ff9d45" emissiveIntensity={0.9} />
          </mesh>
          <mesh position={[0, 1.9, 0]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.75, 0.75, 0.16, 24]} />
            <meshStandardMaterial color="#ffcf87" emissive="#ff9d45" emissiveIntensity={0.9} />
          </mesh>
          <mesh castShadow position={[0, 1.9, 0.02]}>
            <torusGeometry args={[0.82, 0.1, 8, 24, Math.PI]} />
            <meshStandardMaterial color={color} roughness={0.5} />
          </mesh>
          {[-0.82, 0.82].map((x) => (
            <mesh key={x} castShadow position={[x, 0.95, 0.02]}>
              <cylinderGeometry args={[0.1, 0.1, 1.9, 10]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
          ))}
        </group>
        {/* Round windows */}
        {[-1.05, 1.05, 2.1, -2.1].map((angle) => (
          <group key={angle} rotation-y={angle}>
            <group position={[0, 2.1, 3.7]} rotation-x={Math.PI / 2}>
              <mesh>
                <cylinderGeometry args={[0.5, 0.5, 0.1, 20]} />
                <meshStandardMaterial color="#ffcf87" emissive="#ff9d45" emissiveIntensity={0.9} />
              </mesh>
              <mesh castShadow rotation-x={Math.PI / 2}>
                <torusGeometry args={[0.54, 0.09, 8, 24]} />
                <meshStandardMaterial color={color} roughness={0.5} />
              </mesh>
            </group>
          </group>
        ))}
        <StripedRoof radius={4.7} height={2.6} colors={[color, '#fff1d8']} position={[0, 4.6, 0]} />
      </group>
      <SignBoard text={name} color={color} position={[0, 6.6 * scale, 1.6]} scale={Math.max(scale, 0.75)} />
    </RigidBody>
  )
}
