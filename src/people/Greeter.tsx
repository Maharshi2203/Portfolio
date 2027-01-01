import { useFrame } from '@react-three/fiber'
import { CylinderCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useMemo, useRef } from 'react'
import {
  PlaneGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CylinderGeometry,
  LatheGeometry,
  MathUtils,
  MeshStandardMaterial,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  type Group,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { useClickable } from '../attractions/useClickable'
import { content } from '../data/content'
import { GREETER, surfaceHeight } from '../data/park'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import { isDriving, useParkStore } from '../store/useParkStore'
import { Merged, type Part } from '../world/Merged'
import { buggy, walker } from '../world/state'
import { terrain } from '../world/terrain'
import { guide, moveGuide } from './guide'
import { say } from './speech'

const SKIN = '#bb8661'
const SKIN_SHADE = '#a5714e'
const HAIR = '#1d1614'
const STUBBLE = '#7d5740'
const TROUSERS = '#c3ab80'
const SHOES = '#4a3326'

const ball = new SphereGeometry(1, 32, 22)
const box = new RoundedBoxGeometry(1, 1, 1, 3, 0.2)
const tube = (top: number, bottom: number, length: number) => new CylinderGeometry(top, bottom, length, 20)

type Triple = readonly [number, number, number]
const part = (
  geometry: Part['geometry'],
  color: string,
  position: Triple,
  scale: Triple | number = 1,
  rotation?: Triple,
): Part => ({ geometry, color, position, scale, rotation })

const BODY_HEIGHT = 0.9
const HIP = 0.82
const KNEE = 0.47
/** Khaki trousers, from hip to knee and from knee to ankle, and brown shoes. */
const thighs = [-1, 1].map((side): Part[] => [
  part(tube(0.086, 0.078, 0.36), TROUSERS, [side * 0.09, 0.64, 0], [1, 1, 1.02]),
  part(ball, TROUSERS, [side * 0.1, 0.47, 0.004], [0.079, 0.085, 0.084]),
])
const shins = [-1, 1].map((side): Part[] => [
  part(tube(0.077, 0.07, 0.4), TROUSERS, [side * 0.102, 0.27, -0.004], [1, 1, 1.08]),
  // Turn-ups resting on the shoes
  part(tube(0.073, 0.079, 0.06), '#b39c72', [side * 0.102, 0.09, 0], [1, 1, 1.1]),
  part(box, SHOES, [side * 0.107, 0.048, 0.045], [0.105, 0.08, 0.27]),
  part(ball, SHOES, [side * 0.107, 0.052, 0.14], [0.053, 0.046, 0.07]),
  part(box, '#2e211a', [side * 0.107, 0.012, 0.045], [0.112, 0.024, 0.285]),
])

/** Skin and features that never move. Measured from the middle of the head. */
const face: Part[] = [
  part(ball, SKIN, [0, 0.022, -0.006], [0.093, 0.104, 0.102]),
  // Cheeks, jaw and chin
  part(ball, SKIN, [0, -0.032, 0.012], [0.082, 0.082, 0.086]),
  part(ball, SKIN, [0, -0.079, 0.03], [0.05, 0.04, 0.052]),
  // Ears
  ...[-1, 1].flatMap((side) => [
    part(ball, SKIN, [side * 0.094, -0.004, -0.008], [0.014, 0.03, 0.019], [0, side * 0.4, 0]),
    part(ball, SKIN_SHADE, [side * 0.1, -0.004, -0.002], [0.007, 0.018, 0.011], [0, side * 0.4, 0]),
  ]),
  // Nose
  part(ball, SKIN, [0, 0.002, 0.099], [0.011, 0.028, 0.014], [-0.2, 0, 0]),
  part(ball, SKIN, [0, -0.02, 0.107], [0.0165, 0.012, 0.014]),
  ...[-1, 1].map((side) => part(ball, SKIN_SHADE, [side * 0.013, -0.023, 0.101], [0.0085, 0.008, 0.009])),
  // Eyes
  ...[-1, 1].flatMap((side) => [
    part(ball, SKIN_SHADE, [side * 0.035, 0.022, 0.08], [0.021, 0.015, 0.012]),
    part(ball, '#f4ede4', [side * 0.035, 0.021, 0.084], [0.0155, 0.0095, 0.0105]),
    part(ball, '#2b1a10', [side * 0.034, 0.021, 0.0915], [0.0072, 0.0078, 0.0042]),
    part(ball, '#ffffff', [side * 0.034 + 0.0025, 0.024, 0.0952], 0.0014),
    // Upper lid and brow
    part(ball, SKIN, [side * 0.035, 0.0345, 0.0838], [0.0185, 0.0058, 0.0112], [0.25, 0, 0]),
    part(new CapsuleGeometry(0.0046, 0.03, 4, 8), HAIR, [side * 0.036, 0.049, 0.0895], 1, [
      0,
      side * 0.3,
      // Higher in the middle: friendly rather than stern
      Math.PI / 2 - side * 0.05,
    ]),
  ]),
  // Moustache and short beard
  ...[-1, 1].map((side) =>
    part(
      new CapsuleGeometry(0.0038, 0.02, 4, 8),
      '#33241d',
      [side * 0.013, -0.036, 0.1],
      [1, 1, 0.7],
      [0, side * 0.35, Math.PI / 2 - side * 0.1],
    ),
  ),
  // Stubble along the jaw, just proud of the skin, with a fuller patch on the chin
  part(ball, STUBBLE, [0, -0.0505, 0.0095], [0.0815, 0.067, 0.0835]),
  part(ball, STUBBLE, [0, -0.0805, 0.0305], [0.0508, 0.0405, 0.0528]),
  part(ball, '#4a352a', [0, -0.099, 0.05], [0.027, 0.018, 0.031]),
  // Skin around the mouth, clear of the stubble
  part(ball, SKIN, [0, -0.045, 0.058], [0.036, 0.026, 0.0385]),
  // Neck
  part(tube(0.05, 0.058, 0.13), SKIN_SHADE, [0, -0.145, -0.02]),
]

/** Thick dark hair, short at the sides and swept up and across on top. */
const hair: Part[] = [
  // The back and sides, close to the head
  part(
    new SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5),
    HAIR,
    [0, 0.036, -0.018],
    [0.0985, 0.098, 0.102],
    [-0.52, 0, 0],
  ),
  part(ball, HAIR, [0, 0.008, -0.044], [0.0935, 0.082, 0.068]),
  ...[-1, 1].map((side) => part(ball, HAIR, [side * 0.0885, 0.034, 0.014], [0.0085, 0.032, 0.02])),
  // Volume on top, higher on one side
  part(ball, HAIR, [-0.012, 0.106, 0.004], [0.078, 0.042, 0.082], [-0.1, 0, 0.1]),
  part(ball, HAIR, [0.03, 0.1, 0.022], [0.056, 0.038, 0.062], [-0.1, 0, -0.25]),
  // Strands brushed back from the forehead, all leaning the same way
  ...Array.from({ length: 13 }, (_, index) => {
    const t = index / 12 - 0.5
    const rise = 0.114 - t * t * 0.17
    return part(
      new CapsuleGeometry(0.0125, 0.046, 4, 8),
      index % 3 ? HAIR : '#2c221d',
      [t * 0.148 + 0.004, rise, 0.066 - t * t * 0.13],
      1,
      [-0.95 - (index % 2) * 0.16, 0, -0.42 - t * 0.55],
    )
  }),
  ...Array.from({ length: 11 }, (_, index) => {
    const t = index / 10 - 0.5
    return part(
      new CapsuleGeometry(0.0125, 0.06, 4, 8),
      index % 3 ? HAIR : '#2c221d',
      [t * 0.135, 0.138 - t * t * 0.2, 0.026 - (index % 2) * 0.014],
      1,
      [-1.3, 0, -0.5 - t * 0.4],
    )
  }),
]

const finger = new CapsuleGeometry(0.0088, 0.042, 4, 8)
const thumb = new CapsuleGeometry(0.0115, 0.036, 4, 8)
/** Hands hang from the wrist, palm forwards, with the fingers along -y. */
const openHand: Part[] = [
  part(box, SKIN, [0, -0.048, 0], [0.078, 0.088, 0.03]),
  ...[-1.5, -0.5, 0.5, 1.5].map((spot) =>
    part(finger, SKIN, [spot * 0.0195, -0.115 + Math.abs(spot) * 0.006, 0], 1, [0, 0, spot * 0.09]),
  ),
  part(thumb, SKIN, [0.048, -0.052, 0.006], 1, [0, 0, 0.75]),
]
const fist: Part[] = [
  part(box, SKIN, [0, -0.045, 0], [0.05, 0.082, 0.082]),
  ...[-1.5, -0.5, 0.5, 1.5].map((spot) =>
    part(finger, SKIN, [0.022, -0.062, spot * 0.0195], [1.1, 0.75, 1.1], [0, 0, 0.12]),
  ),
  part(thumb, SKIN, [0.004, -0.038, 0.066], [1.05, 1.15, 1.05], [Math.PI / 2, 0, 0]),
]

/** Navy and maroon checks with fine white and teal lines. */
function drawPlaid() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const context = canvas.getContext('2d')!
  context.fillStyle = '#222c44'
  context.fillRect(0, 0, 256, 256)
  const both = (color: string, at: number, wide: number) => {
    context.fillStyle = color
    context.fillRect(at, 0, wide, 256)
    context.fillRect(0, at, 256, wide)
  }
  both('rgb(74 34 50 / 0.42)', 24, 58)
  both('rgb(12 16 28 / 0.6)', 150, 60)
  both('rgb(226 230 236 / 0.75)', 118, 5)
  both('rgb(92 168 186 / 0.8)', 132, 5)
  both('rgb(226 230 236 / 0.35)', 54, 3)
  both('rgb(92 168 186 / 0.35)', 236, 3)
  // The weave
  for (let row = 0; row < 256; row += 2) {
    context.fillStyle = row % 4 ? 'rgb(255 255 255 / 0.035)' : 'rgb(0 0 0 / 0.07)'
    context.fillRect(0, row, 256, 1)
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Wraps the checks around a shape at the same size everywhere. */
function withChecks<T extends LatheGeometry | CylinderGeometry | SphereGeometry>(
  geometry: T,
  across: number,
  down: number,
) {
  const uv = geometry.getAttribute('uv')
  for (let index = 0; index < uv.count; index++)
    uv.setXY(index, uv.getX(index) * across, uv.getY(index) * down)
  return geometry
}

const torso = withChecks(
  new LatheGeometry(
    [
      [0.19, 0.76],
      [0.194, 0.772],
      [0.186, 0.86],
      [0.172, 0.99],
      [0.174, 1.1],
      [0.187, 1.22],
      [0.19, 1.3],
      [0.18, 1.36],
      [0.152, 1.405],
      [0.108, 1.44],
      [0.07, 1.462],
      [0.056, 1.47],
    ].map(([radius, height]) => new Vector2(radius, height)),
    40,
  ),
  7,
  4,
)
const shoulder = withChecks(new SphereGeometry(0.06, 20, 14), 2.6, 1.4)
const upperSleeve = withChecks(new CylinderGeometry(0.0585, 0.049, 0.27, 20), 2.4, 1.7)
const elbow = withChecks(new SphereGeometry(0.0492, 18, 12), 2.4, 1)
const lowerSleeve = withChecks(new CylinderGeometry(0.0488, 0.039, 0.23, 20), 2.2, 1.5)
const cuff = withChecks(new CylinderGeometry(0.0415, 0.0425, 0.045, 20), 2.2, 0.3)
/** Two folded points, open at the throat. */
const collarPoint = withChecks(
  new RoundedBoxGeometry(0.066, 0.05, 0.012, 2, 0.005) as unknown as CylinderGeometry,
  0.6,
  0.5,
)
const collarBand = withChecks(
  new TorusGeometry(0.06, 0.0135, 10, 28, Math.PI * 1.5) as unknown as CylinderGeometry,
  2,
  0.3,
)

/**
 * A crescent laid over the curve of the face, with its corners turned up.
 * `depth` is how far down it opens, and `lift` how far it sits off the skin.
 */
function crescent(halfWidth: number, depth: number, lift: number) {
  const geometry = new PlaneGeometry(2, 1, 20, 4)
  const points = geometry.attributes.position
  for (let index = 0; index < points.count; index++) {
    const across = points.getX(index)
    const down = 0.5 - points.getY(index)
    const x = across * halfWidth
    const y = across * across * 0.0065 - down * depth * (1 - across * across)
    // The skin around the mouth is an ellipsoid, so follow its surface.
    const inside = 1 - (x / 0.036) ** 2 - ((y - 0.003) / 0.026) ** 2
    points.setXYZ(index, x, y, 0.058 + 0.0385 * Math.sqrt(Math.max(inside, 0)) + lift)
  }
  geometry.computeVertexNormals()
  return geometry
}
const grin = crescent(0.0245, 0.0135, 0.001)
const teeth = crescent(0.0215, 0.0075, 0.0018)

/** Shoulder and elbow angles for each pose of the raised arm. */
const POSES = {
  thumbsUp: { x: -0.42, z: 0.12, elbow: -1.75 },
  wave: { x: -0.1, z: -2.35, elbow: 0 },
  walk: { x: 0, z: -0.12, elbow: -0.35 },
}
const UPPER_ARM = 0.285
const FOREARM = 0.27
const NOTICE_DISTANCE = 12
/** Lines said in turn when clicked. */
let nextLine = 0

/** Stands at the gate, turns to face visitors, waves and speaks. Also walks them to rides. */
export function Greeter() {
  const root = useRef<Group>(null)
  const upper = useRef<Group>(null)
  const head = useRef<Group>(null)
  const chest = useRef<Group>(null)
  const mouth = useRef<Group>(null)
  const eyelids = useRef<Group>(null)
  const armShoulder = useRef<Group>(null)
  const armElbow = useRef<Group>(null)
  const open = useRef<Group>(null)
  const closed = useRef<Group>(null)
  const waving = useRef(0)
  const wasSpeaking = useRef(false)
  const jaw = useRef(0)
  const place = useRef<Group>(null)
  const body = useRef<RapierRigidBody>(null)
  const hips = useRef<(Group | null)[]>([])
  const knees = useRef<(Group | null)[]>([])
  const stride = useRef(0)

  const shirt = useMemo(() => new MeshStandardMaterial({ map: drawPlaid(), roughness: 0.88 }), [])
  const clickable = useClickable(() => {
    const lines = content.greeter.lines
    say(lines.length ? lines[nextLine++ % lines.length] : content.greeter.welcome)
  })

  useFrame((_, rawDelta) => {
    if (!root.current || !upper.current || !head.current || !armShoulder.current || !armElbow.current) return
    const delta = Math.min(rawDelta, 0.1)
    const still = prefersReducedMotion()
    const time = terrain.uTime.value
    const { mode, status, saying } = useParkStore.getState()
    const visitor = mode === 'walk' ? walker.position : buggy.position

    const walkingTo = isDriving() ? moveGuide(delta) : null
    place.current?.position.set(guide.x, surfaceHeight(guide.x, guide.z), guide.z)
    body.current?.setNextKinematicTranslation({
      x: guide.x,
      y: guide.away ? -50 : BODY_HEIGHT,
      z: guide.z,
    })
    const pace = walkingTo === null ? 0 : Math.min(guide.speed / 3, 1)
    stride.current += guide.speed * delta * (guide.speed > 5 ? 1.7 : 2.3)
    hips.current.forEach((hip, side) => {
      const phase = stride.current + side * Math.PI
      const knee = knees.current[side]
      if (hip) hip.rotation.x = MathUtils.damp(hip.rotation.x, -Math.sin(phase) * 0.52 * pace, 18, delta)
      // The knee bends while its leg swings forwards.
      if (knee)
        knee.rotation.x = MathUtils.damp(
          knee.rotation.x,
          Math.max(Math.cos(phase), 0) * 0.95 * pace,
          18,
          delta,
        )
    })
    root.current.position.y = Math.abs(Math.cos(stride.current)) * 0.03 * pace

    // Faces the way they walk, or whoever is close, first with the head and then with the body.
    const dx = visitor.x - guide.x
    const dz = visitor.z - guide.z
    const close = Math.hypot(dx, dz) < NOTICE_DISTANCE
    const wanted = walkingTo ?? (close && status !== 'gate' ? Math.atan2(dx, dz) : 0)
    const turn = MathUtils.euclideanModulo(wanted - root.current.rotation.y + Math.PI, Math.PI * 2) - Math.PI
    root.current.rotation.y += turn * (1 - Math.exp(-3.2 * delta))
    head.current.rotation.y = MathUtils.damp(
      head.current.rotation.y,
      MathUtils.clamp(turn, -0.7, 0.7),
      6,
      delta,
    )

    const speaking = saying !== null
    if (speaking && !wasSpeaking.current) waving.current = 3.6
    wasSpeaking.current = speaking
    waving.current = Math.max(waving.current - delta, 0)
    // Waves at people still outside, and for the first moments of a greeting.
    const wave = waving.current > 0 || status === 'gate' || status === 'intro'
    const pose = wave ? POSES.wave : pace > 0.2 ? POSES.walk : POSES.thumbsUp
    const { rotation } = armShoulder.current
    const armSwing = pose === POSES.walk ? Math.sin(stride.current) * 0.5 : 0
    rotation.x = MathUtils.damp(rotation.x, pose.x + armSwing, 9, delta)
    rotation.z = MathUtils.damp(rotation.z, pose.z, 7, delta)
    const swing = wave && !still ? Math.sin(performance.now() * 0.0095) * 0.38 : 0
    armElbow.current.rotation.x = MathUtils.damp(armElbow.current.rotation.x, pose.elbow, 7, delta)
    armElbow.current.rotation.z = MathUtils.damp(
      armElbow.current.rotation.z,
      wave ? -0.5 + swing : pose === POSES.walk ? 0 : 0.55,
      14,
      delta,
    )
    const raised = rotation.z < -1.1
    if (open.current) open.current.visible = raised
    if (closed.current) closed.current.visible = !raised

    // Breathing, small shifts of weight, nods while talking, and blinks.
    if (chest.current) chest.current.scale.z = 1 + Math.sin(time * 1.7) * 0.012
    upper.current.rotation.z = Math.sin(time * 0.6) * 0.012
    head.current.rotation.x = MathUtils.damp(
      head.current.rotation.x,
      speaking && !still ? Math.sin(time * 5.2) * 0.045 - 0.02 : Math.sin(time * 0.9) * 0.012,
      8,
      delta,
    )
    head.current.rotation.z = Math.sin(time * 0.5) * 0.025
    if (eyelids.current) eyelids.current.visible = !still && time % 4.1 < 0.13
    const talk = speaking ? 0.35 + 0.65 * Math.abs(Math.sin(time * 9.3) * Math.sin(time * 5.7 + 1)) : 0
    jaw.current = MathUtils.damp(jaw.current, talk, 22, delta)
    if (mouth.current) mouth.current.scale.y = 1 + jaw.current * 0.6
  })

  return (
    <>
      {/* Solid at the gate. While leading the way they step aside, so nobody gets stuck behind them. */}
      <RigidBody
        ref={body}
        type="kinematicPosition"
        colliders={false}
        position={[GREETER[0], BODY_HEIGHT, GREETER[1]]}
      >
        <CylinderCollider args={[0.9, 0.32]} friction={0.1} />
      </RigidBody>
      <group ref={place}>
        <group ref={root} {...clickable}>
          {[0, 1].map((side) => (
            <group
              key={side}
              position-y={HIP}
              ref={(group) => {
                hips.current[side] = group
              }}
            >
              <group position-y={-HIP}>
                <Merged parts={thighs[side]} roughness={0.85} />
              </group>
              <group
                position-y={KNEE - HIP}
                ref={(group) => {
                  knees.current[side] = group
                }}
              >
                <group position-y={-KNEE}>
                  <Merged parts={shins[side]} roughness={0.85} />
                </group>
              </group>
            </group>
          ))}
          <group ref={upper}>
            <group ref={chest}>
              <mesh castShadow receiveShadow geometry={torso} material={shirt} scale={[1, 1, 0.69]} />
            </group>
            {/* Buttons down the front */}
            {[0.86, 0.95, 1.04, 1.13, 1.22, 1.31].map((y) => (
              <mesh
                key={y}
                position={[0, y, 0.127 + Math.max(y - 1.1, 0) * 0.03 + Math.max(0.95 - y, 0) * 0.06]}
              >
                <sphereGeometry args={[0.0058, 10, 8]} />
                <meshStandardMaterial color="#dfe3ea" roughness={0.4} />
              </mesh>
            ))}
            <mesh
              castShadow
              geometry={collarBand}
              material={shirt}
              position={[0, 1.476, -0.006]}
              rotation={[Math.PI / 2 + 0.2, 0, Math.PI * 0.75]}
              scale={[1, 1, 1.9]}
            />
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                castShadow
                geometry={collarPoint}
                material={shirt}
                position={[side * 0.042, 1.452, 0.056]}
                rotation={[-0.55, side * 0.5, side * -0.75]}
              />
            ))}
            <mesh position={[0, 1.452, 0.044]} scale={[0.026, 0.04, 0.02]}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshStandardMaterial color={SKIN_SHADE} roughness={0.62} />
            </mesh>

            <group ref={head} position={[0, 1.645, 0.01]}>
              <Merged parts={face} roughness={0.62} />
              <Merged parts={hair} roughness={0.5} />
              {/* A broad smile, which opens further with each word */}
              <group ref={mouth} position={[0, -0.048, 0]}>
                <mesh geometry={grin}>
                  <meshStandardMaterial color="#5b2a26" roughness={0.6} />
                </mesh>
                <mesh geometry={teeth}>
                  <meshStandardMaterial color="#fbf5ea" roughness={0.4} />
                </mesh>
              </group>
              <group ref={eyelids} visible={false}>
                {[-0.035, 0.035].map((x) => (
                  <mesh key={x} position={[x, 0.021, 0.0855]} scale={[0.0175, 0.0115, 0.0118]}>
                    <sphereGeometry args={[1, 16, 10]} />
                    <meshStandardMaterial color={SKIN} roughness={0.62} />
                  </mesh>
                ))}
              </group>
            </group>

            {/* The arm that waves and gives a thumbs up */}
            <group ref={armShoulder} position={[-0.183, 1.352, 0]} rotation={[POSES.wave.x, 0, POSES.wave.z]}>
              <Sleeve material={shirt} />
              <group ref={armElbow} position={[0, -UPPER_ARM, 0]}>
                <Forearm material={shirt} />
                <group position={[0, -FOREARM, 0]}>
                  <group ref={open}>
                    <Merged parts={openHand} roughness={0.62} />
                  </group>
                  <group ref={closed} visible={false}>
                    <Merged parts={fist} roughness={0.62} />
                  </group>
                </group>
              </group>
            </group>
            {/* The other hand rests in a pocket */}
            <group position={[0.183, 1.352, 0]} rotation={[0.24, 0, 0.3]}>
              <Sleeve material={shirt} />
              <group position={[0, -UPPER_ARM, 0]} rotation={[-0.42, 0, -0.62]}>
                <Forearm material={shirt} />
              </group>
            </group>
          </group>
        </group>
      </group>
    </>
  )
}

function Sleeve({ material }: { material: MeshStandardMaterial }) {
  return (
    <>
      <mesh castShadow geometry={shoulder} material={material} />
      <mesh castShadow geometry={upperSleeve} material={material} position={[0, -0.145, 0]} />
      <mesh castShadow geometry={elbow} material={material} position={[0, -UPPER_ARM, 0]} />
    </>
  )
}

function Forearm({ material }: { material: MeshStandardMaterial }) {
  return (
    <>
      <mesh castShadow geometry={lowerSleeve} material={material} position={[0, -0.12, 0]} />
      <mesh castShadow geometry={cuff} material={material} position={[0, -0.245, 0]} />
    </>
  )
}
