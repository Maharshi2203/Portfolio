/**
 * "Round and Round", an original waltz written for this park, played by a
 * fairground organ made of plain sine waves. Notes are [MIDI number, beats].
 */
type Tune = readonly (readonly [note: number, beats: number])[]

const FIRST: Tune = [
  [74, 2], [71, 1], [67, 2], [71, 1], [72, 1], [76, 1], [74, 1], [71, 3],
  [69, 2], [72, 1], [66, 2], [69, 1], [67, 1], [69, 1], [71, 1], [74, 3],
] // prettier-ignore
const ANSWER: Tune = [
  [74, 2], [71, 1], [67, 2], [71, 1], [72, 1], [76, 1], [79, 1], [76, 3],
  [74, 1], [72, 1], [69, 1], [66, 2], [69, 1], [67, 3], [67, 2], [0, 1],
] // prettier-ignore
const MIDDLE: Tune = [
  [71, 1], [72, 1], [74, 1], [76, 2], [72, 1], [69, 1], [71, 1], [72, 1], [74, 2], [71, 1],
  [67, 1], [69, 1], [71, 1], [72, 2], [69, 1], [66, 1], [67, 1], [69, 1], [74, 3],
] // prettier-ignore

const G = [43, 59, 62]
const C = [48, 60, 64]
const D = [50, 60, 66]
const EM = [52, 59, 67]
const AM = [45, 60, 64]
const MELODY = [...FIRST, ...ANSWER, ...MIDDLE, ...ANSWER]
/** One chord to a bar: a low note, then two higher ones. */
const CHORDS = [
  [G, G, C, G, D, D, G, D],
  [G, G, C, C, D, D, G, G],
  [G, C, AM, G, EM, AM, D, D],
  [G, G, C, C, D, D, G, G],
].flat()

const BEAT = 60 / 152
const RATE = 24_000
const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12)

/** Works the tune out ahead of time, away from the main thread, as a loop. */
export function recordWaltz(): Promise<AudioBuffer> {
  const seconds = CHORDS.length * 3 * BEAT
  const studio = new OfflineAudioContext(1, Math.round(seconds * RATE), RATE)
  const flute = studio.createPeriodicWave(
    new Float32Array(7),
    new Float32Array([0, 1, 0.45, 0.2, 0.22, 0.05, 0.1]),
  )
  const reed = studio.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, 0.3, 0.3, 0.08, 0.1]))

  function play(note: number, at: number, length: number, loudness: number, wave: PeriodicWave) {
    const pipe = studio.createOscillator()
    pipe.setPeriodicWave(wave)
    pipe.frequency.value = frequency(note)
    // Organ pipes are never perfectly in tune.
    pipe.detune.value = ((note * 7) % 9) - 4
    const air = studio.createGain()
    air.gain.setValueAtTime(0, at)
    air.gain.linearRampToValueAtTime(loudness, at + 0.025)
    air.gain.setValueAtTime(loudness, Math.max(at + length - 0.07, at + 0.03))
    air.gain.linearRampToValueAtTime(0, at + length)
    pipe.connect(air).connect(studio.destination)
    pipe.start(at)
    pipe.stop(at + length)
  }

  let beat = 0
  for (const [note, beats] of MELODY) {
    if (note) {
      play(note, beat * BEAT, beats * BEAT * 0.94, 0.17, flute)
      play(note + 12, beat * BEAT, beats * BEAT * 0.9, 0.045, flute)
    }
    beat += beats
  }
  CHORDS.forEach(([low, ...high], bar) => {
    const at = bar * 3 * BEAT
    play(low, at, BEAT * 0.8, 0.17, reed)
    for (const later of [1, 2]) for (const note of high) play(note, at + later * BEAT, BEAT * 0.4, 0.06, reed)
  })
  return studio.startRendering()
}

/** A crowd chatting some way off: many voices, each a buzz shaped by a changing mouth. No words. */
export function recordCrowd(): Promise<AudioBuffer> {
  const seconds = 12
  const studio = new OfflineAudioContext(1, seconds * RATE, RATE)
  const room = studio.createBiquadFilter()
  room.type = 'lowpass'
  room.frequency.value = 1500
  room.connect(studio.destination)
  for (let person = 0; person < 16; person++) {
    const voice = studio.createOscillator()
    voice.type = 'sawtooth'
    const pitch = 105 + Math.random() * 130
    const mouth = studio.createBiquadFilter()
    mouth.type = 'bandpass'
    mouth.Q.value = 3.5
    const loudness = studio.createGain()
    loudness.gain.value = 0
    let at = 0.1 + Math.random() * 1.5
    while (at < seconds - 0.6) {
      const syllables = 3 + Math.floor(Math.random() * 9)
      for (let index = 0; index < syllables && at < seconds - 0.4; index++) {
        const length = 0.11 + Math.random() * 0.13
        voice.frequency.setTargetAtTime(
          pitch * (1.12 - (index / syllables) * 0.22 + Math.random() * 0.1),
          at,
          0.04,
        )
        mouth.frequency.setTargetAtTime(380 + Math.random() * 900, at, 0.03)
        loudness.gain.setTargetAtTime(0.05 + Math.random() * 0.06, at, 0.02)
        loudness.gain.setTargetAtTime(0, at + length * 0.7, 0.025)
        at += length
      }
      at += 0.5 + Math.random() * 2.2
    }
    voice.connect(mouth).connect(loudness).connect(room)
    voice.start()
  }
  return studio.startRendering()
}
