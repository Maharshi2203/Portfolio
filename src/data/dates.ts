import type { TimelineEntry } from './types'

/** "July 2023 to May 2027", or nothing when there are no dates. */
export const datesOf = ({ start, end }: TimelineEntry) => [start, end].filter(Boolean).join(' to ')
