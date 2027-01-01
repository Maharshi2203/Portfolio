import { useEffect, type MouseEvent } from 'react'
import { getRoom } from '../attractions/StoryHouse/rooms'
import { getAttraction } from '../data/park'
import { useGamepad } from '../hooks/useGamepad'
import { useInput, visitNearby } from '../hooks/useInput'
import { useParkStore } from '../store/useParkStore'
import { AttractionPanel } from './AttractionPanel'
import { ControlsHint } from './ControlsHint'
import { Greeting } from './Greeting'
import { NavBar } from './NavBar'
import { ParkMap } from './ParkMap'
import { GuideStatus, LapStatus, Notice } from './ParkStatus'
import { Passport } from './Passport'
import { TourCard } from './TourCard'
import { TouchControls } from './TouchControls'
import { TravelFade } from './TravelFade'

/** Everything drawn over the park once the visitor has come through the gate. */
export function Hud() {
  useInput()
  useGamepad()
  const status = useParkStore((state) => state.status)
  const overlay = useParkStore((state) => state.overlay)
  const tour = useParkStore((state) => state.tour)

  if (status === 'intro') {
    return (
      <>
        <Greeting />
        <SkipIntro />
      </>
    )
  }
  if (status !== 'driving') return null
  if (tour) return <TourCard key={tour} />

  return (
    <>
      <NavBar />
      <div className="hud-top">
        <LapStatus />
        <GuideStatus />
        <Notice />
      </div>
      <TouchControls />
      <div className="hud-bottom">
        <Greeting />
        <VisitPrompt />
        <ControlsHint />
      </div>
      <TravelFade />
      {overlay === 'map' && <ParkMap />}
      {overlay === 'passport' && <Passport />}
      {overlay && overlay !== 'map' && overlay !== 'passport' && <AttractionPanel id={overlay} />}
    </>
  )
}

function SkipIntro() {
  const finishIntro = useParkStore((state) => state.finishIntro)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finishIntro()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [finishIntro])

  return (
    <button type="button" className="button button-plain skip-intro" onClick={finishIntro}>
      Skip intro
    </button>
  )
}

/** Mouse clicks leave a button focused, and then Space would press it again instead of braking. */
function releaseFocus(event: MouseEvent<HTMLElement>) {
  if (event.detail > 0) event.currentTarget.blur()
}

function VisitPrompt() {
  const nearby = useParkStore((state) => state.nearby)
  const usingTouch = useParkStore((state) => state.usingTouch)
  const roomId = useParkStore((state) => state.room)
  const attraction = nearby && getAttraction(nearby)
  const room = roomId && getRoom(roomId)
  const name = room ? `${room.name}: ${room.topic}` : attraction?.name
  const action = room ? 'read everything here' : attraction?.action

  return (
    <div aria-live="polite">
      {attraction && (
        <button
          type="button"
          className="prompt"
          onClick={(event) => {
            releaseFocus(event)
            visitNearby()
          }}
        >
          <strong>{name}</strong>
          <span>
            {usingTouch ? (
              'Tap'
            ) : (
              <>
                Press <kbd>E</kbd>
              </>
            )}{' '}
            to {action}
          </span>
        </button>
      )}
    </div>
  )
}
