import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { ConeGeometry, CylinderGeometry, SphereGeometry, type Group } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { playSound } from '../audio/sound'
import { isDriving, useParkStore } from '../store/useParkStore'
import { Merged, type Part } from './Merged'
import { FIND_DISTANCE, secrets, type SecretId } from './secrets'
import { buggy, walker } from './state'
import { terrain } from './terrain'

const ball = new SphereGeometry(1, 20, 14)
const tube = new CylinderGeometry(1, 1, 1, 20)
const box = new RoundedBoxGeometry(1, 1, 1, 2, 0.08)
const hat = new ConeGeometry(1, 1, 20)
type Triple = readonly [number, number, number]
const part = (
  geometry: Part['geometry'],
  color: string,
  position: Triple,
  scale: Triple | number = 1,
  rotation?: Triple,
): Part => ({ geometry, color, position, scale, rotation })

const models: Record<SecretId, Part[]> = {
  gnome: [
    ...[-1, 1].map((side) => part(ball, '#4a3326', [side * 0.09, 0.05, 0.05], [0.08, 0.05, 0.13])),
    part(ball, '#2f5f8f', [0, 0.27, 0], [0.19, 0.24, 0.17]),
    part(tube, '#4a3326', [0, 0.25, 0], [0.193, 0.035, 0.175]),
    part(ball, '#e6b68c', [0, 0.52, 0.02], [0.12, 0.12, 0.11]),
    part(ball, '#e39a7a', [0, 0.52, 0.14], 0.034),
    part(ball, '#f3efe6', [0, 0.42, 0.09], [0.12, 0.15, 0.07]),
    ...[-1, 1].map((side) => part(ball, '#1d1614', [side * 0.045, 0.56, 0.118], 0.013)),
    part(hat, '#c8243f', [0, 0.78, -0.02], [0.135, 0.42, 0.135], [-0.1, 0, 0]),
    // Lantern
    part(tube, '#8a5a3a', [0.27, 0.42, 0.05], [0.015, 0.84, 0.015]),
    part(ball, '#ffd27a', [0.27, 0.74, 0.13], [0.055, 0.07, 0.055]),
  ],
  duck: [
    // A pond with a stone rim
    part(tube, '#3f8f9a', [0, 0.05, 0], [0.95, 0.06, 0.95]),
    ...Array.from({ length: 15 }, (_, index) => {
      const angle = (index / 15) * Math.PI * 2
      return part(
        ball,
        index % 2 ? '#a99c88' : '#c0b49e',
        [Math.sin(angle) * 1, 0.07, Math.cos(angle) * 1],
        [0.24, 0.13, 0.19],
        [0, angle, 0],
      )
    }),
  ],
  capsule: [
    part(ball, '#5d4128', [0, 0, 0], [0.7, 0.13, 0.6]),
    part(box, '#8a5a3a', [0, 0.2, 0], [0.62, 0.34, 0.42], [0.06, 0.4, 0.1]),
    part(box, '#d9a227', [0, 0.385, 0], [0.65, 0.05, 0.45], [0.06, 0.4, 0.1]),
    part(box, '#d9a227', [0.09, 0.24, 0.2], [0.1, 0.12, 0.05], [0.06, 0.4, 0.1]),
    part(tube, '#8a8f98', [0.62, 0.4, 0.2], [0.022, 0.9, 0.022], [0.12, 0, -0.2]),
    part(box, '#8a8f98', [0.53, 0.02, 0.24], [0.2, 0.26, 0.04], [0.12, 0, -0.2]),
  ],
}
const duck: Part[] = [
  part(ball, '#f0b424', [0, 0.08, 0], [0.15, 0.11, 0.21]),
  part(ball, '#f0b424', [0, 0.12, -0.2], [0.06, 0.05, 0.07], [0.6, 0, 0]),
  part(ball, '#f7c53c', [0, 0.25, 0.13], 0.09),
  part(ball, '#e2662c', [0, 0.235, 0.23], [0.045, 0.018, 0.05]),
  ...[-1, 1].map((side) => part(ball, '#1d1614', [side * 0.05, 0.28, 0.195], 0.013)),
]

/** Three small things tucked away in the park. Going right up to one finds it. */
export function Secrets() {
  const floating = useRef<Group>(null)

  useFrame(() => {
    const time = terrain.uTime.value
    floating.current?.position.set(Math.sin(time * 0.35) * 0.5, 0.08, Math.cos(time * 0.35) * 0.5)
    if (floating.current) floating.current.rotation.y = time * 0.35 + Math.PI / 2

    if (!isDriving()) return
    const { mode, secretsFound, findSecret } = useParkStore.getState()
    if (secretsFound.length === secrets.length) return
    const { x, z } = mode === 'walk' ? walker.position : buggy.position
    for (const { id, point } of secrets) {
      if (secretsFound.includes(id) || Math.hypot(point[0] - x, point[1] - z) > FIND_DISTANCE) continue
      findSecret(id)
      playSound('chime')
    }
  })

  return secrets.map(({ id, point }) => (
    <group key={id} position={[point[0], 0, point[1]]} rotation-y={id === 'gnome' ? 2.6 : 0.6}>
      <Merged parts={models[id]} roughness={0.55} />
      {id === 'duck' && (
        <group ref={floating}>
          <Merged parts={duck} roughness={0.2} />
        </group>
      )}
    </group>
  ))
}
