import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { DynamicDrawUsage, Object3D, PlaneGeometry, type InstancedMesh } from 'three'
import { buggy } from '../world/state'
import { TRACK, WHEELBASE } from './BuggyModel'

const TRACKS = 360
const TRACK_SPACING = 0.34
const PUFFS = 44
const PUFF_SECONDS = 0.75

const trackGeometry = new PlaneGeometry(0.22, 0.4).rotateX(-Math.PI / 2)
const helper = new Object3D()

/** Tyre marks and dust left behind the back wheels. */
export function Trail() {
  const tracks = useRef<InstancedMesh>(null)
  const puffs = useRef<InstancedMesh>(null)
  const nextTrack = useRef(0)
  const nextPuff = useRef(0)
  const sinceTrack = useRef(0)
  const dust = useRef(Array.from({ length: PUFFS }, () => ({ x: 0, y: 0, z: 0, age: PUFF_SECONDS, size: 0 })))

  useFrame((_, rawDelta) => {
    if (!tracks.current || !puffs.current) return
    const delta = Math.min(rawDelta, 0.1)
    const speed = Math.abs(buggy.speed)
    const sin = Math.sin(buggy.heading)
    const cos = Math.cos(buggy.heading)

    sinceTrack.current += speed * delta
    if (buggy.grounded && buggy.position.y < 1 && sinceTrack.current > TRACK_SPACING) {
      sinceTrack.current = 0
      for (const side of [-TRACK, TRACK]) {
        const x = buggy.position.x + cos * side - sin * WHEELBASE
        const z = buggy.position.z - sin * side - cos * WHEELBASE
        helper.position.set(x, 0.035, z)
        helper.rotation.set(0, buggy.heading, 0)
        helper.scale.setScalar(1)
        helper.updateMatrix()
        tracks.current.setMatrixAt(nextTrack.current, helper.matrix)
        nextTrack.current = (nextTrack.current + 1) % TRACKS

        if (speed > 6) {
          const puff = dust.current[nextPuff.current]
          Object.assign(puff, { x, y: 0.2, z, age: 0, size: 0.12 + Math.random() * 0.1 + speed * 0.008 })
          nextPuff.current = (nextPuff.current + 1) % PUFFS
        }
      }
      tracks.current.instanceMatrix.needsUpdate = true
    }

    dust.current.forEach((puff, index) => {
      puff.age = Math.min(puff.age + delta, PUFF_SECONDS)
      const life = puff.age / PUFF_SECONDS
      helper.position.set(puff.x, puff.y + life * 0.7, puff.z)
      helper.rotation.set(index, index * 2, 0)
      helper.scale.setScalar(puff.size * Math.sin(Math.sqrt(life) * Math.PI) * 1.6)
      helper.updateMatrix()
      puffs.current!.setMatrixAt(index, helper.matrix)
    })
    puffs.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh
        ref={(mesh) => {
          tracks.current = mesh
          mesh?.instanceMatrix.setUsage(DynamicDrawUsage)
        }}
        args={[trackGeometry, undefined, TRACKS]}
        frustumCulled={false}
        renderOrder={1}
      >
        <meshBasicMaterial color="#4a2a3a" transparent opacity={0.16} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={puffs} args={[undefined, undefined, PUFFS]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshLambertMaterial color="#f3d3a2" transparent opacity={0.55} depthWrite={false} />
      </instancedMesh>
    </>
  )
}
