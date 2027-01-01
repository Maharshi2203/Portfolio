import { useRef, useState } from 'react'
import { content } from '../data/content'
import {
  agePopups,
  CHERRY,
  CREAM,
  drawAwning,
  drawPopups,
  drawText,
  fillEllipse,
  fillRounded,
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

/** Metres: x is across, y is up and z is away from the thrower. */
interface Place {
  x: number
  y: number
  z: number
}

interface Bottle extends Place {
  label: string
  color: string
  points: number
}

interface Flight extends Place {
  vx: number
  vy: number
  vz: number
}

const RINGS = 5
/** The two shelves. Bottles on the far one score double. */
const FRONT = { y: 0.2, z: 1.8, points: 10 }
const BACK = { y: 0.85, z: 3.6, points: 20 }
const BOTTLE_HEIGHT = 0.9
const BOTTLE_COLORS = [TEAL, '#e88a2d', '#8a5bb0', '#3f7fc4', '#3f8f4f']

const HAND: Place = { x: 0, y: 0.3, z: 0 }
const RING_RADIUS = 0.36
/** How far off-centre a ring can be and still drop over the bottle. */
const CATCH = 0.36
/** Beyond that, but within this, it clinks off the bottle. */
const CLINK = 0.6
const GRAVITY = 9.8
const LIFT = 5.6
/** Metres per second for each unit the ring is dragged. */
const POWER = 0.032
const MAX_PULL = 170
/** A shorter drag than this puts the ring back. */
const MIN_PULL = 18
/** How much of the flight the aiming dots show, in seconds. The rest is up to the player. */
const AIM_SECONDS = 0.6
const KEY_PULL_SPEED = 90

// A simple camera: the eye is this high, this far behind the hand.
const EYE_HEIGHT = 1.9
const EYE_BACK = 3

function project({ x, y, z }: Place, size: StageSize) {
  const wide = size.width > size.height
  // Upright phones zoom out a little, to fit all three front bottles.
  const scale = (wide ? 620 : 540) / (z + EYE_BACK)
  const horizon = wide ? 105 : 170
  return { x: size.width / 2 + x * scale, y: horizon + (EYE_HEIGHT - y) * scale, scale }
}

/** How round a level ring looks from the thrower's eye. */
const flatness = ({ y, z }: Place) => Math.max(Math.abs(EYE_HEIGHT - y) / (z + EYE_BACK), 0.14)

function setUpBottles(): Bottle[] {
  const skills = shuffled(content.skillGroups.flatMap(({ skills }) => skills))
  const places = [
    ...[-1.6, 0, 1.6].map((x) => ({ ...FRONT, x })),
    ...[-1.15, 1.15].map((x) => ({ ...BACK, x })),
  ]
  // With fewer than five skills, some bottles go unlabelled.
  return places.map((place, index) => ({ ...place, label: skills[index] ?? '', color: BOTTLE_COLORS[index] }))
}

const newWorld = () => ({
  bottles: setUpBottles(),
  ringsLeft: RINGS,
  /** How far back the ring is being held, or null when it is at rest. */
  pull: null as StagePoint | null,
  grabbedAt: null as StagePoint | null,
  keyPull: { x: 0, y: 85 },
  usingKeys: false,
  held: new Set<string>(),
  flight: null as Flight | null,
  /** Seconds since the flying ring came to rest on the floor. */
  restingFor: 0,
  /** Rings that landed, by bottle. */
  landed: [] as { bottle: number; drop: number }[],
  popups: [] as Popup[],
})

const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']

function limitPull({ x, y }: StagePoint): StagePoint {
  const length = Math.hypot(x, y)
  const limit = length > MAX_PULL ? MAX_PULL / length : 1
  // Rings only fly forwards.
  return { x: x * limit, y: Math.max(y * limit, 0) }
}

const launch = ({ x, y }: StagePoint): Flight => ({ ...HAND, vx: -x * POWER, vy: LIFT, vz: y * POWER })

/** Drag back and let go to land five rings on bottles labelled with skills. */
export default function RingToss({ onExit }: GameProps) {
  const size = useStageSize()
  const round = useRound('ring-toss')
  const world = useRef<ReturnType<typeof newWorld>>(null)
  world.current ??= newWorld()
  const [ringsLeft, setRingsLeft] = useState(RINGS)
  const [ringed, setRinged] = useState<string[]>([])
  const [message, setMessage] = useState('')

  function start() {
    world.current = newWorld()
    setRingsLeft(RINGS)
    setRinged([])
    setMessage('')
    round.start()
  }

  function toss(pull: StagePoint) {
    const state = world.current!
    if (state.flight || state.ringsLeft === 0) return
    state.ringsLeft -= 1
    state.flight = launch(pull)
    state.restingFor = 0
    setRingsLeft(state.ringsLeft)
  }

  function say(text: string, at: Place, color: string) {
    const { x, y } = project(at, size)
    world.current!.popups.push({ text, x, y: Math.max(y - 24, 70), age: 0, color })
  }

  function land(index: number) {
    const state = world.current!
    const bottle = state.bottles[index]
    state.landed.push({ bottle: index, drop: 0 })
    state.flight = null
    round.addPoints(bottle.points)
    say(`+${bottle.points}`, { ...bottle, y: bottle.y + BOTTLE_HEIGHT }, INK)
    setMessage(bottle.label ? `Landed on ${bottle.label}.` : 'It landed!')
    if (bottle.label) {
      setRinged((labels) => (labels.includes(bottle.label) ? labels : [...labels, bottle.label]))
    }
  }

  function fly(flight: Flight, delta: number) {
    const state = world.current!
    const before = flight.y
    flight.vy -= GRAVITY * delta
    flight.x += flight.vx * delta
    flight.y += flight.vy * delta
    flight.z += flight.vz * delta
    if (flight.vy >= 0) return

    // Rings can only drop over a bottle as they pass its top.
    for (const [index, bottle] of state.bottles.entries()) {
      const top = bottle.y + BOTTLE_HEIGHT
      if (before < top || flight.y > top) continue
      const away = Math.hypot(flight.x - bottle.x, flight.z - bottle.z)
      if (away < CATCH) return land(index)
      if (away < CLINK) {
        // Bounces back the way it came off.
        flight.vx = ((flight.x - bottle.x) / away) * 1.3
        flight.vz = ((flight.z - bottle.z) / away) * 1.3
        flight.vy = 1.6
        setMessage('Clink! So close.')
        return
      }
    }

    const floor = flight.z > BACK.z - 0.75 ? BACK.y : flight.z > FRONT.z - 0.75 ? FRONT.y : 0
    if (flight.y <= floor) {
      flight.y = floor + 0.03
      flight.vx = flight.vy = flight.vz = 0
      state.restingFor = Number.EPSILON
      say('Missed', flight, CHERRY)
    }
  }

  function onFrame(delta: number) {
    const state = world.current!
    const left = round.tick(delta)

    if (state.flight) {
      if (state.restingFor > 0) {
        state.restingFor += delta
        if (state.restingFor > 0.45) state.flight = null
      } else {
        // Small steps, so a slow frame can't carry a ring straight through a bottle.
        const steps = Math.ceil(delta / 0.01)
        for (let step = 0; step < steps && state.flight && state.restingFor === 0; step++) {
          fly(state.flight, delta / steps)
        }
      }
    }
    for (const ring of state.landed) ring.drop = Math.min(ring.drop + delta * 3.5, 1)
    state.popups = agePopups(state.popups, delta)

    const { keyPull, held } = state
    const step = KEY_PULL_SPEED * delta
    // Pulling left aims right, so the keys are the other way around.
    keyPull.x += ((held.has('ArrowLeft') ? 1 : 0) - (held.has('ArrowRight') ? 1 : 0)) * step
    keyPull.y += ((held.has('ArrowUp') ? 1 : 0) - (held.has('ArrowDown') ? 1 : 0)) * step
    keyPull.x = Math.min(Math.max(keyPull.x, -100), 100)
    keyPull.y = Math.min(Math.max(keyPull.y, 30), MAX_PULL)

    const outOfRings = state.ringsLeft === 0 && !state.flight
    const settled = state.popups.length === 0
    // A ring still in the air when time runs out gets to land.
    if ((left === 0 && !state.flight) || (outOfRings && settled)) round.finish()
  }

  function onKey(key: string, down: boolean) {
    const state = world.current!
    if (ARROWS.includes(key)) {
      state.usingKeys = true
      if (down) state.held.add(key)
      else state.held.delete(key)
      return true
    }
    if (key !== ' ') return false
    if (down) {
      if (state.usingKeys) toss(state.keyPull)
      // The first press shows the aim before anything is thrown.
      state.usingKeys = true
    }
    return true
  }

  function draw(context: CanvasRenderingContext2D) {
    const state = world.current!
    const { width, height } = size
    drawStall(context, size)

    // Far bottles first, so nearer ones cover them.
    const order = state.bottles
      .map((_, index) => index)
      .sort((a, b) => state.bottles[b].z - state.bottles[a].z)
    const flight = state.flight
    let flightDrawn = !flight
    for (const index of order) {
      const bottle = state.bottles[index]
      if (flight && !flightDrawn && flight.z > bottle.z) {
        drawRing(context, flight, size)
        flightDrawn = true
      }
      drawBottle(
        context,
        bottle,
        size,
        state.landed.filter((ring) => ring.bottle === index),
      )
    }
    if (flight && !flightDrawn) drawRing(context, flight, size)

    if (state.ringsLeft > 0 && !flight && round.phase !== 'over') {
      const pull = state.pull ?? (state.usingKeys ? state.keyPull : null)
      const hand = project(HAND, size)
      if (pull && Math.hypot(pull.x, pull.y) >= MIN_PULL) drawAim(context, pull, size)
      const at = state.pull ?? { x: 0, y: 0 }
      // A hard pull can go past the bottom edge; the ring stays in sight.
      drawRingShape(
        context,
        hand.x + at.x,
        Math.min(hand.y + at.y, height - 40),
        RING_RADIUS * hand.scale,
        0.42,
      )
      if (!pull) {
        drawText(context, 'Drag back and let go', hand.x, hand.y + 64, { size: 22, outline: CREAM })
      }
    }
    // Rings still to throw
    for (let index = 0; index < state.ringsLeft - (flight ? 0 : 1); index++) {
      drawRingShape(context, 46 + index * 26, height - 30, 24, 0.42)
    }
    drawAwning(context, width, 30, TEAL, width > height ? 16 : 9)
    drawPopups(context, state.popups)
  }

  return (
    <GameFrame
      id="ring-toss"
      round={round}
      onStart={start}
      onExit={onExit}
      extra={{ label: 'Rings', value: ringsLeft }}
      resultNote={ringed.length > 0 && <p>You ringed {ringed.join(', ')}.</p>}
      footer={
        <p className="game-footer" role="status">
          {round.phase === 'over' ? '' : message || 'Near bottles are worth 10 points, far ones 20.'}
        </p>
      }
    >
      <Stage
        size={size}
        playing={round.phase === 'playing'}
        label={`Ring Toss. ${getGame('ring-toss').keys}`}
        onFrame={onFrame}
        draw={draw}
        onKey={onKey}
        onPress={(point) => {
          const state = world.current!
          state.usingKeys = false
          // The drag can start anywhere, which leaves more room on small screens.
          state.grabbedAt = point
          state.pull = { x: 0, y: 0 }
        }}
        onDrag={(point) => {
          const state = world.current!
          if (!state.grabbedAt) return
          state.pull = limitPull({ x: point.x - state.grabbedAt.x, y: point.y - state.grabbedAt.y })
        }}
        onRelease={() => {
          const state = world.current!
          const { pull } = state
          state.pull = state.grabbedAt = null
          if (pull && Math.hypot(pull.x, pull.y) >= MIN_PULL) toss(pull)
        }}
        onCancel={() => {
          const state = world.current!
          state.pull = state.grabbedAt = null
        }}
      />
    </GameFrame>
  )
}

function drawStall(context: CanvasRenderingContext2D, size: StageSize) {
  const { width, height } = size
  context.fillStyle = '#d5eceb'
  context.fillRect(0, 0, width, height)
  const across = (z: number, y: number) => project({ x: 0, y, z }, size).y

  // Two shelves, each a flat top and an upright front.
  const band = (top: number, bottom: number, color: string) => {
    context.fillStyle = color
    context.fillRect(0, top, width, bottom - top + 1)
  }
  const backEdge = BACK.z - 0.45
  const frontEdge = FRONT.z - 0.45
  band(across(BACK.z + 0.6, BACK.y), across(backEdge, BACK.y), '#c98f5e')
  band(across(backEdge, BACK.y), across(backEdge, FRONT.y), '#8a5a3a')
  band(across(backEdge, FRONT.y), across(frontEdge, FRONT.y), '#c98f5e')
  band(across(frontEdge, FRONT.y), across(frontEdge, 0), '#8a5a3a')
  band(across(frontEdge, 0), height, '#ffe9c4')
}

function drawBottle(
  context: CanvasRenderingContext2D,
  bottle: Bottle,
  size: StageSize,
  rings: { drop: number }[],
) {
  const base = project(bottle, size)
  const unit = base.scale * BOTTLE_HEIGHT
  const body = unit * 0.27
  const neck = unit * 0.1
  const top = base.y - unit
  fillEllipse(context, base.x, base.y, body * 1.25, body * 0.4, 'rgb(43 35 64 / 0.22)')

  context.fillStyle = bottle.color
  context.beginPath()
  context.moveTo(base.x - neck, top)
  context.lineTo(base.x + neck, top)
  context.lineTo(base.x + neck, top + unit * 0.3)
  context.quadraticCurveTo(base.x + body, top + unit * 0.42, base.x + body, top + unit * 0.6)
  context.lineTo(base.x + body, base.y - 4)
  context.quadraticCurveTo(base.x, base.y + body * 0.36, base.x - body, base.y - 4)
  context.lineTo(base.x - body, top + unit * 0.6)
  context.quadraticCurveTo(base.x - body, top + unit * 0.42, base.x - neck, top + unit * 0.3)
  context.fill()
  fillRounded(context, base.x - neck * 1.3, top - 4, neck * 2.6, unit * 0.09, 3, YELLOW)
  fillRounded(
    context,
    base.x - body * 0.72,
    top + unit * 0.56,
    body * 0.26,
    unit * 0.32,
    4,
    'rgb(255 255 255 / 0.45)',
  )

  // The name plate hangs on the front of the shelf.
  if (bottle.label) {
    const wide = base.scale * 1.42
    const high = Math.max(base.scale * 0.24, 25)
    const plate = base.y + unit * 0.16
    fillRounded(context, base.x - wide / 2, plate, wide, high, 6, CREAM)
    drawText(context, bottle.label, base.x, plate + high / 2 + 1, { size: high * 0.72, maxWidth: wide - 14 })
  }

  rings.forEach(({ drop }, index) => {
    const rest = 0.4 - index * 0.09
    const y = top + unit * (1 - rest) * drop
    drawRingShape(context, base.x, y, RING_RADIUS * base.scale, flatness(bottle), 'front')
  })
}

function drawRing(context: CanvasRenderingContext2D, place: Place, size: StageSize) {
  const { x, y, scale } = project(place, size)
  drawRingShape(context, x, y, RING_RADIUS * scale, flatness(place))
}

/** Around a bottle only the front half shows; the rest is behind the glass. */
function drawRingShape(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  flat: number,
  part: 'whole' | 'front' = 'whole',
) {
  const [from, to] = part === 'front' ? [-0.35, Math.PI + 0.35] : [0, Math.PI * 2]
  for (const [color, thickness] of [
    [INK, 0.34],
    [CHERRY, 0.24],
  ] as const) {
    context.strokeStyle = color
    context.lineWidth = radius * thickness
    context.beginPath()
    context.ellipse(x, y, radius, radius * flat, 0, from, to)
    context.stroke()
  }
}

function drawAim(context: CanvasRenderingContext2D, pull: StagePoint, size: StageSize) {
  const { vx, vy, vz } = launch(pull)
  for (let time = 0.06; time <= AIM_SECONDS; time += 0.06) {
    const { x, y, scale } = project(
      { x: HAND.x + vx * time, y: HAND.y + vy * time - (GRAVITY / 2) * time * time, z: HAND.z + vz * time },
      size,
    )
    fillEllipse(context, x, y, scale * 0.045, scale * 0.045, INK)
  }
}
