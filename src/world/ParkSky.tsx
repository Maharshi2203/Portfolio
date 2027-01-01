import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  BackSide,
  CanvasTexture,
  Color,
  MeshBasicMaterial,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  type Fog,
  type Group,
} from 'three'
import { seededRandom } from './random'
import { terrain } from './terrain'

const HORIZON_COLOR = '#ffd9ac'
const NIGHT_HORIZON = '#35366e'
const FOG = { evening: new Color(HORIZON_COLOR), night: new Color('#23264f') }
const CLOUDS = { evening: new Color('#ffffff'), night: new Color('#414a82') }
/** A little lower than the moonlight itself comes from, so it can be seen without craning. */
const MOON_DIRECTION = new Vector3(-0.42, 0.38, -0.82).normalize()

const uniforms = {
  topColor: { value: new Color('#5b8fc9') },
  horizonColor: { value: new Color(HORIZON_COLOR) },
  lowerColor: { value: new Color('#f2a48c') },
  nightTop: { value: new Color('#070b24') },
  nightHorizon: { value: new Color(NIGHT_HORIZON) },
  moon: { value: MOON_DIRECTION },
  uNight: terrain.uNight,
}

const vertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 topColor;
  uniform vec3 horizonColor;
  uniform vec3 lowerColor;
  uniform vec3 nightTop;
  uniform vec3 nightHorizon;
  uniform vec3 moon;
  uniform float uNight;
  varying vec3 vDirection;

  float hash(vec3 p) {
    p = fract(p * 0.3183 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  // One star in some of the cells of a fine grid around the park.
  float stars(vec3 direction) {
    vec3 grid = direction * 95.0;
    vec3 cell = floor(grid);
    float luck = hash(cell);
    if (luck < 0.965) return 0.0;
    vec3 offset = vec3(hash(cell + 7.0), hash(cell + 13.0), hash(cell + 23.0)) * 0.6 + 0.2;
    float away = length(grid - cell - offset);
    return smoothstep(0.2, 0.0, away) * (0.35 + 1.5 * hash(cell + 31.0));
  }

  void main() {
    vec3 direction = normalize(vDirection);
    float height = direction.y;
    vec3 color = height > 0.0
      ? mix(horizonColor, topColor, pow(height, 0.6))
      : mix(horizonColor, lowerColor, min(-height * 1.4, 1.0));
    if (uNight > 0.0) {
      vec3 night = mix(nightHorizon, nightTop, pow(max(height, 0.0), 0.5));
      night += stars(direction) * smoothstep(0.04, 0.3, height) * vec3(0.85, 0.9, 1.0);
      float facing = dot(direction, moon);
      float disc = smoothstep(0.99905, 0.9992, facing);
      // Faint grey seas
      vec3 face = vec3(1.5, 1.45, 1.3) * (0.86 + 0.14 * sin(direction.x * 190.0) * sin(direction.y * 230.0 + 2.0));
      night = mix(night, face, disc);
      night += vec3(0.32, 0.36, 0.55) * (pow(max(facing, 0.0), 900.0) * 0.4 + pow(max(facing, 0.0), 50.0) * 0.12);
      color = mix(color, night, uNight);
    }
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Built here rather than in JSX, which would copy the uniforms and lose touch with the shared ones.
const skyMaterial = new ShaderMaterial({
  side: BackSide,
  depthWrite: false,
  uniforms,
  vertexShader,
  fragmentShader,
})

/** A heap of soft puffs, bright on top and lilac underneath, drawn once and used for every cloud. */
function drawCloud(seed: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const context = canvas.getContext('2d')!
  const random = seededRandom(seed)
  const puffs = Array.from({ length: 80 }, () => {
    const across = (random() + random() + random()) / 3
    const room = 1 - Math.abs(across - 0.5) * 2
    const radius = 16 + random() * 40 * (0.35 + room)
    return { x: 50 + across * 412, y: 196 - random() ** 1.3 * 124 * room - radius * 0.35, radius }
  }).sort((a, b) => a.y - b.y)
  for (const { x, y, radius } of puffs) {
    const gradient = context.createRadialGradient(x - radius * 0.3, y - radius * 0.35, 0, x, y, radius)
    const low = Math.min(Math.max((y - 90) / 110, 0), 1)
    const [r, g, b] = [255 - 28 * low, 246 - 42 * low, 232 - 18 * low]
    gradient.addColorStop(0, `rgb(${r} ${g} ${b} / 0.6)`)
    gradient.addColorStop(0.55, `rgb(${r - 6} ${g - 9} ${b - 6} / 0.34)`)
    gradient.addColorStop(1, `rgb(${r - 10} ${g - 14} ${b - 8} / 0)`)
    context.fillStyle = gradient
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** Warm evening sky in every direction, with soft clouds drifting slowly past. */
export function ParkSky() {
  const sky = useRef<Group>(null)
  const textures = useMemo(() => [3, 14, 27].map(drawCloud), [])
  const materials = useMemo(
    () =>
      textures.map(
        (map) =>
          new MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, opacity: 0.9 }),
      ),
    [textures],
  )
  useEffect(() => () => [...textures, ...materials].forEach((item) => item.dispose()), [textures, materials])
  const clouds = useMemo(() => {
    const random = seededRandom(11)
    return Array.from({ length: 24 }, (_, index) => {
      const angle = ((index + random() * 0.8) / 24) * Math.PI * 2
      const width = 110 + random() * 130
      return {
        position: [Math.sin(angle) * 430, 70 + random() ** 1.4 * 190, Math.cos(angle) * 430] as const,
        turn: angle + Math.PI,
        size: [width, width * (0.32 + random() * 0.14)] as const,
        texture: index % 3,
      }
    })
  }, [])

  const fog = useRef<Fog>(null)
  useFrame(() => {
    const night = terrain.uNight.value
    fog.current?.color.lerpColors(FOG.evening, FOG.night, night)
    for (const material of materials) {
      material.color.lerpColors(CLOUDS.evening, CLOUDS.night, night)
      material.opacity = 0.9 - night * 0.45
    }
    if (sky.current) sky.current.rotation.y = terrain.uTime.value * 0.0012
  })

  return (
    <>
      <fog ref={fog} attach="fog" args={[HORIZON_COLOR, 110, 380]} />
      <mesh material={skyMaterial}>
        <sphereGeometry args={[500, 32, 16]} />
      </mesh>
      <group ref={sky}>
        {clouds.map(({ position, turn, size, texture }, index) => (
          <mesh key={index} position={position} rotation-y={turn} material={materials[texture]}>
            <planeGeometry args={size} />
          </mesh>
        ))}
      </group>
    </>
  )
}
