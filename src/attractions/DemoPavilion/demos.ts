import { content } from '../../data/content'
import type { Project } from '../../data/types'

export type Demo = Project & { liveUrl: string }

/** Projects with a live link, in the order they appear in content.ts. */
export const demos = content.projects.filter((project): project is Demo => project.liveUrl !== null)
