import { useState, type ReactNode } from 'react'
import { content } from '../data/content'
import { rooms, type RoomId } from '../attractions/StoryHouse/rooms'
import { useParkStore } from '../store/useParkStore'
import { About, Projects, Skills, Timeline } from './sections'

const { profile, projects, skillGroups, timeline, funFacts } = content
const experience = timeline.filter(({ kind }) => kind === 'experience')
const education = timeline.filter(({ kind }) => kind === 'education')

const bodies: Record<RoomId, ReactNode> = {
  hall: projects.length ? <Projects projects={projects} /> : <p>[ADD YOUR PROJECTS]</p>,
  about: <About profile={profile} funFacts={funFacts} />,
  experience: experience.length ? <Timeline entries={experience} /> : <p>[ADD YOUR EXPERIENCE]</p>,
  education: education.length ? <Timeline entries={education} /> : <p>[ADD YOUR EDUCATION]</p>,
  skills: skillGroups.length ? <Skills groups={skillGroups} /> : <p>[ADD YOUR SKILLS]</p>,
}
const order: RoomId[] = ['about', 'hall', 'experience', 'education', 'skills']

/** Everything on the walls of the story house, one room at a time, starting with the room the visitor is in. */
export function StoryRooms() {
  const started = useParkStore((state) => state.chosenId)
  const [chosen, setChosen] = useState<RoomId>(() => order.find((id) => id === started) ?? 'about')

  return (
    <>
      <div className="project-tabs" role="group" aria-label="Rooms">
        {order.map((id) => (
          <button key={id} type="button" aria-pressed={id === chosen} onClick={() => setChosen(id)}>
            {rooms.find((room) => room.id === id)!.topic}
          </button>
        ))}
      </div>
      {bodies[chosen]}
    </>
  )
}
