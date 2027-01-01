import { useState } from 'react'
import type { ParkProblem } from '../hooks/webgl'

const messages: Record<ParkProblem, string> = {
  interrupted: 'The 3D park stopped because your graphics card dropped out for a moment.',
  blocked: 'Your browser isn’t allowing 3D right now. This can happen for a while after a graphics problem.',
  error: 'Something went wrong while opening the 3D park.',
}

/** Says why the 3D park isn't showing, and offers another go. */
export function ParkNotice({ problem, onRetry }: { problem: ParkProblem; onRetry: () => void }) {
  const [tried, setTried] = useState(false)

  return (
    <div className="qv-notice">
      <p role="status">
        {messages[problem]}{' '}
        {problem === 'blocked' && tried
          ? 'It’s still blocked. Refresh this page, or close your browser completely and open it again. If that doesn’t help, check that graphics acceleration is on in the browser’s settings.'
          : 'Everything in the park is on this page too.'}
      </p>
      <button
        type="button"
        className="button"
        onClick={() => {
          setTried(true)
          onRetry()
        }}
      >
        Try the 3D park again
      </button>
    </div>
  )
}
