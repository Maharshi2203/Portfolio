import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useMemo } from 'react'
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  MeshLambertMaterial,
  Vector3,
} from 'three'
import { Instances, TiledInstances, type Placement } from './Instances'
import { bushes, flowers, rocks, trees, woods, type Plant } from './planting'
import { seededRandom } from './random'
import { keepNormalsOnBothSides } from './softNormals'
import { terrain } from './terrain'

/** A sprig of leaves, drawn once and used on every tree. */
function drawLeaves() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')!
  const random = seededRandom(5)
  context.fillStyle = '#fff'
  for (let leaf = 0; leaf < 15; leaf++) {
    const angle = random() * Math.PI * 2
    const reach = Math.sqrt(random()) * 42
    context.save()
    context.translate(64 + Math.cos(angle) * reach, 64 + Math.sin(angle) * reach)
    context.rotate(random() * Math.PI)
    context.beginPath()
    context.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2)
    context.fill()
    context.restore()
  }
  return new CanvasTexture(canvas)
}

/** A ball of leaf sprigs facing every way, one metre in radius. */
function createLeafBall(sprigs: number, sprigScale = 1) {
  const random = seededRandom(17)
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const centre = new Vector3()
  const right = new Vector3()
  const up = new Vector3()
  const facing = new Vector3()

  for (let sprig = 0; sprig < sprigs; sprig++) {
    centre.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize()
    const outward = centre.clone()
    centre.multiplyScalar(0.62 + random() * 0.34)
    facing
      .set(random() - 0.5, random() - 0.5, random() - 0.5)
      .normalize()
      .addScaledVector(outward, 0.7)
      .normalize()
    right.set(0, 1, 0).cross(facing).normalize()
    up.copy(facing).cross(right)
    const size = (0.36 + random() * 0.14) * sprigScale
    // Leaves underneath and inside catch less light.
    const light = 0.62 + 0.38 * (outward.y * 0.5 + 0.5) + (random() - 0.5) * 0.12

    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const corner = centre
        .clone()
        .addScaledVector(right, (u - 0.5) * 2 * size)
        .addScaledVector(up, (v - 0.5) * 2 * size)
      positions.push(corner.x, corner.y, corner.z)
      normals.push(outward.x, outward.y, outward.z)
      uvs.push(u, v)
      colors.push(light, light, light)
    }
    const first = sprig * 4
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  geometry.setIndex(indices)
  return geometry
}

function createLeafMaterial() {
  const material = new MeshLambertMaterial({
    map: drawLeaves(),
    alphaTest: 0.5,
    side: DoubleSide,
    vertexColors: true,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = terrain.uTime
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
          #include <begin_vertex>
          float phase = instanceMatrix[3].x + instanceMatrix[3].z + position.y * 2.0 + position.x * 3.0;
          transformed += vec3(sin(uTime * 1.6 + phase), sin(uTime * 2.1 + phase) * 0.5, cos(uTime * 1.3 + phase)) * 0.035;
        `,
      )
    shader.fragmentShader = keepNormalsOnBothSides(shader.fragmentShader)
  }
  return material
}

const TREE_COLORS = ['#6da544', '#86b84a', '#4f9550', '#f29aa8', '#f7b8b2', '#f0b440'].map(
  (hex) => new Color(hex),
)
const BUSH_COLORS = ['#5c9a46', '#7fb04a', '#e8788c', '#4a8f5c'].map((hex) => new Color(hex))
const pick = (colors: Color[], variety: number) => colors[Math.floor(variety * colors.length)]

/** Each crown is a big ball of leaves with smaller ones around it. */
const crownsOf = (plants: Plant[], colors: Color[]): Placement[] =>
  plants.flatMap(({ point: [x, z], scale, variety }) => {
    const color = pick(colors, variety)
    const turn = variety * 40
    return [
      { position: [x, 3.5 * scale, z] as const, scale: 1.55 * scale, rotationY: turn, color },
      ...[0, 2.1, 4.2].map((angle, index) => ({
        position: [
          x + Math.sin(turn + angle) * 1.15 * scale,
          (2.65 + index * 0.3) * scale,
          z + Math.cos(turn + angle) * 1.15 * scale,
        ] as const,
        scale: (1.05 - index * 0.1) * scale,
        rotationY: turn + angle,
        color,
      })),
    ]
  })
const bushBalls: Placement[] = bushes.map(({ point: [x, z], scale, variety }) => ({
  position: [x, 0.45 * scale, z],
  scale: 0.85 * scale,
  rotationY: variety * 40,
  color: pick(BUSH_COLORS, variety),
}))
const trunksOf = (plants: Plant[]): Placement[] =>
  plants.map(({ point: [x, z], scale, variety }) => ({
    position: [x, 1.4 * scale, z],
    rotationY: variety * 40,
    scale,
  }))
const WOODS_COLORS = ['#5f9447', '#76a84c', '#4a8648', '#87b355'].map((hex) => new Color(hex))
const crowns = crownsOf(trees, TREE_COLORS)
const trunks = trunksOf(trees)
const woodCrowns = crownsOf(woods, WOODS_COLORS)
const woodTrunks = trunksOf(woods)
const stones: Placement[] = rocks.map(({ point: [x, z], scale, variety }) => ({
  position: [x, 0.08, z],
  rotationY: variety * 40,
  scale: scale * (0.2 + variety * 0.35),
}))
const FLOWER_COLORS = ['#fff6e0', '#ffc93c', '#f27a8a', '#ffffff'].map((hex) => new Color(hex))
const blooms: Placement[] = flowers.map(({ point: [x, z], scale, variety }) => ({
  position: [x, 0.42 * scale, z],
  rotationY: variety * 40,
  scale: 0.09 * scale,
  color: pick(FLOWER_COLORS, variety),
}))

export function Foliage() {
  const leafBall = useMemo(() => createLeafBall(90), [])
  const farLeafBall = useMemo(() => createLeafBall(34, 1.5), [])
  const leafMaterial = useMemo(createLeafMaterial, [])

  return (
    <>
      <TiledInstances placements={crowns} geometry={leafBall} material={leafMaterial} />
      <TiledInstances placements={bushBalls} geometry={leafBall} material={leafMaterial} />
      {/* Outside the fence: simpler, and without shadows, since nobody gets close. */}
      <TiledInstances
        placements={woodCrowns}
        geometry={farLeafBall}
        material={leafMaterial}
        shadows={false}
      />
      <Instances placements={woodTrunks} shadows={false}>
        <cylinderGeometry args={[0.13, 0.3, 2.8, 5]} />
        <meshLambertMaterial color="#7a4a3c" />
      </Instances>
      <Instances placements={trunks}>
        <cylinderGeometry args={[0.13, 0.3, 2.8, 7]} />
        <meshStandardMaterial color="#7a4a3c" roughness={0.9} flatShading />
      </Instances>
      <Instances placements={stones}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#d8b7a4" roughness={0.9} flatShading />
      </Instances>
      <Instances placements={blooms} shadows={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </Instances>
      <RigidBody type="fixed" colliders={false}>
        {trees.map(({ point: [x, z], scale }) => (
          <CylinderCollider key={`${x},${z}`} args={[1.5, 0.3 * scale]} position={[x, 1.5, z]} />
        ))}
      </RigidBody>
    </>
  )
}
