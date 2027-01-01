import { useEffect, useRef, useState, type ReactNode } from 'react'
import { content } from '../data/content'
import { ViewLink } from '../ui/ViewLink'
import { prefersReducedMotion } from '../hooks/reducedMotion'
import type { ParkProblem } from '../hooks/webgl'
import { HopText } from './HopText'
import { ParkNotice } from './ParkNotice'
import { ParkSkyline } from './ParkSkyline'
import { useEntrances, useOnScreen, useScrollRide } from './useScrollMotion'
import { Contact } from '../ui/Contact'
import { About, Memories, Projects, Skills, Timeline } from '../ui/sections'
import './QuickView.css'
import './motion.css'

interface Section {
  id: string
  title: string
  /** Shorter name for the navigation bar. */
  navLabel?: string
  /** Sections with nothing in them are left out. */
  hasContent: boolean
  body: ReactNode
}

const { profile, projects, skillGroups, timeline, memories, resume } = content

const experience = timeline.filter(({ kind }) => kind === 'experience')
const education = timeline.filter(({ kind }) => kind === 'education')

const allSections: Section[] = [
  {
    id: 'about',
    title: 'About',
    hasContent: profile.bio.length > 0,
    body: <About profile={profile} funFacts={content.funFacts} />,
  },
  {
    id: 'projects',
    title: 'Projects',
    hasContent: projects.length > 0,
    body: <Projects projects={projects} />,
  },
  {
    id: 'experience',
    title: 'Experience',
    hasContent: experience.length > 0,
    body: <Timeline entries={experience} />,
  },
  {
    id: 'education',
    title: 'Education',
    hasContent: education.length > 0,
    body: <Timeline entries={education} />,
  },
  {
    id: 'skills',
    title: 'Skills',
    hasContent: skillGroups.length > 0,
    body: <Skills groups={skillGroups} />,
  },
  {
    id: 'memories',
    title: 'Memories',
    hasContent: memories.length > 0,
    body: <Memories memories={memories} />,
  },
  {
    id: 'contact',
    title: 'Contact',
    hasContent: true,
    body: <Contact />,
  },
]
const sections = allSections.filter((section) => section.hasContent)

/** Every piece of content on one ordinary page, with no 3D. */
export function QuickView({
  parkProblem,
  onRetryPark,
}: {
  parkProblem?: ParkProblem
  onRetryPark?: () => void
}) {
  const page = useRef<HTMLDivElement>(null)
  const hero = useRef<HTMLElement>(null)
  const [canMove] = useState(() => !prefersReducedMotion())
  const [paused, setPaused] = useState(false)
  const heroOnScreen = useOnScreen(hero)
  const moving = canMove && !paused && heroOnScreen
  const current = useScrollRide(page)
  useEntrances(page)

  // The browser looks for "#projects" before React has drawn it, so jump there now.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
  }, [])

  return (
    <div className="qv" ref={page}>
      <a className="qv-skip" href="#content">
        Skip to content
      </a>

      <header className="qv-hero" ref={hero} data-still={moving ? undefined : ''}>
        <div className="qv-hero-text">
          <h1>
            <HopText text={profile.name} />
          </h1>
          <p>{profile.role}</p>
          <p>{profile.tagline}</p>
          {parkProblem && onRetryPark ? (
            <ParkNotice problem={parkProblem} onRetry={onRetryPark} />
          ) : (
            <ViewLink to="park" className="button">
              Enter the 3D park
            </ViewLink>
          )}
          {resume && (
            <a className="button button-plain" href={resume} download>
              Download resume
            </a>
          )}
        </div>
        <ParkSkyline moving={moving} />
        {canMove && (
          <button type="button" className="qv-pause" onClick={() => setPaused(!paused)}>
            {paused ? 'Play animation' : 'Pause animation'}
          </button>
        )}
      </header>

      <nav className="qv-nav" aria-label="Sections">
        <ul>
          {sections.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`} aria-current={section.id === current ? 'location' : undefined}>
                {section.navLabel ?? section.title}
              </a>
            </li>
          ))}
        </ul>
        <div className="qv-rail" aria-hidden="true">
          <svg className="qv-rail-train" viewBox="0 0 62 18">
            <path d="M1 4 H27 V15 H1 Z" fill="#ff8f9f" />
            <path d="M32 4 H50 Q61 6 61 15 H32 Z" fill="#ffc93c" />
            <path d="M27 11 H32" stroke="#fff" strokeWidth="2" />
            <g fill="#fff">
              <circle cx="7" cy="15" r="3" />
              <circle cx="21" cy="15" r="3" />
              <circle cx="38" cy="15" r="3" />
              <circle cx="54" cy="15" r="3" />
            </g>
          </svg>
        </div>
      </nav>

      <main id="content" className="content" tabIndex={-1}>
        {sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
            <h2 id={`${section.id}-title`}>{section.title}</h2>
            {section.body}
          </section>
        ))}
      </main>
    </div>
  )
}
