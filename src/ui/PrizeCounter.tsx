import { useParkStore } from '../store/useParkStore'
import { paints } from '../vehicle/paints'
import { secrets } from '../world/secrets'

/** Swaps the tickets won around the park for buggy colours. */
export function PrizeCounter() {
  const tickets = useParkStore((state) => state.tickets)
  const owned = useParkStore((state) => state.paintsOwned)
  const current = useParkStore((state) => state.paint)
  const choosePaint = useParkStore((state) => state.choosePaint)

  return (
    <section>
      <h3>Prize counter</h3>
      <p>
        You have {tickets} {tickets === 1 ? 'ticket' : 'tickets'}. Win more in the game zone, on the timed lap
        and by finding secrets, then swap them for buggy colours.
      </p>
      <ul className="paints">
        {paints.map(({ id, name, color, cost }) => {
          const mine = owned.includes(id)
          const short = !mine && (cost === null || cost > tickets)
          const label = mine
            ? id === current
              ? 'In use'
              : 'Use this'
            : cost === null
              ? `Find all ${secrets.length} secrets`
              : `${cost} tickets`
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={id === current}
                disabled={short}
                onClick={() => choosePaint(id)}
              >
                <span className="paint-pot" style={{ background: color }} />
                <strong>{name}</strong>
                <span>{label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
