/** An image in public/images. `src` is a path such as "/images/project-1.webp". */
export interface ContentImage {
  src: string
  /** Describes the image for screen readers. */
  alt: string
}

export interface Profile {
  name: string
  role: string
  /** One line. */
  tagline: string
  /** One entry per line, 3 to 4 lines. */
  bio: string[]
}

export interface SkillGroup {
  id: string
  title: string
  skills: string[]
}

export interface Project {
  id: string
  title: string
  description: string
  /** What you did on it. Leave it empty ('') to hide the line. */
  myRole: string
  tech: string[]
  /** null hides the button. */
  liveUrl: string | null
  /**
   * Whether liveUrl may load inside the demo pavilion. Some sites refuse;
   * `npm run check-links` tells you which.
   */
  embed: boolean
  /** null hides the button. */
  codeUrl: string | null
  /** null shows a placeholder tile. */
  image: ContentImage | null
  /** A short preview in public/videos, for demos that can't be embedded. */
  video: string | null
}

export interface TimelineEntry {
  id: string
  kind: 'experience' | 'education'
  /** Job title or qualification. */
  title: string
  /** Company or school. */
  organisation: string
  /** null for both leaves the dates out. */
  start: string | null
  end: string | null
  /** What you achieved there. */
  achievement: string
}

export interface Memory {
  id: string
  caption: string
  date?: string
  /** null shows a placeholder frame. */
  photo: ContentImage | null
}

export interface Contact {
  /**
   * The last part of your Formspree form's address: for
   * https://formspree.io/f/abcdwxyz it is 'abcdwxyz'. null hides the form
   * on the live site.
   */
  formId: string | null
  /** A line of welcome above the form. */
  note: string | null
  email: string | null
  linkedin: string | null
  github: string | null
}

/** The person who welcomes visitors at the gate. */
export interface GreeterLines {
  /** Said aloud when someone enters the park. */
  welcome: string
  /** Said in turn when a visitor clicks on them. */
  lines: string[]
  /** Said when they set off to show a visitor the way. {place} becomes the ride's name. */
  lead: string
  /** Said on arrival. */
  arrive: string
}

export interface Content {
  /** Used in link previews. null uses the address Vercel gives the site. */
  siteUrl: string | null
  profile: Profile
  greeter: GreeterLines
  skillGroups: SkillGroup[]
  projects: Project[]
  /** Shown in this order. */
  timeline: TimelineEntry[]
  memories: Memory[]
  contact: Contact
  /** A PDF in public, such as "/resume.pdf". null hides the download. */
  resume: string | null
  /** Shown in the About section, and by gold balloons in the balloon burst game. */
  funFacts: string[]
}
