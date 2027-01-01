import { useRef, useState } from 'react'
import { content } from '../data/content'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import {
  agePopups,
  CHERRY,
  drawAwning,
  drawPopups,
  drawText,
  fillEllipse,
  INK,
  shuffled,
  TEAL,
  YELLOW,
  type Popup,
} from './drawing'
import { GameFrame } from './GameFrame'
import { getGame, type GameProps } from './games'
import { Stage, useStageSize, type StagePoint, type StageSize } from './Stage'
import { useRound } from './useRound'

interface Balloon {
  id: number
  /** Where it rises from, before swaying. */
  baseX: number
  x: number
  y: number
  radius: number
  speed: number
  sway: number
  phase: number
  color: string
  points: number
  /** Gold balloons carry a fun fact. */
  fact: string | null
}

interface Dart {
  from: StagePoint
  to: StagePoint
  /** The balloon under the pointer when it was thrown. The dart follows it. */
  target: number | null
  age: number
}

interface Shard {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  color: string
}

const COLORS = [CHERRY, TEAL, '#e88a2d', '#8a5bb0', '#3f7fc4']
const SIZES = [
  { radius: 46, points: 10, speed: 95 },
  { radius: 37, points: 20, speed: 130 },
  { radius: 29, points: 30, speed: 165 },
]
const GOLD_POINTS = 50
/** Seconds between balloons, at the start and end of a round. */
const SPAWN_EVERY = [0.72, 0.42]
const FIRST_FACT_AT = 3
const FACT_EVERY = 6
const DART_SECONDS = 0.16
/** How long a dart that missed stays in the board. */
const STUCK_SECONDS = 0.5
/** Extra room around a balloon, for fingers. */
const FORGIVENESS = 12
/** Balloons are a little taller than they are wide. */
const TALL = 1.18
const AWNING = 34
const CROSSHAIR_SPEED = 520

const newWorld = (size: StageSize) => ({
  time: 0,
  nextId: 1,
  untilBalloon: 0,
  untilFact: FIRST_FACT_AT,
  /** Facts still to be found this round. Missed ones go to the back of the queue. */
  facts: shuffled(content.funFacts),
  balloons: [] as Balloon[],
  darts: [] as Dart[],
  shards: [] as Shard[],
  popups: [] as Popup[],
  crosshair: { x: size.width / 2, y: size.height / 2 },
  usingKeys: false,
  held: new Set<string>(),
})

const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']

/** Throw darts at rising balloons for 30 seconds. Gold ones reveal a fun fact. */
export default function BalloonBurst({ onExit }: GameProps) {
  const size = useStageSize()
  const round = useRound('balloon-burst')
  const world = useRef(newWorld(size))
  const [found, setFound] = useState<string[]>([])

  function start() {
    world.current = newWorld(size)
    setFound([])
    round.start()
  }

  function launchBalloon(fact: string | null) {
    const state = world.current
    const kind = fact ? { radius: 40, points: GOLD_POINTS, speed: 105 } : SIZES[Math.floor(Math.random() * 3)]
    const sway = prefersReducedMotion() ? 0 : 8 + Math.random() * 20
    const edge = kind.radius + sway + 8
    const baseX = edge + Math.random() * (size.width - edge * 2)
    state.balloons.push({
      id: state.nextId++,
      baseX,
      x: baseX,
      y: size.height + kind.radius * TALL + 10,
      radius: kind.radius,
      speed: kind.speed * (0.88 + Math.random() * 0.3),
      sway,
      phase: Math.random() * Math.PI * 2,
      color: fact ? YELLOW : COLORS[Math.floor(Math.random() * COLORS.length)],
      points: kind.points,
      fact,
    })
  }

  function throwDart(to: StagePoint) {
    const { balloons, darts } = world.current
    // The last balloon is drawn on top, so it is hit first.
    const target = balloons
      .filter(
        ({ x, y, radius }) =>
          Math.hypot(to.x - x, (to.y - y) / TALL) < radius + FORGIVENESS && y - radius < size.height,
      )
      .at(-1)
    darts.push({
      from: { x: size.width / 2, y: size.height + 30 },
      to: { ...to },
      target: target?.id ?? null,
      age: 0,
    })
  }

  function pop(balloon: Balloon) {
    const state = world.current
    state.balloons = state.balloons.filter((other) => other !== balloon)
    round.addPoints(balloon.points)
    state.popups.push({ text: `+${balloon.points}`, x: balloon.x, y: balloon.y, age: 0, color: INK })
    if (!prefersReducedMotion()) {
      for (let index = 0; index < 9; index++) {
        const angle = (index / 9) * Math.PI * 2 + Math.random() * 0.5
        const speed = 130 + Math.random() * 150
        state.shards.push({
          x: balloon.x,
          y: balloon.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          color: balloon.color,
        })
      }
    }
    if (balloon.fact) {
      const fact = balloon.fact
      setFound((facts) => [...facts, fact])
    }
  }

  function onFrame(delta: number) {
    const state = world.current
    state.time += delta
    const left = round.tick(delta)
    const { seconds } = getGame('balloon-burst')

    state.untilBalloon -= delta
    if (state.untilBalloon <= 0) {
      const progress = 1 - left / seconds
      state.untilBalloon = SPAWN_EVERY[0] + (SPAWN_EVERY[1] - SPAWN_EVERY[0]) * progress
      launchBalloon(null)
    }
    state.untilFact -= delta
    if (state.untilFact <= 0) {
      state.untilFact = FACT_EVERY
      const fact = state.facts.shift()
      if (fact !== undefined) launchBalloon(fact)
    }

    for (const balloon of state.balloons) {
      balloon.y -= balloon.speed * delta
      balloon.x = balloon.baseX + Math.sin(state.time * 1.8 + balloon.phase) * balloon.sway
    }
    state.balloons = state.balloons.filter((balloon) => {
      const gone = balloon.y < -balloon.radius * TALL
      if (gone && balloon.fact) state.facts.push(balloon.fact)
      return !gone
    })

    for (const dart of state.darts) {
      const target = state.balloons.find(({ id }) => id === dart.target)
      const flying = dart.age < DART_SECONDS
      dart.age += delta
      if (flying && target) {
        // Keeps the spot where it was aimed, moving along with the balloon.
        dart.to.y -= target.speed * delta
        if (dart.age >= DART_SECONDS) {
          pop(target)
          dart.age = Infinity
        }
      }
    }
    state.darts = state.darts.filter(({ age }) => age < DART_SECONDS + STUCK_SECONDS)

    for (const shard of state.shards) {
      shard.age += delta
      shard.vy += 620 * delta
      shard.x += shard.vx * delta
      shard.y += shard.vy * delta
    }
    state.shards = state.shards.filter(({ age }) => age < 0.5)
    state.popups = agePopups(state.popups, delta)

    const { crosshair, held } = state
    const step = CROSSHAIR_SPEED * delta
    crosshair.x += ((held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0)) * step
    crosshair.y += ((held.has('ArrowDown') ? 1 : 0) - (held.has('ArrowUp') ? 1 : 0)) * step
    crosshair.x = Math.min(Math.max(crosshair.x, 0), size.width)
    crosshair.y = Math.min(Math.max(crosshair.y, 0), size.height)

    if (left === 0) round.finish()
  }

  function onKey(key: string, down: boolean) {
    const state = world.current
    if (ARROWS.includes(key)) {
      state.usingKeys = true
      if (down) state.held.add(key)
      else state.held.delete(key)
      return true
    }
    if (key !== ' ') return false
    if (down) {
      state.usingKeys = true
      throwDart(state.crosshair)
    }
    return true
  }

  function draw(context: CanvasRenderingContext2D) {
    const { width, height } = size
    const { balloons, darts, shards, popups, crosshair, usingKeys } = world.current

    // Plank wall
    const plank = width / (width > height ? 12 : 7)
    for (let index = 0; index * plank < width; index++) {
      context.fillStyle = index % 2 ? '#ffe9c4' : '#fff0d2'
      context.fillRect(index * plank, 0, plank + 1, height)
    }

    for (const { x, y, radius, color, fact } of balloons) drawBalloon(context, x, y, radius, color, !!fact)
    drawAwning(context, width, AWNING, CHERRY, width > height ? 16 : 9)

    for (const { x, y, age, color } of shards) {
      context.globalAlpha = 1 - age / 0.5
      fillEllipse(context, x, y, 8, 4, color, age * 14)
    }
    context.globalAlpha = 1
    for (const dart of darts) drawDart(context, dart)
    drawPopups(context, popups)
    if (usingKeys) drawCrosshair(context, crosshair)
  }

  const latest = found.at(-1)
  return (
    <GameFrame
      id="balloon-burst"
      round={round}
      onStart={start}
      onExit={onExit}
      resultNote={
        found.length > 0 && (
          <div className="game-facts">
            <h4>{found.length === 1 ? 'You found a fun fact' : `You found ${found.length} fun facts`}</h4>
            <ul>
              {found.map((fact, index) => (
                <li key={index}>{fact}</li>
              ))}
            </ul>
          </div>
        )
      }
      footer={
        content.funFacts.length > 0 && (
          <p className="game-footer" role="status">
            {round.phase === 'over'
              ? ''
              : latest
                ? `Fun fact: ${latest}`
                : 'Pop a gold balloon to find a fun fact.'}
          </p>
        )
      }
    >
      <Stage
        size={size}
        playing={round.phase === 'playing'}
        label={`Balloon Burst. ${getGame('balloon-burst').keys}`}
        onFrame={onFrame}
        draw={draw}
        onKey={onKey}
        onPress={(point) => {
          world.current.usingKeys = false
          world.current.crosshair = { ...point }
          throwDart(point)
        }}
      />
    </GameFrame>
  )
}

function drawBalloon(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  gold: boolean,
) {
  const bottom = y + radius * TALL
  context.strokeStyle = 'rgb(43 35 64 / 0.4)'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(x, bottom)
  context.quadraticCurveTo(x + 9, bottom + radius * 0.5, x - 3, bottom + radius)
  context.stroke()
  context.fillStyle = color
  context.beginPath()
  context.moveTo(x, bottom - 6)
  context.lineTo(x - 8, bottom + 8)
  context.lineTo(x + 8, bottom + 8)
  context.fill()
  fillEllipse(context, x, y, radius, radius * TALL, color)
  fillEllipse(
    context,
    x - radius * 0.36,
    y - radius * 0.5,
    radius * 0.15,
    radius * 0.28,
    'rgb(255 255 255 / 0.55)',
    0.5,
  )
  if (gold) {
    context.strokeStyle = INK
    context.lineWidth = 3
    context.beginPath()
    context.ellipse(x, y, radius, radius * TALL, 0, 0, Math.PI * 2)
    context.stroke()
    drawText(context, '?', x, y + 3, { size: radius * 1.1 })
  }
}

function drawDart(context: CanvasRenderingContext2D, { from, to, age }: Dart) {
  const t = Math.min(age / DART_SECONDS, 1)
  // Shrinks as it flies away from the thrower.
  const scale = 2.2 - t * 1.2
  context.save()
  context.translate(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t)
  context.rotate(Math.atan2(to.y - from.y, to.x - from.x))
  context.scale(scale, scale)
  context.fillStyle = '#7d7690'
  context.fillRect(-12, -1.5, 12, 3)
  context.fillStyle = INK
  context.fillRect(-30, -3, 19, 6)
  context.fillStyle = CHERRY
  context.beginPath()
  context.moveTo(-26, 0)
  context.lineTo(-40, -9)
  context.lineTo(-36, 0)
  context.lineTo(-40, 9)
  context.fill()
  context.restore()
}

function drawCrosshair(context: CanvasRenderingContext2D, { x, y }: StagePoint) {
  context.lineWidth = 4
  context.strokeStyle = INK
  context.beginPath()
  context.arc(x, y, 20, 0, Math.PI * 2)
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    context.moveTo(x + dx * 12, y + dy * 12)
    context.lineTo(x + dx * 30, y + dy * 30)
  }
  context.stroke()
}
