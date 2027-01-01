import type { Profile } from './types'

/** The browser tab's title. Also written into the built pages, for link previews and search engines. */
export function pageTitle({ name, role }: Profile, view: 'park' | 'quick') {
  return view === 'quick' ? `${name}: projects, skills and contact` : `${name}, ${role}`
}
