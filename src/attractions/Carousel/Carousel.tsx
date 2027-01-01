import { useFrame } from '@react-three/fiber'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useRef } from 'react'
import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, type Group } from 'three'
import { content } from '../../data/content'
import { useParkStore } from '../../store/useParkStore'
import { neon, NEON } from '../../world/neon'
import { Merged, type Part } from '../../world/Merged'
import { Sign } from '../../world/Sign'
import { SignBoard } from '../../world/SignBoard'
import { StripedRoof } from '../../world/StripedRoof'
import { terrain } from '../../world/terrain'
import type { AttractionProps } from '../AttractionModel'
import { useClickable } from '../useClickable'
import { createHorse } from './horse'

/** Radians per second: a turn every half minute, slow enough to read. */
const TURN_SPEED = 0.2
const RADIUS = 5.2
const DECK = 0.55
const ROOF = 5.95
const OUTER = { radius: 4.15, most: 12 }
const INNER = { radius: 2.35, most: 6 }
const FEWEST_HORSES = 8

/** Every skill, up to as many horses as fit. The panel always lists them all. */
const skills = content.skillGroups.flatMap(({ skills }) => skills)
const horseCount = Math.min(Math.max(skills.length, FEWEST_HORSES), OUTER.most + INNER.most)
const outerCount = Math.min(horseCount, OUTER.most)
const horses = Array.from({ length: horseCount }, (_, index) => {
  const inner = index >= outerCount
  const place = inner ? (index - outerCount) / (horseCount - outerCount) : index / outerCount
  return {
    skill: skills[index] as string | undefined,
    angle: place * Math.PI * 2 + (inner ? 0.3 : 0),
    radius: inner ? INNER.radius : OUTER.radius,
  }
})

const breeds = [
  createHorse('#fff6e8', '#c8243f', '#128a8c'),
  createHorse('#c98a58', '#fff1d8', '#c8243f'),
  createHorse('#f7c7c4', '#8a5bb0', '#ffc93c'),
  createHorse('#8fb9bd', '#fff6e8', '#e88a2d'),
]

const disc = new CylinderGeometry(1, 1, 1, 48)
const panel = new BoxGeometry(1, 1, 1)
const ring = new TorusGeometry(1, 0.09, 8, 64)
const PANELS = 10

const base: Part[] = [
  { geometry: disc, color: '#e9c79a', position: [0, 0.12, 0], scale: [RADIUS + 0.55, 0.24, RADIUS + 0.55] },
  { geometry: disc, color: '#c8243f', position: [0, 0.32, 0], scale: [RADIUS + 0.12, 0.24, RADIUS + 0.12] },
]
const turning: Part[] = [
  { geometry: disc, color: '#d9a06a', position: [0, DECK - 0.07, 0], scale: [RADIUS, 0.14, RADIUS] },
  {
    geometry: ring,
    color: '#ffc93c',
    position: [0, DECK, 0],
    rotation: [Math.PI / 2, 0, 0],
    scale: [RADIUS, RADIUS, 1],
  },
  { geometry: disc, color: '#fff1d8', position: [0, ROOF / 2 + 0.2, 0], scale: [1.05, ROOF - 0.4, 1.05] },
  // Decorated panels around the middle
  ...Array.from({ length: PANELS }, (_, index): Part[] => {
    const angle = (index / PANELS) * Math.PI * 2
    const spot = (radius: number, y: number) =>
      [Math.sin(angle) * radius, y, Math.cos(angle) * radius] as const
    return [
      {
        geometry: panel,
        color: index % 2 ? '#128a8c' : '#e88a2d',
        position: spot(1.06, 2.1),
        rotation: [0, angle, 0],
        scale: [0.6, 2.5, 0.12],
      },
      {
        geometry: panel,
        color: '#fff6e0',
        position: spot(1.12, 2.3),
        rotation: [0, angle, 0],
        scale: [0.36, 1.5, 0.08],
      },
    ]
  }).flat(),
  {
    geometry: disc,
    color: '#c8243f',
    position: [0, ROOF - 1.02, 0],
    scale: [RADIUS + 0.1, 0.42, RADIUS + 0.1],
  },
  {
    geometry: ring,
    color: '#ffc93c',
    position: [0, ROOF - 1.24, 0],
    rotation: [Math.PI / 2, 0, 0],
    scale: [RADIUS + 0.12, RADIUS + 0.12, 0.8],
  },
]
const bulb = new SphereGeometry(0.11, 10, 8)
const bulbs: Part[] = Array.from({ length: 36 }, (_, index) => {
  const angle = (index / 36) * Math.PI * 2
  const radius = RADIUS + 0.2
  return {
    geometry: bulb,
    color: '#ffcf87',
    position: [Math.sin(angle) * radius, ROOF - 1.02, Math.cos(angle) * radius],
  }
})

const neonRing = new TorusGeometry(1, 0.011, 8, 80).rotateX(Math.PI / 2)

/** A turning carousel where every horse carries a skill. */
export default function Carousel({ attraction }: AttractionProps) {
  const [x, z] = attraction.position
  const visit = useParkStore((state) => state.visit)
  const clickable = useClickable(() => visit('carousel'))
  const deck = useRef<Group>(null)
  const mounts = useRef<(Group | null)[]>([])
  const signs = useRef<(Group | null)[]>([])

  useFrame(() => {
    const time = terrain.uTime.value
    const turn = time * TURN_SPEED
    if (deck.current) deck.current.rotation.y = turn
    horses.forEach(({ angle, radius }, index) => {
      const rise = Math.sin(time * 1.5 + index * 2.1) * 0.24
      if (mounts.current[index]) mounts.current[index].position.y = DECK + 1.25 + rise
      // Signs travel with their horse but always face the camera.
      signs.current[index]?.position.set(
        Math.sin(angle + turn) * radius,
        DECK + 2.5 + rise,
        Math.cos(angle + turn) * radius + 0.5,
      )
    })
  })

  return (
    <RigidBody type="fixed" colliders={false} position={[x, 0, z]}>
      <CylinderCollider args={[1.5, RADIUS + 0.4]} position={[0, 1.5, 0]} friction={0.1} />
      <group {...clickable}>
        <Merged parts={base} roughness={0.7} />
        <group ref={deck}>
          <Merged parts={turning} roughness={0.5} />
          <Merged parts={bulbs} glow />
          <mesh
            geometry={neonRing}
            material={neon(NEON.pink)}
            position-y={ROOF - 0.78}
            scale={RADIUS + 0.24}
          />
          <mesh
            geometry={neonRing}
            material={neon(NEON.teal)}
            position-y={DECK - 0.06}
            scale={RADIUS + 0.1}
          />
          <StripedRoof
            panels={32}
            radius={RADIUS + 0.5}
            height={2.1}
            colors={[attraction.color, '#fff1d8']}
            position={[0, ROOF + 0.35, 0]}
          />
          {horses.map(({ angle, radius }, index) => (
            <group key={index} rotation-y={angle}>
              <group
                position={[0, DECK + 1.25, radius]}
                rotation-y={Math.PI / 2}
                ref={(group) => {
                  mounts.current[index] = group
                }}
              >
                <Merged parts={breeds[index % breeds.length]} roughness={0.35} />
              </group>
            </group>
          ))}
        </group>
        {horses.map(
          ({ skill }, index) =>
            skill && (
              <group
                key={index}
                ref={(group) => {
                  signs.current[index] = group
                }}
              >
                <mesh castShadow position={[0, 0, -0.04]}>
                  <boxGeometry args={[1.86, 0.58, 0.06]} />
                  <meshStandardMaterial color="#c8243f" roughness={0.45} />
                </mesh>
                <Sign text={skill} width={1.74} height={0.46} />
              </group>
            ),
        )}
      </group>
      <SignBoard text={attraction.name} color={attraction.color} position={[0, ROOF + 2.6, 0.6]} />
    </RigidBody>
  )
}
