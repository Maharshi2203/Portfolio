import { useFrame } from '@react-three/fiber'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import {
  CatmullRomCurve3,
  MeshStandardMaterial,
  Object3D,
  TubeGeometry,
  Vector3,
  type Group,
  type InstancedMesh,
  type PerspectiveCamera,
} from 'three'
import { Font, type FontData } from 'three/addons/loaders/FontLoader.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js'
import { content } from '../../data/content'
import { useParkStore } from '../../store/useParkStore'
import { Merged, mergeParts } from '../../world/Merged'
import fontData from '../../world/nameFont.json'
import { neon, NEON } from '../../world/neon'
import { Sign } from '../../world/Sign'
import { SignBoard } from '../../world/SignBoard'
import { terrain } from '../../world/terrain'
import type { AttractionProps } from '../AttractionModel'
import { useClickable } from '../useClickable'
import { useTour } from '../useTour'
import {
  balloonParts,
  building,
  CLERK,
  clerk,
  DEPTH,
  envelope,
  FRONT,
  glowing,
  RIDGE,
  room,
  SHOULDER,
  SIGNPOST,
  signpost,
  WALL,
  wavingArm,
  WIDTH,
  type Triple,
} from './building'

const PAD: Triple = [5.2, 1.5, 1.9]
/** Metres per second once the balloon is well away. */
const CRUISE = 4.2
const LIFT_OFF_SECONDS = 2.5
/** Beyond this height it has disappeared into the sky. */
const GONE = 75

const balloonAt = new Vector3()
const place = new Vector3()

const EAVES = WALL + 0.2
/** Glass tubing along the edge of the roof. */
const roofTube = new TubeGeometry(
  new CatmullRomCurve3(
    [
      new Vector3(-WIDTH / 2 - 0.62, EAVES - 0.12, 0),
      new Vector3(0, EAVES + RIDGE + 0.3, 0),
      new Vector3(WIDTH / 2 + 0.62, EAVES - 0.12, 0),
    ],
    false,
    'catmullrom',
    0,
  ),
  40,
  0.05,
  8,
)
const invitation = new TextGeometry('Contact me', {
  font: new Font(fontData as unknown as FontData),
  size: 0.46,
  depth: 0.05,
  curveSegments: 5,
}).center()

const { email, linkedin, github } = content.contact
const links = [
  { text: 'Email', url: email && `mailto:${email}`, color: '#c8243f' },
  { text: 'LinkedIn', url: linkedin, color: '#0a5fb0' },
  { text: 'GitHub', url: github, color: '#2b2340' },
].filter((link): link is { text: string; url: string; color: string } => Boolean(link.url))

/**
 * Lights its own colours a little: always indoors, and after dark outside,
 * where the park's moonlight alone would leave it grey.
 */
function litMaterial(always: number, atNight: number) {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.65 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = terrain.uNight
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace(
        '#include <emissivemap_fragment>',
        `totalEmissiveRadiance += vColor.rgb * vec3(1.0, 0.82, 0.62) * (${always.toFixed(2)} + uNight * ${atNight.toFixed(2)});`,
      )
  }
  material.customProgramCacheKey = () => `post-office-${always}-${atNight}`
  return material
}

/** The contact form's home. Sending a message launches the balloon, and the camera watches it go. */
export default function PostOffice({ attraction }: AttractionProps) {
  const [x, z] = attraction.position
  const flying = useTour('post-office')
  const visit = useParkStore((state) => state.visit)
  const clickable = useClickable(() => visit('post-office'))
  const balloon = useRef<Group>(null)
  const looking = useRef<Vector3 | null>(null)
  const clock = useRef(0)
  const arm = useRef<Group>(null)
  const [outdoors, indoors] = useMemo(() => [litMaterial(0, 0.3), litMaterial(0.5, 0.12)], [])
  const shapes = useMemo(
    () => ({
      building: mergeParts(building),
      room: mergeParts(room),
      clerk: mergeParts(clerk),
      arm: mergeParts(wavingArm),
      balloon: mergeParts(balloonParts),
      signpost: mergeParts(signpost),
    }),
    [],
  )
  useEffect(
    () => () => {
      Object.values(shapes).forEach((shape) => shape.dispose())
      outdoors.dispose()
      indoors.dispose()
    },
    [shapes, outdoors, indoors],
  )

  useEffect(() => {
    clock.current = 0
    looking.current = null
  }, [flying])

  useFrame(({ camera }, rawDelta) => {
    if (!balloon.current) return
    const delta = Math.min(rawDelta, 0.1)
    clock.current += delta
    const time = terrain.uTime.value
    // Waves for a while, then rests.
    const wave = Math.min(Math.max(Math.sin(time * 0.55) * 3, 0), 1)
    arm.current?.rotation.set(0, 0, -2.5 + wave * (2.2 + Math.sin(time * 7) * 0.28))

    // Gathers speed gently, then climbs steadily.
    const t = flying ? Math.max(clock.current - 0.9, 0) : 0
    const rise =
      t < LIFT_OFF_SECONDS ? (CRUISE / (2 * LIFT_OFF_SECONDS)) * t * t : CRUISE * (t - LIFT_OFF_SECONDS / 2)
    const away = Math.min(rise / 12, 1)
    balloon.current.position.set(
      PAD[0] + Math.sin(rise * 0.13) * 1.6 * away,
      PAD[1] + rise + Math.sin(time * 1.4) * 0.09,
      PAD[2] - rise * 0.22,
    )
    balloon.current.rotation.set(0, Math.sin(time * 0.5) * 0.18, Math.sin(time * 1.1) * 0.05)
    balloon.current.visible = rise < GONE
    // Back on its pad, a new balloon swells up.
    balloon.current.scale.setScalar(flying ? 1 : Math.min(clock.current / 0.8, 1) || 0.001)
    if (!flying) return

    const narrow = (camera as PerspectiveCamera).aspect < 1
    balloonAt.copy(balloon.current.position)
    // Aim below the balloon at first, so the caption doesn't cover it.
    balloonAt.set(
      x + balloonAt.x - (narrow ? 0.5 : 1.6) * (1 - away),
      balloonAt.y + 1.1 - away,
      z + balloonAt.z,
    )
    place.set(x + (narrow ? 4.5 : 2.6), 3.6 + away * 1.2, z + (narrow ? 19 : 14.5))
    looking.current ??= camera.getWorldDirection(new Vector3()).multiplyScalar(18).add(camera.position)
    camera.position.lerp(place, 1 - Math.exp(-2.4 * delta))
    looking.current.lerp(balloonAt, 1 - Math.exp(-3 * delta))
    camera.lookAt(looking.current)
  })

  return (
    <RigidBody type="fixed" colliders={false} position={[x, 0, z]}>
      <CuboidCollider
        args={[WIDTH / 2 + 0.7, 2.5, DEPTH / 2 + 0.9]}
        position={[0, 2.5, 0.5]}
        friction={0.1}
      />
      {links.length > 0 && (
        <CylinderCollider args={[1.6, 0.4]} position={[SIGNPOST[0], 1.6, SIGNPOST[2]]} friction={0.1} />
      )}
      <CylinderCollider args={[1.2, 1.1]} position={[PAD[0], 1.2, PAD[2]]} friction={0.1} />
      <group {...clickable}>
        <mesh castShadow receiveShadow geometry={shapes.building} material={outdoors} />
        <mesh geometry={shapes.room} material={indoors} />
        <group position={CLERK}>
          <mesh geometry={shapes.clerk} material={indoors} />
          <group ref={arm} position={SHOULDER} rotation-z={-0.3}>
            <mesh geometry={shapes.arm} material={indoors} />
          </group>
        </group>
        <Merged parts={glowing} glow />
        <mesh geometry={roofTube} material={neon(NEON.pink)} position-z={FRONT + 0.68} />
        <mesh geometry={invitation} material={neon(NEON.teal)} position={[0, EAVES + 0.47, FRONT + 0.12]} />
        <group ref={balloon}>
          <mesh castShadow geometry={shapes.balloon} material={outdoors} />
        </group>
      </group>
      <FlyingLetters />
      {links.length > 0 && (
        <group position={SIGNPOST} rotation-y={0.3}>
          <mesh castShadow geometry={shapes.signpost} material={outdoors} />
          {links.map((link, index) => (
            <LinkSign key={link.text} {...link} y={2.75 - index * 0.72} tilt={index % 2 ? -0.05 : 0.05} />
          ))}
        </group>
      )}
      <SignBoard text={attraction.name} color={attraction.color} position={[0, WALL + RIDGE + 1.35, FRONT]} />
    </RigidBody>
  )
}

/** A board on the signpost. Clicking it opens that page. */
function LinkSign({ text, url, color, y, tilt }: (typeof links)[number] & { y: number; tilt: number }) {
  const clickable = useClickable(() => {
    if (url.startsWith('mailto:')) window.location.href = url
    else window.open(url, '_blank', 'noopener,noreferrer')
  })
  return (
    <group {...clickable} position={[0, y, 0.04]} rotation-z={tilt}>
      <mesh castShadow position-z={-0.05}>
        <boxGeometry args={[2.1, 0.6, 0.09]} />
        <meshStandardMaterial color="#ffc93c" roughness={0.5} />
      </mesh>
      {/* Drawn large and shrunk, so the lettering is sharp up close. */}
      <group scale={0.4}>
        <Sign text={text} width={4.9} height={1.175} color="#ffffff" background={color} brightness={1} />
      </group>
    </group>
  )
}

const LETTERS = 6
const SECONDS_ACROSS = 7
/** From the slot of the pillar box, over the porch, to the counter. */
const mailRoute = new CatmullRomCurve3([
  new Vector3(-3.6, 1.55, FRONT + 1.6),
  new Vector3(-3.3, 2.6, FRONT + 2.1),
  new Vector3(-1.9, 3.1, FRONT + 2),
  new Vector3(-0.7, 2.3, FRONT + 1.8),
  new Vector3(0.1, 1.75, FRONT + 1.2),
  new Vector3(0.35, 1.3, FRONT + 0.3),
])
const letterShape = mergeParts(envelope(0, 0, 0, 0.34))

/** Letters that flutter out of the pillar box and over to the clerk. */
function FlyingLetters() {
  const mesh = useRef<InstancedMesh>(null)
  const helper = useMemo(() => new Object3D(), [])

  useFrame(() => {
    if (!mesh.current) return
    const time = terrain.uTime.value
    for (let letter = 0; letter < LETTERS; letter++) {
      const t = (time / SECONDS_ACROSS + letter / LETTERS) % 1
      mailRoute.getPoint(t, helper.position)
      helper.position.y += Math.sin(time * 3 + letter * 2) * 0.06
      helper.rotation.set(
        Math.sin(time * 2.1 + letter) * 0.45,
        Math.sin(time * 1.3 + letter * 1.7) * 0.7,
        Math.sin(time * 1.7 + letter * 3) * 0.35,
      )
      // Small where it leaves the slot and where it lands.
      helper.scale.setScalar(Math.max(Math.min(t * 8, (1 - t) * 8, 1), 0.001))
      helper.updateMatrix()
      mesh.current.setMatrixAt(letter, helper.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[letterShape, undefined, LETTERS]} frustumCulled={false}>
      <meshStandardMaterial vertexColors roughness={0.6} emissive="#ffffff" emissiveIntensity={0.12} />
    </instancedMesh>
  )
}
