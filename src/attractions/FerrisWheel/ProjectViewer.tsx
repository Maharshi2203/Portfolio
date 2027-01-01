import { useState } from 'react'
import { content } from '../../data/content'
import { readyTours, useParkStore } from '../../store/useParkStore'
import { ProjectTabs } from '../../ui/ProjectTabs'
import { Picture, ProjectDetails } from '../../ui/sections'

const { projects } = content

/** One project at a time, starting with the cabin the visitor clicked. */
export default function ProjectViewer() {
  const chosen = useParkStore((state) => state.chosenId)
  const [selected, setSelected] = useState(chosen ?? projects[0]?.id)
  const project = projects.find(({ id }) => id === selected)
  if (!project) {
    return (
      <>
        <p>[ADD YOUR PROJECTS]</p>
        <RideButton />
      </>
    )
  }

  return (
    <>
      <ProjectTabs label="Cabins" projects={projects} selected={project.id} onSelect={setSelected} />
      <article key={project.id} className="project-view">
        {project.video ? (
          <video
            className="section-picture"
            src={project.video}
            controls
            muted
            playsInline
            preload="metadata"
          />
        ) : (
          <Picture image={project.image} emptyLabel={project.title} />
        )}
        <ProjectDetails project={project} />
      </article>
      <RideButton />
    </>
  )
}

function RideButton() {
  const startTour = useParkStore((state) => state.startTour)
  if (!readyTours.has('ferris-wheel')) return null
  return (
    <p className="ride-again">
      <button type="button" className="button" onClick={() => startTour('ferris-wheel')}>
        Ride the Ferris wheel
      </button>
    </p>
  )
}
