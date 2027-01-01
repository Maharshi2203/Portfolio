import { MathUtils, Vector3, type Camera } from 'three'
import { getAttraction, lamps } from '../data/park'
import { useParkStore } from '../store/useParkStore'
import { isOnGrass } from '../world/planting'
import { buggy, train, walker } from '../world/state'
import { terrain } from '../world/terrain'
import { recordCrowd, recordWaltz } from './music'

type Spot = readonly [x: number, y: number, z: number]
export type SoundName = 'firework' | 'horn' | 'chime' | 'checkpoint' | 'fanfare' | 'whoosh'
export type Engine = ReturnType<typeof createEngine>

const VOLUME = 0.8
/** While a panel is open the park carries on quietly behind it. */
const BEHIND_PANEL = 0.22
const SPEED_OF_SOUND = 340

const at = (id: Parameters<typeof getAttraction>[0], height: number): Spot => {
  const [x, z] = getAttraction(id).position
  return [x, height, z]
}

/**
 * Every sound in the park, made from scratch in the browser. Rides are
 * placed where they stand, so they grow louder as the visitor walks up.
 */
export function createEngine(context: AudioContext) {
  const master = context.createGain()
  master.gain.value = 0
  const limiter = context.createDynamicsCompressor()
  master.connect(limiter).connect(context.destination)

  const noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1

  function filter(type: BiquadFilterType, frequency: number, q = 0.7) {
    const result = context.createBiquadFilter()
    result.type = type
    result.frequency.value = frequency
    result.Q.value = q
    return result
  }
  function gain(value: number) {
    const result = context.createGain()
    result.gain.value = value
    return result
  }
  /** Somewhere in the park. `reach` is how close you stand to hear it at full strength. */
  function place([x, y, z]: Spot, reach: number, fade = 1.5) {
    const panner = new PannerNode(context, {
      panningModel: 'equalpower',
      distanceModel: 'inverse',
      refDistance: reach,
      rolloffFactor: fade,
      positionX: x,
      positionY: y,
      positionZ: z,
    })
    panner.connect(master)
    return panner
  }
  function loop(buffer: AudioBuffer, target: AudioNode) {
    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(target)
    source.start(0, Math.random() * buffer.duration)
  }
  function hum(type: OscillatorType, frequency: number, target: AudioNode) {
    const source = context.createOscillator()
    source.type = type
    source.frequency.value = frequency
    source.connect(target)
    source.start()
    return source
  }
  const glide = (param: AudioParam, value: number, seconds = 0.15) =>
    param.setTargetAtTime(value, context.currentTime, seconds)

  // Fountain: a body of falling water with a bright splash on top.
  const fountain = place([0, 1.4, 0], 4.5, 1.7)
  const pour = filter('bandpass', 720, 0.5)
  const splash = filter('highpass', 3200)
  loop(noise, pour)
  loop(noise, splash)
  pour.connect(gain(0.32)).connect(fountain)
  splash.connect(gain(0.05)).connect(fountain)

  // Ferris wheel: its motor.
  const motor = filter('lowpass', 210)
  hum('sawtooth', 54, motor)
  hum('sawtooth', 81.4, motor)
  motor.connect(gain(0.11)).connect(place(at('ferris-wheel', 3), 6, 2))

  // Coaster: wheels on rails, wherever the train is.
  const rails = place([train.position.x, 2, train.position.z], 7, 1.5)
  const rumble = gain(0)
  const clatter = gain(0)
  const low = filter('lowpass', 170)
  const ring = filter('bandpass', 1300, 1.4)
  loop(noise, low)
  loop(noise, ring)
  low.connect(rumble).connect(rails)
  ring.connect(clatter).connect(rails)

  // Wind in the ears of anyone going fast.
  const wind = gain(0)
  const rush = filter('bandpass', 520, 0.6)
  loop(noise, rush)
  rush.connect(wind).connect(master)

  // The buggy's little engine.
  const engineTone = filter('lowpass', 340)
  const engineVolume = gain(0)
  const pistons = [hum('sawtooth', 40, engineTone), hum('square', 20, engineTone)]
  engineTone.connect(engineVolume).connect(master)

  // Crickets, only at night.
  const crickets = gain(0)
  const chirps = gain(0)
  const trill = context.createOscillator()
  trill.type = 'square'
  trill.frequency.value = 17
  trill.connect(gain(0.5)).connect(chirps.gain)
  trill.start()
  const breaths = context.createOscillator()
  breaths.frequency.value = 0.7
  const breathing = gain(0.6)
  breaths.connect(gain(0.5)).connect(breathing.gain)
  breaths.start()
  hum('sine', 4350, chirps)
  hum('sine', 4790, chirps)
  chirps.connect(breathing).connect(crickets).connect(master)

  // The organ plays from the carousel, and faintly from the lamp-post speakers.
  const organ = gain(0.62)
  organ.connect(place(at('carousel', 3), 8, 1.6))
  const speakers = gain(0.045)
  speakers.connect(master)
  void recordWaltz().then((waltz) => {
    const source = context.createBufferSource()
    source.buffer = waltz
    source.loop = true
    source.connect(organ)
    source.connect(speakers)
    source.start()
  })
  const crowd = gain(0.3)
  crowd.connect(master)
  void recordCrowd().then((chatter) => {
    loop(chatter, crowd)
    loop(chatter, crowd)
  })

  /** A note that fades away, like a bell. */
  function bell(
    frequency: number,
    delay: number,
    length: number,
    loudness: number,
    target: AudioNode,
    type: OscillatorType = 'sine',
  ) {
    const start = context.currentTime + delay
    const source = context.createOscillator()
    source.type = type
    source.frequency.value = frequency
    const fade = context.createGain()
    fade.gain.setValueAtTime(0, start)
    fade.gain.linearRampToValueAtTime(loudness, start + 0.012)
    fade.gain.exponentialRampToValueAtTime(0.0005, start + length)
    source.connect(fade).connect(target)
    source.start(start)
    source.stop(start + length)
  }
  function burst(
    shape: BiquadFilterNode,
    delay: number,
    length: number,
    loudness: number,
    target: AudioNode,
  ) {
    const start = context.currentTime + delay
    const source = context.createBufferSource()
    source.buffer = noise
    source.loop = true
    const fade = context.createGain()
    fade.gain.setValueAtTime(0, start)
    fade.gain.linearRampToValueAtTime(loudness, start + 0.008)
    fade.gain.exponentialRampToValueAtTime(0.0005, start + length)
    source.connect(shape).connect(fade).connect(target)
    source.start(start, Math.random() * 2)
    source.stop(start + length)
  }

  const ears = new Vector3()
  const facing = new Vector3()

  const effects: Record<SoundName, (spot?: Spot) => void> = {
    horn() {
      for (const note of [440, 554]) bell(note, 0, 0.42, 0.14, master, 'triangle')
    },
    chime() {
      ;[784, 988, 1175, 1568].forEach((note, index) => bell(note, index * 0.09, 0.9, 0.11, master))
    },
    checkpoint() {
      bell(880, 0, 0.25, 0.12, master, 'triangle')
      bell(1320, 0.08, 0.35, 0.1, master, 'triangle')
    },
    whoosh() {
      // The pulley singing along its cable, rising and then slowing.
      const hum = filter('bandpass', 900, 3)
      burst(hum, 0.4, 11, 0.22, master)
      hum.frequency.setValueAtTime(500, context.currentTime)
      hum.frequency.linearRampToValueAtTime(1900, context.currentTime + 6)
      hum.frequency.linearRampToValueAtTime(600, context.currentTime + 11.5)
    },
    fanfare() {
      ;[523, 659, 784, 1047].forEach((note, index) =>
        bell(note, index * 0.13, index === 3 ? 1.3 : 0.3, 0.13, master, 'triangle'),
      )
    },
    firework(spot = [0, 40, -90]) {
      // Light arrives first, then the bang.
      const away = Math.hypot(spot[0] - ears.x, spot[1] - ears.y, spot[2] - ears.z)
      const bang = 1.15 + away / SPEED_OF_SOUND
      const sky = place(spot, 70, 1)
      burst(filter('lowpass', 150), bang, 1.5, 1.5, sky)
      burst(filter('bandpass', 700, 0.5), bang, 0.35, 0.3, sky)
      for (let crackle = 0; crackle < 9; crackle++) {
        burst(filter('highpass', 2600), bang + 0.7 + Math.random() * 1.3, 0.05, 0.12, sky)
      }
      setTimeout(() => sky.disconnect(), 6000)
    },
  }

  let on = false
  let sleeping: ReturnType<typeof setTimeout> | undefined
  function setVolume() {
    const panelOpen = useParkStore.getState().overlay !== null
    glide(master.gain, on ? (panelOpen ? BEHIND_PANEL : VOLUME) : 0, 0.18)
  }
  // The park stops drawing behind a panel, so listen for that here rather than in update().
  useParkStore.subscribe((state, before) => {
    if (state.overlay === before.overlay) return
    setVolume()
    if (state.overlay) for (const level of [rumble, clatter, wind, engineVolume]) glide(level.gain, 0)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void context.suspend()
    else if (on) void context.resume()
  })

  let sinceStep = 0
  let nextBird = 2
  let nextGame = 3
  let leftFoot = false

  return {
    setOn(value: boolean) {
      on = value
      clearTimeout(sleeping)
      if (on) void context.resume()
      // Let it fade before stopping the machinery.
      else sleeping = setTimeout(() => void context.suspend(), 900)
      setVolume()
    },
    play(name: SoundName, spot?: Spot) {
      effects[name](spot)
    },
    /** Called once a frame. */
    update(camera: Camera, delta: number) {
      if (!on) return
      const { mode, tour, status } = useParkStore.getState()
      const night = terrain.uNight.value
      camera.getWorldPosition(ears)
      camera.getWorldDirection(facing)
      // In the buggy the camera floats high above, but the ears stay in the seat.
      if (mode === 'buggy' && !tour && status === 'driving') ears.copy(buggy.position).setY(1.5)
      const { listener } = context
      if (listener.positionX) {
        listener.positionX.value = ears.x
        listener.positionY.value = ears.y
        listener.positionZ.value = ears.z
        listener.forwardX.value = facing.x
        listener.forwardY.value = facing.y
        listener.forwardZ.value = facing.z
      } else {
        listener.setPosition(ears.x, ears.y, ears.z)
        listener.setOrientation(facing.x, facing.y, facing.z, 0, 1, 0)
      }

      rails.positionX.value = train.position.x
      rails.positionY.value = train.position.y
      rails.positionZ.value = train.position.z
      const rolling = MathUtils.clamp(train.speed / 12, 0, 1)
      glide(rumble.gain, rolling * 1.5)
      glide(clatter.gain, rolling * 0.14)

      const driving = mode === 'buggy' && !tour && status === 'driving'
      const speed = driving ? Math.abs(buggy.speed) : tour === 'roller-coaster' ? train.speed * 1.7 : 0
      glide(wind.gain, MathUtils.clamp((speed - 5) / 18, 0, 1) * 0.34)
      glide(engineVolume.gain, driving ? 0.05 + Math.min(Math.abs(buggy.speed), 20) * 0.0035 : 0)
      glide(pistons[0].frequency, 40 + Math.abs(buggy.speed) * 5.2, 0.09)
      glide(pistons[1].frequency, 20 + Math.abs(buggy.speed) * 2.6, 0.09)
      glide(crickets.gain, night * 0.012, 0.5)
      // The crowd gathers around the fountain and thins out towards the fence.
      glide(crowd.gain, 0.34 / (1 + Math.max(Math.hypot(ears.x, ears.z) - 12, 0) / 40), 0.4)

      if (mode === 'walk' && !tour && walker.speed > 0.6 && walker.speed < 12) {
        sinceStep += walker.speed * delta
        if (sinceStep > (walker.speed > 6 ? 1.25 : 0.82)) {
          sinceStep = 0
          leftFoot = !leftFoot
          const soft = isOnGrass([walker.position.x, walker.position.z], 0)
          const tone = (soft ? 420 : 900) * (leftFoot ? 1 : 1.12)
          burst(
            filter(soft ? 'lowpass' : 'bandpass', tone, 0.8),
            0,
            soft ? 0.13 : 0.07,
            soft ? 0.1 : 0.13,
            master,
          )
        }
      }

      nextBird -= delta
      if (nextBird < 0) {
        nextBird = 1.5 + Math.random() * 5
        if (night < 0.4) {
          const [x, z] = lamps[Math.floor(Math.random() * lamps.length)]
          const tree = place([x + 6, 6, z + 6], 9, 1.4)
          const pitch = 2300 + Math.random() * 1700
          const notes = 2 + Math.floor(Math.random() * 4)
          for (let index = 0; index < notes; index++) {
            bell(pitch * (1 + Math.random() * 0.25), index * 0.13, 0.1, 0.07, tree)
          }
          setTimeout(() => tree.disconnect(), 2500)
        }
      }
      nextGame -= delta
      if (nextGame < 0) {
        nextGame = 3 + Math.random() * 5
        const stall = place(at('game-zone', 2), 5, 2)
        const root = [523, 587, 659][Math.floor(Math.random() * 3)]
        ;[1, 1.25, 1.5, 2].forEach((step, index) =>
          bell(root * step, index * 0.075, 0.12, 0.05, stall, 'square'),
        )
        setTimeout(() => stall.disconnect(), 2000)
      }
    },
  }
}
