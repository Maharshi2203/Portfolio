import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Object3D,
  SphereGeometry,
  Vector3,
  type InstancedMesh,
} from 'three'
import { streets } from '../data/park'
import { Merged, type Part } from './Merged'
import { terrain } from './terrain'

/** Places along main street, counted in points from the road outside. */
const CROSSINGS = [66, 58, 40, 32, 24]
const HEIGHT = 5
const SAG = 0.85
const FLAGS = 15
const COLORS = ['#c8243f', '#ffc93c', '#128a8c', '#fff1d8', '#e88a2d'].map((color) => new Color(color))

const flagShape = new BufferGeometry()
flagShape.setAttribute(
  'position',
  new BufferAttribute(new Float32Array([-0.17, 0, 0, 0, -0.42, 0, 0.17, 0, 0]), 3),
)
flagShape.computeVertexNormals()

/** Each string runs between two poles, square across the street. */
const strings = CROSSINGS.map((wanted) => {
  const { points, width } = streets[0]
  let index = 1
  while (index < points.length - 1 && points[index][1] > wanted) index++
  const [x, z] = points[index]
  const [beforeX, beforeZ] = points[index - 1]
  const along = Math.atan2(x - beforeX, z - beforeZ)
  const across = width / 2 + 0.8
  const ends = [-1, 1].map((side) => [
    x + Math.cos(along) * across * side,
    z - Math.sin(along) * across * side,
  ])
  return { ends, turn: along }
})
const hang = ([[ax, az], [bx, bz]]: number[][], t: number) =>
  new Vector3(ax + (bx - ax) * t, HEIGHT - SAG * 4 * t * (1 - t), az + (bz - az) * t)

const pole = new CylinderGeometry(0.06, 0.09, HEIGHT + 0.3, 12)
const knob = new SphereGeometry(0.13, 14, 10)
const rope = new CylinderGeometry(0.012, 0.012, 1, 5)
const poles: Part[] = strings.flatMap(({ ends }) => [
  ...ends.flatMap(([x, z]): Part[] => [
    { geometry: pole, color: '#0c5c5e', position: [x, HEIGHT / 2 + 0.15, z] },
    { geometry: knob, color: '#ffc93c', position: [x, HEIGHT + 0.36, z] },
  ]),
  ...Array.from({ length: FLAGS }, (_, index): Part => {
    const from = hang(ends, index / FLAGS)
    const to = hang(ends, (index + 1) / FLAGS)
    const span = new Object3D()
    span.position.copy(from).add(to).multiplyScalar(0.5)
    span.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.clone().sub(from).normalize())
    span.scale.set(1, from.distanceTo(to), 1)
    span.updateMatrix()
    return { geometry: rope, color: '#e9dfd2', matrix: span.matrix.clone() }
  }),
])
const bulb = new SphereGeometry(0.055, 10, 8)
const bulbs: Part[] = strings.flatMap(({ ends }) =>
  Array.from({ length: FLAGS + 1 }, (_, index): Part => ({
    geometry: bulb,
    color: '#ffd592',
    position: hang(ends, index / FLAGS).toArray(),
  })),
)
const flags = strings.flatMap(({ ends, turn }) =>
  Array.from({ length: FLAGS }, (_, index) => ({ spot: hang(ends, (index + 0.5) / FLAGS), turn })),
)
const placer = new Object3D()

/** Strings of flags and bulbs over main street. The flags flutter. */
export function Bunting() {
  const mesh = useRef<InstancedMesh>(null)
  const colors = useMemo(() => flags.map((_, index) => COLORS[index % COLORS.length]), [])

  useLayoutEffect(() => {
    colors.forEach((color, index) => mesh.current?.setColorAt(index, color))
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [colors])

  useFrame(() => {
    if (!mesh.current) return
    const time = terrain.uTime.value
    flags.forEach(({ spot, turn }, index) => {
      placer.position.copy(spot)
      placer.rotation.set(Math.sin(time * 2.6 + index * 0.9) * 0.32 + 0.12, turn, 0, 'YXZ')
      placer.updateMatrix()
      mesh.current!.setMatrixAt(index, placer.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <Merged parts={poles} roughness={0.5} />
      <Merged parts={bulbs} glow />
      <instancedMesh ref={mesh} args={[flagShape, undefined, flags.length]} frustumCulled={false}>
        <meshStandardMaterial side={DoubleSide} roughness={0.8} />
      </instancedMesh>
    </>
  )
}
