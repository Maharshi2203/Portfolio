import { useRef, useState } from 'react'
import { useParkStore } from '../store/useParkStore'
import { getGame, ticketsFor, type GameId } from './games'

export interface RoundResult {
  score: number
  tickets: number
  best: number
  isRecord: boolean
}

export interface Round {
  phase: 'ready' | 'playing' | 'over'
  score: number
  secondsLeft: number
  result: RoundResult | null
  start: () => void
  /** Adds points, or takes them away. The score never drops below zero. */
  addPoints: (points: number) => void
  /** Moves the clock on. Returns the exact seconds left. */
  tick: (delta: number) => number
  finish: () => void
}

/** The score, clock and tickets every game shares. */
export function useRound(id: GameId): Round {
  const { seconds } = getGame(id)
  const [phase, setPhase] = useState<Round['phase']>('ready')
  const [score, setScore] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(seconds)
  const [result, setResult] = useState<RoundResult | null>(null)
  // The exact values change every frame, so they live outside React.
  const live = useRef({ playing: false, score: 0, left: seconds })

  return {
    phase,
    score,
    secondsLeft,
    result,
    start() {
      live.current = { playing: true, score: 0, left: seconds }
      setScore(0)
      setSecondsLeft(seconds)
      setResult(null)
      setPhase('playing')
    },
    addPoints(points) {
      if (!live.current.playing) return
      live.current.score = Math.max(live.current.score + points, 0)
      setScore(live.current.score)
    },
    tick(delta) {
      live.current.left = Math.max(live.current.left - delta, 0)
      // React ignores this until the whole number changes.
      setSecondsLeft(Math.ceil(live.current.left))
      return live.current.left
    },
    finish() {
      if (!live.current.playing) return
      live.current.playing = false
      const { bestScores, finishGame } = useParkStore.getState()
      const final = live.current.score
      const previous = bestScores[id] ?? 0
      const tickets = ticketsFor(id, final)
      finishGame(id, final, tickets)
      setResult({ score: final, tickets, best: Math.max(final, previous), isRecord: final > previous })
      setPhase('over')
    },
  }
}
