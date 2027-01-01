import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { streets, surfaceHeight, type Point } from '../data/park'
import { useParkStore } from '../store/useParkStore'
import { seededRandom } from '../world/random'
import { buggy, walker } from '../world/state'
import { terrain } from '../world/terrain'

const PEOPLE = { rich: 44, light: 18 }

const SHIRTS = [
  '#c8543f',
  '#e9b23c',
  '#2f8f92',
  '#e6e0d2',
  '#6a7fb5',
  '#d98a4a',
  '#8d6a9f',
  '#5e8a58',
  '#c97f92',
]
const BOTTOMS = ['#3a4256', '#5a4a3f', '#8b8069', '#2f3b4a', '#6d5a66', '#4b5a4a']
const SKINS = ['#f0c7a2', '#d9a47a', '#b87f56', '#8d5b3c', '#6b4229', '#c79068']
const HAIRS = ['#1f1814', '#3a2a20', '#6b4a2c', '#a9804a', '#4a4038', '#8b8580']

type Tint = 'shirt' | 'bottom' | 'skin' | 'hair' | 'shoe'

interface Limb {
  geometry: BufferGeometry
  tint: Tint
  /** The joint it hangs from: shoulder, hip, or none. */
  joint: Vector3
  /** Which way it swings with each step. 0 stays still. */
  swing: number
  /** Too small for its shadow to be missed. */
  small?: boolean
}

/** Moves a shape so that its joint is at the origin. */
const hang = (geometry: BufferGeometry, x: number, y: number, z: number) => geometry.translate(x, y, z)
const still = new Vector3()

const limbs: Limb[] = [
  {
    geometry: hang(new CapsuleGeometry(0.155, 0.34, 4, 12).scale(1.12, 1, 0.72), 0, 1.16, 0),
    tint: 'shirt',
    joint: still,
    swing: 0,
  },
  {
    geometry: hang(new SphereGeometry(0.15, 12, 8).scale(1.08, 0.75, 0.8), 0, 0.88, 0),
    tint: 'bottom',
    joint: still,
    swing: 0,
  },
  {
    geometry: hang(new CylinderGeometry(0.045, 0.05, 0.12, 8, 1, true), 0, 1.46, 0),
    tint: 'skin',
    joint: still,
    swing: 0,
    small: true,
  },
  {
    geometry: hang(new SphereGeometry(0.105, 16, 12).scale(0.9, 1.14, 0.98), 0, 1.6, 0.005),
    tint: 'skin',
    joint: still,
    swing: 0,
  },
  {
    geometry: hang(
      new SphereGeometry(0.113, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.56).rotateX(-0.42),
      0,
      1.622,
      -0.008,
    ),
    tint: 'hair',
    joint: still,
    swing: 0,
    small: true,
  },
  ...[-1, 1].flatMap((side): Limb[] => [
    {
      geometry: hang(new CapsuleGeometry(0.046, 0.24, 3, 8), 0, -0.13, 0),
      tint: 'shirt',
      joint: new Vector3(side * 0.215, 1.36, 0),
      swing: side * 0.55,
    },
    {
      geometry: hang(new CapsuleGeometry(0.036, 0.22, 3, 8).rotateX(-0.25), 0, -0.38, 0.035),
      tint: 'skin',
      joint: new Vector3(side * 0.215, 1.36, 0),
      swing: side * 0.55,
    },
    {
      geometry: hang(new CapsuleGeometry(0.073, 0.64, 3, 10), 0, -0.4, 0),
      tint: 'bottom',
      joint: new Vector3(side * 0.088, 0.86, 0),
      swing: -side * 0.5,
    },
    {
      geometry: hang(new RoundedBoxGeometry(0.1, 0.08, 0.25, 1, 0.03), 0, -0.815, 0.045),
      tint: 'shoe',
      small: true,
      joint: new Vector3(side * 0.088, 0.86, 0),
      swing: -side * 0.5,
    },
  ]),
]

/** People who have stopped: chatting in pairs, waiting for a ride or watching the fountain. */
const STANDING: { point: Point; heading: number; child?: boolean }[] = [
  { point: [8.4, 6.6], heading: -2.2 },
  { point: [9.2, 5.6], heading: -2.0, child: true },
  { point: [-7.5, 8.2], heading: 0.9 },
  { point: [-6.4, 9.1], heading: -2.2 },
  { point: [14.2, -47], heading: 2.5 },
  { point: [13.2, -46.3], heading: 2.4 },
  { point: [92.6, 36.6], heading: 2.2 },
  { point: [93.4, 37.3], heading: 2.3, child: true },
  { point: [-87.4, 17.2], heading: Math.PI },
  { point: [-80.2, 17.4], heading: 3.3 },
  { point: [-24.5, -46.4], heading: 2.9 },
  { point: [97.6, -28.1], heading: 2.1 },
  // Leaning on the bridge, watching the ducks.
  { point: [67.4, -3.7], heading: Math.PI },
  { point: [68.3, -3.7], heading: 2.9, child: true },
  { point: [74, 11.6], heading: 3.1 },
  { point: [37.4, 41], heading: 2.6 },
]

interface Stroller {
  /** Standing still, on this spot. */
  spot?: Point
  route: Point[]
  /** Metres along the route at each of its points. */
  marks: number[]
  length: number
  along: number
  direction: 1 | -1
  /** Metres to the side of the middle of the street. */
  side: number
  speed: number
  pace: number
  stride: number
  height: number
  heading: number
  colors: Record<Tint, Color>
}

function createStrollers(count: number): Stroller[] {
  const random = seededRandom(97)
  const pick = (colors: string[]) => new Color(colors[Math.floor(random() * colors.length)])
  const routes = streets.map(({ points, width }, index) => {
    // Main street starts outside the gate; people stay inside.
    const route =
      index === 0 ? points.filter(([, z]) => z < 70 && z > 15) : points.filter((p) => Math.hypot(...p) > 9)
    const marks = [0]
    for (let point = 1; point < route.length; point++) {
      marks.push(
        marks[point - 1] +
          Math.hypot(route[point][0] - route[point - 1][0], route[point][1] - route[point - 1][1]),
      )
    }
    return { route, marks, width, length: marks[marks.length - 1] }
  })
  const total = routes.reduce((sum, { length }) => sum + length, 0)

  const strolling = Array.from({ length: count }, (_, index): Stroller => {
    // Longer streets get more people, spread evenly along them all.
    let at = ((index + random() * 0.7) / count) * total
    const street = routes.find(({ length }) => (at -= length) < 0) ?? routes[0]
    const { route, marks, width, length } = street
    const child = random() < 0.2
    return {
      route,
      marks,
      length,
      along: MathLimit(at + length, 0.5, length - 0.5),
      direction: random() < 0.5 ? 1 : -1,
      side: 0.7 + random() * (width / 2 - 1.3),
      speed: 0.95 + random() * 0.5,
      pace: 1,
      stride: random() * 6,
      height: child ? 0.68 + random() * 0.1 : 0.94 + random() * 0.14,
      heading: 0,
      colors: {
        shirt: pick(SHIRTS),
        bottom: pick(BOTTOMS),
        skin: pick(SKINS),
        hair: pick(HAIRS),
        shoe: new Color('#3b322d'),
      },
    }
  })
  const standing = STANDING.map(({ point, heading, child }): Stroller => ({
    ...strolling[0],
    spot: point,
    pace: 0,
    stride: random() * 6,
    height: child ? 0.7 : 0.95 + random() * 0.1,
    heading,
    colors: {
      shirt: pick(SHIRTS),
      bottom: pick(BOTTOMS),
      skin: pick(SKINS),
      hair: pick(HAIRS),
      shoe: new Color('#3b322d'),
    },
  }))
  return [...strolling, ...standing]
}

function MathLimit(value: number, low: number, high: number) {
  return Math.min(Math.max(value, low), high)
}

const body = new Matrix4()
const limb = new Matrix4()
const place = new Vector3()
const size = new Vector3()
const turn = new Quaternion()
const euler = new Euler()
const one = new Vector3(1, 1, 1)

/** Other visitors strolling along the streets. Each kind of limb is a single draw call. */
export function Crowd() {
  const light = useParkStore((state) => state.quality < 2)
  const count = light ? PEOPLE.light : PEOPLE.rich
  const people = useMemo(() => createStrollers(count), [count])
  const meshes = useRef<(InstancedMesh | null)[]>([])

  useLayoutEffect(() => {
    limbs.forEach(({ tint }, part) => {
      const mesh = meshes.current[part]
      if (!mesh) return
      people.forEach(({ colors }, index) => mesh.setColorAt(index, colors[tint]))
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    })
  }, [people])

  const lastTime = useRef(terrain.uTime.value)
  useFrame(() => {
    // The shared clock stands still for visitors who prefer less motion.
    const delta = Math.min(terrain.uTime.value - lastTime.current, 0.1)
    lastTime.current = terrain.uTime.value
    const visitor = useParkStore.getState().mode === 'walk' ? walker.position : buggy.position

    people.forEach((person, index) => {
      if (person.spot) {
        // Shifts weight, and gestures a little while talking.
        const time = terrain.uTime.value + person.stride * 3
        place.set(person.spot[0], surfaceHeight(...person.spot), person.spot[1])
        size.setScalar(person.height)
        const lean = Math.sin(time * 0.7) * 0.02
        body.compose(
          place,
          turn.setFromEuler(euler.set(0, person.heading + Math.sin(time * 0.31) * 0.25, lean)),
          size,
        )
        const talking = Math.max(Math.sin(time * 0.45), 0)
        limbs.forEach(({ joint, tint, swing: amount }, part) => {
          const mesh = meshes.current[part]
          if (!mesh) return
          const arm = tint !== 'bottom' && tint !== 'shoe' && amount > 0
          const raise = arm ? talking * (0.55 + Math.sin(time * 3.1) * 0.18) : 0
          limb.compose(joint, turn.setFromEuler(euler.set(-raise, 0, 0)), one)
          mesh.setMatrixAt(index, limb.premultiply(body))
        })
        return
      }
      const { route, marks, length } = person
      let leg = 1
      while (leg < marks.length - 1 && marks[leg] < person.along) leg++
      const [fromX, fromZ] = route[leg - 1]
      const [toX, toZ] = route[leg]
      const span = marks[leg] - marks[leg - 1] || 1
      const t = (person.along - marks[leg - 1]) / span
      const dirX = ((toX - fromX) / span) * person.direction
      const dirZ = ((toZ - fromZ) / span) * person.direction
      // Everyone keeps to their own right, so people pass each other.
      place.set(
        fromX + (toX - fromX) * t - dirZ * person.side,
        0,
        fromZ + (toZ - fromZ) * t + dirX * person.side,
      )

      // Waits politely when the visitor is right in front.
      const ahead = (visitor.x - place.x) * dirX + (visitor.z - place.z) * dirZ
      const near = Math.hypot(visitor.x - place.x, visitor.z - place.z)
      const wanted = near < 1.7 && ahead > -0.2 ? 0 : 1
      person.pace += (wanted - person.pace) * Math.min(delta * 5, 1)
      const step = person.speed * person.pace * delta
      person.along += step * person.direction
      if (person.along <= 0.2 || person.along >= length - 0.2) {
        person.direction = person.along <= 0.2 ? 1 : -1
      }
      person.stride += (step * 3.9) / person.height

      const facing = Math.atan2(dirX, dirZ)
      const swerve =
        ((((facing - person.heading + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI
      person.heading += swerve * (delta > 0 ? Math.min(delta * 4, 1) : 1)
      const swing = Math.sin(person.stride) * person.pace
      place.y =
        surfaceHeight(place.x, place.z) +
        0.05 * Number(surfaceHeight(place.x, place.z) > 0) +
        Math.abs(Math.cos(person.stride)) * 0.025 * person.pace
      size.setScalar(person.height)
      body.compose(place, turn.setFromEuler(euler.set(0, person.heading, 0)), size)

      limbs.forEach(({ joint, swing: amount }, part) => {
        const mesh = meshes.current[part]
        if (!mesh) return
        limb.compose(joint, turn.setFromEuler(euler.set(-swing * amount, 0, 0)), one)
        mesh.setMatrixAt(index, limb.premultiply(body))
      })
    })
    for (const mesh of meshes.current) if (mesh) mesh.instanceMatrix.needsUpdate = true
  })

  return limbs.map(({ geometry, small }, part) => (
    <instancedMesh
      key={`${part}-${count}`}
      ref={(mesh) => {
        meshes.current[part] = mesh
      }}
      args={[geometry, undefined, people.length]}
      frustumCulled={false}
      castShadow={!small}
    >
      <meshStandardMaterial roughness={0.75} />
    </instancedMesh>
  ))
}
