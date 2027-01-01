import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

export type GameId = 'balloon-burst' | 'ring-toss' | 'bug-whack'

export interface GameProps {
  /** Goes back to the list of games. */
  onExit: () => void
}

export interface GameInfo {
  id: GameId
  title: string
  color: string
  blurb: string
  /** How to play with a mouse or finger. */
  how: string
  /** How to play with a keyboard. */
  keys: string
  /** Every round is over within this many seconds. */
  seconds: number
  /** Points needed for one, two and three tickets. */
  goals: readonly [number, number, number]
}

export const games: GameInfo[] = [
  {
    id: 'balloon-burst',
    title: 'Balloon Burst',
    color: '#c8243f',
    blurb: 'Throw darts at the balloons. The gold ones hide a fun fact.',
    how: 'Click or tap a balloon to throw a dart at it. Smaller balloons score more, and gold ones score most.',
    keys: 'Move the target with the arrow keys and throw with Space.',
    seconds: 30,
    goals: [10, 200, 400],
  },
  {
    id: 'ring-toss',
    title: 'Ring Toss',
    color: '#128a8c',
    blurb: 'Five rings, five bottles. Each bottle is labelled with a skill.',
    how: 'Drag the ring back, aim with the dots, then let go. The far bottles score double.',
    keys: 'Aim with the left and right arrows, set the power with up and down, and throw with Space.',
    seconds: 45,
    goals: [10, 40, 60],
  },
  {
    id: 'bug-whack',
    title: 'Bug Whack',
    color: '#8a5bb0',
    blurb: 'Squash the bugs before they ship. Leave the features alone.',
    how: 'Click or tap the red bugs as they pop up. Hitting a green feature costs you points.',
    keys: 'Press the number shown on a square, from 1 to 9.',
    seconds: 30,
    goals: [10, 150, 260],
  },
]

export const getGame = (id: GameId) => games.find((game) => game.id === id)!

/** Tickets earned for a score. */
export const ticketsFor = (id: GameId, score: number) =>
  getGame(id).goals.filter((goal) => score >= goal).length

/** Each game downloads the first time it is opened. */
export const gameComponents: Record<GameId, LazyExoticComponent<ComponentType<GameProps>>> = {
  'balloon-burst': lazy(() => import('./BalloonBurst')),
  'ring-toss': lazy(() => import('./RingToss')),
  'bug-whack': lazy(() => import('./BugWhack')),
}
