import { useFrame } from '@react-three/fiber'
import { CylinderCollider, RigidBody } from '@react-three/rapier'
import { useMemo, useRef } from 'react'
import { CanvasTexture, SRGBColorSpace, TorusGeometry, type Group } from 'three'
import { playSound } from '../audio/sound'
import { LAP_GATES, LAP_GOALS } from '../data/park'
import { isDriving, useParkStore } from '../store/useParkStore'
import { neon, NEON } from './neon'
import { SignBoard } from './SignBoard'
import { buggy, lap } from './state'

const REACH = 5.5
const POST = 3.4
const arch = new TorusGeometry(3.1, 0.13, 8, 40, Math.PI)

/** Black and cream checks, for the start banner. */
function drawChecks() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 32
  const context = canvas.getContext('2d')!
  for (let column = 0; column < 16; column++) {
    for (let row = 0; row < 2; row++) {
      context.fillStyle = (column + row) % 2 ? '#2b2340' : '#fff6e0'
      context.fillRect(column * 16, row * 16, 16, 16)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** A lap around the park's streets. Driving under the start banner begins it. */
export function TimedLap() {
  const lapping = useParkStore((state) => state.lapping)
  const marker = useRef<Group>(null)
  const arrow = useRef<Group>(null)
  const checks = useMemo(drawChecks, [])
  /** The buggy has to leave the start before it can trigger it again. */
  const leftStart = useRef(true)
  const start = LAP_GATES[0]

  useFrame((_, delta) => {
    const { mode, lapping: racing, startLap, finishLap } = useParkStore.getState()
    const { x, z } = buggy.position
    const near = ({ point }: (typeof LAP_GATES)[number]) => Math.hypot(point[0] - x, point[1] - z) < REACH

    if (racing) {
      if (mode !== 'buggy') {
        finishLap(null)
        return
      }
      if (isDriving()) lap.time += Math.min(delta, 0.1)
      if (near(LAP_GATES[lap.next % LAP_GATES.length])) {
        if (lap.next === LAP_GATES.length) {
          leftStart.current = false
          finishLap(lap.time, lap.time < LAP_GOALS.fast ? 3 : lap.time < LAP_GOALS.steady ? 2 : 1)
          playSound('fanfare')
          return
        }
        lap.next++
        playSound('checkpoint')
      }
      const target = LAP_GATES[lap.next % LAP_GATES.length]
      marker.current?.position.set(target.point[0], 0, target.point[1])
      if (marker.current) marker.current.rotation.y = target.heading
      arrow.current?.position.set(x, 3.4, z)
      if (arrow.current) arrow.current.rotation.y = Math.atan2(target.point[0] - x, target.point[1] - z)
      return
    }

    if (!near(start)) leftStart.current = true
    else if (mode === 'buggy' && leftStart.current && isDriving() && buggy.speed > 2) {
      lap.time = 0
      lap.next = 1
      startLap()
      playSound('checkpoint')
    }
  })

  return (
    <>
      <group position={[start.point[0], 0, start.point[1]]} rotation-y={start.heading}>
        <RigidBody type="fixed" colliders={false}>
          {[-POST, POST].map((side) => (
            <CylinderCollider key={side} args={[2, 0.14]} position={[side, 2, 0]} />
          ))}
        </RigidBody>
        {[-POST, POST].map((side) => (
          <mesh key={side} castShadow position={[side, 2.1, 0]}>
            <cylinderGeometry args={[0.09, 0.12, 4.2, 12]} />
            <meshStandardMaterial color="#c8243f" roughness={0.4} />
          </mesh>
        ))}
        <mesh castShadow position={[0, 3.95, 0]}>
          <boxGeometry args={[POST * 2, 0.55, 0.05]} />
          <meshStandardMaterial map={checks} roughness={0.7} />
        </mesh>
        {[0, Math.PI].map((turn) => (
          <group key={turn} rotation-y={turn}>
            <SignBoard text="Timed lap" color="#128a8c" width={3.4} position={[0, 4.95, 0.22]} scale={0.62} />
          </group>
        ))}
      </group>
      {lapping && (
        <>
          <group ref={marker}>
            <mesh geometry={arch} material={neon(NEON.amber)} />
          </group>
          <group ref={arrow}>
            <mesh rotation-x={Math.PI / 2} position-z={0.5}>
              <coneGeometry args={[0.34, 0.95, 4]} />
              <meshStandardMaterial color="#ffc93c" emissive="#ff9d1c" emissiveIntensity={0.8} />
            </mesh>
          </group>
        </>
      )}
    </>
  )
}
