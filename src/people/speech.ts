import { useParkStore } from '../store/useParkStore'

/** Reading time for the caption when there is no voice: about 13 letters a second. */
const readingTime = (text: string) => 1800 + text.length * 75

/** How long a voice may take to start before the words are shown instead. */
const VOICE_WAIT_MS = 2500

let timer: ReturnType<typeof setTimeout> | undefined
let silence: ReturnType<typeof setTimeout> | undefined

const showCaption = () => useParkStore.setState({ captioned: true })

const canSpeak = () => 'speechSynthesis' in window

function finish(text: string) {
  clearTimeout(timer)
  clearTimeout(silence)
  const { saying, setSaying } = useParkStore.getState()
  if (saying === text) setSaying(null)
}

/**
 * The greeter says something out loud with the browser's own voice. If the
 * visitor has muted it, or no voice works, the words are shown instead. Browsers only allow sound after
 * a click or key press, so call this from one.
 */
export function say(text: string) {
  stopTalking()
  const { setSaying, voiceOn } = useParkStore.getState()
  const spoken = voiceOn && canSpeak()
  useParkStore.setState({ captioned: !spoken })
  setSaying(text)
  // Some browsers have no voices installed and never report back.
  timer = setTimeout(() => finish(text), readingTime(text) + (spoken ? 6000 : 0))
  if (!spoken) return
  silence = setTimeout(showCaption, VOICE_WAIT_MS)

  const speech = new SpeechSynthesisUtterance(text)
  speech.lang = 'en'
  const english = speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith('en'))
  // The visitor's own kind of English, if their device has it.
  speech.voice =
    english.find((voice) => voice.lang === navigator.language) ??
    english.find((voice) => voice.default) ??
    english[0] ??
    null
  speech.rate = 0.98
  speech.pitch = 1.02
  speech.onstart = () => clearTimeout(silence)
  speech.onend = () => finish(text)
  // Without a working voice, the caption stays for as long as it takes to read.
  speech.onerror = (event) => {
    if (event.error === 'canceled' || event.error === 'interrupted') return
    clearTimeout(timer)
    clearTimeout(silence)
    showCaption()
    timer = setTimeout(() => finish(text), readingTime(text))
  }
  speechSynthesis.speak(speech)
}

/** Cuts the greeter off, and clears the caption. */
export function stopTalking() {
  clearTimeout(timer)
  clearTimeout(silence)
  if (canSpeak()) speechSynthesis.cancel()
  useParkStore.getState().setSaying(null)
}

/** Turns the voice on or off. A caption being shown stays up long enough to read. */
export function toggleVoice() {
  const { saying, voiceOn, setVoiceOn } = useParkStore.getState()
  setVoiceOn(!voiceOn)
  if (saying) say(saying)
}
