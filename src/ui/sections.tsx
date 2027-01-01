import type { ContentImage, Memory, Profile, Project, SkillGroup, TimelineEntry } from '../data/types'
import { datesOf } from '../data/dates'
import './sections.css'

export function Picture({ image, emptyLabel }: { image: ContentImage | null; emptyLabel: string }) {
  return image ? (
    <img className="section-picture" src={image.src} alt={image.alt} loading="lazy" decoding="async" />
  ) : (
    <div className="section-picture section-picture-empty">{emptyLabel}</div>
  )
}

export function About({ profile, funFacts }: { profile: Profile; funFacts: string[] }) {
  return (
    <div className="section-bio">
      {profile.bio.map((line, index) => (
        <p key={index}>{line}</p>
      ))}
      {funFacts.length > 0 && (
        <>
          <h3>Fun facts</h3>
          <ul>
            {funFacts.map((fact, index) => (
              <li key={index}>{fact}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

/** What the button to a live project says. */
export function liveLabel(url: string) {
  return url.startsWith('https://play.google.com/') ? 'See it on Google Play' : 'Live demo'
}

export function Projects({ projects }: { projects: Project[] }) {
  return (
    <ul className="section-projects">
      {projects.map((project) => (
        <li key={project.id} className="section-project">
          <Picture image={project.image} emptyLabel={project.title} />
          <ProjectDetails project={project} />
        </li>
      ))}
    </ul>
  )
}

export function ProjectDetails({ project }: { project: Project }) {
  return (
    <div className="section-project-body">
      <h3>{project.title}</h3>
      <p>{project.description}</p>
      {project.myRole && <p className="section-muted">{project.myRole}</p>}
      <ul className="section-tech" aria-label="Built with">
        {project.tech.map((tech) => (
          <li key={tech}>{tech}</li>
        ))}
      </ul>
      {(project.liveUrl || project.codeUrl) && (
        <p className="section-project-links">
          {project.liveUrl && (
            <a className="button" href={project.liveUrl} target="_blank" rel="noreferrer">
              {liveLabel(project.liveUrl)}
              <span className="visually-hidden">: {project.title}</span>
            </a>
          )}
          {project.codeUrl && (
            <a href={project.codeUrl} target="_blank" rel="noreferrer">
              View code<span className="visually-hidden"> for {project.title}</span>
            </a>
          )}
        </p>
      )}
    </div>
  )
}

export function Skills({ groups }: { groups: SkillGroup[] }) {
  return (
    <dl className="section-skills">
      {groups.map((group) => (
        <div key={group.id}>
          <dt>{group.title}</dt>
          {group.skills.map((skill) => (
            <dd key={skill}>{skill}</dd>
          ))}
        </div>
      ))}
    </dl>
  )
}

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <ol className="section-timeline">
      {entries.map((entry) => (
        <li key={entry.id} data-undated={datesOf(entry) ? undefined : ''}>
          {datesOf(entry) && <p className="section-dates">{datesOf(entry)}</p>}
          <div>
            <h3>{entry.title}</h3>
            <p className="section-organisation">{entry.organisation}</p>
            <p>{entry.achievement}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function Memories({ memories }: { memories: Memory[] }) {
  return (
    <ul className="section-memories">
      {memories.map((memory) => (
        <li key={memory.id}>
          <figure>
            <Picture image={memory.photo} emptyLabel="[PHOTO]" />
            <figcaption>
              {memory.caption}
              {memory.date && <span className="section-muted">{memory.date}</span>}
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  )
}
