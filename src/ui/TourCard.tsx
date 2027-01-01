import { useEffect, useRef, type ReactNode } from 'react'
import { content } from '../data/content'
import { datesOf } from '../data/dates'
import { useParkStore, type Tour } from '../store/useParkStore'
import { releaseControls } from '../world/state'

const { projects, timeline } = content

const tours: Record<Tour, { label: string; body: ReactNode }> = {
  'zip-line': { label: 'Zip line ride', body: <Zip /> },
  'ferris-wheel': { label: 'Ferris wheel ride', body: <Wheel /> },
  'roller-coaster': { label: 'Ride', body: <Ride /> },
  'post-office': { label: 'Message sent', body: <Launch /> },
  finale: { label: 'Fireworks', body: <Finale /> },
}

/** What visitors read during the rides. */
export function TourCard() {
  const tour = useParkStore((state) => state.tour)
  const endTour = useParkStore((state) => state.endTour)
  const card = useRef<HTMLDivElement>(null)

  useEffect(() => {
    releaseControls()
    // So the keyboard goes straight to the buttons.
    card.current?.querySelector('button')?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // Otherwise the same key press would also close the panel this opens.
      event.preventDefault()
      endTour()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [endTour])

  return (
    <div ref={card} className="tour-card" role="region" aria-label={tour ? tours[tour].label : undefined}>
      {tour && tours[tour].body}
    </div>
  )
}

function Ride() {
  const stop = useParkStore((state) => state.tourStop)
  const endTour = useParkStore((state) => state.endTour)
  const entry = timeline[stop]

  return (
    <>
      <div aria-live="polite">
        {entry ? (
          <div key={entry.id} className="tour-text">
            {datesOf(entry) && <p className="section-muted">{datesOf(entry)}</p>}
            <h2>{entry.title}</h2>
            <p className="section-muted">{entry.organisation}</p>
            <p>{entry.achievement}</p>
          </div>
        ) : (
          <p>[ADD YOUR EXPERIENCE AND EDUCATION]</p>
        )}
      </div>
      <Buttons>
        <button type="button" className="button" onClick={endTour}>
          Skip ride
        </button>
      </Buttons>
    </>
  )
}

function Wheel() {
  const stop = useParkStore((state) => state.tourStop)
  const endTour = useParkStore((state) => state.endTour)
  const project = projects[stop]

  return (
    <>
      <div aria-live="polite">
        {project ? (
          <div key={project.id} className="tour-text">
            <p className="section-muted">
              Project {stop + 1} of {projects.length}. Drag to look around.
            </p>
            <h2>{project.title}</h2>
            <p className="tour-summary">{project.description}</p>
          </div>
        ) : (
          <p>[ADD YOUR PROJECTS]</p>
        )}
      </div>
      <Buttons>
        <button type="button" className="button" onClick={endTour}>
          Get off and see projects
        </button>
      </Buttons>
    </>
  )
}

function Zip() {
  const endTour = useParkStore((state) => state.endTour)
  return (
    <>
      <div role="status" className="tour-text">
        <h2>Hold on!</h2>
        <p>Over the pond and its bridge, to the far shore. Drag to look around.</p>
      </div>
      <Buttons>
        <button type="button" className="button" onClick={endTour}>
          Skip to the end
        </button>
      </Buttons>
    </>
  )
}

function Buttons({ children }: { children: ReactNode }) {
  return <div className="tour-buttons">{children}</div>
}

function Finale() {
  const endTour = useParkStore((state) => state.endTour)
  return (
    <>
      <div role="status" className="tour-text">
        <h2>Your passport is full!</h2>
        <p>You’ve seen the whole park. These are for you.</p>
      </div>
      <Buttons>
        <button type="button" className="button" onClick={endTour}>
          {content.resume ? 'See my resume' : 'Open your passport'}
        </button>
      </Buttons>
    </>
  )
}

function Launch() {
  const endTour = useParkStore((state) => state.endTour)
  return (
    <>
      <div role="status" className="tour-text">
        <h2>Your message is on its way</h2>
        <p>Thank you for writing.</p>
      </div>
      <Buttons>
        <button type="button" className="button" onClick={endTour}>
          Back to the park
        </button>
      </Buttons>
    </>
  )
}
