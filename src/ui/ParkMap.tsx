import { useState } from 'react'
import {
  attractions,
  BRIDGE,
  fencePosts,
  FOUNTAIN_RADIUS,
  GATE,
  PLAZA_RADIUS,
  pondShore,
  roads,
  streets,
  ZIP_LINE,
  zipLine,
  type ParkPlace,
  type Point,
} from '../data/park'
import { useParkStore, type Graphics } from '../store/useParkStore'
import { buggy, walker } from '../world/state'
import { startGuide } from '../people/guide'
import { Panel } from './Panel'

/** The area shown, in metres. */
const VIEW = { left: -128, top: -92, width: 260, height: 180 }
const places: ParkPlace[] = [...attractions, zipLine]
const pathOf = (points: readonly Point[]) => `M${points.map((point) => point.join(' ')).join('L')}`

const graphicsChoices: { id: Graphics; label: string }[] = [
  { id: 'auto', label: 'Automatic' },
  { id: 'full', label: 'Full' },
  { id: 'light', label: 'Light' },
]

/** Labels sit just beside each building, so they don't cover the visitor's arrow or the streets. */
const LABEL_NUDGE: Partial<Record<ParkPlace['id'], Point>> = {
  'welcome-booth': [14, 4],
  'story-house': [0, -5],
  carousel: [10, 2],
  'demo-pavilion': [3, -3],
  'ferris-wheel': [2, -7],
  'roller-coaster': [-12, -7],
  'memory-lane': [-3, -6],
  'game-zone': [-4, -5],
  'post-office': [-3, 10],
  'zip-line': [20, -6],
}
function labelSpot({ id, position: [x, z] }: ParkPlace): Point {
  const [right, below] = LABEL_NUDGE[id] ?? [0, 0]
  return [x + right, z + below]
}

const across = (x: number) => `${((x - VIEW.left) / VIEW.width) * 100}%`
const down = (z: number) => `${((z - VIEW.top) / VIEW.height) * 100}%`

/** Top-down map. Choosing an attraction takes the visitor straight there. */
export function ParkMap() {
  const stamps = useParkStore((state) => state.stamps)
  const travelTo = useParkStore((state) => state.travelTo)
  const [guided, setGuided] = useState(false)
  const graphics = useParkStore((state) => state.graphics)
  const setGraphics = useParkStore((state) => state.setGraphics)
  // The park is paused behind the map, so where the visitor was on opening is where they stay.
  const [here] = useState(() => {
    const { position, heading } = useParkStore.getState().mode === 'walk' ? walker : buggy
    return { x: position.x, z: position.z, heading }
  })

  return (
    <Panel title="Park map" wide>
      <div className="map-choices">
        <fieldset className="map-choice">
          <legend>Choose an attraction, and how to get there.</legend>
          <label>
            <input type="radio" name="travel" checked={!guided} onChange={() => setGuided(false)} />
            Go straight there
          </label>
          <label>
            <input type="radio" name="travel" checked={guided} onChange={() => setGuided(true)} />
            Follow the guide
          </label>
        </fieldset>
        <fieldset className="map-choice">
          <legend>Graphics. Light suits slower devices.</legend>
          {graphicsChoices.map(({ id, label }) => (
            <label key={id}>
              <input
                type="radio"
                name="graphics"
                checked={graphics === id}
                onChange={() => setGraphics(id)}
              />
              {label}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="map">
        <svg
          viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.width} ${VIEW.height}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d={`${pathOf(fencePosts)}Z`} fill="#a8cf7f" stroke="#7da657" strokeWidth="1.4" />
          <g stroke="#f6e3bf" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {streets.map(({ points, width }, index) => (
              <path key={index} d={pathOf(points)} strokeWidth={width} />
            ))}
            {/* The walk up to the welcome booth */}
            <path d={pathOf([roads[0].from, roads[0].to])} strokeWidth={roads[0].width} />
          </g>
          <path d={`${pathOf(pondShore)}Z`} fill="#4fa3b0" stroke="#d9c99a" strokeWidth="1.6" />
          <rect
            x={BRIDGE.from}
            y={BRIDGE.z - BRIDGE.halfWidth}
            width={BRIDGE.to - BRIDGE.from}
            height={BRIDGE.halfWidth * 2}
            fill="#a8703f"
            stroke="#fff1d8"
            strokeWidth="0.7"
          />
          <path
            d={`M${ZIP_LINE.top[0]} ${ZIP_LINE.top[2]}L${ZIP_LINE.end[0]} ${ZIP_LINE.end[2]}`}
            stroke="#c8243f"
            strokeWidth="1.2"
            strokeDasharray="3.5 2"
          />
          <circle r={PLAZA_RADIUS} fill="#f6e3bf" />
          <circle r={FOUNTAIN_RADIUS} fill="#128a8c" />
          <rect x={GATE[0] - 9} y={GATE[1] - 2} width={18} height={4} fill="#c8243f" />
          {/* 0 radians faces south, which is down the page. */}
          <g transform={`translate(${here.x} ${here.z}) rotate(${180 - (here.heading * 180) / Math.PI})`}>
            <path d="M0 -6 L4.5 5 L0 2.5 L-4.5 5 Z" fill="#2b2340" stroke="#fff" strokeWidth="1.2" />
          </g>
        </svg>
        <ul>
          {places.map((attraction) => {
            const { id, name, color } = attraction
            const [x, z] = labelSpot(attraction)
            return (
              <li key={id} style={{ left: across(x), top: down(z) }}>
                <button type="button" onClick={() => (guided ? startGuide(id) : travelTo(id))}>
                  <span className="map-pin" style={{ background: color }} />
                  {name}
                  {id !== 'zip-line' && stamps.includes(id) && <span className="map-visited">Visited</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </Panel>
  )
}
