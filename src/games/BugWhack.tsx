import { useEffect, useRef, useState } from 'react'
import { GameFrame } from './GameFrame'
import { getGame, type GameProps } from './games'
import { useFrameLoop } from './useFrameLoop'
import { useRound } from './useRound'

/** General coding jokes, not claims about the site's owner. */
const BUGS = [
  'Typo',
  'Null pointer',
  'Off by one',
  'Memory leak',
  'Race condition',
  'Infinite loop',
  'Merge conflict',
  'Missing semicolon',
  'Broken link',
  'Stale cache',
]
const FEATURES = ['Dark mode', 'Search', 'Undo', 'Fast load', 'Alt text', 'Passing test', 'Autosave']

interface Visitor {
  id: number
  kind: 'bug' | 'feature'
  name: string
  hole: number
  /** Seconds until it leaves. */
  left: number
  hit: boolean
}

const HOLES = 9
const BUG_POINTS = 10
const FEATURE_PENALTY = 15
/** Seconds a visitor stays and seconds between visitors, at the start and end of a round. */
const STAY = [1.5, 0.95]
const EVERY = [0.8, 0.46]
const FEATURE_CHANCE = 0.28
/** How long the "squashed" face shows. */
const HIT_SECONDS = 0.4

const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)]
const between = ([from, to]: number[], progress: number) => from + (to - from) * progress

/** Whack-a-mole with a coding twist: hit the bugs, leave the features. */
export default function BugWhack({ onExit }: GameProps) {
  const round = useRound('bug-whack')
  const { seconds } = getGame('bug-whack')
  const playing = round.phase === 'playing'
  const world = useRef({ visitors: [] as Visitor[], nextId: 1, untilNext: 0 })
  const [visitors, setVisitors] = useState<Visitor[]>([])
  const [squashed, setSquashed] = useState(0)

  /** Shows the current visitors. Called only when something changes, not every frame. */
  const show = () => setVisitors(world.current.visitors.map((visitor) => ({ ...visitor })))

  function start() {
    world.current = { visitors: [], nextId: 1, untilNext: 0.4 }
    setSquashed(0)
    show()
    round.start()
  }

  useFrameLoop(playing, (delta) => {
    const state = world.current
    const left = round.tick(delta)
    const progress = 1 - left / seconds
    let changed = false

    for (const visitor of state.visitors) visitor.left -= delta
    const staying = state.visitors.filter((visitor) => visitor.left > 0)
    if (staying.length !== state.visitors.length) {
      state.visitors = staying
      changed = true
    }

    state.untilNext -= delta
    if (state.untilNext <= 0) {
      state.untilNext = between(EVERY, progress)
      const free = Array.from({ length: HOLES }, (_, hole) => hole).filter(
        (hole) => !state.visitors.some((visitor) => visitor.hole === hole),
      )
      if (free.length > 0) {
        const kind = Math.random() < FEATURE_CHANCE ? 'feature' : 'bug'
        state.visitors.push({
          id: state.nextId++,
          kind,
          name: pick(kind === 'bug' ? BUGS : FEATURES),
          hole: pick(free),
          left: between(STAY, progress),
          hit: false,
        })
        changed = true
      }
    }
    if (changed) show()
    if (left === 0) round.finish()
  })

  function whack(hole: number) {
    if (!playing) return
    const visitor = world.current.visitors.find((other) => other.hole === hole && !other.hit)
    if (!visitor) return
    visitor.hit = true
    visitor.left = HIT_SECONDS
    if (visitor.kind === 'bug') {
      round.addPoints(BUG_POINTS)
      setSquashed((count) => count + 1)
    } else {
      round.addPoints(-FEATURE_PENALTY)
    }
    show()
  }

  const latestWhack = useRef(whack)
  useEffect(() => {
    latestWhack.current = whack
  })
  useEffect(() => {
    if (!playing) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (/^[1-9]$/.test(event.key)) latestWhack.current(Number(event.key) - 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [playing])

  return (
    <GameFrame
      id="bug-whack"
      round={round}
      onStart={start}
      onExit={onExit}
      resultNote={
        <p>
          You squashed {squashed} {squashed === 1 ? 'bug' : 'bugs'}.
        </p>
      }
      footer={
        <p className="game-footer">
          Red bug: {BUG_POINTS} points. Green feature: minus {FEATURE_PENALTY}.
        </p>
      }
    >
      <div className="whack-board">
        {Array.from({ length: HOLES }, (_, hole) => {
          const visitor = visitors.find((other) => other.hole === hole)
          return (
            <button
              key={hole}
              type="button"
              className="whack-hole"
              aria-label={`Square ${hole + 1}: ${visitor && !visitor.hit ? `${visitor.kind}, ${visitor.name}` : 'empty'}`}
              onPointerDown={(event) => event.button === 0 && whack(hole)}
              // Pointer presses were already handled; this is for Enter, Space and screen readers.
              onClick={(event) => event.detail === 0 && whack(hole)}
            >
              <span className="whack-number">{hole + 1}</span>
              {visitor && (
                <span
                  key={visitor.id}
                  className="whack-visitor"
                  data-kind={visitor.kind}
                  data-hit={visitor.hit || undefined}
                >
                  {visitor.kind === 'bug' ? <BugFace hit={visitor.hit} /> : <FeatureFace hit={visitor.hit} />}
                  <span className="whack-name">
                    {visitor.hit
                      ? visitor.kind === 'bug'
                        ? `+${BUG_POINTS}`
                        : `−${FEATURE_PENALTY}`
                      : visitor.name}
                  </span>
                </span>
              )}
            </button>
          )
        })}
      </div>
    </GameFrame>
  )
}

const INK = '#2b2340'

/** Two dots, or two crosses once hit. */
function Eyes({ hit, y }: { hit: boolean; y: number }) {
  return [38, 62].map((x) =>
    hit ? (
      <path
        key={x}
        d={`M${x - 5} ${y - 5}l10 10m0-10l-10 10`}
        stroke={INK}
        strokeWidth="4"
        strokeLinecap="round"
      />
    ) : (
      <g key={x}>
        <circle cx={x} cy={y} r="8" fill="#fff" />
        <circle cx={x} cy={y + 1} r="4" fill={INK} />
      </g>
    ),
  )
}

function BugFace({ hit }: { hit: boolean }) {
  return (
    <svg viewBox="0 0 100 84" aria-hidden>
      <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M40 18L30 4M60 18L70 4M20 40L4 32M20 54L3 56M24 66L10 78M80 40l16-8M80 54l17 2M76 66l14 12" />
      </g>
      <ellipse cx="50" cy="50" rx="32" ry="31" fill="#c8243f" />
      <path d="M22 36a32 31 0 0 1 56 0z" fill={INK} />
      <path d="M50 38v43" stroke={INK} strokeWidth="4" />
      <circle cx="35" cy="62" r="5" fill={INK} />
      <circle cx="65" cy="62" r="5" fill={INK} />
      <Eyes hit={hit} y={40} />
    </svg>
  )
}

function FeatureFace({ hit }: { hit: boolean }) {
  return (
    <svg viewBox="0 0 100 84" aria-hidden>
      <rect x="14" y="6" width="72" height="72" rx="20" fill="#2f8f5b" />
      <Eyes hit={hit} y={34} />
      <path
        d={hit ? 'M34 64q16-14 32 0' : 'M32 52q18 18 36 0'}
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}
