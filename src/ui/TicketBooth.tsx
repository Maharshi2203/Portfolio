import { useEffect, useState, type CSSProperties } from 'react'
import { content } from '../data/content'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import { useParkStore } from '../store/useParkStore'
import { ViewLink } from './ViewLink'
import './ticketBooth.css'

/** Walk up to the counter, pay, watch the ticket print, take it, and go in. */
type Scene = 'walk' | 'pay' | 'print' | 'take' | 'go'

/** How long each scene lasts. Printing also waits for the park to finish loading. */
const SCENE_MS: Record<Scene, number> = { walk: 1900, pay: 1400, print: 1300, take: 1500, go: 1300 }
const NEXT: Record<Scene, Scene | null> = { walk: 'pay', pay: 'print', print: 'take', take: 'go', go: null }

/** The walk to the counter is only shown once; coming back from Quick View starts at the printer. */
let seen = false
const firstScene = (): Scene => (seen || prefersReducedMotion() ? 'print' : 'walk')

/** Covers the park while it loads, with a trip to the ticket counter. */
export function TicketBooth() {
  const loading = useParkStore((state) => state.status === 'loading')
  const [run, setRun] = useState(0)
  const [wasLoading, setWasLoading] = useState(loading)
  // Each time loading starts again, so does the scene.
  if (loading !== wasLoading) {
    setWasLoading(loading)
    if (loading) setRun(run + 1)
  }
  return <Booth key={run} loading={loading} />
}

function Booth({ loading }: { loading: boolean }) {
  // Starts a little way in, so the bar shows that something is happening.
  const progress = useParkStore((state) => Math.max(state.progress, 0.15))
  const arriveAtGate = useParkStore((state) => state.arriveAtGate)
  const [scene, setScene] = useState(firstScene)
  const [timeUp, setTimeUp] = useState(false)
  const loaded = progress >= 1

  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setTimeUp(true), SCENE_MS[scene])
    return () => clearTimeout(timer)
  }, [scene, loading])

  useEffect(() => {
    if (!loading || !timeUp || (scene === 'print' && !loaded)) return
    const next = prefersReducedMotion() ? null : NEXT[scene]
    if (next) {
      setTimeUp(false)
      setScene(next)
    } else {
      seen = true
      arriveAtGate()
    }
  }, [loading, timeUp, scene, loaded, arriveAtGate])

  const percent = Math.round(progress * 100)
  // Nothing comes out of the printer until the ticket is paid for.
  const paid = scene !== 'walk' && scene !== 'pay'

  return (
    <div className="booth-screen" data-scene={scene} data-done={!loading || undefined} inert={!loading}>
      <div className="booth-backdrop" aria-hidden="true">
        <div className="booth-rays" />
        <div className="booth-sun" />
        <Cloud className="booth-cloud booth-cloud-1" />
        <Cloud className="booth-cloud booth-cloud-2" />
        <HotAirBalloon className="booth-balloon booth-balloon-1" colors={['#c8243f', '#ffc93c']} />
        <HotAirBalloon className="booth-balloon booth-balloon-2" colors={['#128a8c', '#fff1d8']} />
        <Birds />
        <Skyline />
        <Train />
        <Fence />
      </div>
      <div className="booth-ground" aria-hidden="true" />
      <Bunting />

      <p className="booth-title" aria-hidden="true">
        <span>Welcome to the park of</span>
        <strong>{content.profile.name}</strong>
      </p>

      <div className="booth-set" aria-hidden="true">
        <DistantWheel />
        <Carousel />
        <Lamp className="booth-lamp booth-lamp-1" />
        <Lamp className="booth-lamp booth-lamp-2" />
        <Building />
        <div className="booth-clerk">
          <Clerk />
        </div>
        <Counter />
        <div className="booth-printer">
          <div className="booth-paper">
            <div
              className="booth-ticket"
              style={{ transform: `translateY(${(paid ? progress : 0) * 100 - 100}%)` }}
            >
              <TicketFace />
            </div>
          </div>
          <div className="booth-slot" />
        </div>
        <div className="booth-coin" />
        <div className="booth-handed">
          <TicketFace />
        </div>
        <p className="booth-bubble booth-bubble-visitor">One ticket, please!</p>
        <p className="booth-bubble booth-bubble-clerk">Here you go. Enjoy your day!</p>
        <div className="booth-queue booth-queue-child">
          <Person look={CHILD} />
          <ToyBalloon />
        </div>
        <div className="booth-queue booth-queue-parent">
          <Person look={PARENT} />
        </div>
        <Visitor />
        <Rope />
        <Flowers className="booth-flowers booth-flowers-1" />
        <Flowers className="booth-flowers booth-flowers-2" />
        <div className="booth-confetti">
          {confetti.map((style, index) => (
            <i key={index} style={style} />
          ))}
        </div>
      </div>

      <div className="booth-status">
        <p
          role="progressbar"
          aria-label="Loading the park"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          {loaded && paid
            ? 'Your ticket is ready'
            : `${paid ? 'Printing your ticket' : 'Getting the park ready'}… ${percent}%`}
        </p>
        <div className="booth-bar" aria-hidden="true">
          <div style={{ transform: `scaleX(${progress})` }} />
        </div>
        {loaded ? (
          <button
            type="button"
            className="link-button"
            onClick={() => {
              seen = true
              arriveAtGate()
            }}
          >
            Go straight in
          </button>
        ) : (
          <ViewLink to="quick" className="booth-skip">
            Skip to Quick View
          </ViewLink>
        )}
      </div>
    </div>
  )
}

function TicketFace() {
  return (
    <div className="booth-ticket-face">
      <strong>Admit one</strong>
      <span>{content.profile.name}</span>
      <span className="booth-ticket-line">One-day park pass</span>
    </div>
  )
}

interface Look {
  shirt: string
  sleeve: string
  hem: string
  trousers: [string, string]
  cap: [string, string]
  skin: [string, string]
  hair: string
  backpack?: boolean
}

const YOU: Look = {
  shirt: '#128a8c',
  sleeve: '#0f7779',
  hem: '#0c5c5e',
  trousers: ['#3a4a6b', '#2c3a55'],
  cap: ['#c8243f', '#a81b33'],
  skin: ['#c98f63', '#b87f56'],
  hair: '#3a2a20',
  backpack: true,
}
const PARENT: Look = {
  shirt: '#e8a23a',
  sleeve: '#d18d29',
  hem: '#b87719',
  trousers: ['#6b4a5c', '#573a4a'],
  cap: ['#2f5d9c', '#244a7e'],
  skin: ['#8d5b3c', '#7a4c30'],
  hair: '#1f1715',
}
const CHILD: Look = {
  shirt: '#d9597b',
  sleeve: '#c24667',
  hem: '#a63553',
  trousers: ['#3f7f86', '#33686e'],
  cap: ['#ffc93c', '#e0a91f'],
  skin: ['#8d5b3c', '#7a4c30'],
  hair: '#1f1715',
}

/** The person buying the ticket: you. */
function Visitor() {
  return (
    <div className="booth-visitor">
      <Person look={YOU} />
    </div>
  )
}

/** Limbs are separate layers, so they keep moving smoothly while the park loads. */
function Person({ look: { shirt, sleeve, hem, trousers, cap, skin, hair, backpack } }: { look: Look }) {
  return (
    <div className="booth-body">
      <svg className="booth-leg booth-leg-back" viewBox="0 0 60 120">
        <path d="M20 4h22l-2 92H22z" fill={trousers[1]} />
        <path d="M20 94h22l12 14c2 5-1 8-5 8H20z" fill="#e9e2d6" />
      </svg>
      <svg className="booth-leg" viewBox="0 0 60 120">
        <path d="M18 2h26l-3 94H21z" fill={trousers[0]} />
        <path d="M19 94h23l13 14c2 5-1 8-5 8H19z" fill="#fffaf0" />
        <path d="M19 110h34" stroke={cap[0]} strokeWidth="5" />
      </svg>
      <svg className="booth-torso" viewBox="0 0 120 150">
        {backpack && (
          <>
            <rect x="2" y="44" width="42" height="74" rx="18" fill="#e88a2d" />
            <rect x="0" y="78" width="26" height="30" rx="9" fill="#cf7320" />
          </>
        )}
        <path d="M34 34q26-12 48 2q10 34 6 104q-28 10-56 0q-6-60 2-106z" fill={shirt} />
        {/* Light from the booth on one side */}
        <path d="M74 32l8 4q10 34 6 104l-9 3q6-60-5-111z" fill="#ffe3a8" opacity="0.28" />
        {backpack && (
          <path d="M44 36q-12 40-2 78" stroke="#cf7320" strokeWidth="8" fill="none" strokeLinecap="round" />
        )}
        <path d="M34 128q28 10 54 0l0 12q-28 10-54 0z" fill={hem} />
      </svg>
      <svg className="booth-head" viewBox="0 0 100 110">
        <path d="M42 80h24v26H42z" fill={skin[1]} />
        <path d="M22 48q0-34 32-34q28 0 30 30l6 12q1 5-6 6q-1 28-28 28q-34 0-34-42z" fill={skin[0]} />
        <path d="M62 72q9 11 20 2" stroke="#6b3428" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <circle cx="60" cy="66" r="6" fill="#d8644f" opacity="0.28" />
        <ellipse cx="73" cy="50" rx="3.8" ry="4.6" fill="#2b2340" />
        <circle cx="74.4" cy="48.2" r="1.4" fill="#fff" />
        <path d="M66 40q7-5 13-1" stroke={hair} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M44 56q-9-2-8 7t10 6" fill={skin[1]} />
        {/* Hair and cap */}
        <path d="M18 60q-6-30 12-42h30q-10 14-22 18q2 18-6 30z" fill={hair} />
        <path d="M20 40q2-32 36-32q26 0 30 26l-66 8z" fill={cap[0]} />
        <path
          d="M30 24q8-12 24-12"
          stroke="#fff"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          opacity="0.3"
        />
        <path d="M76 30l24 6q3 6-6 6l-20-4z" fill={cap[1]} />
        <circle cx="54" cy="8" r="4" fill="#ffc93c" />
      </svg>
      <svg className="booth-arm" viewBox="0 0 50 110">
        <path d="M10 10q14-10 26 0l-4 50H13z" fill={sleeve} />
        <path d="M14 56h17l-2 34H16z" fill={skin[0]} />
        <circle cx="23" cy="94" r="10" fill={skin[0]} />
      </svg>
    </div>
  )
}

function ToyBalloon() {
  return (
    <svg className="booth-toy" viewBox="0 0 80 220">
      <path d="M40 92q-12 60 4 126" stroke="#fffaf0" strokeWidth="2.5" fill="none" />
      <ellipse cx="40" cy="46" rx="33" ry="40" fill="#c8243f" />
      <path d="M34 92l6-8l6 8z" fill="#a81b33" />
      <ellipse cx="28" cy="30" rx="8" ry="12" fill="#fff" opacity="0.45" transform="rotate(20 28 30)" />
    </svg>
  )
}

const CONFETTI_COLORS = ['#c8243f', '#ffc93c', '#128a8c', '#e88fa0', '#fffaf0']
/** Each piece flies its own way from the counter. */
const confetti = Array.from({ length: 26 }, (_, index) => {
  const angle = (index / 26) * Math.PI * 2
  const reach = 9 + ((index * 7) % 11)
  return {
    background: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
    animationDelay: `${(index % 5) * 0.03}s`,
    '--x': `${(Math.cos(angle) * reach * 1.5).toFixed(1)}em`,
    '--y': `${(Math.sin(angle) * reach - 7).toFixed(1)}em`,
    '--spin': `${200 + ((index * 97) % 500)}deg`,
  } as CSSProperties
})

function Clerk() {
  return (
    <svg viewBox="0 0 160 170">
      <path d="M22 170q0-62 58-62t58 62z" fill="#c8243f" />
      <path d="M68 108l12 18l12-18l-4 62H72z" fill="#fffaf0" />
      <path d="M68 124l12 6l12-6v14l-12-6l-12 6z" fill="#2b2340" />
      <path d="M68 88h24v24q-12 10-24 0z" fill="#d9a47a" />
      <ellipse cx="80" cy="66" rx="31" ry="35" fill="#e6b68c" />
      <g className="booth-blink">
        <circle cx="68" cy="66" r="3.8" fill="#2b2340" />
        <circle cx="92" cy="66" r="3.8" fill="#2b2340" />
      </g>
      <path d="M69 81q11 11 22 0" stroke="#8a4a3a" strokeWidth="3.6" fill="none" strokeLinecap="round" />
      <circle cx="59" cy="77" r="5" fill="#e8907a" opacity="0.5" />
      <circle cx="101" cy="77" r="5" fill="#e8907a" opacity="0.5" />
      <path d="M48 62q-4-30 32-32t32 32q-8-14-14-16q-22 8-40 0q-8 6-10 16z" fill="#6b4a2c" />
      <path d="M44 42h72q-2-26-36-26t-36 26z" fill="#128a8c" />
      <rect x="40" y="38" width="80" height="9" rx="4.5" fill="#0c5c5e" />
      <circle cx="80" cy="28" r="6" fill="#ffc93c" />
    </svg>
  )
}

const STRIPES = 10

/** The booth behind the clerk: walls, window, roof and sign. */
function Building() {
  return (
    <svg className="booth-building" viewBox="0 0 400 480">
      <defs>
        <linearGradient id="booth-wall" x1="0" x2="1">
          <stop offset="0" stopColor="#f2d6a6" />
          <stop offset="0.25" stopColor="#fff3dc" />
          <stop offset="0.8" stopColor="#fbe5bd" />
          <stop offset="1" stopColor="#e2bf8a" />
        </linearGradient>
        <linearGradient id="booth-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a3040" stopOpacity="0.42" />
          <stop offset="1" stopColor="#5a3040" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="booth-glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd88a" />
          <stop offset="1" stopColor="#f3a95c" />
        </linearGradient>
      </defs>
      <ellipse cx="200" cy="474" rx="210" ry="8" fill="#2b2340" opacity="0.18" />
      <rect x="30" y="118" width="340" height="354" rx="6" fill="url(#booth-wall)" />
      {Array.from({ length: 8 }, (_, index) => (
        <rect key={index} x={30 + index * 42.5} y="318" width="21" height="154" fill="#f4d9ae" />
      ))}
      {/* Lit window */}
      <rect x="66" y="140" width="268" height="178" rx="10" fill="#8a5a3a" />
      <rect x="78" y="152" width="244" height="166" rx="6" fill="url(#booth-glow)" />
      <path d="M92 176h54M92 196h54" stroke="#c77f3c" strokeWidth="7" strokeLinecap="round" />
      <rect x="256" y="168" width="50" height="62" rx="5" fill="#fffaf0" />
      <path d="M264 182h34M264 194h34M264 206h22" stroke="#c8243f" strokeWidth="4.5" strokeLinecap="round" />
      {/* Tickets on a roll, and a shelf of souvenirs */}
      <rect x="88" y="222" width="58" height="6" rx="2" fill="#a8642f" />
      <circle cx="102" cy="212" r="10" fill="#c8243f" />
      <circle cx="102" cy="212" r="4" fill="#fff1d8" />
      <path d="M122 222v-20h16v20z" fill="#128a8c" />
      <path d="M122 202l8-9l8 9z" fill="#0c5c5e" />
      {/* Shadow under the awning */}
      <rect x="30" y="118" width="340" height="66" fill="url(#booth-shade)" />
      {/* Flags on the roof */}
      {[44, 356].map((x, index) => (
        <g key={x}>
          <path d={`M${x} 62V14`} stroke="#6b4a2c" strokeWidth="5" strokeLinecap="round" />
          <circle cx={x} cy="12" r="5" fill="#ffc93c" />
          <path
            className="booth-flag"
            d={index ? `M${x} 18l-32 10l32 11z` : `M${x} 18l32 10l-32 11z`}
            fill={index ? '#128a8c' : '#e88a2d'}
          />
        </g>
      ))}
      {/* Striped awning */}
      {Array.from({ length: STRIPES }, (_, index) => (
        <path
          key={index}
          d={`M${28 + index * 34.4} 74h34.4l${(index - 4) * 1.7} 52a17.6 17 0 0 1-35.4 0z`}
          fill={index % 2 ? '#fffaf0' : '#c8243f'}
        />
      ))}
      <path d="M28 76h344v14H28z" fill="url(#booth-shade)" />
      <path d="M24 60h352v16H24z" fill="#a81b33" />
      <path d="M24 60h352v5H24z" fill="#d8455c" />
      <rect x="82" y="6" width="236" height="62" rx="14" fill="#2b2340" />
      <rect x="88" y="12" width="224" height="50" rx="10" fill="none" stroke="#ffc93c" strokeWidth="3" />
      <g className="booth-marquee">
        {Array.from({ length: 15 }, (_, index) => (
          <circle key={index} cx={95 + index * 15} cy="12" r="3.4" fill="#fff1b8" />
        ))}
        {Array.from({ length: 15 }, (_, index) => (
          <circle key={index} cx={95 + index * 15} cy="62" r="3.4" fill="#fff1b8" />
        ))}
      </g>
      <text x="200" y="51" textAnchor="middle" className="booth-sign">
        Tickets
      </text>
      <g className="booth-bulbs">
        {Array.from({ length: 11 }, (_, index) => (
          <circle key={index} cx={40 + index * 32} cy="146" r="6" fill="#fff1b8" />
        ))}
      </g>
    </svg>
  )
}

/** The front of the counter covers the clerk's waist. */
function Counter() {
  return (
    <svg className="booth-counter" viewBox="0 0 400 190">
      <rect x="22" y="0" width="356" height="24" rx="8" fill="#8a5a3a" />
      <rect x="22" y="0" width="356" height="9" rx="4.5" fill="#a9754d" />
      <defs>
        <linearGradient id="booth-front" x1="0" x2="1">
          <stop offset="0" stopColor="#0f7274" />
          <stop offset="0.35" stopColor="#1a9b9c" />
          <stop offset="1" stopColor="#0d6668" />
        </linearGradient>
      </defs>
      <rect x="44" y="24" width="312" height="150" fill="url(#booth-front)" />
      <rect x="44" y="24" width="312" height="12" fill="#2b2340" opacity="0.25" />
      {[74, 326].map((x) => (
        <path
          key={x}
          d={`M${x} 84l4.7 10.3l11.3 1.2l-8.4 7.6l2.3 11.1l-9.9-5.6l-9.9 5.6l2.3-11.1l-8.4-7.6l11.3-1.2z`}
          fill="#ffc93c"
        />
      ))}
      <rect x="58" y="40" width="284" height="120" rx="8" fill="none" stroke="#ffc93c" strokeWidth="4" />
      <rect x="36" y="166" width="328" height="20" rx="4" fill="#0c5c5e" />
      <path d="M318 0a16 13 0 0 1 32 0z" fill="#ffc93c" />
      <circle cx="334" cy="-13" r="3.5" fill="#2b2340" />
    </svg>
  )
}

function Rope() {
  return (
    <svg className="booth-rope" viewBox="0 0 340 130">
      {[20, 170, 320].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="122" rx="17" ry="6" fill="#b98a1f" />
          <rect x={x - 4} y="24" width="8" height="98" fill="#e8b43a" />
          <circle cx={x} cy="18" r="10" fill="#ffc93c" />
        </g>
      ))}
      <path
        d="M24 32q71 62 142 0M174 32q71 62 142 0"
        stroke="#a81b33"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

function DistantWheel() {
  const colors = ['#c8243f', '#ffc93c', '#128a8c', '#e88a2d']
  return (
    <div className="booth-wheel">
      <svg viewBox="0 0 200 230">
        <path d="M100 100L62 226M100 100l38 126" stroke="#b87a86" strokeWidth="8" strokeLinecap="round" />
      </svg>
      <svg className="booth-wheel-turn" viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="78" fill="none" stroke="#fff1d8" strokeWidth="5" />
        {Array.from({ length: 8 }, (_, index) => {
          const angle = (index / 8) * Math.PI * 2
          const [x, y] = [100 + Math.cos(angle) * 78, 100 + Math.sin(angle) * 78]
          return (
            <g key={index}>
              <path d={`M100 100L${x} ${y}`} stroke="#fff1d8" strokeWidth="3" />
              <circle cx={x} cy={y} r="11" fill={colors[index % 4]} />
            </g>
          )
        })}
        <circle cx="100" cy="100" r="11" fill="#c8243f" />
      </svg>
    </div>
  )
}

function HotAirBalloon({ className, colors }: { className: string; colors: [string, string] }) {
  return (
    <svg className={className} viewBox="0 0 120 170">
      <path
        d="M60 4c-34 0-54 24-54 52c0 30 30 46 40 66h28c10-20 40-36 40-66c0-28-20-52-54-52z"
        fill={colors[0]}
      />
      <path
        d="M60 4c-16 0-26 24-26 52c0 30 14 46 18 66h16c4-20 18-36 18-66c0-28-10-52-26-52z"
        fill={colors[1]}
      />
      <path d="M60 4c-5 0-9 24-9 52c0 30 5 46 6 66h6c1-20 6-36 6-66c0-28-4-52-9-52z" fill={colors[0]} />
      <path
        d="M30 24q-14 14-14 34"
        stroke="#fff"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
        opacity="0.35"
      />
      <path d="M48 122l3 20M72 122l-3 20" stroke="#6b4a2c" strokeWidth="2" />
      <rect x="47" y="141" width="26" height="20" rx="4" fill="#a8642f" />
      <path d="M47 148h26" stroke="#7d4a22" strokeWidth="3" />
    </svg>
  )
}

function Birds() {
  return (
    <svg className="booth-birds" viewBox="0 0 160 60">
      {[
        [20, 30],
        [58, 14],
        [70, 42],
        [112, 26],
      ].map(([x, y]) => (
        <path
          key={x}
          d={`M${x} ${y}q9-10 15 0q7-10 16 0`}
          stroke="#4b4468"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      ))}
    </svg>
  )
}

const CARRIAGES = ['#c8243f', '#ffc93c', '#128a8c']

/** The park's little steam train, passing behind the booth. */
function Train() {
  return (
    <div className="booth-train">
      {[0, 1, 2].map((puff) => (
        <span key={puff} className="booth-puff" style={{ animationDelay: `${puff * -0.7}s` }} />
      ))}
      <svg viewBox="0 0 420 100">
        {CARRIAGES.map((color, index) => (
          <g key={color} transform={`translate(${index * 96} 0)`}>
            <path d="M4 22h84l-4-10H8z" fill="#fff1d8" />
            <path d="M12 22v26M46 22v26M80 22v26" stroke="#fff1d8" strokeWidth="4" />
            <circle cx="30" cy="40" r="8" fill="#8d5b3c" />
            <circle cx="62" cy="40" r="8" fill="#e6b68c" />
            <rect x="6" y="46" width="80" height="32" rx="6" fill={color} />
            <path d="M86 70h16" stroke="#2b2340" strokeWidth="5" />
            <circle cx="24" cy="82" r="10" fill="#2b2340" />
            <circle cx="68" cy="82" r="10" fill="#2b2340" />
          </g>
        ))}
        <g transform="translate(294 0)">
          <path d="M2 16h46v62H2z" fill="#0c5c5e" />
          <rect x="10" y="26" width="28" height="20" rx="3" fill="#ffd88a" />
          <path d="M-2 10h54v8H-2z" fill="#a81b33" />
          <rect x="46" y="40" width="62" height="36" rx="14" fill="#128a8c" />
          <path d="M80 42V18h-5l-3-8h26l-3 8h-5v24z" fill="#2b2340" />
          <path d="M104 78l18 0l-14-18z" fill="#c8243f" />
          <circle cx="106" cy="54" r="6" fill="#fff1b8" />
          <circle cx="24" cy="80" r="14" fill="#2b2340" />
          <circle cx="24" cy="80" r="5" fill="#ffc93c" />
          <circle cx="66" cy="84" r="10" fill="#2b2340" />
          <circle cx="92" cy="84" r="10" fill="#2b2340" />
        </g>
      </svg>
    </div>
  )
}

const PICKETS = 64

function Fence() {
  return (
    <svg className="booth-fence" viewBox={`0 0 ${PICKETS * 20} 44`} preserveAspectRatio="xMidYMax slice">
      <path d={`M0 18h${PICKETS * 20}M0 34h${PICKETS * 20}`} stroke="#f2e3c6" strokeWidth="4" />
      <path
        d={Array.from({ length: PICKETS }, (_, index) => `M${index * 20 + 5} 44V12l5-7l5 7v32z`).join('')}
        fill="#fffaf0"
      />
    </svg>
  )
}

const FLAG_COLORS = ['#c8243f', '#ffc93c', '#128a8c', '#fffaf0', '#e88fa0']

/** Two strings of flags and bulbs across the top of the screen. */
function Bunting() {
  const flags = Array.from({ length: 30 }, (_, index) => {
    const x = index * 40 + 20
    const along = (x % 600) / 600
    return { x, y: 6 + Math.sin(along * Math.PI) * 44 }
  })
  return (
    <svg className="booth-bunting" viewBox="0 0 1200 90" aria-hidden="true">
      <path d="M0 6Q300 94 600 6Q900 94 1200 6" stroke="#6b4a5c" strokeWidth="2.5" fill="none" />
      {flags.map(({ x, y }, index) =>
        index % 2 ? (
          <circle key={x} className="booth-string-bulb" cx={x} cy={y + 6} r="5" fill="#ffe9a8" />
        ) : (
          <path key={x} d={`M${x - 12} ${y}h24l-12 28z`} fill={FLAG_COLORS[(index / 2) % 5]} />
        ),
      )}
    </svg>
  )
}

function Lamp({ className }: { className: string }) {
  return (
    <div className={className}>
      <div className="booth-halo" />
      <svg viewBox="0 0 60 320">
        <path d="M27 60h6v236h-6z" fill="#1f4a4c" />
        <path d="M16 296h28l6 20H10z" fill="#173a3c" />
        <path d="M20 84h20M22 92h16" stroke="#173a3c" strokeWidth="5" strokeLinecap="round" />
        <circle cx="30" cy="38" r="22" fill="#ffe7ab" />
        <circle cx="24" cy="31" r="7" fill="#fff" opacity="0.8" />
        <path d="M14 20q16-20 32 0z" fill="#1f4a4c" />
        <path d="M18 58h24v8H18z" fill="#1f4a4c" />
      </svg>
    </div>
  )
}

/** A merry-go-round in the distance. Its seats rise and fall. */
function Carousel() {
  return (
    <svg className="booth-carousel" viewBox="0 0 260 250">
      <path d="M126 14V2M126 3l22 6l-22 6z" stroke="#a81b33" strokeWidth="3" fill="#c8243f" />
      {Array.from({ length: 8 }, (_, index) => (
        <path key={index} d={`M130 14L${14 + index * 29} 84h29z`} fill={index % 2 ? '#fff1d8' : '#c8243f'} />
      ))}
      <path d="M10 84h240v14H10z" fill="#ffc93c" />
      <rect x="104" y="98" width="52" height="116" fill="#f4d9ae" />
      <path d="M130 108v96" stroke="#e0a91f" strokeWidth="10" strokeDasharray="6 8" />
      {[36, 80, 180, 224].map((x, index) => (
        <g key={x}>
          <path d={`M${x} 98v116`} stroke="#e0a91f" strokeWidth="4" />
          <g className="booth-horse" style={{ animationDelay: `${index * -0.55}s` }}>
            <ellipse cx={x} cy="162" rx="20" ry="11" fill="#fffaf0" />
            <path d={`M${x + 11} 160l8-24l13 6l-4 8l-6 0l-2 16z`} fill="#fffaf0" />
            <path d={`M${x + 12} 150l6-16l5 2l-6 18z`} fill="#8a5a3a" />
            <path
              d={`M${x - 14} 168l-8 18M${x - 6} 170l-2 18M${x + 8} 170l4 18M${x + 14} 168l10 14`}
              stroke="#fffaf0"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path d={`M${x - 20} 160q-10 4-8 16`} stroke="#8a5a3a" strokeWidth="5" fill="none" />
            <rect
              x={x - 8}
              y="149"
              width="16"
              height="12"
              rx="4"
              fill={['#c8243f', '#128a8c', '#e88a2d', '#8b5cb0'][index]}
            />
          </g>
        </g>
      ))}
      <path d="M0 214h260v12H0z" fill="#a81b33" />
      <path d="M14 226h232v14H14z" fill="#7d1a2b" />
    </svg>
  )
}

function Flowers({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 160 110">
      <path d="M10 76q-8-44 30-46q12-26 42-20q34-8 44 22q34 4 24 44z" fill="#4f9550" />
      <path d="M28 76q0-30 30-30q24-18 48 2q30 0 30 28z" fill="#6da544" />
      {[
        [34, 50, '#e88fa0'],
        [58, 28, '#ffc93c'],
        [84, 44, '#c8243f'],
        [108, 24, '#e88fa0'],
        [126, 52, '#ffc93c'],
        [62, 62, '#fffaf0'],
      ].map(([x, y, color]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="8" fill={String(color)} />
          <circle cx={x} cy={y} r="3" fill="#8a4a1f" />
        </g>
      ))}
      <path d="M14 74h132l-10 34H24z" fill="#b5623a" />
      <path d="M8 68h144v13H8z" fill="#cf7a4c" />
    </svg>
  )
}

function Cloud({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 -16 200 96">
      <path
        d="M30 76a26 26 0 0 1 2-52a40 40 0 0 1 74-8a32 32 0 0 1 52 18a22 22 0 0 1 10 42z"
        fill="#fffaf0"
        opacity="0.85"
      />
    </svg>
  )
}

/** Hills, trees and the coaster behind the booth. */
function Skyline() {
  return (
    <svg className="booth-skyline" viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax slice">
      <path d="M0 260V150q180-90 380-30t420-20t430 10t370-20v170z" fill="#c4b67a" />
      <path
        d="M980 236q60-190 120-60t110-70t130 100t120-40"
        fill="none"
        stroke="#b0606c"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M1040 120v130M1110 180v70M1210 110v140M1330 200v50M1430 180v70"
        stroke="#b0606c"
        strokeWidth="5"
      />
      <path d="M0 260v-60q220-60 460-20t520-10t620 0v90z" fill="#9db865" />
      {[60, 150, 250, 520, 1250, 1390, 1500, 1570].map((x, index) => (
        <g key={x}>
          <rect x={x - 5} y="176" width="10" height="64" fill="#7a4a3c" />
          <circle
            cx={x}
            cy="160"
            r={34 + (index % 3) * 7}
            fill={['#6da544', '#e88fa0', '#4f9550'][index % 3]}
          />
          <circle cx={x + 22} cy="176" r="24" fill={['#7fb450', '#f0a5b0', '#5fa55c'][index % 3]} />
        </g>
      ))}
    </svg>
  )
}
