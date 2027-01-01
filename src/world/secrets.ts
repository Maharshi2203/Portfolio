import type { Point } from '../data/park'

export type SecretId = 'gnome' | 'duck' | 'capsule'

/** Things hidden off the beaten path. Walking right up to one finds it. */
export const secrets: { id: SecretId; name: string; clue: string; point: Point }[] = [
  {
    id: 'gnome',
    name: 'The night gardener',
    clue: 'Someone small looks after the lawn behind the story house.',
    point: [42.5, 17.5],
  },
  {
    id: 'duck',
    name: 'The golden duck',
    clue: 'It keeps to its own pond, in the shadow of the big wheel.',
    point: [19, -63],
  },
  {
    id: 'capsule',
    name: 'The time capsule',
    clue: 'Buried where the coaster runs in a ring.',
    point: [-36, -41],
  },
]
export const SECRET_TICKETS = 2
export const FIND_DISTANCE = 2.6
