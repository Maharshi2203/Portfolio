import { lazy, Suspense, type ReactNode } from 'react'
import { content } from '../data/content'
import { attractions, getAttraction, type AttractionId } from '../data/park'
import { readyTours, useParkStore } from '../store/useParkStore'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import { Contact } from './Contact'
import { Panel } from './Panel'
import { PrizeCounter } from './PrizeCounter'
import { StoryRooms } from './StoryRooms'
import { Skills, Timeline } from './sections'
import { Stamp } from './Stamp'

// Downloaded the first time someone opens them.
const ProjectViewer = lazy(() => import('../attractions/FerrisWheel/ProjectViewer'))
const MemoryViewer = lazy(() => import('../attractions/MemoryLane/MemoryViewer'))
const Arcade = lazy(() => import('../games/Arcade'))
const DemoTheatre = lazy(() => import('../attractions/DemoPavilion/DemoTheatre'))

const { profile, skillGroups, timeline } = content

const panels: Record<AttractionId, { heading: string; body: () => ReactNode }> = {
  'welcome-booth': { heading: 'Welcome', body: () => <Welcome /> },
  'story-house': { heading: 'About me', body: () => <StoryRooms /> },
  carousel: {
    heading: 'Skills',
    body: () => (skillGroups.length ? <Skills groups={skillGroups} /> : <p>[ADD YOUR SKILLS]</p>),
  },
  'demo-pavilion': { heading: 'Live demos', body: () => <DemoTheatre /> },
  'ferris-wheel': { heading: 'Projects', body: () => <ProjectViewer /> },
  'roller-coaster': { heading: 'Experience and education', body: () => <Journey /> },
  'memory-lane': { heading: 'Memories', body: () => <MemoryViewer /> },
  'game-zone': { heading: 'Mini games', body: () => <Arcade /> },
  'post-office': { heading: 'Contact me', body: () => <PostOffice /> },
}

/** What visitors see when they stop at an attraction. */
export function AttractionPanel({ id }: { id: AttractionId }) {
  const newStamp = useParkStore((state) => state.newStamp === id)
  const count = useParkStore((state) => state.stamps.length)
  const { name, color } = getAttraction(id)
  const { heading, body } = panels[id]

  return (
    <Panel
      title={`${name}: ${heading.charAt(0).toLowerCase()}${heading.slice(1)}`}
      color={color}
      wide={id === 'demo-pavilion' || id === 'game-zone' || id === 'post-office'}
    >
      {newStamp && (
        <div className="new-stamp" role="status">
          <Stamp name={name} color={color} fresh />
          <p>
            {count === attractions.length
              ? 'That’s the last stamp. Your passport is full!'
              : `Passport stamped: ${count} of ${attractions.length}.`}
          </p>
        </div>
      )}
      <div className="content">
        <Suspense fallback={<p>Loading…</p>}>{body()}</Suspense>
      </div>
    </Panel>
  )
}

function Welcome() {
  const openOverlay = useParkStore((state) => state.openOverlay)
  return (
    <div className="welcome">
      <p>
        Hello, and welcome to {profile.name}’s park. {profile.tagline}
      </p>
      <p>
        Walk or drive up to any building to see what’s inside. Every visit adds a stamp to your passport, and
        the map takes you anywhere in one click. If you’d rather have company, my guide can walk you there.
      </p>
      <p>
        <button type="button" className="button" onClick={() => openOverlay('map')}>
          Open the map
        </button>
      </p>
      <PrizeCounter />
    </div>
  )
}

/** Everything from the ride written down, with the chance to go again. */
function Journey() {
  const startTour = useParkStore((state) => state.startTour)
  return (
    <>
      <Timeline entries={timeline} />
      {readyTours.has('roller-coaster') && (
        <p className="ride-again">
          <button type="button" className="button" onClick={() => startTour('roller-coaster')}>
            Ride the coaster
          </button>
        </p>
      )}
    </>
  )
}

/** Sending closes the panel to watch the balloon, unless the visitor prefers less motion. */
function PostOffice() {
  const launch = () => {
    if (readyTours.has('post-office') && !prefersReducedMotion()) {
      useParkStore.getState().startTour('post-office')
    }
  }
  return <Contact onSent={launch} />
}
