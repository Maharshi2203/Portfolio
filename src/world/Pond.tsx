import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  ShaderMaterial,
  SphereGeometry,
  UniformsLib,
  UniformsUtils,
  type Group,
} from 'three'
import {
  BRIDGE,
  isInPond,
  isInsidePark,
  POND_CENTRE,
  pondShore,
  surfaceHeight,
  type Point,
} from '../data/park'
import { Instances, type Placement } from './Instances'
import { Merged, type Part } from './Merged'
import { seededRandom } from './random'
import { terrain } from './terrain'

const WATER = 0.05

/** A fan from the middle of the pond out to its shore. `aShore` is 0 in the middle and 1 at the edge. */
function createSurface() {
  const positions: number[] = []
  const shore: number[] = []
  const RINGS = 5
  const at = (index: number, ring: number) => {
    const [x, z] = pondShore[index % pondShore.length]
    const t = ring / RINGS
    return [POND_CENTRE[0] + (x - POND_CENTRE[0]) * t, WATER, POND_CENTRE[1] + (z - POND_CENTRE[1]) * t]
  }
  for (let index = 0; index < pondShore.length; index++) {
    for (let ring = 0; ring < RINGS; ring++) {
      const corners = [
        [index, ring],
        [index, ring + 1],
        [index + 1, ring + 1],
        [index, ring],
        [index + 1, ring + 1],
        [index + 1, ring],
      ]
      for (const [side, away] of corners) {
        positions.push(...at(side, away))
        shore.push(away / RINGS)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('aShore', new BufferAttribute(new Float32Array(shore), 1))
  geometry.computeBoundingSphere()
  return geometry
}

/** Still water: the sky in it, moving ripples, sun glitter and a pale edge. */
function createWater() {
  return new ShaderMaterial({
    fog: true,
    side: 2,
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.fog),
      uTime: terrain.uTime,
      uNight: terrain.uNight,
      uDeep: { value: new Color('#17666e') },
      uShallow: { value: new Color('#4c9a8c') },
      uSkyLow: { value: new Color('#e3b98f') },
      uSkyHigh: { value: new Color('#6f97cf') },
    },
    vertexShader: /* glsl */ `
      #include <common>
      #include <fog_pars_vertex>
      attribute float aShore;
      varying float vShore;
      varying vec3 vWorld;
      void main() {
        vShore = aShore;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform float uTime;
      uniform float uNight;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uSkyLow;
      uniform vec3 uSkyHigh;
      varying float vShore;
      varying vec3 vWorld;

      vec2 wave(vec2 p, vec2 way, float speed, float height) {
        return way * cos(dot(p, way) + uTime * speed) * height;
      }
      void main() {
        vec2 p = vWorld.xz;
        vec2 slope = wave(p, vec2(1.3, 0.5), 1.1, 0.020) + wave(p, vec2(-0.7, 1.9), 1.5, 0.018)
          + wave(p, vec2(3.9, 2.3), 2.2, 0.009) + wave(p, vec2(-4.7, 3.1), 2.7, 0.007)
          + wave(p, vec2(7.9, -6.1), 3.6, 0.004);
        vec3 eye = normalize(cameraPosition - vWorld);
        // Ripples too small to see would only flicker.
        slope *= 1.0 / (1.0 + length(cameraPosition - vWorld) * 0.02);
        vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
        float facing = max(dot(normal, eye), 0.0);
        float mirror = 0.05 + 0.72 * pow(1.0 - facing, 4.5);
        vec3 bounced = reflect(-eye, normal);
        vec3 sky = mix(uSkyLow, uSkyHigh, smoothstep(0.02, 0.55, bounced.y));
        sky = mix(sky, vec3(0.05, 0.07, 0.18), uNight);

        vec3 water = mix(uDeep, uShallow, smoothstep(0.55, 1.0, vShore));
        water *= mix(1.0, 0.16, uNight);
        vec3 color = mix(water, sky, mirror);

        vec3 sun = normalize(mix(vec3(-78.0, 74.0, 46.0), vec3(-62.0, 78.0, -66.0), step(0.5, uNight)));
        float glitter = pow(max(dot(bounced, sun), 0.0), 260.0);
        color += mix(vec3(1.0, 0.82, 0.5), vec3(0.6, 0.7, 1.0), uNight) * glitter * 1.6;

        float lap = sin(vShore * 70.0 - uTime * 1.3 + sin(p.x * 1.7) + sin(p.y * 2.1));
        color += vec3(0.16) * (1.0 - uNight * 0.8) * smoothstep(0.93, 1.0, vShore) * (0.5 + 0.5 * lap);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

const random = seededRandom(211)
const onBridge = ([x, z]: Point, margin = 0) =>
  Math.abs(z - BRIDGE.z) < BRIDGE.halfWidth + margin && x > BRIDGE.from - 1 && x < BRIDGE.to + 1

/** Spots spread along the shore, `away` metres out from the water. */
function alongShore(count: number, away: () => number): Point[] {
  return Array.from({ length: count }, (): Point => {
    const [x, z] = pondShore[Math.floor(random() * pondShore.length)]
    const [dx, dz] = [x - POND_CENTRE[0], z - POND_CENTRE[1]]
    const length = Math.hypot(dx, dz)
    const out = away()
    return [x + (dx / length) * out + (random() - 0.5) * 2, z + (dz / length) * out + (random() - 0.5) * 2]
  }).filter((point) => !onBridge(point, 1.2) && isInsidePark(point, 2))
}

const stoneColors = ['#a89a8c', '#8f8479', '#b9ab98'].map((color) => new Color(color))
const stones = alongShore(120, () => random() * 0.9 - 0.1).map(([x, z]): Placement => ({
  position: [x, 0.02, z],
  rotationY: random() * 6,
  scale: 0.16 + random() ** 2 * 0.42,
  color: stoneColors[Math.floor(random() * 3)],
}))
const stone = new IcosahedronGeometry(1, 1).scale(1.25, 0.72, 1)

const reedSpots = alongShore(190, () => random() * 1.5 - 1.3)
const reedColors = ['#6f8f3e', '#87a24a', '#5c7d38'].map((color) => new Color(color))
const reeds = reedSpots.map(([x, z]): Placement => ({
  position: [x, 0, z],
  rotationY: random() * 6,
  scale: 0.75 + random() * 0.55,
  color: reedColors[Math.floor(random() * 3)],
}))
const reed = new ConeGeometry(0.03, 1.5, 4).translate(0, 0.75, 0).rotateZ(0.08)
const tops = reedSpots
  .filter((_, index) => index % 4 === 0)
  .map(([x, z], index): Placement => ({ position: [x, 1.1 + (index % 5) * 0.07, z], scale: 1 }))
const top = new CylinderGeometry(0.035, 0.035, 0.26, 7)

const pad = new CircleGeometry(0.42, 18, 0.25, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2)
const petal = new SphereGeometry(0.11, 10, 8)
const lilies: Part[] = (
  [
    [62, 3.4],
    [63.1, 4.1],
    [61.4, 4.5],
    [64.2, 3.2],
    [76, -9.4],
    [77.3, -8.8],
    [75.4, -8.2],
    [78.6, -9.3],
    [79, 2.6],
    [78, 3.5],
  ] as Point[]
).flatMap(([x, z], index): Part[] => [
  {
    geometry: pad,
    color: index % 2 ? '#4f8a45' : '#639c4b',
    position: [x, WATER + 0.025, z],
    rotation: [0, index * 1.9, 0],
    scale: 0.8 + (index % 3) * 0.3,
  },
  ...(index % 3 === 0
    ? ([
        { geometry: petal, color: '#ff9fb6', position: [x, 0.16, z], scale: [1.5, 0.8, 1.5] },
        { geometry: petal, color: '#ffe07a', position: [x, 0.24, z], scale: 0.6 },
      ] satisfies Part[])
    : []),
])

const body = new SphereGeometry(0.26, 16, 12)
const beak = new ConeGeometry(0.05, 0.16, 8).rotateX(Math.PI / 2)
const duckOf = (feathers: string, hood: string): Part[] => [
  { geometry: body, color: feathers, position: [0, 0.13, 0], scale: [0.85, 0.72, 1.35] },
  {
    geometry: body,
    color: feathers,
    position: [0, 0.2, -0.3],
    scale: [0.45, 0.4, 0.6],
    rotation: [0.6, 0, 0],
  },
  { geometry: body, color: hood, position: [0, 0.32, 0.25], scale: [0.36, 0.7, 0.36] },
  { geometry: body, color: hood, position: [0, 0.5, 0.29], scale: [0.48, 0.46, 0.52] },
  { geometry: beak, color: '#f2a33a', position: [0, 0.48, 0.46] },
  ...[-1, 1].map((side): Part => ({
    geometry: petal,
    color: '#1c1820',
    position: [side * 0.1, 0.53, 0.37],
    scale: 0.18,
  })),
]
const ducks = [
  { parts: duckOf('#fff6e6', '#fff6e6'), centre: [66.5, -8.4], reach: [3.4, 1.9], pace: 0.16, start: 0 },
  { parts: duckOf('#8a6a4c', '#2f6b4e'), centre: [66.5, -8.4], reach: [3.4, 1.9], pace: 0.16, start: -0.5 },
  { parts: duckOf('#a88a68', '#8a6a4c'), centre: [72, 4.2], reach: [3.6, 1.5], pace: -0.13, start: 2 },
] as const

/** The bridge, as planks laid along its arch. */
const LENGTH = BRIDGE.to - BRIDGE.from
const PIECES = 24
const box = new BoxGeometry(1, 1, 1)
const post = new CylinderGeometry(0.5, 0.5, 1, 10)
const knob = new SphereGeometry(0.5, 12, 10)
const pieceAt = (from: number, to: number) => {
  const [a, b] = [surfaceHeight(from, BRIDGE.z), surfaceHeight(to, BRIDGE.z)]
  return {
    x: (from + to) / 2,
    y: (a + b) / 2,
    tilt: Math.atan2(b - a, to - from),
    length: Math.hypot(to - from, b - a),
  }
}
const pieces = Array.from({ length: PIECES }, (_, index) =>
  pieceAt(BRIDGE.from + (index / PIECES) * LENGTH, BRIDGE.from + ((index + 1) / PIECES) * LENGTH),
)
const PLANKS = 84
const planks = Array.from({ length: PLANKS }, (_, index): Part => {
  const { x, y, tilt } = pieceAt(
    BRIDGE.from + (index / PLANKS) * LENGTH,
    BRIDGE.from + ((index + 1) / PLANKS) * LENGTH,
  )
  return {
    geometry: box,
    color: ['#b0764a', '#a26b42', '#bb8254', '#9c6740'][(index * 7) % 4],
    position: [x, y, BRIDGE.z],
    rotation: [0, 0, tilt],
    scale: [0.42, 0.1, BRIDGE.halfWidth * 2 + 0.24],
  }
})
const RAIL = BRIDGE.halfWidth
const frame: Part[] = [-1, 1].flatMap((side): Part[] => [
  ...pieces.flatMap(({ x, y, tilt, length }): Part[] => [
    {
      geometry: box,
      color: '#7a4a30',
      position: [x, y - 0.2, BRIDGE.z + side * (RAIL - 0.1)],
      rotation: [0, 0, tilt],
      scale: [length + 0.06, 0.34, 0.2],
    },
    ...[0.62, 1.08].map((height): Part => ({
      geometry: box,
      color: height > 1 ? '#c8243f' : '#fff1d8',
      position: [x, y + height, BRIDGE.z + side * RAIL],
      rotation: [0, 0, tilt],
      scale: [length + 0.05, height > 1 ? 0.1 : 0.06, height > 1 ? 0.14 : 0.06],
    })),
  ]),
  ...Array.from({ length: 13 }, (_, index): Part[] => {
    const x = BRIDGE.from + (index / 12) * LENGTH
    const y = surfaceHeight(x, BRIDGE.z)
    const tall = index % 4 === 0
    return [
      {
        geometry: post,
        color: '#fff1d8',
        position: [x, y + (tall ? 0.72 : 0.56), BRIDGE.z + side * RAIL],
        scale: [0.13, tall ? 1.44 : 1.12, 0.13],
      },
      ...(index % 3 === 0 && index > 1 && index < 11
        ? [
            {
              geometry: post,
              color: '#8b8078',
              position: [x, (y - 0.4) / 2, BRIDGE.z + side * (RAIL - 0.2)],
              scale: [0.34, y + 0.4, 0.34],
            } satisfies Part,
          ]
        : []),
    ]
  }).flat(),
])
const lanterns: Part[] = [-1, 1].flatMap((side) =>
  [0, 4, 8, 12].map((index): Part => {
    const x = BRIDGE.from + (index / 12) * LENGTH
    return {
      geometry: knob,
      color: '#ffc46a',
      position: [x, surfaceHeight(x, BRIDGE.z) + 1.56, BRIDGE.z + side * RAIL],
      scale: 0.26,
    }
  }),
)

/** Keeps people and the buggy out of the water, all the way around except under the bridge. */
const bank = pondShore
  .map(([x, z], index) => {
    const [nextX, nextZ] = pondShore[(index + 1) % pondShore.length]
    return {
      x: (x + nextX) / 2,
      z: (z + nextZ) / 2,
      length: Math.hypot(nextX - x, nextZ - z),
      angle: Math.atan2(-(nextZ - z), nextX - x),
    }
  })
  .filter(({ x, z }) => !onBridge([x, z], -0.3))

function Ducks() {
  const groups = useRef<(Group | null)[]>([])
  useFrame(() => {
    const time = terrain.uTime.value
    ducks.forEach(({ centre, reach, pace, start }, index) => {
      const duck = groups.current[index]
      if (!duck) return
      const angle = time * pace + start
      const way = Math.sign(pace)
      duck.position.set(
        centre[0] + Math.sin(angle) * reach[0],
        WATER - 0.02 + Math.sin(time * 1.8 + index) * 0.015,
        centre[1] + Math.cos(angle) * reach[1],
      )
      duck.rotation.y = Math.atan2(Math.cos(angle) * reach[0] * way, -Math.sin(angle) * reach[1] * way)
    })
  })
  return ducks.map(({ parts }, index) => (
    <group
      key={index}
      ref={(group) => {
        groups.current[index] = group
      }}
    >
      <Merged parts={parts as Part[]} roughness={0.7} />
    </group>
  ))
}

/** The pond with its wooden bridge, reeds, lilies and ducks. */
export function Pond() {
  const surface = useMemo(createSurface, [])
  const water = useMemo(createWater, [])
  useEffect(
    () => () => {
      surface.dispose()
      water.dispose()
    },
    [surface, water],
  )

  return (
    <>
      <mesh geometry={surface} material={water} />
      <Instances placements={stones} geometry={stone}>
        <meshStandardMaterial roughness={0.9} />
      </Instances>
      <Instances placements={reeds} geometry={reed}>
        <meshStandardMaterial roughness={0.85} />
      </Instances>
      <Instances placements={tops} geometry={top}>
        <meshStandardMaterial color="#6b4428" roughness={0.9} />
      </Instances>
      <Merged parts={lilies} roughness={0.5} />
      <Ducks />
      <Merged parts={planks} roughness={0.8} />
      <Merged parts={frame} roughness={0.6} />
      <Merged parts={lanterns} glow />
      <RigidBody type="fixed" colliders={false}>
        {pieces.map(({ x, y, tilt, length }) => (
          <group key={x}>
            <CuboidCollider
              args={[length / 2 + 0.04, 0.2, BRIDGE.halfWidth + 0.15]}
              position={[x, y - 0.15, BRIDGE.z]}
              rotation={[0, 0, tilt]}
              friction={1}
            />
            {[-1, 1].map((side) => (
              <CuboidCollider
                key={side}
                args={[length / 2 + 0.04, 0.6, 0.08]}
                position={[x, y + 0.6, BRIDGE.z + side * RAIL]}
                rotation={[0, 0, tilt]}
                friction={0.1}
              />
            ))}
          </group>
        ))}
        {bank
          .filter(({ x, z }) => isInPond([x, z], 1))
          .map(({ x, z, length, angle }, index) => (
            <CuboidCollider
              key={index}
              args={[length / 2 + 0.1, 0.7, 0.12]}
              position={[x, 0.7, z]}
              rotation={[0, angle, 0]}
              friction={0.1}
            />
          ))}
      </RigidBody>
    </>
  )
}
