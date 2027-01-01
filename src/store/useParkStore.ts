import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DOORSTEP, type RoomId } from '../attractions/StoryHouse/rooms'
import { attractions, ZIP_LINE, type AttractionId, type PlaceId, type Point } from '../data/park'
import type { GameId } from '../games/games'
import { startingQuality } from '../hooks/webgl'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import { getPaint, type PaintId } from '../vehicle/paints'
import { SECRET_TICKETS, secrets, type SecretId } from '../world/secrets'

/**
 * loading: the ticket is printing. gate: waiting for "Enter the Park".
 * intro: the camera flight. driving: the visitor is in control.
 */
export type ParkStatus = 'loading' | 'gate' | 'intro' | 'driving'
/** 2: all effects. 1: no glow. 0: also less grass and lower resolution. Drops by itself on slow devices. */
export type Quality = 0 | 1 | 2
/** Automatic starts with everything the device should manage, and eases off if it struggles. */
export type Graphics = 'auto' | 'full' | 'light'
export type Overlay = 'map' | 'passport' | AttractionId

/** Attractions that take over the camera for a while. The post office does so after a message is sent. */
export type AttractionTour = 'ferris-wheel' | 'roller-coaster' | 'zip-line' | 'post-office'
/** The finale is the firework show for a full passport. */
export type Tour = AttractionTour | 'finale'
/** Tours whose 3D model has downloaded. Until then, visiting opens the panel. */
export const readyTours = new Set<PlaceId>()

/** Somewhere exact to put a visitor on foot. */
export interface Spot {
  point: Point
  heading: number
}

interface ParkState {
  status: ParkStatus
  /** How the visitor gets around. */
  mode: 'walk' | 'buggy'
  /** What the greeter is saying. */
  saying: string | null
  /** Whether those words are written out, because they aren't being spoken. */
  captioned: boolean
  /** Whether the greeter speaks out loud. Saved in the browser. */
  voiceOn: boolean
  /** How much of the loading ticket has printed, from 0 to 1. */
  progress: number
  /** The open panel. The park pauses behind it. */
  overlay: Overlay | null
  /** The project, memory or game chosen by clicking its cabin, frame or stall. */
  chosenId: string | null
  /** The ride or walk-through in progress. */
  tour: Tour | null
  /** The room or milestone being shown, counting from 0. */
  tourStop: number
  quality: Quality
  /** The visitor's choice on the map. Saved in the browser. */
  graphics: Graphics
  /** The place close enough to visit. */
  nearby: PlaceId | null
  /** The room of the story house the visitor is standing in. */
  room: RoomId | null
  /** Where fast travel is heading, while the screen fades. */
  travellingTo: PlaceId | null
  /** Arrive here on foot, instead of at the usual spot. */
  travelSpot: Spot | null
  /** Attractions visited. Saved in the browser. */
  stamps: AttractionId[]
  /** The stamp earned by the panel that is open now. */
  newStamp: AttractionId | null
  /** Won in the games. Saved in the browser. */
  tickets: number
  bestScores: Partial<Record<GameId, number>>
  hasDriven: boolean
  /** Night, with the lamps and neon lit. */
  night: boolean
  /** Music, crowd and rides. Off until the visitor turns it on. Saved in the browser. */
  soundOn: boolean
  /** Whether the full passport's fireworks have been shown. Saved, so they only start by themselves once. */
  finaleSeen: boolean
  /** Hidden things found, buggy colours owned, the one in use, and the fastest lap in seconds. All saved. */
  secretsFound: SecretId[]
  paintsOwned: PaintId[]
  paint: PaintId
  bestLap: number | null
  /** Whether a timed lap is under way. */
  lapping: boolean
  /** Where the greeter is leading the visitor. */
  guidingTo: PlaceId | null
  /** A short message that fades by itself. */
  notice: string | null
  /** True on touch devices, or after the first touch on a hybrid one. */
  usingTouch: boolean

  setProgress: (progress: number) => void
  arriveAtGate: () => void
  enterPark: () => void
  finishIntro: () => void
  /** Called when the 3D park is removed, such as when switching to Quick View. */
  leavePark: () => void
  setNearby: (id: PlaceId | null) => void
  setRoom: (room: RoomId | null) => void
  visit: (id: PlaceId, chosenId?: string) => void
  startTour: (tour: Tour) => void
  setTourStop: (stop: number) => void
  endTour: () => void
  lowerQuality: () => void
  setGraphics: (graphics: Graphics) => void
  openOverlay: (overlay: 'map' | 'passport') => void
  closeOverlay: () => void
  travelTo: (id: PlaceId) => void
  finishTravel: () => void
  setMode: (mode: 'walk' | 'buggy') => void
  setSaying: (saying: string | null) => void
  setVoiceOn: (voiceOn: boolean) => void
  clearStamps: () => void
  finishGame: (id: GameId, score: number, tickets: number) => void
  markDriven: () => void
  setNight: (night: boolean) => void
  setSoundOn: (soundOn: boolean) => void
  findSecret: (id: SecretId) => void
  /** Uses a colour, paying for it first if it is new. */
  choosePaint: (id: PaintId) => void
  startLap: () => void
  /** `time` is null when the lap was given up. */
  finishLap: (time: number | null, tickets?: number) => void
  setGuidingTo: (id: PlaceId | null) => void
  setNotice: (notice: string | null) => void
  markTouch: () => void
}

/** What closing a panel or leaving a ride leads to: nothing, unless the passport has just been filled. */
function celebrate({ stamps, finaleSeen }: ParkState): Partial<ParkState> {
  if (finaleSeen || stamps.length < attractions.length) return {}
  if (prefersReducedMotion()) return { finaleSeen: true, overlay: 'passport' }
  return { finaleSeen: true, tour: 'finale', night: true, guidingTo: null }
}

export const useParkStore = create<ParkState>()(
  persist(
    (set) => ({
      status: 'loading',
      mode: 'walk',
      saying: null,
      captioned: false,
      voiceOn: true,
      progress: 0,
      overlay: null,
      chosenId: null,
      tour: null,
      tourStop: 0,
      quality: startingQuality(),
      graphics: 'auto',
      nearby: null,
      room: null,
      travellingTo: null,
      travelSpot: null,
      stamps: [],
      newStamp: null,
      tickets: 0,
      bestScores: {},
      hasDriven: false,
      night: false,
      soundOn: false,
      finaleSeen: false,
      secretsFound: [],
      paintsOwned: ['cherry'],
      paint: 'cherry',
      bestLap: null,
      lapping: false,
      guidingTo: null,
      notice: null,
      usingTouch: window.matchMedia('(pointer: coarse)').matches,

      setProgress: (progress) => set((state) => ({ progress: Math.max(state.progress, progress) })),
      arriveAtGate: () =>
        set((state) => (state.status === 'loading' ? { status: 'gate', progress: 1 } : state)),
      enterPark: () => set({ status: 'intro' }),
      finishIntro: () => set({ status: 'driving' }),
      leavePark: () =>
        set((state) => ({
          status: state.status === 'driving' ? 'driving' : 'loading',
          progress: 0,
          overlay: null,
          nearby: null,
          room: null,
          travellingTo: null,
          travelSpot: null,
          tour: null,
          newStamp: null,
          saying: null,
          lapping: false,
          guidingTo: null,
          notice: null,
        })),
      setNearby: (nearby) => set({ nearby }),
      // Stepping inside earns the stamp. Leaving may set off the fireworks.
      setRoom: (room) =>
        set((state) => {
          if (!room) return { room, ...celebrate(state) }
          if (state.stamps.includes('story-house')) return { room }
          const stamps: AttractionId[] = [...state.stamps, 'story-house']
          return { room, stamps, notice: `Passport stamped: ${stamps.length} of ${attractions.length}.` }
        }),
      visit: (id, chosenId) =>
        set((state) => {
          if (id === 'zip-line') {
            // Without the ride, visitors simply cross to the other side.
            return readyTours.has(id) && !prefersReducedMotion()
              ? { tour: id, tourStop: 0, guidingTo: null }
              : { travellingTo: id, travelSpot: { point: ZIP_LINE.landing, heading: 0 }, guidingTo: null }
          }
          // The story house is open: visitors go in, and read about each room from inside it.
          if (id === 'story-house' && !state.room && readyTours.has(id)) {
            return { travellingTo: id, travelSpot: DOORSTEP, guidingTo: null, lapping: false }
          }
          const visited = state.stamps.includes(id)
          // The ride is skipped for visitors who prefer less motion; its panel offers it instead.
          const rides = id === 'roller-coaster' || (id === 'ferris-wheel' && chosenId === undefined)
          const tours = rides && !prefersReducedMotion() && readyTours.has(id)
          return {
            overlay: tours ? null : id,
            tour: tours ? id : null,
            tourStop: 0,
            chosenId: chosenId ?? (id === 'story-house' ? state.room : null),
            newStamp: visited ? null : id,
            stamps: visited ? state.stamps : [...state.stamps, id],
          }
        }),
      startTour: (tour) =>
        set({ tour, tourStop: 0, overlay: null, newStamp: null, ...(tour === 'finale' && { night: true }) }),
      setTourStop: (tourStop) => set({ tourStop }),
      // The ride goes by quickly, so it ends with everything written down.
      endTour: () =>
        set((state) =>
          state.tour === 'roller-coaster' || state.tour === 'ferris-wheel'
            ? { tour: null, overlay: state.tour, chosenId: null }
            : state.tour === 'finale'
              ? { tour: null, overlay: 'passport' }
              : { tour: null, newStamp: null, ...celebrate(state) },
        ),
      lowerQuality: () =>
        set((state) =>
          state.graphics !== 'auto' || state.quality === 0
            ? state
            : {
                quality: (state.quality - 1) as Quality,
                notice:
                  'The graphics are simpler now, to keep things smooth. You can change this on the map.',
              },
        ),
      setGraphics: (graphics) => set({ graphics, quality: startingQuality(graphics) }),
      openOverlay: (overlay) => set({ overlay, newStamp: null }),
      closeOverlay: () => set((state) => ({ overlay: null, newStamp: null, ...celebrate(state) })),
      travelTo: (id) =>
        set({ travellingTo: id, travelSpot: null, overlay: null, guidingTo: null, lapping: false }),
      finishTravel: () => set({ travellingTo: null, travelSpot: null }),
      // The buggy's hint is new to someone who has only walked so far.
      setMode: (mode) => set({ mode, hasDriven: false }),
      setSaying: (saying) => set({ saying }),
      setVoiceOn: (voiceOn) => set({ voiceOn }),
      clearStamps: () => set({ stamps: [], finaleSeen: false }),
      finishGame: (id, score, tickets) =>
        set((state) => ({
          tickets: state.tickets + tickets,
          bestScores: { ...state.bestScores, [id]: Math.max(score, state.bestScores[id] ?? 0) },
        })),
      markDriven: () => set({ hasDriven: true }),
      setNight: (night) => set({ night }),
      setSoundOn: (soundOn) => set({ soundOn }),
      findSecret: (id) =>
        set((state) => {
          if (state.secretsFound.includes(id)) return state
          const secretsFound = [...state.secretsFound, id]
          const all = secretsFound.length === secrets.length
          const { name } = secrets.find((secret) => secret.id === id)!
          return {
            secretsFound,
            tickets: state.tickets + SECRET_TICKETS,
            paintsOwned: all ? [...state.paintsOwned, 'gold'] : state.paintsOwned,
            notice: all
              ? `Secret found: ${name}. That’s all of them! The gold buggy is yours at the welcome booth.`
              : `Secret found: ${name}. You won ${SECRET_TICKETS} tickets. ${secretsFound.length} of ${secrets.length} found.`,
          }
        }),
      choosePaint: (id) =>
        set((state) => {
          if (state.paintsOwned.includes(id)) return { paint: id }
          const { cost } = getPaint(id)
          if (cost === null || cost > state.tickets) return state
          return { paint: id, paintsOwned: [...state.paintsOwned, id], tickets: state.tickets - cost }
        }),
      startLap: () => set({ lapping: true, guidingTo: null }),
      finishLap: (time, tickets = 0) =>
        set((state) => {
          if (time === null) return { lapping: false }
          const record = state.bestLap === null || time < state.bestLap
          return {
            lapping: false,
            bestLap: record ? time : state.bestLap,
            tickets: state.tickets + tickets,
            notice: `Lap finished in ${time.toFixed(1)} seconds.${record ? ' That’s your best yet.' : ''} You won ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}.`,
          }
        }),
      setGuidingTo: (guidingTo) => set({ guidingTo, overlay: null }),
      setNotice: (notice) => set({ notice }),
      markTouch: () => set({ usingTouch: true }),
    }),
    {
      name: 'park-passport',
      partialize: (state) => ({
        stamps: state.stamps,
        tickets: state.tickets,
        bestScores: state.bestScores,
        voiceOn: state.voiceOn,
        soundOn: state.soundOn,
        finaleSeen: state.finaleSeen,
        secretsFound: state.secretsFound,
        paintsOwned: state.paintsOwned,
        paint: state.paint,
        bestLap: state.bestLap,
        graphics: state.graphics,
      }),
      merge: (saved, state) => {
        const merged = { ...state, ...(saved as Partial<ParkState>) }
        return { ...merged, quality: startingQuality(merged.graphics) }
      },
    },
  ),
)

/** Whether the visitor is free to walk or drive right now. */
export function isDriving() {
  const { status, overlay, travellingTo, tour } = useParkStore.getState()
  return status === 'driving' && overlay === null && travellingTo === null && tour === null
}
