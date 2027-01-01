import { useEffect, useRef } from 'react'
import { content } from '../data/content'
import { useParkStore } from '../store/useParkStore'
import { startSound } from '../audio/sound'
import { say } from '../people/speech'
import { ViewLink } from './ViewLink'

/** The two choices in front of the entrance gate. The 3D sign shows the name. */
export function GateScreen() {
  const status = useParkStore((state) => state.status)
  const enterPark = useParkStore((state) => state.enterPark)
  const enterButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (status === 'gate') enterButton.current?.focus()
  }, [status])

  if (status !== 'gate') return null

  const { role, tagline } = content.profile
  return (
    <div className="gate">
      <p className="gate-role">{role}</p>
      <p>{tagline}</p>
      <div className="gate-buttons">
        <button
          ref={enterButton}
          type="button"
          className="button"
          onClick={() => {
            enterPark()
            // Only plays if it was left on last time.
            startSound()
            // Browsers only let a page speak after a click, and this is the first one.
            say(content.greeter.welcome)
          }}
        >
          Enter the Park
        </button>
        <ViewLink to="quick" className="button button-plain">
          Quick View
        </ViewLink>
      </div>
    </div>
  )
}
