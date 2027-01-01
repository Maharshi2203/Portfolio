import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { content } from './data/content'
import { useView } from './hooks/useView'
import { pageTitle } from './data/pageTitle'
import { rememberInterruption, startingQuality, supportsWebGL, type ParkProblem } from './hooks/webgl'
import { QuickView } from './quickview/QuickView'
import { useParkStore } from './store/useParkStore'
import { GateScreen } from './ui/GateScreen'
import { ParkErrorBoundary } from './ui/ParkErrorBoundary'
import { TicketBooth } from './ui/TicketBooth'

// Loaded separately so Quick View never downloads the 3D code.
const ParkCanvas = lazy(() => import('./world/ParkCanvas'))

export function App() {
  const view = useView()

  useEffect(() => {
    document.title = pageTitle(content.profile, view)
  }, [view])

  return view === 'quick' ? <QuickView /> : <Park />
}

/** The 3D park, or Quick View with a way to try again if the park can't run. */
function Park() {
  const [problem, setProblem] = useState<ParkProblem | null>(() => (supportsWebGL() ? null : 'blocked'))

  const handleLost = useCallback(() => {
    rememberInterruption()
    setProblem('interrupted')
  }, [])
  const handleError = useCallback(() => setProblem('error'), [])

  function retry() {
    // A failed download is remembered until the page reloads.
    if (problem === 'error') {
      window.location.reload()
      return
    }
    if (!supportsWebGL()) {
      setProblem('blocked')
      return
    }
    useParkStore.setState((state) => ({ quality: startingQuality(state.graphics) }))
    setProblem(null)
  }

  if (problem) return <QuickView parkProblem={problem} onRetryPark={retry} />

  return (
    <ParkErrorBoundary onError={handleError}>
      <main className="app">
        <h1 className="visually-hidden">{content.profile.name}</h1>
        <Suspense fallback={null}>
          <ParkCanvas onLost={handleLost} />
        </Suspense>
        <TicketBooth />
        <GateScreen />
      </main>
    </ParkErrorBoundary>
  )
}
