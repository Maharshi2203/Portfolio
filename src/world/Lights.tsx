import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import {
  Color,
  MathUtils,
  Vector3,
  type DirectionalLight,
  type Camera,
  type HemisphereLight,
  type PointLight,
} from 'three'
import { roomCentre } from '../attractions/StoryHouse/rooms'
import { lamps } from '../data/park'
import { useParkStore } from '../store/useParkStore'
import { buggy, walker } from './state'
import { terrain } from './terrain'

/** Phones and light graphics get a smaller shadow map, which is one of the bigger costs per frame. */
const shadowMapSize = window.matchMedia('(pointer: coarse)').matches ? 2048 : 4096

const SUN = { color: new Color('#ffd9a0'), position: [-78, 74, 46] as const, intensity: 2.7 }
const MOON = { color: new Color('#9fb6ff'), position: [-62, 78, -66] as const, intensity: 0.85 }
const SKY = { evening: new Color('#b9c3ff'), night: new Color('#6f80d6') }
const EARTH = { evening: new Color('#b98a5e'), night: new Color('#3a3158') }
const LAMP_REACH = 7
/** Shadows are drawn this far to every side of where the visitor looks. */
const SHADOW_REACH = 60

const centre = new Vector3()
const away = new Vector3()
const across = new Vector3()
const along = new Vector3()

/**
 * Moves the light with the visitor. It only ever moves by whole shadow pixels,
 * so edges don't shimmer.
 */
function followVisitor(
  light: DirectionalLight,
  [x, y, z]: readonly [number, number, number],
  camera: Camera,
) {
  camera.getWorldDirection(centre)
  const flat = Math.hypot(centre.x, centre.z) || 1
  const reach = SHADOW_REACH * 0.55
  centre.set(camera.position.x + (centre.x / flat) * reach, 0, camera.position.z + (centre.z / flat) * reach)
  away.set(x, y, z).normalize()
  across.set(0, 1, 0).cross(away).normalize()
  along.crossVectors(away, across)
  const pixel = (SHADOW_REACH * 2) / light.shadow.mapSize.x
  // Kept level with the ground there, so the light is always the same distance off.
  const depth = centre.dot(away)
  const right = Math.round(centre.dot(across) / pixel) * pixel
  const up = Math.round(centre.dot(along) / pixel) * pixel
  centre.copy(across).multiplyScalar(right).addScaledVector(along, up).addScaledVector(away, depth)
  light.target.position.copy(centre)
  light.target.updateMatrixWorld()
  light.position.set(x, y, z).add(centre)
}

/** A low evening sun that gives way to the moon, with sky light that tints the shadows. */
export function Lights() {
  const sun = useRef<DirectionalLight>(null)
  const sky = useRef<HemisphereLight>(null)
  const lamp = useRef<PointLight>(null)
  const shadowSize = useParkStore((state) => (state.quality === 0 ? shadowMapSize / 2 : shadowMapSize))

  useFrame(({ scene, camera }, delta) => {
    if (!sun.current || !sky.current || !lamp.current) return
    const night = terrain.uNight.value
    // The sun fades out completely before the moon rises, so shadows never jump.
    const { color, position, intensity } = night < 0.5 ? SUN : MOON
    sun.current.color.copy(color)
    followVisitor(sun.current, position, camera)
    sun.current.intensity = intensity * Math.abs(night * 2 - 1)
    sky.current.color.lerpColors(SKY.evening, SKY.night, night)
    sky.current.groundColor.lerpColors(EARTH.evening, EARTH.night, night)
    sky.current.intensity = MathUtils.lerp(1.05, 0.48, night)
    scene.environmentIntensity = MathUtils.lerp(0.4, 0.13, night)

    lightSurroundings(lamp.current, night, delta)
  })

  return (
    <>
      <hemisphereLight ref={sky} />
      <directionalLight
        // A new size needs a new light.
        key={shadowSize}
        ref={sun}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-SHADOW_REACH}
        shadow-camera-right={SHADOW_REACH}
        shadow-camera-top={SHADOW_REACH}
        shadow-camera-bottom={-SHADOW_REACH}
        shadow-camera-near={1}
        shadow-camera-far={260}
        shadow-normalBias={0.08}
        shadow-bias={-0.0004}
      />
      {/* Always present, because adding a light later would freeze the park while every surface adapts. */}
      <pointLight ref={lamp} color="#ffb669" intensity={0} distance={24} decay={1.25} />
      {/* What shiny surfaces reflect: a bright sunset band, open sky and warm ground. */}
      <Environment resolution={64} frames={1}>
        <color attach="background" args={['#8f97c4']} />
        <Lightformer
          form="rect"
          intensity={5}
          color="#ffd9a0"
          position={[-6, 3, 4]}
          scale={[8, 3, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#a9c9ff"
          position={[0, 8, 0]}
          scale={[12, 12, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          color="#d99a68"
          position={[0, -5, 0]}
          scale={[14, 14, 1]}
          target={[0, 0, 0]}
        />
      </Environment>
    </>
  )
}

/**
 * One real light does the work of every lamp: it sits among the lamps around
 * the visitor, each pulling harder the closer it is. In the buggy it is the
 * headlights. The pools of light on the ground are painted on (see terrain).
 */
function lightSurroundings(light: PointLight, night: number, delta: number) {
  const { mode, room } = useParkStore.getState()
  if (room) {
    // Indoors it is the ceiling lamp, by day too.
    const { x, z } = roomCentre(room)
    light.position.set(x, 2.5, z)
    light.intensity = 5 + night * 3
    return
  }
  if (night === 0) {
    light.intensity = 0
    return
  }
  let x = 0
  let z = 0
  let total = 0
  let height = 3.3
  if (mode === 'buggy') {
    x = buggy.position.x + Math.sin(buggy.heading) * 3.4
    z = buggy.position.z + Math.cos(buggy.heading) * 3.4
    height = 2
    total = 0.8
  } else {
    for (const [lampX, lampZ] of lamps) {
      const away = Math.hypot(lampX - walker.position.x, lampZ - walker.position.z)
      if (away > LAMP_REACH * 5) continue
      const pull = Math.exp(-away / LAMP_REACH)
      x += lampX * pull
      z += lampZ * pull
      total += pull
    }
    if (total > 0) {
      x /= total
      z /= total
    }
  }
  const jumped = Math.hypot(light.position.x - x, light.position.z - z) > 25
  const ease = jumped ? 1 : 1 - Math.exp(-5 * delta)
  light.position.lerp({ x, y: height, z }, ease)
  light.intensity = night * 9 * Math.min(total * 1.6, 1)
}
