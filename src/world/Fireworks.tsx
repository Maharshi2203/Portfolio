import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  MathUtils,
  ShaderMaterial,
  Vector3,
  Vector4,
  type PerspectiveCamera,
  type Points,
} from 'three'
import { playSound } from '../audio/sound'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import { useParkStore } from '../store/useParkStore'

const BURSTS = 12
const SPARKS = 150
/** Each spark is drawn a few times, a moment apart, which gives it a tail. */
const TAIL = 4
/** Seconds a rocket climbs before it bursts, and how long the sparks last. */
const RISE = 1.15
const LIFE = 3.4
const COLORS = ['#ff4d6d', '#ffc93c', '#3df0e0', '#c98bff', '#ffe9c2', '#ff9440']
const FINALE_SECONDS = 26

const vertexShader = /* glsl */ `
  attribute vec4 aSpark;
  attribute vec2 aBurst;
  uniform float uClock;
  uniform float uScale;
  uniform vec4 uOrigin[${BURSTS}];
  uniform vec4 uColor[${BURSTS}];
  varying vec3 vColor;
  varying float vFade;
  void main() {
    int which = int(aBurst.x + 0.5);
    vec4 origin = uOrigin[which];
    vec4 tint = uColor[which];
    float age = uClock - origin.w - aBurst.y * 0.055;
    float opened = age - ${RISE.toFixed(2)};
    vec3 spot = origin.xyz;
    float size;
    if (opened < 0.0) {
      // The rocket, with a thin trail of sparks behind it
      float climb = clamp(age / ${RISE.toFixed(2)} - aSpark.w * 0.12, 0.0, 1.0);
      spot.y = mix(2.0, origin.y, 1.0 - (1.0 - climb) * (1.0 - climb));
      spot.xz += aSpark.xz * aSpark.w * 0.35;
      vFade = age > 0.0 && aSpark.w < 0.35 ? 0.5 * (1.0 - aSpark.w * 2.0) : 0.0;
      size = 0.5;
    } else {
      // Sparks fly out, slow down in the air and sink
      float reach = (1.0 - exp(-2.1 * opened)) / 2.1;
      spot += aSpark.xyz * tint.w * reach;
      spot.y -= 1.5 * opened * opened;
      float left = 1.0 - opened / (${(LIFE - RISE + 0.6).toFixed(2)} * (0.7 + 0.3 * aSpark.w));
      vFade = max(left, 0.0) * (1.0 - aBurst.y * 0.22);
      // Dying sparks crackle
      if (left < 0.4) vFade *= 0.55 + 0.45 * sin(uClock * 38.0 + aSpark.w * 90.0);
      size = 1.45 - aBurst.y * 0.24;
    }
    vColor = mix(tint.rgb, vec3(1.0, 0.93, 0.8), exp(-6.0 * max(opened, 0.0)) * 0.8);
    vec4 view = modelViewMatrix * vec4(spot, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = vFade > 0.01 ? max(size * uScale / -view.z, 1.5) : 0.0;
  }
`
const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vFade;
  void main() {
    float soft = 1.0 - smoothstep(0.1, 0.5, length(gl_PointCoord - 0.5));
    if (soft * vFade < 0.01) discard;
    gl_FragColor = vec4(vColor * 2.4, soft * vFade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function createSparks() {
  const count = BURSTS * SPARKS * TAIL
  const spark = new Float32Array(count * 4)
  const burst = new Float32Array(count * 2)
  const direction = new Vector3()
  let index = 0
  for (let which = 0; which < BURSTS; which++) {
    for (let each = 0; each < SPARKS; each++) {
      direction.randomDirection().multiplyScalar(0.82 + Math.random() * 0.24)
      const luck = Math.random()
      for (let echo = 0; echo < TAIL; echo++, index++) {
        spark.set([direction.x, direction.y, direction.z, luck], index * 4)
        burst.set([which, echo], index * 2)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3))
  geometry.setAttribute('aSpark', new BufferAttribute(spark, 4))
  geometry.setAttribute('aBurst', new BufferAttribute(burst, 2))
  return geometry
}

const createMaterial = () =>
  new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uClock: { value: 0 },
      uScale: { value: 600 },
      uOrigin: { value: Array.from({ length: BURSTS }, () => new Vector4(0, 0, 0, -100)) },
      uColor: { value: Array.from({ length: BURSTS }, () => new Vector4(1, 1, 1, 20)) },
    },
  })

const lookAt = new Vector3()
const tint = new Color()

/** Rockets over the big rides: now and then at night, and a full show once the passport is full. */
export function Fireworks() {
  const sparks = useMemo(createSparks, [])
  const material = useMemo(createMaterial, [])
  useEffect(
    () => () => {
      sparks.dispose()
      material.dispose()
    },
    [sparks, material],
  )
  const points = useRef<Points>(null)
  const show = useRef({ next: 0, waits: 4, clock: 0, last: -100 })
  const finale = useParkStore((state) => state.tour === 'finale')

  useEffect(() => {
    show.current.clock = 0
    show.current.waits = finale ? 1.6 : 8
  }, [finale])

  function launch(spread: number) {
    const { uClock, uOrigin, uColor } = material.uniforms
    const which = show.current.next++ % BURSTS
    const origin = uOrigin.value[which]
    origin.x = (Math.random() - 0.5) * spread
    origin.y = 38 + Math.random() * 20
    origin.z = -108 - Math.random() * 26
    origin.w = show.current.last = uClock.value
    tint.set(COLORS[Math.floor(Math.random() * COLORS.length)])
    Object.assign(uColor.value[which], { x: tint.r, y: tint.g, z: tint.b, w: 42 + Math.random() * 24 })
    playSound('firework', [origin.x, origin.y, origin.z])
  }

  useFrame(({ camera, size }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    const { night, status } = useParkStore.getState()
    const { uClock, uScale } = material.uniforms
    uClock.value += delta
    const lens = camera as PerspectiveCamera
    uScale.value = size.height / (2 * Math.tan(MathUtils.degToRad(lens.fov / 2)))
    const now = show.current
    // Nothing to draw once the last sparks are out.
    if (points.current) points.current.visible = uClock.value - now.last < RISE + LIFE

    if (finale) {
      now.clock += delta
      const t = MathUtils.smoothstep(now.clock / FINALE_SECONDS, 0, 1)
      // From beside the fountain, rising slowly as the show goes on.
      const back = lens.aspect < 1 ? 8 : 0
      camera.position.set(-6 + t * 5, 2 + t * 8, 19 + t * 5 + back)
      camera.up.set(0, 1, 0)
      camera.lookAt(lookAt.set(0, 21 + t * 3, -70))
      const fov = lens.aspect < 1 ? 76 : 62
      if (lens.fov !== fov) {
        lens.fov = fov
        lens.updateProjectionMatrix()
      }
      if (now.clock >= FINALE_SECONDS) useParkStore.getState().endTour()
    }

    if (!finale && (!night || status !== 'driving' || prefersReducedMotion())) return
    now.waits -= delta
    if (now.waits > 0) return
    if (!finale) {
      launch(110)
      now.waits = 9 + Math.random() * 9
    } else if (now.clock < FINALE_SECONDS - 3) {
      launch(lens.aspect < 1 ? 56 : 96)
      // Faster towards the end, but never a flicker.
      now.waits = now.clock > FINALE_SECONDS - 9 ? 0.42 : 0.75 + Math.random() * 0.55
    }
  })

  return (
    <points
      ref={points}
      visible={false}
      geometry={sparks}
      material={material}
      frustumCulled={false}
      renderOrder={5}
    />
  )
}
