import type { Part } from '../../world/Merged'
import { HOUSE } from './rooms'
import { ball, box, cone, hoop, leaves, part, round, shade, type Triple } from './shapes'
import type { Opening, Wall } from './walls'

const { halfWidth: W, halfDepth: D, floor, ceiling } = HOUSE
const EAVES = floor + ceiling + 0.12
const OVERHANG = 0.75
const RISE = 4.3
const CREAM = '#fff1d8'
const RED = '#c8243f'
const TEAL = '#0c5c5e'
const STONE = '#b3a394'

const window = (centre: number, width = 1.7): Opening => ({ centre, width, bottom: 1.05, top: 2.6 })
export const DOOR: Opening = { centre: 0, width: 1.9, top: 2.75 }
const SIDING = '#fbe6c4'
const HALL = '#f2d9b0'
const LIVING = '#f3c9a5'
const STUDY = '#a9d3cf'
const LIBRARY = '#d8c3e6'
const WORKSHOP = '#f4d58a'
/** Doorways between the hall and the rooms. */
const doorways: Opening[] = [-3.2, 3.2].map((centre) => ({ centre, width: 1.7, top: 2.55 }))
const split = (from: number) => doorways.filter(({ centre }) => (from < 0 ? centre < 0 : centre > 0))

export const walls: Wall[] = [
  // Front, from west to east
  { along: 'x', at: D, from: -W, to: -2.3, openings: [window(-5.4, 2.1)], colors: [LIVING, SIDING] },
  { along: 'x', at: D, from: -2.3, to: 2.3, openings: [DOOR], colors: [HALL, SIDING] },
  { along: 'x', at: D, from: 2.3, to: W, openings: [window(5.4, 2.1)], colors: [LIBRARY, SIDING] },
  // Back
  { along: 'x', at: -D, from: -W, to: -2.3, openings: [window(-5.4)], colors: [SIDING, STUDY] },
  { along: 'x', at: -D, from: -2.3, to: 2.3, colors: [SIDING, HALL] },
  { along: 'x', at: -D, from: 2.3, to: W, openings: [window(5.1)], colors: [SIDING, WORKSHOP] },
  // Sides. The boards hang between their windows.
  { along: 'z', at: -W, from: -D, to: 0, openings: [window(-5.5, 0.8)], colors: [SIDING, STUDY] },
  { along: 'z', at: -W, from: 0, to: D, openings: [], colors: [SIDING, LIVING] },
  { along: 'z', at: W, from: -D, to: 0, openings: [], colors: [WORKSHOP, SIDING] },
  { along: 'z', at: W, from: 0, to: D, openings: [window(5.5, 0.8)], colors: [LIBRARY, SIDING] },
  // Either side of the hall
  { along: 'z', at: -2.3, from: -D, to: 0, openings: split(-1), colors: [STUDY, HALL] },
  { along: 'z', at: -2.3, from: 0, to: D, openings: split(1), colors: [LIVING, HALL] },
  { along: 'z', at: 2.3, from: -D, to: 0, openings: split(-1), colors: [HALL, WORKSHOP] },
  { along: 'z', at: 2.3, from: 0, to: D, openings: split(1), colors: [HALL, LIBRARY] },
  // Between front and back rooms
  { along: 'x', at: 0, from: -W, to: -2.3, colors: [STUDY, LIVING] },
  { along: 'x', at: 0, from: 2.3, to: W, colors: [WORKSHOP, LIBRARY] },
]

const PORCH = { half: 2.5, deep: 2.3 }
const slope = Math.atan2(RISE, D + OVERHANG)
const reach = Math.hypot(RISE, D + OVERHANG)
const ROWS = 13

/** Overlapping rows of shingles, on the front and back. */
const shingles = [-1, 1].flatMap((side) =>
  Array.from({ length: ROWS }, (_, row): Part => {
    const t = (row + 0.5) / ROWS
    return part(
      box,
      ['#c8243f', '#b81f39', '#d23a50'][(row * 2 + (side > 0 ? 1 : 0)) % 3],
      [0, EAVES + RISE * t + 0.1, side * (D + OVERHANG) * (1 - t)],
      [W * 2 + OVERHANG * 2, 0.13, reach / ROWS + 0.16],
      [side * (slope + 0.09), 0, 0],
    )
  }),
)
/** The triangle of wall under each end of the roof. */
const gables = [-1, 1].flatMap((side) =>
  Array.from({ length: 12 }, (_, row): Part => {
    const t = (row + 0.5) / 12
    return part(
      box,
      row % 2 ? SIDING : '#f6dcb4',
      [side * (W - 0.02), EAVES + RISE * t * 0.97, 0],
      [0.24, (RISE / 12) * 0.98, D * 2 * (1 - t) + 0.1],
    )
  }),
)

/** A small gable with a lit window, standing on the front of the roof. */
const dormer = (x: number): Part[] => {
  const z = D - 2.2
  const y = EAVES + 1.25
  return [
    part(box, SIDING, [x, y + 0.5, z], [1.7, 1.5, 2]),
    part(box, '#fffaf0', [x, y + 0.55, z + 1.01], [1.06, 1.06, 0.06]),
    ...[-1, 1].map((side) =>
      part(box, '#a81c34', [x + side * 0.52, y + 1.55, z + 0.1], [1.34, 0.12, 2.5], [0, 0, -side * 0.72]),
    ),
    ...[0, 1, 2, 3].map((row) =>
      part(box, SIDING, [x, y + 1.3 + row * 0.17, z + 0.9], [1.5 - row * 0.4, 0.18, 0.2]),
    ),
  ]
}
const DORMERS = [-5.2, 5.2]

const flowers = (x: number, y: number, z: number, width: number): Part[] => [
  part(box, TEAL, [x, y, z], [width, 0.26, 0.32]),
  ...Array.from({ length: Math.round(width / 0.2) }, (_, index): Part[] => {
    const at = x - width / 2 + 0.1 + index * 0.2
    return [
      part(leaves, index % 2 ? '#5c9a46' : '#4f8a45', [at, y + 0.2, z], [0.3, 0.28, 0.32]),
      part(
        ball,
        ['#f27a8a', '#ffc93c', '#fff6e0', RED][index % 4],
        [at, y + 0.35 + (index % 3) * 0.03, z + 0.07],
        [0.14, 0.14, 0.14],
      ),
    ]
  }).flat(),
]

const column = (x: number, z: number): Part[] => [
  part(round, CREAM, [x, 1.55, z], [0.24, 2.9, 0.24]),
  part(box, STONE, [x, 0.3, z], [0.42, 0.5, 0.42]),
  part(box, CREAM, [x, 2.98, z], [0.4, 0.14, 0.4]),
]

const porch: Part[] = [
  part(box, '#b9794c', [0, floor - 0.09, D + PORCH.deep / 2], [PORCH.half * 2, 0.18, PORCH.deep]),
  part(box, STONE, [0, 0.05, D + PORCH.deep + 0.2], [2.6, 0.1, 0.5]),
  ...[-PORCH.half + 0.25, -1.3, 1.3, PORCH.half - 0.25].flatMap((x) => column(x, D + PORCH.deep - 0.25)),
  part(box, CREAM, [0, 3.14, D + PORCH.deep / 2], [PORCH.half * 2 + 0.2, 0.2, PORCH.deep + 0.1]),
  // The porch has a little roof of its own
  ...[-1, 1].map((side) =>
    part(
      box,
      '#b81f39',
      [(side * (PORCH.half + 0.3)) / 2, 3.95, D + PORCH.deep / 2 - 0.2],
      [Math.hypot(PORCH.half + 0.3, 1.5), 0.15, PORCH.deep + 1],
      [0, 0, -side * Math.atan2(1.5, PORCH.half + 0.3)],
    ),
  ),
  ...Array.from({ length: 7 }, (_, row) =>
    part(
      box,
      row % 2 ? SIDING : '#f6dcb4',
      [0, 3.33 + row * 0.19, D + PORCH.deep - 0.02],
      [PORCH.half * 2 * (1 - (row + 0.4) / 7.4), 0.2, 0.14],
    ),
  ),
  // Railings beside the steps
  ...[-1, 1].flatMap((side) => [
    part(box, CREAM, [side * 1.9, 1, D + PORCH.deep - 0.25], [0.95, 0.09, 0.09]),
    part(box, CREAM, [side * 1.9, 0.42, D + PORCH.deep - 0.25], [0.95, 0.07, 0.07]),
    ...[1.55, 1.8, 2.05].map((x) =>
      part(box, CREAM, [side * x, 0.7, D + PORCH.deep - 0.25], [0.06, 0.55, 0.06]),
    ),
    // The double doors stand open against the front wall
    part(box, TEAL, [side * 1.43, floor + 1.28, D + 0.19], [0.92, 2.5, 0.08]),
    part(box, '#2f8f92', [side * 1.43, floor + 1.75, D + 0.24], [0.62, 1, 0.04]),
    part(box, '#2f8f92', [side * 1.43, floor + 0.65, D + 0.24], [0.62, 0.7, 0.04]),
    part(ball, '#ffc93c', [side * 1.1, floor + 1.15, D + 0.3], [0.11, 0.11, 0.11]),
    // A wreath of flowers on each
    part(hoop, '#4f8a45', [side * 1.43, floor + 1.8, D + 0.29], [0.44, 0.44, 0.9]),
  ]),
]

/** A climbing rose up the front corner. */
const rose = Array.from({ length: 34 }, (_, index): Part[] => {
  const y = 0.2 + index * 0.1
  const x = -W + 0.35 + Math.sin(index * 1.7) * 0.42 + Math.max(index - 20, 0) * 0.13
  return [
    part(leaves, index % 2 ? '#4f8a45' : '#64a04e', [x, y, D + 0.25], [0.52, 0.42, 0.34]),
    ...(index % 2
      ? [
          part(
            ball,
            index % 4 === 1 ? '#f27a8a' : '#fff1d8',
            [x + 0.1, y + 0.1, D + 0.42],
            [0.17, 0.17, 0.14],
          ),
        ]
      : []),
  ]
}).flat()

/** A low hedge and fence around the front garden, open at the path. */
const garden: Part[] = [-1, 1].flatMap((side): Part[] => [
  ...Array.from({ length: 17 }, (_, index): Part[] => {
    const x = side * (1.9 + index * 0.44)
    return [
      part(box, '#fffaf0', [x, 0.42, D + 5.4], [0.13, 0.84, 0.06]),
      part(cone, '#fffaf0', [x, 0.92, D + 5.4], [0.15, 0.16, 0.08]),
    ]
  }).flat(),
  ...[0.3, 0.66].map((y) => part(box, '#fffaf0', [side * 5.42, y, D + 5.37], [7.3, 0.07, 0.05])),
  ...Array.from({ length: 11 }, (_, index) =>
    part(
      ball,
      ['#f27a8a', '#ffc93c', '#8a5bb0', '#fff6e0'][(index * 3) % 4],
      [side * (2.2 + index * 0.62), 0.42 + (index % 3) * 0.06, D + 4.85],
      [0.28, 0.28, 0.28],
    ),
  ),
  ...Array.from({ length: 11 }, (_, index) =>
    part(
      leaves,
      index % 2 ? '#5c9a46' : '#4f8a45',
      [side * (2.2 + index * 0.62), 0.2, D + 4.85],
      [0.6, 0.5, 0.6],
    ),
  ),
  // Clipped trees in pots
  part(shade, RED, [side * 2.2, floor + 0.28, D + PORCH.deep + 0.55], [0.6, 0.55, 0.6], [Math.PI, 0, 0]),
  part(round, '#6b4428', [side * 2.2, 0.95, D + PORCH.deep + 0.55], [0.09, 0.8, 0.09]),
  ...[1.35, 1.78, 2.1].map((y, index) =>
    part(
      leaves,
      '#5c9a46',
      [side * 2.2, y, D + PORCH.deep + 0.55],
      [0.82 - index * 0.2, 0.74 - index * 0.16, 0.82 - index * 0.2],
    ),
  ),
])

export const shell: Part[] = [
  // Stone footing, floors and ceiling
  part(box, STONE, [0, 0.06, 0], [W * 2 + 0.5, 0.12, D * 2 + 0.5]),
  part(box, '#c98a58', [0, floor - 0.04, 0], [W * 2, 0.08, D * 2]),
  ...Array.from({ length: 21 }, (_, index) =>
    part(box, '#b07448', [0, floor + 0.001, -D + 0.3 + index * 0.6], [W * 2, 0.006, 0.02]),
  ),
  part(box, '#fff8ea', [0, EAVES - 0.06, 0], [W * 2, 0.12, D * 2]),
  ...[-4.2, 0, 4.2].map((z) => part(box, '#a86c45', [0, EAVES - 0.19, z], [W * 2, 0.16, 0.2])),
  // Corners
  ...[-W, W].flatMap((x) => [-D, D].map((z) => part(box, '#fffaf0', [x, EAVES / 2, z], [0.42, EAVES, 0.42]))),
  ...shingles,
  ...gables,
  part(box, '#a81c34', [0, EAVES + RISE + 0.12, 0], [W * 2 + OVERHANG * 2, 0.2, 0.34]),
  ...DORMERS.flatMap(dormer),
  // Chimney
  part(box, '#b4634a', [-6.4, EAVES + 3.6, -1.6], [1, 3.6, 0.9]),
  part(box, CREAM, [-6.4, EAVES + 5.4, -1.6], [1.25, 0.2, 1.15]),
  ...[-0.24, 0.24].map((x) => part(round, '#c27659', [-6.4 + x, EAVES + 5.66, -1.6], [0.3, 0.4, 0.3])),
  ...porch,
  ...flowers(-5.4, 0.78, D + 0.35, 2.3),
  ...flowers(5.4, 0.78, D + 0.35, 2.3),
  ...[-1, 1].flatMap((side) =>
    [-1, 1].flatMap((edge) => {
      const at: Triple = [side * 5.4 + edge * 1.48, 1.82, D + 0.16]
      return [
        part(box, TEAL, at, [0.52, 1.66, 0.07]),
        ...[-0.55, -0.2, 0.15, 0.5].map((y) =>
          part(box, '#2f8f92', [at[0], at[1] + y, at[2] + 0.045], [0.4, 0.05, 0.03]),
        ),
      ]
    }),
  ),
  ...rose,
  ...garden,
  // Wreath flowers, letterbox and doormat
  part(box, RED, [2.45, 1.05, D + 5.7], [0.3, 0.3, 0.46]),
  part(round, CREAM, [2.45, 0.45, D + 5.7], [0.1, 0.9, 0.1]),
  part(box, '#8a5a3a', [0, floor + 0.015, D + 0.9], [1.3, 0.03, 0.75]),
]

export const shellLights: Part[] = [
  ...DORMERS.map((x) => part(box, '#ffcf87', [x, EAVES + 1.8, D - 1.17], [0.86, 0.86, 0.03])),
  ...[-1, 1].map((side) =>
    part(ball, '#ffcf87', [side * 1.3, 2.45, D + PORCH.deep - 0.25], [0.26, 0.32, 0.26]),
  ),
  // One over each room
  ...[
    [0, 3.4],
    [0, -3],
    [-5.4, 3.2],
    [-5.4, -3.2],
    [5.4, 3.2],
    [5.4, -3.2],
  ].map(([x, z]) => part(ball, '#ffdba0', [x, EAVES - 0.42, z], [0.5, 0.3, 0.5])),
]
export const PORCH_COLUMNS = [-PORCH.half + 0.25, -1.3, 1.3, PORCH.half - 0.25].map((x) => [
  x,
  D + PORCH.deep - 0.25,
])
export const PORCH_FLOOR = { half: PORCH.half, deep: PORCH.deep, z: D + PORCH.deep / 2 }
export const ROOF_TOP = EAVES + RISE
