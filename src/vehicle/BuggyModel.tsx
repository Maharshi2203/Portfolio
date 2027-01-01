import { useFrame } from '@react-three/fiber'
import { useRef, type Ref } from 'react'
import {
  BoxGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { content } from '../data/content'
import { useParkStore } from '../store/useParkStore'
import { Merged, mergeParts, type Part } from '../world/Merged'
import { Sign } from '../world/Sign'
import { buggy } from '../world/state'
import { terrain } from '../world/terrain'
import { getPaint } from './paints'

export const WHEEL_RADIUS = 0.38
/** From the middle of the car to its wheels, sideways and lengthways. */
export const TRACK = 0.76
export const WHEELBASE = 1.05
const WHEEL_Y = -0.28

type Triple = [number, number, number]

const CREAM = '#fff1d8'
const DARK = '#2b2340'
const BRASS = '#ffc93c'
const LEATHER = '#a8623a'

/** Joins shapes that share one material. */
function join(geometries: BufferGeometry[]) {
  const plain = geometries.map((geometry) => {
    const copy = geometry.index ? geometry.toNonIndexed() : geometry
    copy.deleteAttribute('uv')
    return copy
  })
  return mergeGeometries(plain)
}
const block = (size: Triple, at: Triple, radius = 0.05, tilt: Triple = [0, 0, 0]) =>
  new RoundedBoxGeometry(...size, 3, radius)
    .rotateX(tilt[0])
    .rotateY(tilt[1])
    .rotateZ(tilt[2])
    .translate(...at)
const tube = (points: Triple[], radius: number, closed = false) =>
  new TubeGeometry(
    new CatmullRomCurve3(
      points.map((point) => new Vector3(...point)),
      closed,
      'catmullrom',
      0.2,
    ),
    points.length * 7,
    radius,
    9,
    closed,
  )

/** The car from the side, with its nose to the right, wheel arches and an open cockpit. */
function outline() {
  const ARCH = 0.47
  const lip = Math.sqrt(ARCH ** 2 - 0.06 ** 2)
  const turn = Math.asin(0.06 / ARCH)
  const shape = new Shape()
  shape.moveTo(-1.66, -0.1)
  shape.quadraticCurveTo(-1.64, -0.22, -WHEELBASE - lip, -0.22)
  shape.absarc(-WHEELBASE, WHEEL_Y, ARCH, Math.PI - turn, turn, true)
  shape.lineTo(WHEELBASE - lip, -0.22)
  shape.absarc(WHEELBASE, WHEEL_Y, ARCH, Math.PI - turn, turn, true)
  shape.quadraticCurveTo(1.7, -0.22, 1.72, -0.06)
  shape.quadraticCurveTo(1.76, 0.2, 1.56, 0.29)
  shape.quadraticCurveTo(1.1, 0.42, 0.56, 0.47)
  // Down into the cockpit, along its floor and up behind the seats
  shape.lineTo(0.48, 0.47)
  shape.lineTo(0.4, 0.06)
  shape.lineTo(-0.66, 0.06)
  shape.lineTo(-0.82, 0.52)
  shape.quadraticCurveTo(-1.3, 0.54, -1.62, 0.4)
  shape.quadraticCurveTo(-1.76, 0.2, -1.66, -0.1)
  return shape
}
/** The outline made solid, centred on the car and facing +z. */
const solid = (width: number, edge: number, grow = edge) =>
  new ExtrudeGeometry(outline(), {
    depth: width - edge * 2,
    bevelThickness: edge,
    bevelSize: grow,
    bevelSegments: 5,
    curveSegments: 20,
  })
    .translate(0, 0, -(width - edge * 2) / 2)
    .rotateY(-Math.PI / 2)

/** Swelling bodywork over each wheel. */
function fender(side: number, z: number) {
  const shape = new Shape()
  shape.absarc(0, 0, 0.6, Math.PI * 1.02, -0.06, true)
  shape.absarc(0, 0, 0.47, 0, Math.PI, false)
  return new ExtrudeGeometry(shape, {
    depth: 0.2,
    bevelThickness: 0.05,
    bevelSize: 0.035,
    bevelSegments: 4,
    curveSegments: 26,
  })
    .translate(0, 0, -0.1)
    .rotateY(-Math.PI / 2)
    .translate(side * TRACK, WHEEL_Y, z)
}

const sides = [-1, 1]
const paintwork = join([
  solid(1.24, 0.09),
  ...sides.flatMap((side) => [-WHEELBASE, WHEELBASE].map((z) => fender(side, z))),
  // Doors, sills and mirrors
  ...sides.flatMap((side) => [
    block([0.1, 0.34, 1.16], [side * 0.59, 0.25, -0.1], 0.045),
    block([0.16, 0.12, 1.1], [side * 0.7, -0.16, 0], 0.05),
    block([0.17, 0.11, 0.09], [side * 0.76, 0.56, 0.42], 0.035),
    // Humps behind each seat
    block([0.42, 0.2, 0.74], [side * 0.28, 0.5, -1.04], 0.09, [-0.1, 0, 0]),
  ]),
  // The wing on the boot
  block([1.3, 0.05, 0.26], [0, 0.78, -1.5], 0.022, [-0.12, 0, 0]),
])

const arc = (z: number, y: number, half: number, height: number): Triple[] => [
  [-half, y, z],
  [-half * 0.96, y + height * 0.8, z - 0.06],
  [-half * 0.7, y + height, z - 0.08],
  [half * 0.7, y + height, z - 0.08],
  [half * 0.96, y + height * 0.8, z - 0.06],
  [half, y, z],
]
const brightwork = join([
  // Bumpers, windscreen frame and roll hoops
  tube(
    [
      [-0.72, -0.06, 1.5],
      [-0.58, -0.06, 1.76],
      [0, -0.06, 1.84],
      [0.58, -0.06, 1.76],
      [0.72, -0.06, 1.5],
    ],
    0.045,
  ),
  tube(
    [
      [-0.72, -0.02, -1.48],
      [-0.58, -0.02, -1.72],
      [0, -0.02, -1.78],
      [0.58, -0.02, -1.72],
      [0.72, -0.02, -1.48],
    ],
    0.045,
  ),
  tube(arc(0.44, 0.45, 0.56, 0.42), 0.022),
  ...sides.map((side) =>
    tube(
      arc(-0.72, 0.5, 0.2, 0.42).map(([x, y, z]): Triple => [x + side * 0.28, y, z]),
      0.032,
    ),
  ),
  // Grille surround and bars
  tube(
    [
      [-0.34, 0.02, 1.765],
      [-0.3, 0.16, 1.755],
      [0.3, 0.16, 1.755],
      [0.34, 0.02, 1.765],
      [0.24, -0.06, 1.765],
      [-0.24, -0.06, 1.765],
    ],
    0.022,
    true,
  ),
  ...[-0.2, -0.1, 0, 0.1, 0.2].map((x) => new BoxGeometry(0.018, 0.19, 0.03).translate(x, 0.05, 1.765)),
  // Lamp rings, exhausts, wing struts, mirror arms and door handles
  ...sides.flatMap((side) => [
    new TorusGeometry(0.145, 0.026, 10, 26).rotateX(-0.25).translate(side * 0.5, 0.23, 1.665),
    new CylinderGeometry(0.05, 0.05, 0.22, 14, 1, true)
      .rotateX(Math.PI / 2)
      .translate(side * 0.34, -0.17, -1.74),
    new BoxGeometry(0.03, 0.34, 0.09).translate(side * 0.42, 0.62, -1.47),
    new CylinderGeometry(0.014, 0.014, 0.2, 8).rotateZ(side * 0.9).translate(side * 0.68, 0.51, 0.42),
    new BoxGeometry(0.02, 0.025, 0.14).translate(side * 0.65, 0.33, -0.42),
  ]),
])

const box = new BoxGeometry(1, 1, 1)
const soft = new RoundedBoxGeometry(1, 1, 1, 3, 0.16)
const rod = new CylinderGeometry(0.5, 0.5, 1, 14)
const ball = new SphereGeometry(0.5, 18, 14)
const limb = new CapsuleGeometry(0.5, 1, 4, 10)
const wheelRim = new TorusGeometry(0.16, 0.022, 9, 24)

/** In India, the driver sits on the right. */
const DRIVER_X = -0.28
const interior: Part[] = [
  { geometry: box, color: DARK, position: [0, 0.07, -0.12], scale: [1.06, 0.03, 1.1] },
  ...sides.flatMap((side): Part[] => [
    { geometry: soft, color: LEATHER, position: [side * 0.28, 0.17, -0.28], scale: [0.46, 0.16, 0.5] },
    {
      geometry: soft,
      color: LEATHER,
      position: [side * 0.28, 0.46, -0.57],
      rotation: [-0.24, 0, 0],
      scale: [0.45, 0.6, 0.15],
    },
    {
      geometry: soft,
      color: CREAM,
      position: [side * 0.28, 0.47, -0.505],
      rotation: [-0.24, 0, 0],
      scale: [0.14, 0.5, 0.05],
    },
    { geometry: soft, color: LEATHER, position: [side * 0.28, 0.8, -0.66], scale: [0.26, 0.16, 0.1] },
    // Dials
    {
      geometry: rod,
      color: CREAM,
      position: [DRIVER_X + side * 0.1, 0.44, 0.335],
      rotation: [1.35, 0, 0],
      scale: [0.13, 0.02, 0.13],
    },
  ]),
  { geometry: soft, color: '#6b3f28', position: [0, 0.42, 0.42], scale: [1.08, 0.18, 0.16] },
  { geometry: soft, color: DARK, position: [0, 0.16, 0.04], scale: [0.14, 0.16, 0.8] },
  { geometry: rod, color: '#d9cdbd', position: [0, 0.3, 0.12], scale: [0.025, 0.18, 0.025] },
  { geometry: ball, color: BRASS, position: [0, 0.4, 0.12], scale: 0.06 },
  // Steering wheel
  { geometry: wheelRim, color: DARK, position: [DRIVER_X, 0.5, 0.16], rotation: [-0.5, 0, 0] },
  {
    geometry: box,
    color: '#d9cdbd',
    position: [DRIVER_X, 0.5, 0.16],
    rotation: [-0.5, 0, 0],
    scale: [0.3, 0.025, 0.02],
  },
  {
    geometry: rod,
    color: DARK,
    position: [DRIVER_X, 0.45, 0.26],
    rotation: [1.07, 0, 0],
    scale: [0.035, 0.24, 0.035],
  },
  // Inside the grille, and the splitter under the nose
  { geometry: box, color: '#1b1626', position: [0, 0.05, 1.73], scale: [0.62, 0.2, 0.04] },
  { geometry: soft, color: DARK, position: [0, -0.2, 1.62], scale: [1.24, 0.06, 0.34] },
  { geometry: soft, color: DARK, position: [0, -0.2, -1.56], scale: [1.16, 0.1, 0.3] },
  // Bonnet vents
  ...[-0.24, 0.24].flatMap((x) =>
    [0.98, 1.08, 1.18].map((z): Part => ({
      geometry: box,
      color: DARK,
      position: [x, 0.515 - (z - 0.56) * 0.14, z],
      rotation: [0.15, 0, 0],
      scale: [0.16, 0.02, 0.035],
    })),
  ),
]

/** Whoever is at the wheel, in a yellow cap. */
const driver: Part[] = [
  {
    geometry: limb,
    color: '#128a8c',
    position: [DRIVER_X, 0.52, -0.38],
    rotation: [-0.16, 0, 0],
    scale: [0.36, 0.24, 0.24],
  },
  { geometry: rod, color: '#c98d62', position: [DRIVER_X, 0.82, -0.41], scale: [0.1, 0.12, 0.1] },
  { geometry: ball, color: '#c98d62', position: [DRIVER_X, 0.97, -0.38], scale: [0.2, 0.26, 0.23] },
  { geometry: ball, color: '#241a18', position: [DRIVER_X, 0.99, -0.41], scale: [0.22, 0.25, 0.22] },
  { geometry: ball, color: BRASS, position: [DRIVER_X, 1.05, -0.39], scale: [0.25, 0.2, 0.27] },
  {
    geometry: soft,
    color: BRASS,
    position: [DRIVER_X, 1.05, -0.22],
    rotation: [0.12, 0, 0],
    scale: [0.2, 0.02, 0.18],
  },
  ...sides.flatMap((side): Part[] => [
    {
      geometry: limb,
      color: '#128a8c',
      position: [DRIVER_X + side * 0.2, 0.6, -0.24],
      rotation: [-1.05, 0, side * 0.12],
      scale: [0.1, 0.13, 0.1],
    },
    {
      geometry: limb,
      color: '#c98d62',
      position: [DRIVER_X + side * 0.17, 0.53, -0.01],
      rotation: [1.5, 0, side * 0.1],
      scale: [0.075, 0.13, 0.075],
    },
    { geometry: ball, color: '#c98d62', position: [DRIVER_X + side * 0.14, 0.53, 0.13], scale: 0.09 },
    {
      geometry: limb,
      color: '#3a4256',
      position: [DRIVER_X + side * 0.1, 0.27, 0],
      rotation: [1.35, 0, 0],
      scale: [0.14, 0.26, 0.14],
    },
  ]),
]

const headlights = join(
  sides.map((side) =>
    new SphereGeometry(0.135, 20, 14)
      .scale(1, 1, 0.42)
      .rotateX(-0.25)
      .translate(side * 0.5, 0.23, 1.65),
  ),
)
const tailLights = join([
  ...sides.map((side) => block([0.3, 0.075, 0.05], [side * 0.4, 0.26, -1.735], 0.02)),
  block([0.5, 0.025, 0.02], [0, 0.79, -1.635], 0.008),
])
/** A wide cream stripe with the same curves as the body, standing just clear of it. */
const stripe = solid(0.3, 0.02, 0.098)
const screen = new ExtrudeGeometry(
  (() => {
    const shape = new Shape()
    shape.moveTo(-0.55, 0)
    shape.quadraticCurveTo(-0.55, 0.38, -0.38, 0.41)
    shape.lineTo(0.38, 0.41)
    shape.quadraticCurveTo(0.55, 0.38, 0.55, 0)
    return shape
  })(),
  { depth: 0.012, bevelEnabled: false },
)
  .rotateX(-0.16)
  .translate(0, 0.45, 0.43)

const chrome = new MeshStandardMaterial({ color: '#f1ece4', roughness: 0.16, metalness: 0.95 })
const plate = content.profile.name.split(' ')[0].toUpperCase().slice(0, 10)

/** An open-top park roadster. Its front faces +z. */
export function BuggyModel() {
  const chosen = useParkStore((state) => state.paint)
  const driving = useParkStore((state) => state.mode === 'buggy')
  const brakes = useRef<MeshStandardMaterial>(null)
  const beams = useRef<MeshStandardMaterial>(null)
  const gold = chosen === 'gold'

  useFrame(() => {
    if (brakes.current) brakes.current.emissiveIntensity = buggy.braking ? 4 : 0.7
    if (beams.current) beams.current.emissiveIntensity = 0.5 + terrain.uNight.value * 3.5
  })

  return (
    <group>
      <mesh castShadow receiveShadow geometry={paintwork}>
        <meshPhysicalMaterial
          color={getPaint(chosen).color}
          roughness={gold ? 0.24 : 0.34}
          metalness={gold ? 0.8 : 0.2}
          clearcoat={1}
          clearcoatRoughness={0.08}
        />
      </mesh>
      <mesh receiveShadow geometry={stripe}>
        <meshStandardMaterial color={CREAM} roughness={0.35} />
      </mesh>
      <mesh castShadow geometry={brightwork} material={chrome} />
      <Merged parts={interior} roughness={0.6} />
      {driving && <Merged parts={driver} roughness={0.75} />}
      <mesh geometry={screen}>
        <meshStandardMaterial
          color="#dff3fa"
          transparent
          opacity={0.22}
          roughness={0.04}
          metalness={0.4}
          depthWrite={false}
        />
      </mesh>
      <mesh geometry={headlights}>
        <meshStandardMaterial ref={beams} color="#fff8e6" emissive="#ffdf9e" roughness={0.1} />
      </mesh>
      <mesh geometry={tailLights}>
        <meshStandardMaterial ref={brakes} color="#a31228" emissive="#ff3a3a" />
      </mesh>
      <group position={[0, 0.1, -1.76]} rotation-y={Math.PI}>
        <Sign text={plate} width={0.56} height={0.14} />
      </group>
    </group>
  )
}

/** A shape turned around the wheel's axle, x. */
const aroundAxle = (geometry: BufferGeometry, lift: number, count: number) =>
  Array.from({ length: count }, (_, index) =>
    geometry
      .clone()
      .translate(0, lift, 0)
      .rotateX((index / count) * Math.PI * 2),
  )
const axle = (geometry: BufferGeometry) => geometry.rotateZ(Math.PI / 2)
const tyre = mergeParts([
  { geometry: axle(new CylinderGeometry(0.375, 0.375, 0.17, 40, 1, true)), color: '#231f2b' },
  ...[-0.085, 0.085].map((x): Part => ({
    geometry: new TorusGeometry(0.318, 0.06, 12, 40).rotateY(Math.PI / 2),
    color: '#2a2433',
    position: [x, 0, 0],
  })),
  ...aroundAxle(new BoxGeometry(0.18, 0.018, 0.03), WHEEL_RADIUS - 0.006, 30).map((geometry): Part => ({
    geometry,
    color: '#15121c',
  })),
  // The dark well behind the spokes, and the brake disc
  { geometry: axle(new CylinderGeometry(0.27, 0.27, 0.1, 28)), color: '#1b1822' },
  { geometry: axle(new CylinderGeometry(0.17, 0.17, 0.14, 24)), color: '#8b8690' },
])
const tyreMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
const alloy = join([
  ...[-0.1, 0.1].map((x) => new TorusGeometry(0.262, 0.02, 10, 36).rotateY(Math.PI / 2).translate(x, 0, 0)),
  ...[-0.095, 0.095].flatMap((x) =>
    [-0.16, 0.16].flatMap((lean) =>
      aroundAxle(new BoxGeometry(0.03, 0.2, 0.032).rotateX(lean), 0.155, 5).map((spoke) =>
        spoke.translate(x, 0, 0),
      ),
    ),
  ),
  axle(new CylinderGeometry(0.055, 0.055, 0.25, 18)),
])

/** A low tyre on a split-spoke alloy wheel. Rolls around its x axis. */
export function Wheel({ ref }: { ref: Ref<Group> }) {
  return (
    <group ref={ref}>
      <mesh castShadow geometry={tyre} material={tyreMaterial} />
      <mesh geometry={alloy} material={chrome} />
    </group>
  )
}
