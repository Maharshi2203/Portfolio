import { useFrame } from '@react-three/fiber'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  CanvasTexture,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LatheGeometry,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
} from 'three'
import { FOUNTAIN_RADIUS } from '../data/park'
import { useParkStore } from '../store/useParkStore'
import { seededRandom } from './random'
import { terrain } from './terrain'

const profile = (points: [number, number][], sides = 64) =>
  new LatheGeometry(
    points.map(([radius, height]) => new Vector2(radius, height)),
    sides,
  )

/** The two raised bowls: the height and radius of the lip that water spills over. */
const BOWLS = [
  { radius: 2.05, lip: 1.92 },
  { radius: 1.08, lip: 3.02 },
]
const POOL_HEIGHT = 0.5
const R = FOUNTAIN_RADIUS

const pool = profile([
  [R + 0.06, 0],
  [R + 0.06, 0.08],
  [R, 0.16],
  [R - 0.14, 0.24],
  [R - 0.12, 0.52],
  [R + 0.02, 0.58],
  [R + 0.06, 0.66],
  [R + 0.02, 0.72],
  [R - 0.6, 0.72],
  [R - 0.6, 0.6],
  [R - 0.55, 0.52],
  [R - 0.55, 0.1],
])
const column = profile(
  [
    [0.95, 0],
    [0.95, 0.62],
    [0.8, 0.7],
    [0.5, 0.8],
    [0.36, 1],
    [0.4, 1.22],
    [0.62, 1.42],
    [1.1, 1.58],
    [1.7, 1.74],
    [2.05, 1.92],
    [2.08, 1.98],
    [2.0, 1.99],
    [1.86, 1.9],
    [0.4, 1.8],
    [0.3, 2.0],
    [0.22, 2.2],
    [0.25, 2.42],
    [0.42, 2.6],
    [0.8, 2.78],
    [1.08, 3.02],
    [1.1, 3.07],
    [1.03, 3.08],
    [0.92, 3.0],
    [0.2, 2.94],
    [0.16, 3.14],
    [0.24, 3.26],
    [0.2, 3.4],
    [0.09, 3.5],
    [0, 3.52],
  ],
  48,
)

/** Weathered limestone: blotches, grain, and darker streaks where water runs. */
function drawStone() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const context = canvas.getContext('2d')!
  const random = seededRandom(71)
  context.fillStyle = '#d8cbb4'
  context.fillRect(0, 0, 512, 512)
  for (let blotch = 0; blotch < 260; blotch++) {
    const [x, y, radius] = [random() * 512, random() * 512, 14 + random() * 60]
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius)
    const dark = random() > 0.5
    gradient.addColorStop(0, dark ? 'rgb(142 124 100 / 0.16)' : 'rgb(255 248 230 / 0.16)')
    gradient.addColorStop(1, 'rgb(200 190 170 / 0)')
    context.fillStyle = gradient
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  for (let grain = 0; grain < 9000; grain++) {
    context.fillStyle = random() > 0.5 ? 'rgb(90 76 58 / 0.16)' : 'rgb(255 252 240 / 0.2)'
    context.fillRect(random() * 512, random() * 512, 1 + random() * 1.6, 1 + random() * 1.6)
  }
  for (let streak = 0; streak < 46; streak++) {
    context.fillStyle = `rgb(84 92 74 / ${0.03 + random() * 0.07})`
    context.fillRect(random() * 512, random() * 300, 2 + random() * 9, 80 + random() * 240)
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(5, 1)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/** Water that ripples outwards from wherever streams land, and glints in the evening light. */
function createWater(rings: number) {
  const material = new MeshStandardMaterial({
    color: '#2f7f86',
    roughness: 0.06,
    metalness: 0.25,
    envMapIntensity: 2.6,
  })
  material.customProgramCacheKey = () => 'fountain-water'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = terrain.uTime
    shader.uniforms.uRings = { value: rings }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPool;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPool = position.xy;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
          #include <common>
          uniform float uTime;
          uniform float uRings;
          varying vec2 vPool;
          float waterHeight(vec2 p) {
            float away = length(p);
            // A ring of splashes, and small waves crossing each other.
            float splash = sin((away - uRings) * 13.0 - uTime * 7.0) * exp(-abs(away - uRings) * 1.3);
            float waves = sin(p.x * 5.0 + uTime * 1.7) + sin(p.y * 6.3 - uTime * 2.1) + sin((p.x + p.y) * 9.0 + uTime * 3.0) * 0.6;
            return splash * 0.022 + waves * 0.006;
          }
        `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `
          #include <normal_fragment_maps>
          float here = waterHeight(vPool);
          vec2 slope = vec2(waterHeight(vPool + vec2(0.02, 0.0)) - here, waterHeight(vPool + vec2(0.0, 0.02)) - here) / 0.02;
          // The pool lies flat, so its own x and y are the world's x and minus z.
          normal = normalize((viewMatrix * vec4(-slope.x, 1.0, slope.y, 0.0)).xyz);
        `,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
          #include <color_fragment>
          float foam = exp(-abs(length(vPool) - uRings) * 5.0);
          float bubbles = 0.5 + 0.5 * sin(vPool.x * 31.0 + uTime * 6.0) * sin(vPool.y * 29.0 - uTime * 5.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.95, 0.96), clamp(foam * (0.35 + bubbles * 0.5), 0.0, 1.0));
        `,
      )
  }
  return material
}

/** A thin curtain of water falling from one lip to the surface below, broken into moving strands. */
function createCurtain() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { uNight: terrain.uNight, uTime: terrain.uTime },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      uniform float uTime;
      varying vec2 vUv;
      float random(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(random(i), random(i + vec2(1.0, 0.0)), f.x), mix(random(i + vec2(0.0, 1.0)), random(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        // vUv.y runs from 0 at the lip to 1 at the bottom. Water stretches as it speeds up.
        float fallen = sqrt(vUv.y) * 2.4 - uTime * 2.2;
        float across = vUv.x * 150.0;
        float strands = noise(vec2(across, fallen * 1.6)) * 0.6 + noise(vec2(across * 2.7, fallen * 4.0)) * 0.4;
        float gaps = smoothstep(0.26 + vUv.y * 0.24, 0.78, strands);
        float alpha = gaps * mix(0.72, 0.5, vUv.y);
        vec3 color = mix(vec3(0.60, 0.80, 0.85), vec3(1.0), smoothstep(0.55, 0.95, strands));
        gl_FragColor = vec4(color * mix(vec3(1.0), vec3(0.34, 0.5, 0.62), uNight), alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

/** The shape water takes when it pours over a lip: outwards, then ever steeper. */
function curtainShape(radius: number, from: number, to: number) {
  const points = Array.from({ length: 13 }, (_, index) => {
    const t = index / 12
    return new Vector2(radius + 0.3 * t, from - (from - to) * t * t)
  })
  const geometry = new LatheGeometry(points, 72)
  // Lathe runs v along the profile, which is what the shader expects.
  return geometry
}

const DROPS = { rich: 1500, light: 600 }

/**
 * Every drop flies on the graphics card. Three kinds: the tall plume at the
 * top, a ring of jets arching in from the pool's edge, and splashes.
 */
function createDrops(count: number) {
  const random = seededRandom(29)
  const geometry = new InstancedBufferGeometry()
  const quad = new PlaneGeometry(1, 1)
  geometry.setAttribute('position', quad.getAttribute('position'))
  geometry.setAttribute('uv', quad.getAttribute('uv'))
  geometry.setIndex(quad.getIndex())
  geometry.instanceCount = count
  const start = new Float32Array(count * 3)
  const speed = new Float32Array(count * 3)
  /** Seconds in the air, a head start, and size. */
  const life = new Float32Array(count * 3)
  const GRAVITY = 9.8
  const JETS = 14

  for (let index = 0; index < count; index++) {
    const kind = index / count
    const angle = random() * Math.PI * 2
    let from: number[], push: number[], seconds: number, size: number
    if (kind < 0.36) {
      const spread = random() ** 0.7 * 0.62
      const up = 5.1 - spread * 1.2 + random() * 0.4
      from = [0, 3.5, 0]
      push = [Math.sin(angle) * spread, up, Math.cos(angle) * spread]
      seconds = (up + Math.sqrt(up * up + 2 * GRAVITY * 0.45)) / GRAVITY
      size = 0.028 + random() * 0.028
    } else if (kind < 0.84) {
      const jet = (Math.floor(random() * JETS) / JETS) * Math.PI * 2
      const wobble = () => (random() - 0.5) * 0.16
      const up = 5.3 + wobble()
      seconds = (2 * up) / GRAVITY
      const reach = (R - 0.85 - (BOWLS[0].radius + 0.75)) / seconds
      from = [Math.sin(jet) * (R - 0.85), POOL_HEIGHT, Math.cos(jet) * (R - 0.85)]
      push = [-Math.sin(jet) * reach + wobble(), up, -Math.cos(jet) * reach + wobble()]
      size = 0.026 + random() * 0.026
    } else {
      const radius = BOWLS[0].radius + 0.3 + (random() - 0.5) * 0.3
      const up = 0.8 + random() * 1.3
      from = [Math.sin(angle) * radius, POOL_HEIGHT, Math.cos(angle) * radius]
      push = [Math.sin(angle) * (random() - 0.3) * 0.9, up, Math.cos(angle) * (random() - 0.3) * 0.9]
      seconds = (2 * up) / GRAVITY
      size = 0.018 + random() * 0.022
    }
    start.set(from, index * 3)
    speed.set(push, index * 3)
    life.set([seconds, random(), size], index * 3)
  }
  geometry.setAttribute('aStart', new InstancedBufferAttribute(start, 3))
  geometry.setAttribute('aSpeed', new InstancedBufferAttribute(speed, 3))
  geometry.setAttribute('aLife', new InstancedBufferAttribute(life, 3))
  return geometry
}

function createDropMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uNight: terrain.uNight, uTime: terrain.uTime },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 aStart;
      attribute vec3 aSpeed;
      attribute vec3 aLife;
      varying vec2 vUv;
      varying float vFade;
      void main() {
        vUv = uv;
        float t = fract(uTime / aLife.x + aLife.y) * aLife.x;
        vec3 place = aStart + aSpeed * t + vec3(0.0, -4.9 * t * t, 0.0);
        vec3 moving = aSpeed + vec3(0.0, -9.8 * t, 0.0);
        vec4 centre = modelViewMatrix * vec4(place, 1.0);
        // Faces the camera, stretched along the direction it is flying.
        vec2 along = (modelViewMatrix * vec4(moving, 0.0)).xy;
        float quick = length(along);
        along = quick > 0.05 ? along / quick : vec2(0.0, 1.0);
        vec2 side = vec2(along.y, -along.x);
        centre.xy += side * position.x * aLife.z + along * position.y * (aLife.z * 1.5 + quick * 0.022);
        vFade = smoothstep(0.0, 0.06, t) * smoothstep(aLife.x, aLife.x - 0.08, t);
        gl_Position = projectionMatrix * centre;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      varying vec2 vUv;
      varying float vFade;
      void main() {
        float shape = 1.0 - smoothstep(0.35, 1.0, length((vUv - 0.5) * 2.0));
        gl_FragColor = vec4(vec3(0.90, 0.97, 1.0) * mix(vec3(1.0), vec3(0.62, 0.74, 0.8), uNight), shape * vFade * 0.8);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

function createMistMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: { uNight: terrain.uNight, uTime: terrain.uTime },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        // Always turned to the camera.
        vec4 centre = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        gl_Position = projectionMatrix * (centre + vec4(position.xy, 0.0, 0.0));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float soft = 1.0 - smoothstep(0.0, 1.0, length((vUv - 0.5) * vec2(2.0, 2.3)));
        gl_FragColor = vec4(vec3(1.0, 0.93, 0.82) * (1.0 - 0.45 * uNight), soft * soft * (0.10 + 0.02 * sin(uTime * 0.7)));
        #include <colorspace_fragment>
      }
    `,
  })
}

/** A three-tier stone fountain: jets, a plume, and water pouring from bowl to bowl. */
export function Fountain() {
  const light = useParkStore((state) => state.quality === 0)
  const stone = useMemo(() => {
    const texture = drawStone()
    return new MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: 1.2, roughness: 0.82 })
  }, [])
  const poolWater = useMemo(() => createWater(BOWLS[0].radius + 0.3), [])
  const bowlWater = useMemo(() => createWater(BOWLS[1].radius + 0.3), [])
  const topWater = useMemo(() => createWater(0.3), [])
  const curtain = useMemo(createCurtain, [])
  const curtains = useMemo(
    () => [
      curtainShape(BOWLS[0].radius, BOWLS[0].lip + 0.05, POOL_HEIGHT),
      curtainShape(BOWLS[1].radius, BOWLS[1].lip + 0.04, BOWLS[0].lip),
    ],
    [],
  )
  const drops = useMemo(() => createDrops(light ? DROPS.light : DROPS.rich), [light])
  const dropMaterial = useMemo(createDropMaterial, [])
  const mist = useMemo(createMistMaterial, [])
  const mistMesh = useRef<{ visible: boolean } | null>(null)

  useFrame(() => {
    if (mistMesh.current) mistMesh.current.visible = !light
  })

  return (
    <RigidBody type="fixed" colliders={false}>
      <CylinderCollider args={[1, R + 0.05]} position={[0, 1, 0]} friction={0.1} />
      <mesh castShadow receiveShadow geometry={pool} material={stone} />
      <mesh castShadow receiveShadow geometry={column} material={stone} />
      <mesh receiveShadow position={[0, POOL_HEIGHT, 0]} rotation-x={-Math.PI / 2} material={poolWater}>
        <circleGeometry args={[R - 0.56, 64]} />
      </mesh>
      <mesh
        receiveShadow
        position={[0, BOWLS[0].lip + 0.03, 0]}
        rotation-x={-Math.PI / 2}
        material={bowlWater}
      >
        <circleGeometry args={[BOWLS[0].radius - 0.06, 48]} />
      </mesh>
      <mesh
        receiveShadow
        position={[0, BOWLS[1].lip + 0.03, 0]}
        rotation-x={-Math.PI / 2}
        material={topWater}
      >
        <circleGeometry args={[BOWLS[1].radius - 0.05, 40]} />
      </mesh>
      {curtains.map((geometry, index) => (
        <mesh key={index} geometry={geometry} material={curtain} renderOrder={2} />
      ))}
      <mesh geometry={drops} material={dropMaterial} frustumCulled={false} renderOrder={3} />
      <mesh ref={mistMesh as never} position={[0, 1.3, 0]} material={mist} renderOrder={4}>
        <planeGeometry args={[9, 4.5]} />
      </mesh>
    </RigidBody>
  )
}
