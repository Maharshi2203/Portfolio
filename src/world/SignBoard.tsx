import { Sign } from './Sign'

interface SignBoardProps {
  text: string
  color: string
  width?: number
  position?: [number, number, number]
  scale?: number
}

/** A framed name board, tilted up towards the camera, which always looks from the south. */
export function SignBoard({ text, color, width = 5.6, position, scale = 1 }: SignBoardProps) {
  return (
    <group position={position} rotation-x={-0.3} scale={scale}>
      <mesh castShadow position={[0, 0, -0.09]}>
        <boxGeometry args={[width + 0.34, 1.5, 0.16]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      <Sign text={text} width={width} height={1.16} />
    </group>
  )
}
