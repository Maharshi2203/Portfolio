import { useParkStore } from '../store/useParkStore'
import type { Engine, SoundName } from './engine'

type Spot = readonly [x: number, y: number, z: number]

let context: AudioContext | undefined
let loading = false
/** Set once the visitor has turned sound on and the engine has downloaded. */
export const audio: { engine: Engine | null } = { engine: null }

/**
 * Starts the park's sound if the visitor has it turned on. Browsers only
 * allow this after a click or key press, so call it from one.
 */
export function startSound() {
  if (!useParkStore.getState().soundOn) return
  context ??= new AudioContext()
  void context.resume()
  if (audio.engine) {
    audio.engine.setOn(true)
    return
  }
  if (loading) return
  loading = true
  // Kept out of the first download, because most visitors arrive with sound off.
  import('./engine')
    .then(({ createEngine }) => {
      audio.engine = createEngine(context!)
      audio.engine.setOn(useParkStore.getState().soundOn)
    })
    .catch(() => useParkStore.getState().setSoundOn(false))
    .finally(() => (loading = false))
}

export function toggleSound() {
  const { soundOn, setSoundOn } = useParkStore.getState()
  setSoundOn(!soundOn)
  if (soundOn) audio.engine?.setOn(false)
  else startSound()
}

/** Silences the park when the visitor leaves for Quick View. */
export function pauseSound() {
  audio.engine?.setOn(false)
}

/** Carries on after coming back. The first visit has to wait for a click. */
export function resumeSound() {
  if (context) startSound()
}

/** Plays a short sound, from a place in the park or right beside the visitor. Silent when sound is off. */
export function playSound(name: SoundName, spot?: Spot) {
  if (useParkStore.getState().soundOn) audio.engine?.play(name, spot)
}
