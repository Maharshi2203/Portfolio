/** Where everything in the park is. Units are metres; +z is south, towards the gate. */

export type Point = readonly [x: number, z: number]

export type AttractionId =
  | 'welcome-booth'
  | 'story-house'
  | 'carousel'
  | 'demo-pavilion'
  | 'ferris-wheel'
  | 'roller-coaster'
  | 'memory-lane'
  | 'game-zone'
  | 'post-office'

/** Everywhere the map and prompts can name. The zip line has no stamp of its own. */
export type PlaceId = AttractionId | 'zip-line'

export interface ParkPlace {
  id: PlaceId
  name: string
  /** Completes the prompt "Press E to …". */
  action: string
  color: string
  position: Point
  /** Where the buggy parks to visit, on the side facing the plaza. */
  arrival: Point
  /** Size of the placeholder building. */
  scale: number
  /** How the camera reframes when the buggy is parked here, for tall attractions. */
  view?: { pitch: number; distance: number; lift: number; portraitDistance?: number }
}

export interface ParkAttraction extends ParkPlace {
  id: AttractionId
}

/** A point at an angle around the park centre: 0 is south, 90 is east. */
export function around(degrees: number, radius: number): Point {
  const angle = (degrees * Math.PI) / 180
  return [Math.sin(angle) * radius, Math.cos(angle) * radius]
}

/** Half the width of the square that the ground map covers. Everything in the park is inside it. */
export const PARK_REACH = 134
export const PLAZA_RADIUS = 12
export const FOUNTAIN_RADIUS = 4.4
export const GATE: Point = [0, 75]
/** Visitors arrive on foot, just outside the gate. */
export const SPAWN: Point = [0, 85.5]
/** Facing north, into the park. */
export const SPAWN_HEADING = Math.PI
/** Says hello as visitors arrive. */
export const GREETER: Point = [-0.95, 81.2]
/** The buggy waits inside the gate for anyone who would rather drive. */
export const BUGGY_START: Point = [6.4, 67]
/** Prompts appear within this distance of an attraction's arrival spot. */
export const PROMPT_DISTANCE = 7

export const attractions: ParkAttraction[] = [
  {
    id: 'welcome-booth',
    name: 'Welcome Booth',
    action: 'say hello',
    color: '#ffc93c',
    position: [12, 57],
    arrival: [5.4, 57],
    scale: 0.6,
  },
  {
    id: 'story-house',
    name: 'Story House',
    action: 'step inside',
    color: '#c8243f',
    position: [40, 30],
    arrival: [40, 42.6],
    scale: 1.5,
    view: { pitch: 0.42, distance: 25, lift: 2, portraitDistance: 46 },
  },
  {
    id: 'carousel',
    name: 'Carousel',
    action: 'ride',
    color: '#e88a2d',
    position: [99, 31],
    arrival: [90.6, 32.6],
    scale: 1,
    view: { pitch: 0.27, distance: 21, lift: 1.8, portraitDistance: 38 },
  },
  {
    id: 'demo-pavilion',
    name: 'Demo Pavilion',
    action: 'watch',
    color: '#128a8c',
    position: [105, -34],
    arrival: [99.2, -26.1],
    scale: 1,
    // In front of the screens, clear of the stage.
    view: { pitch: 0.4, distance: 19, lift: 2, portraitDistance: 42 },
  },
  {
    id: 'ferris-wheel',
    name: 'Ferris Wheel',
    action: 'ride',
    color: '#c8243f',
    position: [19.5, -53.6],
    arrival: [16.6, -45.6],
    scale: 1,
    view: { pitch: 0.3, distance: 31, lift: 4.6 },
  },
  {
    id: 'roller-coaster',
    name: 'Roller Coaster',
    action: 'ride',
    color: '#128a8c',
    position: [-19.5, -53.6],
    arrival: [-16.6, -45.6],
    scale: 1,
    view: { pitch: 0.36, distance: 34, lift: 3, portraitDistance: 52 },
  },
  {
    id: 'memory-lane',
    name: 'Memory Lane',
    action: 'take a stroll',
    color: '#8a5bb0',
    position: [-92, -38.5],
    arrival: [-86.1, -35.3],
    scale: 1,
    view: { pitch: 0.36, distance: 17, lift: 0.8, portraitDistance: 34 },
  },
  {
    id: 'game-zone',
    name: 'Game Zone',
    action: 'play',
    color: '#ffc93c',
    position: [-84, 12],
    arrival: [-84, 19.7],
    scale: 1,
    // The stalls face south, across their own little street.
    view: { pitch: 0.36, distance: 20, lift: 1.6, portraitDistance: 38 },
  },
  {
    id: 'post-office',
    name: 'Post Office',
    action: 'send a message',
    color: '#c8243f',
    position: [-58, 44],
    arrival: [-57.4, 53],
    scale: 1,
    view: { pitch: 0.36, distance: 21, lift: 2, portraitDistance: 40 },
  },
]

/** The zip line runs from a tower by the big wheel, over the pond and its bridge. */
export const ZIP_LINE = {
  top: [50, 15.5, -66],
  end: [76, 5.2, 19],
  /** Where riders step off, facing the south shore. */
  landing: [77.2, 22.8],
} as const

export const zipLine: ParkPlace = {
  id: 'zip-line',
  name: 'Zip Line',
  action: 'fly over the pond',
  color: '#e88a2d',
  position: [50, -66],
  arrival: [50, -58.6],
  scale: 0.5,
}

export function getAttraction(id: AttractionId): ParkAttraction
export function getAttraction(id: PlaceId): ParkPlace
export function getAttraction(id: PlaceId): ParkPlace {
  return id === 'zip-line' ? zipLine : attractions.find((attraction) => attraction.id === id)!
}

export interface Street {
  points: Point[]
  width: number
}

/** Rounds a hand-drawn route into a smooth curve, with a point every couple of metres. */
function smooth(corners: readonly Point[], closed = false): Point[] {
  const at = (index: number) =>
    closed
      ? corners[(index + corners.length) % corners.length]
      : corners[Math.min(Math.max(index, 0), corners.length - 1)]
  const result: Point[] = []
  const legs = closed ? corners.length : corners.length - 1
  for (let leg = 0; leg < legs; leg++) {
    const [a, b, c, d] = [at(leg - 1), at(leg), at(leg + 1), at(leg + 2)]
    const steps = Math.max(Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2.5), 1)
    for (let step = 0; step < steps; step++) {
      const t = step / steps
      const blend = (axis: 0 | 1) =>
        0.5 *
        (2 * b[axis] +
          (c[axis] - a[axis]) * t +
          (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t * t +
          (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t * t * t)
      result.push([blend(0), blend(1)])
    }
  }
  if (!closed) result.push(corners[corners.length - 1])
  return result
}

/** The streets, drawn by hand as corners to pass through. They wind like those of a real park. */
export const streets: Street[] = [
  // Main street: from the road outside, through the gate and down to the fountain.
  {
    width: 7.5,
    points: [
      [0, 100],
      [0, 76],
      [0.5, 66],
      [3, 56],
      [-1.5, 44],
      [-3, 32],
      [2, 20],
      [0, 6],
    ],
  },
  // South-east: past the story house to the carousel.
  {
    width: 5,
    points: [
      [0.5, 48],
      [14, 50],
      [27, 47],
      [40, 45],
      [54, 46.5],
      [68, 43],
      [79, 36],
      [88.5, 32],
      [90.5, 20],
    ],
  },
  // East: along the far side of the pond to the demo pavilion, then back to the Ferris wheel.
  {
    width: 5,
    points: [
      [90.5, 20],
      [95, 9],
      [95, -3],
      [95.5, -16],
      [97.5, -26],
      [88, -34],
      [76, -39],
      [63, -45],
      [50, -52],
      [36, -48],
      [25, -45],
      [16, -45],
    ],
  },
  // North: under the big rides, then out west to memory lane.
  {
    width: 5,
    points: [
      [16, -45],
      [6, -41],
      [-5, -43],
      [-16.5, -45],
      [-13.5, -34],
      [-19, -23],
      [-30, -20.5],
      [-41, -24],
      [-54, -25],
      [-66, -32],
      [-75, -35.3],
      [-83.6, -35.3],
    ],
  },
  // Memory lane itself runs straight.
  {
    width: 4.6,
    points: [
      [-83.6, -35.3],
      [-102.6, -35.3],
    ],
  },
  // West: down to the game stalls.
  {
    width: 5,
    points: [
      [-75, -35.3],
      [-72, -23],
      [-77, -10],
      [-72, 3],
      [-69, 14],
      [-80, 20],
      [-92, 19.7],
    ],
  },
  // South-west: past the post office and back to main street.
  {
    width: 5,
    points: [
      [-69, 14],
      [-66, 26],
      [-71, 36],
      [-69, 46],
      [-59, 49.5],
      [-47, 48.5],
      [-36, 43],
      [-22, 45.5],
      [-9, 48.5],
      [-0.5, 46],
    ],
  },
  // From the fountain, over the bridge.
  {
    width: 4.4,
    points: [
      [0, 0],
      [15, 5],
      [27, 3],
      [38, -1],
      [45, -2],
      [51, -2],
      [70, -2],
      [89, -2],
      [95, -2],
    ],
  },
  // Around the pond: the south shore, where the zip line lands, and the way up to its tower.
  {
    width: 4,
    points: [
      [68, 43],
      [71, 33],
      [77, 25.5],
      [90.5, 20],
    ],
  },
  {
    width: 4,
    points: [
      [45, -2],
      [43, -15],
      [49, -28],
      [47, -41],
      [50, -52],
    ],
  },
  {
    width: 4,
    points: [
      [50, -52],
      [50, -60],
    ],
  },
  // Short cuts from the fountain.
  {
    width: 4.4,
    points: [
      [0, 0],
      [-14, 4],
      [-26, 8],
      [-40, 10],
      [-55, 11],
      [-69, 14],
    ],
  },
  {
    width: 4.4,
    points: [
      [-40, 10],
      [-38, -2],
      [-36, -13],
      [-41, -24],
    ],
  },
  {
    width: 4.4,
    points: [
      [0, 0],
      [14, -9],
      [21, -20],
      [18, -34],
      [16, -45],
    ],
  },
  {
    width: 4.4,
    points: [
      [0, 0],
      [-14, -8],
      [-21, -15],
      [-20, -22.5],
    ],
  },
].map(({ width, points }) => ({ width, points: smooth(points as unknown as Point[]) }))

export interface Road {
  from: Point
  to: Point
  width: number
}

/** The same streets as short straight pieces, plus the walk up to the welcome booth. */
export const roads: Road[] = [
  { from: [3, 57], to: [9, 57], width: 5 },
  ...streets.flatMap(({ points, width }) =>
    points.slice(1).map((to, index) => ({ from: points[index], to, width })),
  ),
]

/** Metres from a spot to the middle of a road. */
export function distanceToRoad([x, z]: Point, { from, to }: Road) {
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  const along = ((x - from[0]) * dx + (z - from[1]) * dz) / (dx * dx + dz * dz || 1)
  const t = Math.min(Math.max(along, 0), 1)
  return Math.hypot(x - from[0] - t * dx, z - from[1] - t * dz)
}

const FENCE_PANEL = 5
/** The edge of the park, running from one side of the gate around to the other. */
const fenceLine = smooth([
  [9, 76],
  [26, 71],
  [46, 68],
  [64, 60],
  [84, 55],
  [108, 51],
  [119, 36],
  [113, 18],
  [110, 2],
  [118, -16],
  [123, -38],
  [112, -55],
  [92, -58],
  [74, -62],
  [63, -78],
  [46, -86],
  [30, -72],
  [18, -72],
  [-2, -77],
  [-26, -78],
  [-46, -68],
  [-58, -50],
  [-76, -53],
  [-98, -60],
  [-117, -51],
  [-119, -33],
  [-104, -20],
  [-93, -8],
  [-101, 6],
  [-107, 20],
  [-98, 36],
  [-84, 42],
  [-79, 60],
  [-60, 66],
  [-44, 58],
  [-27, 70],
  [-9, 76],
])
/** Evenly spaced fence posts. */
export const fencePosts: Point[] = [fenceLine[0]]
for (const [x, z] of fenceLine) {
  let last = fencePosts[fencePosts.length - 1]
  let gap = Math.hypot(x - last[0], z - last[1])
  while (gap >= FENCE_PANEL) {
    const t = FENCE_PANEL / gap
    last = [last[0] + (x - last[0]) * t, last[1] + (z - last[1]) * t]
    fencePosts.push(last)
    gap = Math.hypot(x - last[0], z - last[1])
  }
}
fencePosts.push(fenceLine[fenceLine.length - 1])

/** Whether a spot is inside the fence, at least `margin` metres from it. */
export function isInsidePark([x, z]: Point, margin = 0) {
  let inside = false
  for (let index = 0, before = fencePosts.length - 1; index < fencePosts.length; before = index++) {
    const from = fencePosts[before]
    const to = fencePosts[index]
    if (margin > 0 && distanceToRoad([x, z], { from, to, width: 0 }) < margin) return false
    if (from[1] > z !== to[1] > z && x < ((to[0] - from[0]) * (z - from[1])) / (to[1] - from[1]) + from[0]) {
      inside = !inside
    }
  }
  return inside
}

/** A small pond with a wandering shore. */
export const POND_CENTRE: Point = [70, -2]
export const pondShore: Point[] = smooth(
  [
    [55.5, -2],
    [57.5, -10],
    [65, -14.5],
    [74, -12.5],
    [82.5, -11],
    [85, -2.5],
    [80.5, 6.5],
    [72, 9.5],
    [64, 7],
    [57.5, 5.5],
  ],
  true,
)

/** Whether a spot is in the pond, or within `margin` metres of it. */
export function isInPond([x, z]: Point, margin = 0) {
  if (Math.hypot(x - POND_CENTRE[0], z - POND_CENTRE[1]) > 20 + margin) return false
  let inside = false
  for (let index = 0, before = pondShore.length - 1; index < pondShore.length; before = index++) {
    const from = pondShore[before]
    const to = pondShore[index]
    if (margin > 0 && distanceToRoad([x, z], { from, to, width: 0 }) < margin) return true
    if (from[1] > z !== to[1] > z && x < ((to[0] - from[0]) * (z - from[1])) / (to[1] - from[1]) + from[0]) {
      inside = !inside
    }
  }
  return inside
}

/** The bridge carries its street over the pond, running due east. */
export const BRIDGE = { from: 51, to: 89, z: -2, halfWidth: 2.3, rise: 2.3 }

/** How high the walking surface is: 0 everywhere but on the bridge. */
export function surfaceHeight(x: number, z: number) {
  const { from, to, rise, halfWidth } = BRIDGE
  if (x <= from || x >= to || Math.abs(z - BRIDGE.z) > halfWidth + 0.3) return 0
  return (rise / 2) * (1 - Math.cos(((x - from) / (to - from)) * Math.PI * 2))
}

/** The lawn behind the fountain where the giant letters of the name stand. */
export const NAME_LETTERS_Z = -21

/** Things to knock over. */
export const crateStacks: Point[] = [
  [17, 29],
  [30, -12],
  [-27, -7],
]
export const bottleRack: Point = [-52, -6]
export const cones: Point[] = [
  // A slalom down the east side.
  [93.4, 12],
  [96.6, 6],
  [93.6, -9],
  [97, -15],
  // Around the plaza.
  ...[60, 105, 150, 210, 255, 300].map((degrees) => around(degrees, PLAZA_RADIUS + 1)),
]

/**
 * Spots beside the streets for lamps and benches, on alternating sides. Leaves
 * out any that would stand in another street or against an attraction.
 */
function besideStreets(every: number, start: number, gap: number) {
  const spots: { point: Point; heading: number }[] = []
  for (const { points, width } of streets) {
    let walked = every - start
    let side = 1
    for (let index = 1; index < points.length; index++) {
      const [x, z] = points[index - 1]
      const [nextX, nextZ] = points[index]
      const length = Math.hypot(nextX - x, nextZ - z)
      walked += length
      if (walked < every || length === 0) continue
      walked = 0
      const [ax, az] = [(-(nextZ - z) / length) * side, ((nextX - x) / length) * side]
      const away = width / 2 + gap
      const point: Point = [x + ax * away, z + az * away]
      const free =
        isInsidePark(point, 2) &&
        !isInPond(point, 2) &&
        Math.hypot(...point) > PLAZA_RADIUS + 3 &&
        roads.every((road) => distanceToRoad(point, road) > road.width / 2 + gap * 0.6) &&
        attractions.every(
          ({ id, position }) =>
            Math.hypot(point[0] - position[0], point[1] - position[1]) > (id === 'story-house' ? 14 : 8),
        ) &&
        COASTER_TRACK.every(([tx, , tz]) => Math.hypot(point[0] - tx, point[1] - tz) > 4) &&
        spots.every((other) => Math.hypot(point[0] - other.point[0], point[1] - other.point[1]) > every * 0.6)
      if (!free) continue
      spots.push({ point, heading: Math.atan2(-ax, -az) })
      side = -side
    }
  }
  return spots
}

/**
 * The roller coaster's closed track as [x, height, z]: out of the station, up
 * the lift, along the edge of the island and home through a wide spiral.
 */
export const COASTER_TRACK: readonly (readonly [number, number, number])[] = [
  [-26, 1.7, -51],
  [-19, 1.7, -51],
  [-12, 1.8, -51],
  [-2, 4, -53],
  [3, 8.5, -60],
  [-4, 13, -67],
  [-14, 14, -69],
  [-24, 6, -67.5],
  [-34, 8.5, -63],
  [-42, 11.5, -54],
  [-42.5, 8.5, -43],
  [-36, 9.5, -34.5],
  [-27, 8.5, -34],
  [-22.5, 7, -40],
  [-27, 5.4, -46],
  [-35, 3.8, -46],
  [-38.5, 2.6, -50],
  [-34, 1.9, -53],
]

export const lamps: Point[] = [
  [-5.2, 82],
  [5.2, 82],
  ...besideStreets(16, 7, 0.9).map(({ point }) => point),
  ...[45, 135, 225, 315].map((degrees) => around(degrees, PLAZA_RADIUS + 1.4)),
]
export const benches: { point: Point; heading: number }[] = [
  // Around the plaza, facing the fountain.
  ...[75, 122, 238, 285, 338].map((degrees) => ({
    point: around(degrees, PLAZA_RADIUS + 1.4),
    heading: (degrees * Math.PI) / 180 + Math.PI,
  })),
  ...besideStreets(33, 14, 1.1).filter(({ point }) =>
    lamps.every((lamp) => Math.hypot(lamp[0] - point[0], lamp[1] - point[1]) > 2.2),
  ),
]

/** Kept free of trees. */
export const clearings: { point: Point; radius: number }[] = [
  ...[-12, -6, 0, 6, 12].map((x) => ({ point: [x, NAME_LETTERS_Z] as const, radius: 6 })),
  // Nothing between the fountain and the name, so it can be read from the plaza.
  ...[-12, -6, 0, 6, 12].map((x) => ({ point: [x, NAME_LETTERS_Z + 8] as const, radius: 6 })),
  ...crateStacks.map((point) => ({ point, radius: 5 })),
  { point: bottleRack, radius: 5 },
  ...lamps.map((point) => ({ point, radius: 3 })),
  ...benches.map(({ point }) => ({ point, radius: 3 })),
  ...attractions.map(({ position }) => ({ point: position, radius: 11 })),
  // The story house and the lawn around it.
  { point: [40, 30], radius: 15 },
  // Open ground in front of buildings, so nothing hides them from the camera.
  { point: [32, 51], radius: 6 },
  { point: [48, 51], radius: 6 },
  { point: [-59, 54], radius: 7 },
  { point: [-50, 54], radius: 6 },
  { point: [-79, 25], radius: 6 },
  { point: [-89, 25], radius: 6 },
  { point: [-99.6, -30], radius: 8 },
  { point: [-84.6, -26], radius: 8 },
  // Under the zip line, and where it starts and lands.
  ...Array.from({ length: 18 }, (_, index) => {
    const t = index / 17
    const { top, end } = ZIP_LINE
    return { point: [top[0] + (end[0] - top[0]) * t, top[2] + (end[2] - top[2]) * t] as const, radius: 4.5 }
  }),
  { point: ZIP_LINE.landing, radius: 5 },
  // Halfway points too, so no gap along the track is wide enough for a tree.
  ...COASTER_TRACK.flatMap(([x, , z], index) => {
    const [nextX, , nextZ] = COASTER_TRACK[(index + 1) % COASTER_TRACK.length]
    return [0, 1 / 3, 2 / 3].map((t) => ({
      point: [x + (nextX - x) * t, z + (nextZ - z) * t] as const,
      radius: 4,
    }))
  }),
]

/**
 * The timed lap: a start line, then gates in order around the streets and back.
 * Headings follow the road, so each arch stands square across it.
 */
export const LAP_GATES: { point: Point; heading: number }[] = (
  [
    [9, 49.6],
    [40, 45],
    [68, 43],
    [90.5, 20],
    [95.5, -16],
    [76, -39],
    [36, -48],
    [6, -41],
    [-19, -23],
    [-54, -25],
    [-77, -10],
    [-66, 26],
    [-59, 49.5],
    [-22, 45.5],
  ] as Point[]
).map((point) => {
  let heading = 0
  let closest = Infinity
  for (const { from, to } of roads) {
    const away = Math.hypot(from[0] - point[0], from[1] - point[1])
    if (away >= closest) continue
    closest = away
    heading = Math.atan2(to[0] - from[0], to[1] - from[1])
  }
  return { point, heading }
})
/** Seconds to beat for three tickets and for two. Finishing at all wins one. */
export const LAP_GOALS = { fast: 48, steady: 70 }
