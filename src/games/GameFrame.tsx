import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useParkStore } from '../store/useParkStore'
import { getGame, type GameId } from './games'
import type { Round } from './useRound'

/** A frantic last tap mustn't press a button on the result card. */
const SETTLE_MS = 700

interface GameFrameProps {
  id: GameId
  round: Round
  onStart: () => void
  onExit: () => void
  /** An extra number beside the score, such as rings left. */
  extra?: { label: string; value: number }
  /** Shown on the result card. */
  resultNote?: ReactNode
  /** Shown under the game while playing. */
  footer?: ReactNode
  children: ReactNode
}

/** The scoreboard, instructions, result card and buttons around every game. */
export function GameFrame({
  id,
  round,
  onStart,
  onExit,
  extra,
  resultNote,
  footer,
  children,
}: GameFrameProps) {
  const game = getGame(id)
  const { phase, result } = round

  return (
    <section className="game" aria-label={game.title}>
      <div className="game-bar">
        <dl className="game-numbers">
          <div>
            <dt>Score</dt>
            <dd data-game-score>{round.score}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd data-low={(phase === 'playing' && round.secondsLeft <= 5) || undefined}>
              {round.secondsLeft}s
            </dd>
          </div>
          {extra && (
            <div>
              <dt>{extra.label}</dt>
              <dd>{extra.value}</dd>
            </div>
          )}
        </dl>
        <button type="button" className="button button-plain" onClick={onExit}>
          {phase === 'playing' ? 'Exit game' : 'All games'}
        </button>
      </div>

      <div className="game-stage">
        <div className="game-play" inert={phase !== 'playing'}>
          {children}
        </div>
        {phase === 'ready' && (
          <div className="game-cover">
            <div className="game-card">
              <h3>{game.title}</h3>
              <p>{game.how}</p>
              <p className="game-keys">Keyboard: {game.keys}</p>
              <button type="button" className="button" onClick={onStart} autoFocus>
                Start
              </button>
            </div>
          </div>
        )}
        {phase === 'over' && result && (
          <div className="game-cover">
            <ResultCard onStart={onStart} onExit={onExit}>
              <p className="game-final">{result.score} points</p>
              <p>
                {result.isRecord ? 'That’s your best score yet.' : `Your best is ${result.best}.`}{' '}
                {result.tickets === 0
                  ? `Score ${game.goals[0]} to win a ticket.`
                  : `You won ${result.tickets} ${result.tickets === 1 ? 'ticket' : 'tickets'}.`}
              </p>
              <TicketRow won={result.tickets} />
              {resultNote}
            </ResultCard>
          </div>
        )}
      </div>
      {footer}
    </section>
  )
}

function ResultCard({
  onStart,
  onExit,
  children,
}: {
  onStart: () => void
  onExit: () => void
  children: ReactNode
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    heading.current?.focus()
    const timer = setTimeout(() => setSettled(true), SETTLE_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="game-card">
      <h3 ref={heading} tabIndex={-1}>
        Round over
      </h3>
      {children}
      <div className="game-actions">
        <button type="button" className="button" onClick={() => settled && onStart()}>
          Play again
        </button>
        <button type="button" className="button button-plain" onClick={() => settled && onExit()}>
          All games
        </button>
      </div>
    </div>
  )
}

function TicketRow({ won }: { won: number }) {
  const total = useParkStore((state) => state.tickets)
  return (
    <p className="ticket-row">
      {[0, 1, 2].map((index) => (
        <span key={index} className="ticket" data-won={index < won || undefined} aria-hidden />
      ))}
      <span>{total} in total</span>
    </p>
  )
}
