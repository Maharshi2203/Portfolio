import { useEffect, useMemo } from 'react'
import { BufferAttribute, Color, Euler, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export interface Part {
  geometry: BufferGeometry
  color: string
  position?: readonly [number, number, number]
  rotation?: readonly [number, number, number]
  scale?: number | readonly [number, number, number]
  /** Use instead of position, rotation and scale. */
  matrix?: Matrix4
}

/** Joins many coloured shapes into one, so the graphics card draws them all at once. */
export function mergeParts(parts: Part[]) {
  const geometries = parts.map(({ geometry, color, position, rotation, scale = 1, matrix }) => {
    const copy = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    copy.deleteAttribute('uv')
    copy.applyMatrix4(
      matrix ??
        new Matrix4().compose(
          new Vector3(...(position ?? [0, 0, 0])),
          new Quaternion().setFromEuler(new Euler(...(rotation ?? [0, 0, 0]))),
          typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale),
        ),
    )
    const { r, g, b } = new Color(color)
    const count = copy.getAttribute('position').count
    const tint = new Float32Array(count * 3)
    for (let vertex = 0; vertex < count; vertex++) tint.set([r, g, b], vertex * 3)
    copy.setAttribute('color', new BufferAttribute(tint, 3))
    return copy
  })
  const merged = mergeGeometries(geometries)
  geometries.forEach((geometry) => geometry.dispose())
  return merged
}

interface MergedProps {
  /** Keep this list outside the component, so it is only built once. */
  parts: Part[]
  roughness?: number
  /** Lights itself up, for bulbs and lit windows. */
  glow?: boolean
}

export function Merged({ parts, roughness = 0.6, glow = false }: MergedProps) {
  const geometry = useMemo(() => mergeParts(parts), [parts])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry} castShadow={!glow} receiveShadow={!glow}>
      {glow ? (
        <meshBasicMaterial vertexColors color={[1.7, 1.45, 1.2]} />
      ) : (
        <meshStandardMaterial vertexColors roughness={roughness} />
      )}
    </mesh>
  )
}
