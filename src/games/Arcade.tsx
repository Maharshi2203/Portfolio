import { Suspense, useEffect, useRef, useState } from 'react'
import { useParkStore } from '../store/useParkStore'
import { gameComponents, games, type GameId } from './games'
import './games.css'

const isGame = (id: string | null): id is GameId => games.some((game) => game.id === id)

/** The list of games, or the one being played. */
export default function Arcade() {
  const chosenId = useParkStore((state) => state.chosenId)
  const tickets = useParkStore((state) => state.tickets)
  const bestScores = useParkStore((state) => state.bestScores)
  // Clicking a stall in the park opens its game straight away.
  const [open, setOpen] = useState<GameId | null>(isGame(chosenId) ? chosenId : null)
  const lastOpen = useRef<GameId | null>(null)
  const list = useRef<HTMLUListElement>(null)

  // Coming back to the list returns keyboard focus to the game that was open.
  useEffect(() => {
    if (open) lastOpen.current = open
    else if (lastOpen.current) {
      list.current?.querySelector<HTMLButtonElement>(`[data-game="${lastOpen.current}"]`)?.focus()
    }
  }, [open])

  if (open) {
    const Game = gameComponents[open]
    return (
      <Suspense fallback={<p>Setting up the stall…</p>}>
        <Game onExit={() => setOpen(null)} />
      </Suspense>
    )
  }

  return (
    <div className="arcade">
      <p>
        Three quick games, just for fun. Each round takes less than a minute, and good scores win tickets.
      </p>
      <ul className="arcade-list" ref={list}>
        {games.map(({ id, title, color, blurb }) => (
          <li key={id} className="arcade-game" style={{ borderTopColor: color }}>
            <h3>{title}</h3>
            <p>{blurb}</p>
            <p className="arcade-best">
              {bestScores[id] === undefined ? 'Not played yet' : `Best score: ${bestScores[id]}`}
            </p>
            <button type="button" className="button" data-game={id} onClick={() => setOpen(id)}>
              Play<span className="visually-hidden"> {title}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="ticket-row">
        <span className="ticket" data-won aria-hidden />
        <span>
          {tickets} {tickets === 1 ? 'ticket' : 'tickets'} won
        </span>
      </p>
    </div>
  )
}
