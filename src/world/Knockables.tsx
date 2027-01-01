import { useFrame } from '@react-three/fiber'
import {
  ConeCollider,
  CuboidCollider,
  CylinderCollider,
  RigidBody,
  type RapierRigidBody,
} from '@react-three/rapier'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Font, type FontData } from 'three/addons/loaders/FontLoader.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js'
import { BoxGeometry, ConeGeometry, CylinderGeometry, MeshStandardMaterial, Vector3 } from 'three'
import { content } from '../data/content'
import { bottleRack, cones, crateStacks, NAME_LETTERS_Z } from '../data/park'
import { mergeParts, type Part } from './Merged'
import fontData from './nameFont.json'

type Position = [number, number, number]

/** Anything the buggy can send flying. It returns to its place if it falls off the island. */
function Knockable({ position, children }: { position: Position; children: ReactNode }) {
  const body = useRef<RapierRigidBody>(null)

  useFrame(() => {
    if (!body.current || body.current.translation().y > -25) return
    body.current.setTranslation({ x: position[0], y: position[1], z: position[2] }, true)
    body.current.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true)
    body.current.setLinvel({ x: 0, y: 0, z: 0 }, true)
    body.current.setAngvel({ x: 0, y: 0, z: 0 }, true)
  })

  return (
    <RigidBody ref={body} colliders={false} position={position} linearDamping={0.2} angularDamping={0.4}>
      {children}
    </RigidBody>
  )
}

const CRATE = 1.1
const plank = new RoundedBoxGeometry(CRATE, CRATE / 3 - 0.03, CRATE, 2, 0.05)
const cornerPost = new RoundedBoxGeometry(0.17, CRATE + 0.02, 0.17, 2, 0.03)
const CORNER = CRATE / 2 - 0.06
/** Three crates, then two, then one. */
const cratePositions = crateStacks.flatMap(([x, z]) =>
  [3, 2, 1].flatMap((count, row) =>
    Array.from({ length: count }, (_, index): Position => [
      x + (index - (count - 1) / 2) * (CRATE + 0.06),
      CRATE / 2 + row * CRATE,
      z,
    ]),
  ),
)

const crateShapes = ['#e0a35f', '#d08f4f'].map((color) =>
  mergeParts([
    ...[-1, 0, 1].map((row): Part => ({ geometry: plank, color, position: [0, (row * CRATE) / 3, 0] })),
    ...[-CORNER, CORNER].flatMap((x) =>
      [-CORNER, CORNER].map((z): Part => ({ geometry: cornerPost, color: '#9a5f38', position: [x, 0, z] })),
    ),
  ]),
)
const wood = new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })

function Crates() {
  return cratePositions.map((position, index) => (
    <Knockable key={index} position={position}>
      <CuboidCollider args={[CRATE / 2, CRATE / 2, CRATE / 2]} mass={6} />
      <mesh castShadow receiveShadow geometry={crateShapes[index % 2]} material={wood} />
    </Knockable>
  ))
}

const coneShape = mergeParts([
  { geometry: new ConeGeometry(0.3, 0.84, 20), color: '#e8642d' },
  { geometry: new CylinderGeometry(0.13, 0.2, 0.18, 12), color: '#fff6e0' },
  { geometry: new BoxGeometry(0.66, 0.07, 0.66), color: '#e8642d', position: [0, -0.4, 0] },
])
const rubber = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })

function Cones() {
  return cones.map(([x, z], index) => (
    <Knockable key={index} position={[x, 0.45, z]}>
      <ConeCollider args={[0.42, 0.34]} mass={1.5} />
      <mesh castShadow geometry={coneShape} material={rubber} />
    </Knockable>
  ))
}

const bottleShape = mergeParts([
  { geometry: new CylinderGeometry(0.22, 0.22, 0.8, 18), color: '#128a8c', position: [0, -0.14, 0] },
  { geometry: new CylinderGeometry(0.08, 0.2, 0.28, 18), color: '#128a8c', position: [0, 0.4, 0] },
])
const glass = new MeshStandardMaterial({ vertexColors: true, roughness: 0.15 })

/** Ten-pin style: rows of one, two, three and four. */
const bottlePositions = [0, 1, 2, 3].flatMap((row) =>
  Array.from({ length: row + 1 }, (_, index): Position => [
    bottleRack[0] - row * 0.8,
    0.56,
    bottleRack[1] + (index - row / 2) * 0.8,
  ]),
)

function Bottles() {
  return bottlePositions.map((position, index) => (
    <Knockable key={index} position={position}>
      <CylinderCollider args={[0.54, 0.22]} mass={1.2} />
      <mesh castShadow geometry={bottleShape} material={glass} />
    </Knockable>
  ))
}

const LETTER_SIZE = 2.6
const LETTER_GAP = 0.3
const WORD_GAP = 1.5
const MAX_LINE_WIDTH = 28
const LETTER_COLORS = ['#c8243f', '#ffc93c', '#128a8c', '#fff6e0']

/** Builds each letter of the name, all in one line, centred on the avenue. */
function buildLetters(name: string) {
  const font = new Font(fontData as unknown as FontData)
  const words = name
    .split(/\s+/)
    .map((word) => [...word].filter((letter) => letter in fontData.glyphs))
    .filter((word) => word.length > 0)

  const letters = words.flatMap((word, place) =>
    word.map((letter, index) => {
      const geometry = new TextGeometry(letter, {
        font,
        size: LETTER_SIZE,
        depth: 0.7,
        curveSegments: 5,
        bevelEnabled: true,
        bevelSize: 0.06,
        bevelThickness: 0.06,
        bevelSegments: 2,
      })
      geometry.center()
      const space = place > 0 && index === 0 ? WORD_GAP : LETTER_GAP
      return { geometry, space, size: geometry.boundingBox!.getSize(new Vector3()) }
    }),
  )
  const lineWidth = letters.reduce((sum, { size, space }) => sum + size.x + space, -LETTER_GAP)
  const scale = Math.min(1, MAX_LINE_WIDTH / lineWidth)
  let left = (-lineWidth / 2 - LETTER_GAP) * scale

  return letters.map(({ geometry, size, space }) => {
    left += space * scale
    geometry.scale(scale, scale, scale)
    size.multiplyScalar(scale)
    const position: Position = [left + size.x / 2, size.y / 2 + 0.02, NAME_LETTERS_Z]
    left += size.x
    return { geometry, size, position }
  })
}

function NameLetters() {
  const letters = useMemo(() => buildLetters(content.profile.name), [])
  useEffect(() => () => letters.forEach(({ geometry }) => geometry.dispose()), [letters])

  return letters.map(({ geometry, size, position }, index) => (
    <Knockable key={index} position={position}>
      <CuboidCollider args={[size.x / 2, size.y / 2, size.z / 2]} mass={8} />
      <mesh castShadow receiveShadow geometry={geometry}>
        <meshStandardMaterial color={LETTER_COLORS[index % LETTER_COLORS.length]} roughness={0.35} />
      </mesh>
    </Knockable>
  ))
}

export function Knockables() {
  return (
    <>
      <NameLetters />
      <Crates />
      <Cones />
      <Bottles />
    </>
  )
}
