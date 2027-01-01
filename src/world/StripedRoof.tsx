import { useMemo } from 'react'
import { BufferAttribute, Color, ConeGeometry } from 'three'

interface StripedRoofProps {
  radius: number
  height: number
  /** Two colours that take turns around the roof. */
  colors: [string, string]
  /** Number of panels. An even number keeps the pattern unbroken. */
  panels?: number
  position?: [number, number, number]
}

/** A big-top style tent roof with a scalloped hem. */
export function StripedRoof({ radius, height, colors, panels = 16, position }: StripedRoofProps) {
  const [first, second] = colors
  const geometry = useMemo(() => {
    // Splitting the triangles lets each panel have its own flat colour.
    const cone = new ConeGeometry(radius, height, panels, 1, true).toNonIndexed()
    const palette = [new Color(first), new Color(second)]
    const count = cone.getAttribute('position').count
    const tint = new Float32Array(count * 3)
    const perPanel = count / panels
    for (let vertex = 0; vertex < count; vertex++) {
      palette[Math.floor(vertex / perPanel) % 2].toArray(tint, vertex * 3)
    }
    cone.setAttribute('color', new BufferAttribute(tint, 3))
    cone.computeVertexNormals()
    return cone
  }, [radius, height, panels, first, second])

  const edge = radius * Math.cos(Math.PI / panels)
  const scallop = radius * Math.sin(Math.PI / panels)

  return (
    <group position={position}>
      <mesh castShadow geometry={geometry}>
        <meshStandardMaterial vertexColors side={2} roughness={0.7} />
      </mesh>
      {Array.from({ length: panels }, (_, index) => {
        const angle = ((index + 0.5) / panels) * Math.PI * 2
        return (
          <group key={index} rotation-y={angle}>
            <mesh castShadow position={[0, -height / 2, edge]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[scallop, scallop, 0.05, 12]} />
              <meshStandardMaterial color={index % 2 ? second : first} roughness={0.7} />
            </mesh>
          </group>
        )
      })}
      <mesh castShadow position={[0, height / 2 + 0.1, 0]}>
        <sphereGeometry args={[radius * 0.07, 14, 10]} />
        <meshStandardMaterial color="#ffc93c" roughness={0.3} metalness={0.4} />
      </mesh>
    </group>
  )
}
