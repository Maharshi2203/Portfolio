import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { Object3D, type BufferGeometry, type Color, type InstancedMesh, type Material } from 'three'

export interface Placement {
  position: readonly [number, number, number]
  rotationY?: number
  scale?: number
  color?: Color
}

interface InstancesProps {
  placements: Placement[]
  shadows?: boolean
  /** Either pass these, or give a geometry and a material as children. */
  geometry?: BufferGeometry
  material?: Material
  children?: ReactNode
}

/** Draws many copies of one shape in a single draw call. */
export function Instances({ placements, shadows = true, geometry, material, children }: InstancesProps) {
  const mesh = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    if (!mesh.current) return
    const helper = new Object3D()
    placements.forEach(({ position, rotationY = 0, scale = 1, color }, index) => {
      helper.position.set(...position)
      helper.rotation.y = rotationY
      helper.scale.setScalar(scale)
      helper.updateMatrix()
      mesh.current!.setMatrixAt(index, helper.matrix)
      if (color) mesh.current!.setColorAt(index, color)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [placements])

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, placements.length]}
      castShadow={shadows}
      receiveShadow={shadows}
    >
      {children}
    </instancedMesh>
  )
}

/** Side of the squares that TiledInstances works in, in metres. */
const TILE = 52

/** The same, split into squares, so the ones out of sight aren't drawn. For things all over the park. */
export function TiledInstances({ placements, ...rest }: InstancesProps) {
  const tiles = useMemo(() => {
    const byTile = new Map<string, Placement[]>()
    for (const placement of placements) {
      const [x, , z] = placement.position
      const key = `${Math.floor(x / TILE)},${Math.floor(z / TILE)}`
      const tile = byTile.get(key)
      if (tile) tile.push(placement)
      else byTile.set(key, [placement])
    }
    return [...byTile]
  }, [placements])
  return tiles.map(([key, tile]) => <Instances key={key} placements={tile} {...rest} />)
}
