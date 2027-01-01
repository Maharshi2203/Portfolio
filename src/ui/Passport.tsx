import { content } from '../data/content'
import { attractions } from '../data/park'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import { secrets } from '../world/secrets'
import { useParkStore } from '../store/useParkStore'
import { Panel } from './Panel'
import { Stamp } from './Stamp'

/** Shows which attractions have been visited. A full passport reveals the resume. */
export function Passport() {
  const stamps = useParkStore((state) => state.stamps)
  const clearStamps = useParkStore((state) => state.clearStamps)
  const full = stamps.length === attractions.length
  const startTour = useParkStore((state) => state.startTour)
  const tickets = useParkStore((state) => state.tickets)
  const found = useParkStore((state) => state.secretsFound)
  const bestLap = useParkStore((state) => state.bestLap)

  return (
    <Panel title="Park passport" color="#c8243f">
      <p className="passport-status">
        {full
          ? 'You’ve visited every attraction. Thank you for exploring!'
          : `${stamps.length} of ${attractions.length} stamps. Visit every attraction to fill your passport.`}
      </p>
      {full && (
        <p className="passport-status">
          {content.resume ? (
            <a className="button" href={content.resume} download>
              Download my resume
            </a>
          ) : (
            '[ADD YOUR RESUME PDF]'
          )}{' '}
          {!prefersReducedMotion() && (
            <button type="button" className="button button-plain" onClick={() => startTour('finale')}>
              Watch the fireworks
            </button>
          )}
        </p>
      )}
      <ul className="passport-page">
        {attractions.map(({ id, name, color }) => (
          <li key={id}>
            {stamps.includes(id) ? (
              <Stamp name={name} color={color} />
            ) : (
              <div className="stamp stamp-empty">
                <span>
                  {name}
                  <span className="visually-hidden">, not visited yet</span>
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
      <h3>Tickets and records</h3>
      <p className="passport-status">
        {tickets} {tickets === 1 ? 'ticket' : 'tickets'} to spend at the welcome booth.{' '}
        {bestLap === null
          ? 'No lap time yet: drive under the Timed lap banner to set one.'
          : `Your fastest lap is ${bestLap.toFixed(1)} seconds.`}
      </p>
      <h3>
        Hidden secrets: {found.length} of {secrets.length}
      </h3>
      <ul className="secrets">
        {secrets.map(({ id, name, clue }) => (
          <li key={id}>
            <strong>{found.includes(id) ? name : 'Not found yet'}</strong> {!found.includes(id) && clue}
          </li>
        ))}
      </ul>
      {stamps.length > 0 && (
        <button type="button" className="link-button" onClick={clearStamps}>
          Start a new passport
        </button>
      )}
    </Panel>
  )
}
