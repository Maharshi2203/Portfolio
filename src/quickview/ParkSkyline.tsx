import { useRef } from 'react'
import { useCoaster } from './useCoaster'

const INK = '#2b2340'
const COLORS = ['#c8243f', '#ffc93c', '#128a8c', '#ffffff']
const GROUND = 400

/** One long ride: small hills, the lift, the big drop, a loop and out past the Ferris wheel. */
const TRACK =
  'M-140 352 C-40 352 60 322 150 322 S270 354 350 354 S560 110 655 110 S760 354 850 354 L880 354 ' +
  'A64 64 0 1 0 880 226 A64 64 0 1 0 880 354 L920 354 C1010 354 1060 318 1130 318 S1260 354 1340 354 L1600 354'
const POSTS = [
  [30, 334],
  [150, 322],
  [270, 342],
  [400, 331],
  [460, 273],
  [520, 206],
  [580, 147],
  [655, 110],
  [725, 168],
  [780, 290],
  [1010, 342],
  [1130, 318],
  [1250, 341],
] as const
const CARS = [0, 1, 2, 3]

const WHEEL = { x: 1130, y: 190, radius: 132 }
const CABINS = Array.from({ length: 12 }, (_, index) => {
  const angle = (index / 12) * Math.PI * 2
  return {
    x: Math.cos(angle) * WHEEL.radius,
    y: Math.sin(angle) * WHEEL.radius,
    color: COLORS[index % COLORS.length],
  }
})

const BALLOONS = [
  { x: 740, color: '#c8243f', seconds: 19, delay: -4 },
  { x: 965, color: '#ffc93c', seconds: 23, delay: -15 },
  { x: 1290, color: '#128a8c', seconds: 21, delay: -9 },
  { x: 1395, color: '#c8243f', seconds: 26, delay: -20 },
]
const CLOUDS = [
  { y: -150, scale: 1.1, seconds: 95, delay: -60 },
  { y: -40, scale: 0.75, seconds: 120, delay: -25 },
  { y: 40, scale: 0.6, seconds: 140, delay: -112 },
]
const TREES = [
  [-20, 1],
  [225, 0.8],
  [265, 1.1],
  [600, 0.9],
  [965, 0.8],
  [1425, 1.2],
] as const

/** Decorative moving drawing of the park for the top of Quick View. Balloons pop when clicked. */
export function ParkSkyline({ moving }: { moving: boolean }) {
  const track = useRef<SVGPathElement>(null)
  const train = useRef<SVGGElement>(null)
  useCoaster(track, train, moving)

  return (
    <svg className="qv-skyline" viewBox={`0 0 1440 ${GROUND}`} aria-hidden="true">
      <circle cx="830" cy="300" r="150" fill="#fff3cf" opacity="0.45" />
      <circle cx="830" cy="300" r="95" fill="#fff3cf" opacity="0.8" />

      {CLOUDS.map(({ y, scale, seconds, delay }) => (
        <g key={y} transform={`translate(0 ${y}) scale(${scale})`}>
          <path
            className="qv-cloud"
            style={{ animationDuration: `${seconds}s`, animationDelay: `${delay}s` }}
            d="M20 60 a26 26 0 0 1 6 -51 a40 40 0 0 1 74 -8 a30 30 0 0 1 46 22 a19 19 0 0 1 -2 37 Z"
            fill="#fffaf0"
            opacity="0.75"
          />
        </g>
      ))}

      <path
        d="M-10 400 V330 C160 270 330 290 520 335 S900 260 1130 300 S1380 320 1450 290 V400 Z"
        fill="#b9cf95"
      />
      <path d="M-10 400 V372 C200 335 420 350 640 376 S1100 340 1450 366 V400 Z" fill="#9dc274" />

      {BALLOONS.map(({ x, color, seconds, delay }) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <g
            className="qv-balloon"
            data-left={x < 1200 ? '' : undefined}
            style={{ animationDuration: `${seconds}s`, animationDelay: `${delay}s` }}
            onPointerDown={(event) => event.currentTarget.setAttribute('data-popped', '')}
            onAnimationIteration={(event) => event.currentTarget.removeAttribute('data-popped')}
          >
            <g className="qv-balloon-body">
              <path d="M0 26 q7 16 0 30 t0 26" fill="none" stroke={INK} strokeWidth="1.5" />
              <path d="M0 27 l-5 7 h10 Z" fill={color} />
              <ellipse rx="21" ry="27" fill={color} />
              <ellipse
                cx="-8"
                cy="-10"
                rx="4"
                ry="8"
                fill="#fff"
                opacity="0.5"
                transform="rotate(20 -8 -10)"
              />
            </g>
          </g>
        </g>
      ))}

      {/* Ferris wheel */}
      <path
        d={`M${WHEEL.x - 72} ${GROUND} L${WHEEL.x} ${WHEEL.y} L${WHEEL.x + 72} ${GROUND}`}
        fill="none"
        stroke={INK}
        strokeWidth="10"
        strokeLinejoin="round"
      />
      <g transform={`translate(${WHEEL.x} ${WHEEL.y})`}>
        <g className="qv-wheel">
          <circle r={WHEEL.radius} fill="none" stroke={INK} strokeWidth="6" />
          <circle r="84" fill="none" stroke={INK} strokeWidth="2.5" />
          {CABINS.map(({ x, y }, index) => (
            <g key={index}>
              <line x2={x} y2={y} stroke={INK} strokeWidth="2.5" />
              <circle
                className="qv-bulb"
                style={{ animationDelay: `${(index % 3) * -0.6}s` }}
                cx={x * 0.636}
                cy={y * 0.636}
                r="5"
                fill="#ffe28a"
              />
            </g>
          ))}
          {CABINS.map(({ x, y, color }, index) => (
            <g key={index} transform={`translate(${x} ${y})`}>
              <g className="qv-cabin">
                <path d="M-15 10 Q0 -10 15 10 Z" fill={INK} />
                <path
                  d="M-14 10 H14 V22 Q14 32 4 32 H-4 Q-14 32 -14 22 Z"
                  fill={color}
                  stroke={INK}
                  strokeWidth="3"
                />
                <circle r="4" fill={INK} />
              </g>
            </g>
          ))}
          <circle r="14" fill="#ffc93c" stroke={INK} strokeWidth="4" />
        </g>
      </g>

      {/* Roller coaster */}
      <g stroke={INK} strokeWidth="4" opacity="0.35">
        {POSTS.map(([x, y]) => (
          <line key={x} x1={x} y1={y} x2={x} y2={GROUND} />
        ))}
      </g>
      <path ref={track} d={TRACK} fill="none" stroke="#c8243f" strokeWidth="8" />
      <g ref={train}>
        {CARS.map((car) => (
          <g key={car}>
            <circle cx="-6" cy="-24" r="5" fill="#8d5a3b" />
            <circle cx="6" cy="-24" r="5" fill="#e8b48c" />
            <path
              d={car === 0 ? 'M-15 -20 H6 Q19 -18 19 -5 H-15 Z' : 'M-15 -20 H15 V-5 H-15 Z'}
              fill={car === 0 ? '#ffc93c' : '#128a8c'}
              stroke={INK}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </g>
        ))}
      </g>

      {/* Tent */}
      <path d="M1265 400 V322 H1395 V400 Z" fill="#fff" />
      <path
        d="M1265 400 V322 H1291 V400 Z M1317 400 V322 H1343 V400 Z M1369 400 V322 H1395 V400 Z"
        fill="#ffc93c"
      />
      <path d="M1248 326 L1330 252 L1412 326 Z" fill="#128a8c" />
      <line x1="1330" y1="254" x2="1330" y2="214" stroke={INK} strokeWidth="3" />
      <g transform="translate(1330 214)">
        <path className="qv-flag" d="M0 0 L34 11 L0 22 Z" fill="#c8243f" />
      </g>

      {TREES.map(([x, scale], index) => (
        <g key={x} transform={`translate(${x} ${GROUND}) scale(${scale})`}>
          <g className="qv-tree" style={{ animationDelay: `${index * -1.3}s` }}>
            <rect x="-4" y="-30" width="8" height="32" fill="#7a5239" />
            <circle cy="-46" r="24" fill="#5f9a48" />
            <circle cx="-8" cy="-54" r="10" fill="#7fb560" />
          </g>
        </g>
      ))}
    </svg>
  )
}
