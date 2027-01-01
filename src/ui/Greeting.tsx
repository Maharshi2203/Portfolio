import { useParkStore } from '../store/useParkStore'

/** The greeter's words, written out only when they aren't being spoken. */
export function Greeting() {
  const saying = useParkStore((state) => state.saying)
  const captioned = useParkStore((state) => state.captioned)

  return (
    <div className="greeting" aria-live="polite">
      {saying && captioned && (
        <div className="greeting-bubble">
          <p>{saying}</p>
        </div>
      )}
    </div>
  )
}
