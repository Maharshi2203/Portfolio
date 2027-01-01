import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { lazy, Suspense, useEffect } from 'react'
import { NeutralToneMapping } from 'three'
import { AttractionModel } from '../attractions/AttractionModel'
import { attractions } from '../data/park'
import { Crowd } from '../people/Crowd'
import { Greeter } from '../people/Greeter'
import { stopTalking } from '../people/speech'
import { useParkStore } from '../store/useParkStore'
import { useResolution } from '../hooks/useResolution'
import { Hud } from '../ui/Hud'
import { Buggy } from '../vehicle/Buggy'
import { Trail } from '../vehicle/Trail'
import { Soundscape } from '../audio/Soundscape'
import { Bunting } from './Bunting'
import { ContextWatch } from './ContextWatch'
import { DayNight } from './DayNight'
import { Effects } from './Effects'
import { EntranceGate } from './EntranceGate'
import { Fireworks } from './Fireworks'
import { FollowCamera } from './FollowCamera'
import { Grass } from './Grass'
import { IntroCamera } from './IntroCamera'
import { Ground } from './Ground'
import { Knockables } from './Knockables'
import { Lights } from './Lights'
import { ParkSky } from './ParkSky'
import { Pond } from './Pond'
import { QualityGuard } from './QualityGuard'
import { ReadySignal } from './ReadySignal'
import { Scenery } from './Scenery'
import { Secrets } from './HiddenSecrets'
import { ShadowPacer } from './ShadowPacer'
import { TimedLap } from './TimedLap'
import { Walker } from './Walker'
import { Wind } from './Wind'

const ZipLine = lazy(() => import('../attractions/ZipLine/ZipLine'))

/** Downloads once the gate is up, like the attractions. */
function ZipLineWhenReady() {
  const loading = useParkStore((state) => state.status === 'loading')
  return loading ? null : (
    <Suspense fallback={null}>
      <ZipLine />
    </Suspense>
  )
}

/** Phones smooth edges cheaply in hardware. On computers, Effects does it for less. */
const isPhone = window.matchMedia('(pointer: coarse)').matches

export default function ParkCanvas({ onLost }: { onLost: () => void }) {
  // Panels cover the park, so stop drawing it until they close.
  const paused = useParkStore((state) => state.overlay !== null)
  const quality = useParkStore((state) => state.quality)

  const resolution = useResolution(quality)

  useEffect(
    () => () => {
      stopTalking()
      useParkStore.getState().leavePark()
    },
    [],
  )

  return (
    <>
      <Canvas
        className="park-canvas"
        shadows="percentage"
        dpr={resolution}
        gl={{ antialias: isPhone, toneMapping: NeutralToneMapping, toneMappingExposure: 1.05 }}
        frameloop={paused ? 'demand' : 'always'}
        camera={{ fov: 45, near: 0.5, far: 1000 }}
      >
        <ContextWatch onLost={onLost} />
        <DayNight />
        <ParkSky />
        <Lights />
        <Physics paused={paused}>
          <Ground />
          <Scenery />
          <Pond />
          <ZipLineWhenReady />
          <EntranceGate />
          {attractions.map((attraction) => (
            <AttractionModel key={attraction.id} attraction={attraction} />
          ))}
          <Knockables />
          <TimedLap />
          <Buggy />
          <Walker />
          <Greeter />
          <IntroCamera />
          <FollowCamera />
          <ReadySignal />
        </Physics>
        <Trail />
        <Crowd />
        <Bunting />
        <Secrets />
        <Fireworks />
        <Soundscape />
        <Wind />
        <Grass />
        <QualityGuard />
        <ShadowPacer />
        {!isPhone && <Effects glow={quality === 2} />}
      </Canvas>
      <Hud />
    </>
  )
}
