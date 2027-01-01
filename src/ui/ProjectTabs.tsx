import type { Project } from '../data/types'

interface ProjectTabsProps {
  label: string
  projects: Project[]
  selected: string
  onSelect: (id: string) => void
}

/** A row of buttons for switching between projects. */
export function ProjectTabs({ label, projects, selected, onSelect }: ProjectTabsProps) {
  if (projects.length < 2) return null
  return (
    <div className="project-tabs" role="group" aria-label={label}>
      {projects.map(({ id, title }) => (
        <button key={id} type="button" aria-pressed={id === selected} onClick={() => onSelect(id)}>
          {title}
        </button>
      ))}
    </div>
  )
}
