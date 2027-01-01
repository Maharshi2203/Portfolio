import {
  BoxGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Part } from '../../world/Merged'

const box = new BoxGeometry(1, 1, 1)
const soft = new RoundedBoxGeometry(1, 1, 1, 3, 0.1)
const round = new CylinderGeometry(0.5, 0.5, 1, 24)
const ball = new SphereGeometry(0.5, 20, 14)
const cone = new ConeGeometry(0.5, 1, 20)

export type Triple = readonly [number, number, number]
const part = (
  geometry: Part['geometry'],
  color: string,
  position: Triple,
  scale: Triple = [1, 1, 1],
  rotation?: Triple,
): Part => ({ geometry, color, position, scale, rotation })

const RED = '#c8243f'
const DARK_RED = '#a81b33'
const CREAM = '#fff1d8'
const TEAL = '#128a8c'
const DARK_TEAL = '#0c5c5e'
const GOLD = '#ffc93c'
const WOOD = '#8a5a3a'
const PAPER = '#fffaf0'
const KRAFT = '#d9a06a'
const INK = '#2b2340'
const LEAF = '#3f8f4a'

export const WIDTH = 7.4
export const DEPTH = 4.4
export const WALL = 3.3
export const FRONT = DEPTH / 2
export const RIDGE = 1.9
const EAVES = WALL + 0.2
const SLOPE = Math.atan2(RIDGE, WIDTH / 2 + 0.45)

/** The serving hatch: a real opening with a room behind it. */
const HATCH = { left: -0.2, right: 2.9, bottom: 1.1, top: 2.78, deep: 1.7 }
const hatchX = (HATCH.left + HATCH.right) / 2
const hatchWidth = HATCH.right - HATCH.left
const backZ = FRONT - HATCH.deep

/** A flat envelope with its flap drawn on, facing +z. */
export const envelope = (x: number, y: number, z: number, width: number, flapColor = RED): Part[] => {
  const height = width * 0.66
  const flap = Math.atan2(height * 0.52, width / 2)
  const edge = Math.hypot(width / 2, height * 0.52)
  return [
    part(soft, PAPER, [x, y, z], [width, height, width * 0.066]),
    ...[-1, 1].map((side) =>
      part(
        box,
        flapColor,
        [x + (side * width) / 4, y + height / 2 - height * 0.27, z + width * 0.04],
        [edge, width * 0.045, width * 0.02],
        [0, 0, side * flap],
      ),
    ),
  ]
}

const parcel = (x: number, y: number, z: number, size: Triple, turn = 0, ribbon = RED): Part[] => [
  part(soft, KRAFT, [x, y + size[1] / 2, z], size, [0, turn, 0]),
  part(box, ribbon, [x, y + size[1] / 2, z], [size[0] * 0.16, size[1] + 0.02, size[2] + 0.02], [0, turn, 0]),
  part(box, ribbon, [x, y + size[1] / 2, z], [size[0] + 0.02, size[1] + 0.02, size[2] * 0.16], [0, turn, 0]),
  // A bow on top
  ...[-1, 1].map((side) =>
    part(ball, ribbon, [x + side * 0.09, y + size[1] + 0.06, z], [0.2, 0.11, 0.1], [0, turn, side * 0.5]),
  ),
]

const BLOOMS = ['#f27a8a', GOLD, '#ffffff', RED, '#c98bff']
/** A row of flowers over leaves, for boxes and pots. */
const flowers = (x: number, y: number, z: number, width: number, count: number): Part[] =>
  Array.from({ length: count }, (_, index): Part[] => {
    const across = x + (index / Math.max(count - 1, 1) - 0.5) * width
    const lift = index % 2 ? 0.1 : 0.02
    return [
      part(ball, LEAF, [across, y, z], [0.3, 0.26, 0.28]),
      part(ball, BLOOMS[index % BLOOMS.length], [across, y + 0.12 + lift, z + 0.08], [0.17, 0.17, 0.17]),
    ]
  }).flat()

const pot = (x: number, z: number): Part[] => [
  part(round, DARK_TEAL, [x, 0.5, z], [0.6, 0.52, 0.6]),
  part(round, GOLD, [x, 0.74, z], [0.68, 0.07, 0.68]),
  ...flowers(x, 0.9, z, 0.34, 3),
  ...flowers(x, 0.92, z + 0.16, 0.2, 2),
]

const gable = new ExtrudeGeometry(
  new Shape()
    .moveTo(-WIDTH / 2, 0)
    .lineTo(WIDTH / 2, 0)
    .lineTo(0, (RIDGE * WIDTH) / (WIDTH + 0.9)),
  { depth: DEPTH, bevelEnabled: false },
)

/** A piece of the front wall, as thick as the room behind the hatch is deep. */
const wallPiece = (left: number, right: number, bottom: number, top: number) =>
  part(
    box,
    CREAM,
    [(left + right) / 2, (bottom + top) / 2, FRONT - HATCH.deep / 2],
    [right - left, top - bottom, HATCH.deep],
  )

const AWNING = { stripes: 11, out: 1.3, tilt: 0.42, y: 3.13 }
const stripe = (hatchWidth + 0.5) / AWNING.stripes
const awningEdge: Triple = [
  0,
  AWNING.y - (Math.sin(AWNING.tilt) * AWNING.out) / 2,
  FRONT + 0.55 + (Math.cos(AWNING.tilt) * AWNING.out) / 2,
]

export const building: Part[] = [
  // Two steps up to the porch
  part(box, '#e9c79a', [0, 0.12, 0.5], [WIDTH + 1.6, 0.24, DEPTH + 2.2]),
  part(box, '#d9ae7c', [0, 0.06, 0.65], [WIDTH + 2.2, 0.12, DEPTH + 2.8]),
  // Walls, with the hatch left open
  part(box, CREAM, [0, EAVES / 2 + 0.1, -HATCH.deep / 2], [WIDTH, EAVES - 0.2, DEPTH - HATCH.deep]),
  wallPiece(-WIDTH / 2, HATCH.left, 0.2, EAVES),
  wallPiece(HATCH.right, WIDTH / 2, 0.2, EAVES),
  wallPiece(HATCH.left, HATCH.right, 0.2, HATCH.bottom),
  wallPiece(HATCH.left, HATCH.right, HATCH.top, EAVES),
  part(box, TEAL, [0, 0.61, 0], [WIDTH + 0.1, 0.78, DEPTH + 0.1]),
  part(box, GOLD, [0, 1.02, 0], [WIDTH + 0.14, 0.07, DEPTH + 0.14]),
  ...[-1, 1].map((side) =>
    part(box, '#ffe3b8', [side * (WIDTH / 2 - 0.1), 2.25, FRONT - 0.08], [0.26, 2.4, 0.26]),
  ),
  part(gable, '#ffe3b8', [0, EAVES, -DEPTH / 2]),
  ...[-1, 1].flatMap((side) => {
    const length = Math.hypot(WIDTH / 2 + 0.45, RIDGE)
    const middle: Triple = [side * (WIDTH / 4 + 0.12), EAVES + RIDGE / 2 + 0.1, 0.1]
    return [
      part(box, RED, middle, [length + 0.1, 0.2, DEPTH + 1], [0, 0, -side * SLOPE]),
      // Ribs along the roof, and a pale edge facing the street
      ...[-1, 0, 1].map((rib) =>
        part(
          box,
          DARK_RED,
          [
            middle[0] + Math.cos(SLOPE) * rib * side * 1.1 + side * Math.sin(SLOPE) * 0.12,
            middle[1] - Math.sin(SLOPE) * rib * 1.1 + Math.cos(SLOPE) * 0.12,
            0.1,
          ],
          [0.1, 0.07, DEPTH + 1],
          [0, 0, -side * SLOPE],
        ),
      ),
      part(
        box,
        PAPER,
        [middle[0], middle[1], FRONT + 0.63],
        [length + 0.12, 0.26, 0.07],
        [0, 0, -side * SLOPE],
      ),
    ]
  }),
  // Door, with a letter slot and a mat
  part(soft, RED, [-2.2, 1.4, FRONT + 0.03], [1.42, 2.4, 0.14]),
  part(soft, TEAL, [-2.2, 1.3, FRONT + 0.09], [1.12, 2.12, 0.12]),
  part(box, DARK_TEAL, [-2.2, 0.72, FRONT + 0.155], [0.8, 0.62, 0.02]),
  part(box, GOLD, [-2.2, 1.24, FRONT + 0.17], [0.42, 0.13, 0.04]),
  part(box, INK, [-2.2, 1.24, FRONT + 0.195], [0.32, 0.045, 0.02]),
  part(ball, GOLD, [-1.8, 1.3, FRONT + 0.2], [0.14, 0.14, 0.14]),
  part(box, DARK_RED, [-2.2, 0.26, FRONT + 0.62], [1.3, 0.05, 0.7]),
  // Hatch: frame, counter, flowers and a scalloped awning
  part(box, WOOD, [hatchX, HATCH.top + 0.05, FRONT + 0.06], [hatchWidth + 0.3, 0.14, 0.2]),
  ...[HATCH.left, HATCH.right].map((x) =>
    part(box, WOOD, [x, (HATCH.top + HATCH.bottom) / 2, FRONT + 0.06], [0.15, HATCH.top - HATCH.bottom, 0.2]),
  ),
  part(soft, KRAFT, [hatchX, HATCH.bottom, FRONT + 0.22], [hatchWidth + 0.5, 0.15, 1]),
  part(box, WOOD, [hatchX, 0.78, FRONT + 0.3], [hatchWidth + 0.1, 0.34, 0.36]),
  ...flowers(hatchX, 1, FRONT + 0.36 + 0.5, hatchWidth - 0.1, 9),
  part(box, WOOD, [hatchX, 0.86, FRONT + 0.86], [hatchWidth + 0.1, 0.2, 0.32]),
  ...Array.from({ length: AWNING.stripes }, (_, index): Part[] => {
    const x = hatchX + (index - (AWNING.stripes - 1) / 2) * stripe
    const color = index % 2 ? PAPER : RED
    return [
      part(box, color, [x, AWNING.y, FRONT + 0.55], [stripe, 0.07, AWNING.out], [AWNING.tilt, 0, 0]),
      part(ball, color, [x, awningEdge[1] - 0.02, awningEdge[2]], [stripe, 0.36, 0.07]),
    ]
  }).flat(),
  // Bell and letters on the counter
  part(soft, PAPER, [0.35, HATCH.bottom + 0.11, FRONT + 0.3], [0.5, 0.06, 0.34], [0, 0.3, 0]),
  part(soft, '#d5eceb', [0.38, HATCH.bottom + 0.17, FRONT + 0.3], [0.5, 0.05, 0.34], [0, -0.15, 0]),
  part(round, GOLD, [2.55, HATCH.bottom + 0.1, FRONT + 0.35], [0.3, 0.06, 0.3]),
  part(ball, GOLD, [2.55, HATCH.bottom + 0.14, FRONT + 0.35], [0.25, 0.24, 0.25]),
  part(ball, RED, [2.55, HATCH.bottom + 0.28, FRONT + 0.35], [0.06, 0.06, 0.06]),
  // A dark board, so the neon lettering on it reads by day too
  part(soft, GOLD, [0, EAVES + 0.47, FRONT + 0.02], [3.5, 0.78, 0.06]),
  part(soft, INK, [0, EAVES + 0.47, FRONT + 0.05], [3.36, 0.66, 0.06]),
  ...envelope(0, EAVES + 1.2, FRONT + 0.05, 0.8),
  // Pillar box
  part(round, INK, [-3.6, 0.33, FRONT + 1.1], [0.96, 0.2, 0.96]),
  part(round, RED, [-3.6, 1.1, FRONT + 1.1], [0.8, 1.5, 0.8]),
  part(round, GOLD, [-3.6, 0.5, FRONT + 1.1], [0.84, 0.06, 0.84]),
  part(round, GOLD, [-3.6, 1.76, FRONT + 1.1], [0.84, 0.05, 0.84]),
  part(round, DARK_RED, [-3.6, 1.88, FRONT + 1.1], [0.96, 0.13, 0.96]),
  part(ball, RED, [-3.6, 1.93, FRONT + 1.1], [0.88, 0.5, 0.88]),
  part(ball, GOLD, [-3.6, 2.21, FRONT + 1.1], [0.15, 0.15, 0.15]),
  part(box, INK, [-3.6, 1.55, FRONT + 1.48], [0.46, 0.09, 0.08]),
  ...envelope(-3.6, 1.14, FRONT + 1.5, 0.42),
  // Parcels waiting to go, and pots beside the door
  ...parcel(3.5, 0.24, FRONT + 1.12, [0.8, 0.6, 0.7], 0.2),
  ...parcel(3.45, 0.84, FRONT + 1.1, [0.5, 0.36, 0.45], -0.3, TEAL),
  ...parcel(2.55, 0.24, FRONT + 1.28, [0.55, 0.42, 0.5], -0.25, GOLD),
  ...pot(-1.1, FRONT + 0.42),
  ...pot(-3.25, FRONT + 0.42),
  // Launch pad for the balloon
  part(round, DARK_TEAL, [5.2, 0.14, 1.9], [2.2, 0.28, 2.2]),
  part(round, GOLD, [5.2, 0.3, 1.9], [1.7, 0.06, 1.7]),
  part(round, RED, [5.2, 0.33, 1.9], [1.1, 0.06, 1.1]),
  part(round, PAPER, [5.2, 0.36, 1.9], [0.5, 0.06, 0.5]),
]

const COLUMNS = 7
const ROWS = 3
const shelf = { width: hatchWidth / COLUMNS, height: (HATCH.top - HATCH.bottom) / ROWS }
const LETTERS = [PAPER, '#f7c6cd', '#bfe3e2', GOLD, '#d9c6f0', KRAFT]

/** The sorting room behind the hatch: pigeonholes full of letters. */
export const room: Part[] = [
  part(box, '#e8b67c', [hatchX, 1.94, backZ + 0.03], [hatchWidth, 1.7, 0.06]),
  ...Array.from({ length: COLUMNS + 1 }, (_, index) =>
    part(
      box,
      '#a8683c',
      [HATCH.left + index * shelf.width, 1.94, backZ + 0.2],
      [0.05, HATCH.top - HATCH.bottom, 0.34],
    ),
  ),
  ...Array.from({ length: ROWS + 1 }, (_, row) =>
    part(box, '#a8683c', [hatchX, HATCH.bottom + row * shelf.height, backZ + 0.2], [hatchWidth, 0.05, 0.34]),
  ),
  ...Array.from({ length: COLUMNS * ROWS }, (_, cell): Part[] => {
    const column = cell % COLUMNS
    const row = Math.floor(cell / COLUMNS)
    const x = HATCH.left + (column + 0.5) * shelf.width
    const y = HATCH.bottom + row * shelf.height + 0.04
    return [0, 1, 2]
      .slice((cell * 5) % 3 === 0 ? 1 : 0)
      .map((letter) =>
        part(
          box,
          LETTERS[(cell * 3 + letter * 2) % LETTERS.length],
          [x + (letter - 1) * 0.1, y + 0.15 + ((cell + letter) % 3) * 0.02, backZ + 0.24 + letter * 0.02],
          [0.05, 0.3, 0.24],
          [0, 0, ((cell % 3) - 1) * 0.14],
        ),
      )
  }).flat(),
  part(round, GOLD, [hatchX - 0.6, 2.72, FRONT - 0.7], [0.34, 0.12, 0.34]),
]

/** The clerk, measured from the counter's floor. The waving arm is separate. */
const torso = new CapsuleGeometry(0.2, 0.34, 6, 16)
const arm = new CapsuleGeometry(0.062, 0.3, 4, 10)
export const CLERK: Triple = [1.9, 1.12, FRONT - 0.62]
export const clerk: Part[] = [
  part(torso, TEAL, [0, 0.28, 0], [1.1, 1, 0.8]),
  part(box, GOLD, [0, 0.42, 0.155], [0.07, 0.24, 0.03]),
  ...[0.5, 0.36].map((y) => part(ball, GOLD, [0.1, y - 0.06, 0.155], [0.035, 0.035, 0.03])),
  part(round, '#c98f63', [0, 0.66, 0], [0.11, 0.12, 0.11]),
  part(ball, '#c98f63', [0, 0.84, 0], [0.29, 0.34, 0.3]),
  part(ball, '#2a1d17', [0, 0.89, -0.03], [0.31, 0.3, 0.3]),
  part(round, RED, [0, 0.99, 0], [0.32, 0.11, 0.32]),
  part(box, INK, [0, 0.945, 0.15], [0.26, 0.025, 0.14], [0.2, 0, 0]),
  part(box, GOLD, [0, 1, 0.16], [0.07, 0.05, 0.02]),
  ...[-1, 1].map((side) => part(ball, INK, [side * 0.055, 0.85, 0.142], [0.03, 0.038, 0.02])),
  part(ball, '#b97a50', [0, 0.815, 0.152], [0.035, 0.05, 0.04]),
  part(ball, '#7d2e2c', [0, 0.757, 0.136], [0.1, 0.03, 0.02]),
  // The arm resting on the counter
  part(arm, TEAL, [-0.25, 0.32, 0.1], [1, 1, 1], [-0.75, 0, -0.15]),
  part(ball, '#c98f63', [-0.27, 0.16, 0.28], [0.11, 0.1, 0.12]),
]
export const SHOULDER: Triple = [0.24, 0.5, 0]
export const wavingArm: Part[] = [
  part(arm, TEAL, [0, 0.17, 0]),
  part(ball, '#c98f63', [0, 0.42, 0], [0.13, 0.16, 0.08]),
]

export const glowing: Part[] = [
  part(box, '#ffcf87', [-2.2, 1.95, FRONT + 0.16], [0.66, 0.5, 0.03]),
  part(ball, '#ffcf87', [hatchX - 0.6, 2.63, FRONT - 0.7], [0.2, 0.2, 0.2]),
  ...[-1, 1].map((side) =>
    part(ball, '#ffcf87', [-2.2 + side * 0.95, 2.35, FRONT + 0.2], [0.24, 0.24, 0.24]),
  ),
  // A string of bulbs along the eaves
  ...[-1, 1].flatMap((side) =>
    Array.from({ length: 9 }, (_, index) => {
      const t = (index + 0.6) / 9
      return part(
        ball,
        ['#ffcf87', '#ff9a86', '#9fe8df'][index % 3],
        [side * (WIDTH / 2 + 0.5) * (1 - t), EAVES - 0.14 + RIDGE * t, FRONT + 0.7],
        [0.13, 0.13, 0.13],
      )
    }),
  ),
]

/** Measured from the envelope, which hangs at the bottom. */
export const balloonParts: Part[] = [
  ...Array.from({ length: 8 }, (_, index) =>
    part(
      new SphereGeometry(0.5, 4, 18, (index / 8) * Math.PI * 2, Math.PI / 4),
      index % 2 ? PAPER : RED,
      [0, 3.2, 0],
      [2.5, 2.9, 2.5],
    ),
  ),
  part(cone, DARK_RED, [0, 1.72, 0], [0.4, 0.34, 0.4]),
  ...[-1, 1].map((side) =>
    part(round, INK, [side * 0.24, 0.98, 0], [0.035, 1.35, 0.035], [0, 0, side * -0.36]),
  ),
  ...envelope(0, 0, 0, 1.25),
]

/** The post that holds the signs for email, LinkedIn and GitHub. */
export const SIGNPOST: Triple = [-5.75, 0, FRONT + 1.5]
export const signpost: Part[] = [
  part(round, INK, [0, 0.1, 0], [0.7, 0.2, 0.7]),
  part(round, WOOD, [0, 1.6, -0.1], [0.17, 3.2, 0.17]),
  part(ball, GOLD, [0, 3.28, -0.1], [0.32, 0.32, 0.32]),
  ...flowers(0, 0.3, 0.2, 0.7, 4),
]
