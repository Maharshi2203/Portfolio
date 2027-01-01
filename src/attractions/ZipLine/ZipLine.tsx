import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useEffect, useRef } from 'react'
import {
  BoxGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  MathUtils,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Group,
  type PerspectiveCamera,
} from 'three'
import { playSound } from '../../audio/sound'
import { ZIP_LINE, zipLine } from '../../data/park'
import { prefersReducedMotion } from '../../hooks/reducedMotion'
import { useParkStore } from '../../store/useParkStore'
import { Merged, type Part } from '../../world/Merged'
import { SignBoard } from '../../world/SignBoard'
import { input, walker } from '../../world/state'
import { terrain } from '../../world/terrain'
import { useClickable } from '../useClickable'
import { useTour } from '../useTour'

// The feel of the ride. These are the numbers to change to make it calmer.
const RIDE_SECONDS = 12
/** How far the cable hangs below a straight line, in metres. */
const SAG = 2.2
/** From the cable down to a rider's eyes. */
const HANG = 1.55
const LOOK_SPEED = 0.0032

const [topX, topY, topZ] = ZIP_LINE.top
const [endX, endY, endZ] = ZIP_LINE.end
const HEADING = Math.atan2(endX - topX, endZ - topZ)

function cableAt(t: number, target: Vector3) {
  return target.set(
    MathUtils.lerp(topX, endX, t),
    MathUtils.lerp(topY, endY, t) - SAG * 4 * t * (1 - t),
    MathUtils.lerp(topZ, endZ, t),
  )
}
/** Sets off gently, flies, and brakes before the platform. */
const progressAt = (seconds: number) => {
  const t = MathUtils.clamp(seconds / RIDE_SECONDS, 0, 1)
  return 0.985 * (0.35 * MathUtils.smootherstep(t, 0, 1) + 0.65 * MathUtils.smoothstep(t, 0, 1))
}

const box = new BoxGeometry(1, 1, 1)
const pole = new CylinderGeometry(0.5, 0.5, 1, 12)
const ball = new SphereGeometry(0.5, 16, 12)
const limb = new CapsuleGeometry(0.5, 1, 4, 10)
const ring = new TorusGeometry(0.16, 0.03, 8, 18)
const WOOD = '#a8703f'
const DARK_WOOD = '#7a4a30'
const CREAM = '#fff1d8'
const RED = '#c8243f'
const TEAL = '#128a8c'

/** A timber tower: four legs, cross braces, a railed deck and a striped roof. */
function tower(deck: number, half: number, roof: number): Part[] {
  const levels = Math.max(Math.round(deck / 3.4), 1)
  const braces = Array.from({ length: levels }, (_, level) => {
    const height = deck / levels
    const length = Math.hypot(half * 2, height)
    const lean = Math.atan2(height, half * 2)
    return [-1, 1].flatMap((side): Part[] => {
      const way = (level % 2 ? 1 : -1) * side
      const y = (level + 0.5) * height
      return [
        {
          geometry: box,
          color: DARK_WOOD,
          position: [0, y, side * half],
          rotation: [0, 0, lean * way],
          scale: [length, 0.14, 0.1],
        },
        {
          geometry: box,
          color: DARK_WOOD,
          position: [side * half, y, 0],
          rotation: [lean * way, 0, 0],
          scale: [0.1, 0.14, length],
        },
      ]
    })
  }).flat()
  return [
    ...[-half, half].flatMap((x) =>
      [-half, half].map((z): Part => ({
        geometry: pole,
        color: WOOD,
        position: [x, (deck + roof) / 2, z],
        scale: [0.28, deck + roof, 0.28],
      })),
    ),
    ...braces,
    { geometry: box, color: WOOD, position: [0, deck, 0], scale: [half * 2 + 0.9, 0.2, half * 2 + 0.9] },
    { geometry: box, color: RED, position: [0, deck - 0.16, 0], scale: [half * 2 + 1, 0.14, half * 2 + 1] },
    // Rails on the three closed sides
    ...[0.55, 1.05].flatMap((y): Part[] => [
      { geometry: box, color: CREAM, position: [0, deck + y, -half], scale: [half * 2, 0.08, 0.08] },
      ...[-1, 1].map((side): Part => ({
        geometry: box,
        color: CREAM,
        position: [side * half, deck + y, 0],
        scale: [0.08, 0.08, half * 2],
      })),
    ]),
    // Roof
    ...Array.from({ length: 6 }, (_, index): Part => {
      const width = (half * 2 + 1.5) * (1 - index / 6.4)
      return {
        geometry: box,
        color: index % 2 ? CREAM : RED,
        position: [0, deck + roof + 0.14 + index * 0.27, 0],
        scale: [width, 0.28, width],
      }
    }),
    { geometry: ball, color: '#ffc93c', position: [0, deck + roof + 1.95, 0], scale: 0.42 },
  ]
}

const TOP_DECK = topY - 2.9
const END_DECK = endY - 2.7
const topTower: Part[] = [
  ...tower(TOP_DECK, 1.7, 3.3),
  // A ladder up the back
  ...[-0.35, 0.35].map((x): Part => ({
    geometry: box,
    color: CREAM,
    position: [x, TOP_DECK / 2, -2.05],
    scale: [0.08, TOP_DECK, 0.08],
  })),
  ...Array.from({ length: Math.floor(TOP_DECK / 0.42) }, (_, index): Part => ({
    geometry: box,
    color: CREAM,
    position: [0, 0.3 + index * 0.42, -2.05],
    scale: [0.72, 0.06, 0.06],
  })),
]
const STEPS = 8
const endTower: Part[] = [
  ...tower(END_DECK, 1.5, 3.1),
  // Stairs down to the path
  ...Array.from({ length: STEPS }, (_, index): Part => ({
    geometry: box,
    color: index % 2 ? WOOD : '#b9814e',
    position: [0, END_DECK * (1 - (index + 1) / (STEPS + 1)), 2.05 + index * 0.27],
    scale: [1.5, 0.12, 0.3],
  })),
  // A padded stop where riders arrive
  {
    geometry: pole,
    color: '#ffc93c',
    position: [0, END_DECK + 1.5, -1.5],
    rotation: [0, 0, Math.PI / 2],
    scale: [0.5, 1, 0.5],
  },
]

const cable = new TubeGeometry(
  new CatmullRomCurve3(Array.from({ length: 24 }, (_, index) => cableAt(index / 23, new Vector3()))),
  60,
  0.035,
  6,
)

/** The pulley and handlebar, hanging from the cable at y = 0 and facing +z. */
const trolley: Part[] = [
  { geometry: box, color: RED, position: [0, 0.02, 0], scale: [0.1, 0.26, 0.5] },
  ...[-0.15, 0.15].map((z): Part => ({
    geometry: ring,
    color: '#d9cdbd',
    position: [0, 0.05, z],
    rotation: [0, Math.PI / 2, 0],
    scale: 0.6,
  })),
  { geometry: box, color: '#2b2340', position: [0, -0.36, 0], scale: [0.05, 0.6, 0.05] },
  {
    geometry: pole,
    color: '#ffc93c',
    position: [0, -0.68, 0.02],
    rotation: [0, 0, Math.PI / 2],
    scale: [0.07, 0.72, 0.07],
  },
]
/** Someone having a go while the line is free. */
const rider: Part[] = [
  {
    geometry: limb,
    color: TEAL,
    position: [0, -1.55, -0.04],
    rotation: [-0.18, 0, 0],
    scale: [0.34, 0.3, 0.24],
  },
  { geometry: ball, color: '#c98d62', position: [0, -1.05, 0.05], scale: [0.21, 0.26, 0.23] },
  { geometry: ball, color: '#ffc93c', position: [0, -0.97, 0.03], scale: [0.28, 0.2, 0.3] },
  ...[-1, 1].flatMap((side): Part[] => [
    {
      geometry: limb,
      color: '#c98d62',
      position: [side * 0.23, -1, 0.02],
      rotation: [0, 0, side * -0.18],
      scale: [0.08, 0.3, 0.08],
    },
    {
      geometry: limb,
      color: '#3a4256',
      position: [side * 0.1, -1.95, 0.2],
      rotation: [-1.1, 0, 0],
      scale: [0.14, 0.24, 0.14],
    },
    {
      geometry: limb,
      color: '#3a4256',
      position: [side * 0.1, -2.22, 0.44],
      rotation: [-0.35, 0, 0],
      scale: [0.12, 0.22, 0.12],
    },
    { geometry: ball, color: RED, position: [side * 0.1, -2.47, 0.56], scale: [0.13, 0.11, 0.28] },
  ]),
  { geometry: box, color: '#2b2340', position: [0, -0.95, -0.08], scale: [0.04, 0.9, 0.04] },
]

const spot = new Vector3()
const ahead = new Vector3()

/** A ride over the pond: from a tower by the big wheel, across the bridge, to the south shore. */
export default function ZipLine() {
  const riding = useTour('zip-line')
  const visit = useParkStore((state) => state.visit)
  const clickable = useClickable(() => visit('zip-line'))
  const hanging = useRef<Group>(null)
  const person = useRef<Group>(null)
  const clock = useRef(0)
  const look = useRef({ x: 0, y: 0 })

  useEffect(() => {
    clock.current = 0
    look.current = { x: 0, y: 0 }
    if (!riding) return
    playSound('whoosh')
    // Everyone gets off on foot, on the far side.
    return () => {
      const [x, z] = ZIP_LINE.landing
      walker.placeAt = { point: [x, z], heading: 0.4 }
      walker.position.set(x, 0, z)
      if (useParkStore.getState().mode !== 'walk') useParkStore.getState().setMode('walk')
    }
  }, [riding])

  useFrame(({ camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    if (riding || !prefersReducedMotion()) clock.current += delta
    // While it's free, someone rides every so often.
    const seconds = riding ? clock.current : (clock.current % (RIDE_SECONDS + 9)) - 6
    const t = progressAt(seconds)
    cableAt(t, spot)
    cableAt(Math.min(t + 0.02, 1), ahead)
    if (hanging.current) {
      hanging.current.position.copy(spot)
      const swing = Math.sin(terrain.uTime.value * 1.6) * 0.05
      hanging.current.rotation.set(0, HEADING, swing, 'YXZ')
    }
    if (person.current) person.current.visible = !riding && seconds > -5 && seconds < RIDE_SECONDS + 2
    if (!riding) return

    look.current.x = MathUtils.clamp(look.current.x - input.lookX * LOOK_SPEED, -2.6, 2.6)
    look.current.y = MathUtils.clamp(look.current.y - input.lookY * LOOK_SPEED, -0.7, 0.9)
    input.lookX = input.lookY = 0
    camera.position.copy(spot)
    camera.position.y -= HANG
    const turn = HEADING + look.current.x
    // Looks a little down, at the water.
    const pitch = -0.22 + look.current.y
    camera.up.set(Math.sin(terrain.uTime.value * 1.6) * 0.03, 1, 0).normalize()
    camera.lookAt(
      ahead.set(
        camera.position.x + Math.sin(turn) * Math.cos(pitch),
        camera.position.y + Math.sin(pitch),
        camera.position.z + Math.cos(turn) * Math.cos(pitch),
      ),
    )
    const lens = camera as PerspectiveCamera
    const wide = lens.aspect < 1 ? 80 : 68
    if (Math.abs(lens.fov - wide) > 0.01) {
      lens.fov = MathUtils.damp(lens.fov, wide, 3, delta)
      lens.updateProjectionMatrix()
    }
    if (clock.current >= RIDE_SECONDS) useParkStore.getState().endTour()
  })

  return (
    <>
      <mesh geometry={cable}>
        <meshStandardMaterial color="#4a4450" roughness={0.4} metalness={0.6} />
      </mesh>
      <group ref={hanging}>
        <Merged parts={trolley} roughness={0.4} />
        <group ref={person}>
          <Merged parts={rider} />
        </group>
      </group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[2, 2, 2]} position={[topX, 2, topZ]} friction={0.1} />
        <CuboidCollider args={[1.7, 2, 2.9]} position={[endX, 2, endZ + 0.9]} friction={0.1} />
      </RigidBody>
      <group position={[topX, 0, topZ]} {...clickable}>
        <Merged parts={topTower} roughness={0.75} />
        <SignBoard text={zipLine.name} color={zipLine.color} position={[0, 4.4, 2]} scale={0.72} />
      </group>
      <group position={[endX, 0, endZ]}>
        <Merged parts={endTower} roughness={0.75} />
      </group>
    </>
  )
}
