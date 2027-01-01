import type { Part } from '../../world/Merged'
import { ball, box, cone, hoop, leaves, part, placed, round, shade, soft, type Triple } from './shapes'

const WOOD = '#8a5a3a'
const DARK = '#5a3d2e'
const BOOKS = ['#c8243f', '#ffc93c', '#128a8c', '#fff1d8', '#e88a2d', '#8a5bb0', '#3f6b52']

/** Something to stand in a room. `solid` is half its size, for what you can't walk through. */
interface Item {
  parts: Part[]
  lights?: Part[]
  at: Triple
  turn?: number
  solid?: [x: number, z: number, height: number]
}

const plant: Part[] = [
  part(shade, '#c8243f', [0, 0.25, 0], [0.55, 0.5, 0.55], [Math.PI, 0, 0]),
  ...[0, 1, 2, 3, 4, 5, 6].map((index) =>
    part(
      leaves,
      index % 2 ? '#4f8a45' : '#6aa656',
      [Math.sin(index * 2.2) * 0.2, 0.75 + index * 0.11, Math.cos(index * 2.2) * 0.2],
      [0.42, 0.34, 0.42],
    ),
  ),
]
const sofa: Part[] = [
  part(soft, '#128a8c', [0, 0.34, 0], [2.3, 0.4, 0.95]),
  part(soft, '#128a8c', [0, 0.72, -0.38], [2.3, 0.8, 0.28]),
  ...[-1.12, 1.12].map((x) => part(soft, '#0c5c5e', [x, 0.46, 0], [0.28, 0.66, 0.98])),
  part(soft, '#ffc93c', [-0.68, 0.72, -0.14], [0.46, 0.42, 0.2], [-0.3, 0, 0]),
  part(soft, '#f27a8a', [0.68, 0.72, -0.14], [0.46, 0.42, 0.2], [-0.3, 0, 0]),
]
const armchair: Part[] = [
  part(soft, '#c8243f', [0, 0.36, 0], [0.9, 0.4, 0.86]),
  part(soft, '#c8243f', [0, 0.82, -0.34], [0.9, 0.95, 0.24]),
  ...[-0.42, 0.42].map((x) => part(soft, '#a81c34', [x, 0.5, 0.02], [0.2, 0.6, 0.84])),
]
const lowTable: Part[] = [
  part(round, WOOD, [0, 0.42, 0], [1.05, 0.07, 1.05]),
  part(round, WOOD, [0, 0.21, 0], [0.16, 0.4, 0.16]),
  part(round, WOOD, [0, 0.03, 0], [0.6, 0.05, 0.6]),
  part(soft, '#c8243f', [-0.14, 0.49, 0.05], [0.4, 0.07, 0.3], [0, 0.4, 0]),
  part(round, '#fff6e0', [0.26, 0.5, -0.1], [0.15, 0.13, 0.15]),
]
const rug = (color: string, width: number, depth: number): Part[] => [
  part(round, color, [0, 0.012, 0], [width, 0.02, depth]),
  part(round, '#fff1d8', [0, 0.02, 0], [width * 0.84, 0.02, depth * 0.84]),
  part(round, color, [0, 0.028, 0], [width * 0.76, 0.02, depth * 0.76]),
]
const lamp: Part[] = [
  part(round, DARK, [0, 0.03, 0], [0.4, 0.05, 0.4]),
  part(round, DARK, [0, 0.8, 0], [0.05, 1.55, 0.05]),
]
const lampShade = [part(shade, '#ffcf87', [0, 1.68, 0], [0.5, 0.38, 0.5])]

const fireplace: Part[] = [
  part(box, '#b4634a', [0, 0.6, 0], [1.9, 1.2, 0.5]),
  ...[0.18, 0.42, 0.66, 0.9].flatMap((y, row) =>
    [-0.8, -0.56, 0.56, 0.8].map((x) =>
      part(box, row % 2 ? '#c27659' : '#a5563f', [x, y, 0.245], [0.21, 0.2, 0.03]),
    ),
  ),
  part(box, '#2a1d1c', [0, 0.46, 0.23], [0.86, 0.86, 0.08]),
  part(box, '#fff1d8', [0, 1.25, 0.04], [2.15, 0.12, 0.66]),
  ...[-0.14, 0.14].map((x) => part(round, DARK, [x, 0.13, 0.3], [0.1, 0.62, 0.1], [0, 0, Math.PI / 2 + x])),
  part(ball, '#128a8c', [-0.75, 1.46, 0.05], [0.22, 0.3, 0.22]),
  part(round, '#ffc93c', [0.72, 1.42, 0.05], [0.1, 0.24, 0.1]),
]
const fire = [
  part(cone, '#ff9a3c', [0, 0.36, 0.3], [0.4, 0.5, 0.16]),
  part(cone, '#ffd257', [-0.12, 0.29, 0.34], [0.2, 0.34, 0.12]),
  part(cone, '#ff7a2f', [0.17, 0.3, 0.32], [0.22, 0.36, 0.12]),
]

/** Shelves full of books, 1.5 m wide. */
const bookcase = (height: number): Part[] => {
  const shelves = Math.round(height / 0.44)
  return [
    ...[-0.76, 0.76].map((x) => part(box, WOOD, [x, height / 2, 0], [0.06, height, 0.38])),
    part(box, DARK, [0, height / 2, -0.17], [1.5, height, 0.03]),
    ...Array.from({ length: shelves + 1 }, (_, shelf) =>
      part(box, WOOD, [0, (shelf / shelves) * height, 0], [1.54, 0.05, 0.38]),
    ),
    ...Array.from({ length: shelves }, (_, shelf) =>
      Array.from({ length: 11 }, (_, book) => {
        const tall = 0.25 + ((book * 7 + shelf * 3) % 5) * 0.022
        return part(
          box,
          BOOKS[(book * 3 + shelf * 2) % BOOKS.length],
          [-0.66 + book * 0.13, (shelf / shelves) * height + 0.03 + tall / 2, 0],
          [0.1 + ((book + shelf) % 3) * 0.008, tall, 0.25],
        )
      }),
    ).flat(),
  ]
}
const desk: Part[] = [
  part(soft, WOOD, [0, 0.75, 0], [2, 0.08, 0.85]),
  ...[-0.9, 0.9].map((x) => part(box, WOOD, [x, 0.37, 0], [0.08, 0.74, 0.74])),
  part(soft, '#2b2340', [0, 1.25, -0.22], [1.1, 0.64, 0.06]),
  part(box, '#2b2340', [0, 0.88, -0.24], [0.1, 0.2, 0.06]),
  part(box, '#2b2340', [0, 0.8, -0.22], [0.36, 0.02, 0.22]),
  part(soft, '#fff6e0', [0, 0.81, 0.14], [0.66, 0.04, 0.2]),
  part(round, '#c8243f', [0.7, 0.87, 0.05], [0.13, 0.17, 0.13]),
  part(soft, '#fff1d8', [-0.68, 0.81, 0.06], [0.34, 0.05, 0.42], [0, 0.2, 0]),
]
const screen = [part(box, '#8fd8dc', [0, 1.25, -0.18], [1, 0.54, 0.02])]
const chair: Part[] = [
  part(soft, '#ffc93c', [0, 0.5, 0], [0.56, 0.1, 0.54]),
  part(soft, '#ffc93c', [0, 0.92, 0.27], [0.54, 0.6, 0.09]),
  part(round, '#2b2340', [0, 0.25, 0], [0.07, 0.5, 0.07]),
  part(round, '#2b2340', [0, 0.05, 0], [0.56, 0.06, 0.56]),
]
const globe: Part[] = [
  part(round, WOOD, [0, 0.36, 0], [0.55, 0.06, 0.55]),
  part(round, WOOD, [0, 0.18, 0], [0.1, 0.36, 0.1]),
  part(round, DARK, [0, 0.03, 0], [0.46, 0.06, 0.46]),
  part(ball, '#4f9fb5', [0, 0.78, 0], [0.56, 0.56, 0.56]),
  ...[0.4, 1.7, 3.1, 4.4, 5.3].map((angle, index) =>
    part(
      ball,
      '#7cab5a',
      [Math.sin(angle) * 0.2, 0.78 + (index % 3) * 0.09 - 0.08, Math.cos(angle) * 0.2],
      [0.24, 0.2, 0.24],
    ),
  ),
  part(hoop, '#ffc93c', [0, 0.78, 0], [0.64, 0.64, 0.64], [0, 0, 0.4]),
]
/** A mortarboard on a stack of books. */
const cap: Part[] = [
  part(round, WOOD, [0, 0.36, 0], [0.62, 0.72, 0.62]),
  ...[0, 1, 2].map((index) =>
    part(
      soft,
      BOOKS[index],
      [0, 0.77 + index * 0.09, 0],
      [0.44 - index * 0.04, 0.08, 0.32],
      [0, index * 0.3, 0],
    ),
  ),
  part(round, '#2b2340', [0, 1.08, 0], [0.27, 0.12, 0.27]),
  part(box, '#2b2340', [0, 1.16, 0], [0.44, 0.03, 0.44], [0, 0.7, 0]),
  part(box, '#ffc93c', [0.2, 1.07, 0.02], [0.02, 0.18, 0.02]),
]
const bench: Part[] = [
  part(soft, '#b9794c', [0, 0.9, 0], [2.5, 0.12, 0.8]),
  ...[-1.1, 1.1].map((x) => part(box, WOOD, [x, 0.44, 0], [0.12, 0.88, 0.66])),
  part(box, WOOD, [0, 0.3, 0], [2.2, 0.06, 0.6]),
  ...[-0.7, 0, 0.66].map((x, index) => part(soft, BOOKS[index + 1], [x, 0.48, 0], [0.5, 0.3, 0.42])),
  // A laptop
  part(box, '#d9cdbd', [-0.6, 0.98, 0.05], [0.56, 0.03, 0.38]),
  part(box, '#2b2340', [-0.6, 1.17, -0.15], [0.56, 0.36, 0.03], [-0.15, 0, 0]),
  // A small robot
  part(soft, '#ffc93c', [0.55, 1.16, 0], [0.3, 0.32, 0.24]),
  part(soft, '#fff6e0', [0.55, 1.46, 0], [0.26, 0.2, 0.22]),
  part(round, '#2b2340', [0.55, 1.62, 0], [0.02, 0.14, 0.02]),
  part(ball, '#c8243f', [0.55, 1.7, 0], [0.06, 0.06, 0.06]),
  ...[-0.2, 0.2].map((x) => part(soft, '#128a8c', [0.55 + x, 1.14, 0.04], [0.08, 0.28, 0.1], [0.3, 0, 0])),
  ...[-0.06, 0.06].map((x) => part(ball, '#128a8c', [0.55 + x, 1.47, 0.11], [0.06, 0.06, 0.04])),
]
const laptop = [part(box, '#8fd8dc', [-0.6, 1.17, -0.13], [0.5, 0.3, 0.02], [-0.15, 0, 0])]
/** A cabinet of computers with winking lights. */
const rack: Part[] = [
  part(soft, '#2b2340', [0, 0.95, 0], [0.8, 1.9, 0.6]),
  ...Array.from({ length: 7 }, (_, row) =>
    part(box, '#453a5e', [0, 0.3 + row * 0.22, 0.29], [0.66, 0.16, 0.05]),
  ),
]
const rackLights = Array.from({ length: 21 }, (_, index) =>
  part(
    box,
    ['#2ff3e0', '#ffb52e', '#7dff8a'][(index * 5) % 3],
    [-0.24 + (index % 3) * 0.1, 0.3 + Math.floor(index / 3) * 0.22, 0.325],
    [0.045, 0.045, 0.02],
  ),
)
const stool: Part[] = [
  part(round, '#c8243f', [0, 0.6, 0], [0.4, 0.08, 0.4]),
  ...[0, 2.1, 4.2].map((angle) =>
    part(round, WOOD, [Math.sin(angle) * 0.13, 0.3, Math.cos(angle) * 0.13], [0.05, 0.6, 0.05]),
  ),
]
const consoleTable: Part[] = [
  part(soft, WOOD, [0, 0.8, 0], [1.3, 0.08, 0.42]),
  ...[-0.55, 0.55].map((x) => part(box, WOOD, [x, 0.4, 0], [0.07, 0.8, 0.34])),
  part(shade, '#128a8c', [-0.3, 0.98, 0], [0.22, 0.3, 0.22]),
  ...[0, 1, 2, 3, 4].map((index) =>
    part(
      ball,
      ['#f27a8a', '#ffc93c', '#fff1d8'][index % 3],
      [-0.3 + Math.sin(index * 1.3) * 0.11, 1.24 + (index % 2) * 0.08, Math.cos(index * 1.3) * 0.1],
      [0.15, 0.15, 0.15],
    ),
  ),
  part(box, '#fff6e0', [0.3, 0.86, 0], [0.3, 0.03, 0.22], [0, 0.3, 0]),
]
const coats: Part[] = [
  part(round, DARK, [0, 0.9, 0], [0.07, 1.8, 0.07]),
  part(round, DARK, [0, 0.03, 0], [0.46, 0.06, 0.46]),
  part(cone, '#ffc93c', [0.02, 1.84, 0], [0.42, 0.26, 0.42]),
  part(soft, '#c8243f', [0.16, 1.2, 0.05], [0.3, 0.85, 0.24]),
  part(soft, '#6a7fb5', [-0.16, 1.25, -0.03], [0.28, 0.75, 0.22]),
]

const items: Item[] = [
  // Entrance hall. The way from the door to every room stays clear.
  {
    parts: [
      part(soft, '#c8243f', [0, 0.014, 0], [1.5, 0.025, 8.6]),
      part(soft, '#e9b23c', [0, 0.02, 0], [1.24, 0.025, 8.3]),
    ],
    at: [0, 0, 0.6],
  },
  { parts: consoleTable, at: [1.86, 0, 0], turn: -Math.PI / 2, solid: [0.24, 0.66, 1] },
  { parts: coats, at: [-1.9, 0, 5.7], solid: [0.2, 0.2, 1.8] },
  { parts: plant, at: [1.85, 0, 5.75], solid: [0.25, 0.25, 1] },
  // Living room: about me
  { parts: rug('#e88a2d', 3.4, 2.6), at: [-5.5, 0, 3.3] },
  { parts: sofa, at: [-5.3, 0, 5.6], turn: Math.PI, solid: [1.25, 0.5, 1] },
  { parts: lowTable, at: [-5.3, 0, 4.15], solid: [0.5, 0.5, 0.5] },
  { parts: fireplace, lights: fire, at: [-5.6, 0, 0.38], solid: [0.95, 0.3, 1.3] },
  { parts: armchair, at: [-3.3, 0, 0.85], turn: 0.5, solid: [0.45, 0.45, 1] },
  { parts: lamp, lights: lampShade, at: [-7.9, 0, 5.75], solid: [0.15, 0.15, 1.6] },
  { parts: plant, at: [-7.95, 0, 0.6], solid: [0.25, 0.25, 1] },
  // Study: experience
  { parts: rug('#128a8c', 2.9, 2.2), at: [-5.4, 0, -3.1] },
  { parts: desk, lights: screen, at: [-5.4, 0, -5.8], solid: [1, 0.45, 1.4] },
  { parts: chair, at: [-5.4, 0, -4.95], solid: [0.28, 0.3, 1] },
  { parts: bookcase(2.2), at: [-3.35, 0, -6.05], solid: [0.78, 0.2, 2.2] },
  { parts: lamp, lights: lampShade, at: [-7.9, 0, -5.8], solid: [0.15, 0.15, 1.6] },
  // Library: education
  { parts: rug('#8a5bb0', 3.2, 2.5), at: [5.4, 0, 3.3] },
  ...[3.35, 4.95, 6.55].map((x): Item => ({
    parts: bookcase(2.64),
    at: [x, 0, 0.34],
    solid: [0.78, 0.2, 2.6],
  })),
  { parts: armchair, at: [4.3, 0, 5.4], turn: Math.PI - 0.5, solid: [0.45, 0.45, 1] },
  { parts: globe, at: [7.9, 0, 0.75], solid: [0.3, 0.3, 1] },
  { parts: cap, at: [6.4, 0, 5.5], solid: [0.32, 0.32, 1.1] },
  { parts: lamp, lights: lampShade, at: [3.1, 0, 5.8], solid: [0.15, 0.15, 1.6] },
  // Workshop: skills
  { parts: rug('#c8243f', 2.8, 2.2), at: [5.4, 0, -3.1] },
  { parts: bench, lights: laptop, at: [5.1, 0, -5.75], solid: [1.3, 0.45, 1.6] },
  { parts: stool, at: [4.5, 0, -4.9], solid: [0.2, 0.2, 0.6] },
  { parts: rack, lights: rackLights, at: [7.85, 0, -5.95], solid: [0.42, 0.34, 1.9] },
  { parts: plant, at: [7.95, 0, -0.55], solid: [0.25, 0.25, 1] },
]

export const furniture = (floor: number): Part[] =>
  items.flatMap(({ parts, at: [x, y, z], turn }) => placed(parts, [x, y + floor, z], turn))
export const furnitureLights = (floor: number): Part[] =>
  items.flatMap(({ lights = [], at: [x, y, z], turn }) => placed(lights, [x, y + floor, z], turn))
export const obstacles = items.flatMap(({ at: [x, , z], solid }) =>
  solid ? [{ x, z, half: [solid[0], solid[2] / 2, solid[1]] as [number, number, number] }] : [],
)
