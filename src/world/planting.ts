import {
  clearings,
  distanceToRoad,
  fencePosts,
  isInPond,
  isInsidePark,
  PARK_REACH,
  PLAZA_RADIUS,
  roads,
  type Point,
} from '../data/park'
import { seededRandom } from './random'

/** Whether a spot is on the grass, at least `margin` metres from any road. */
export function isOnGrass(point: Point, margin: number) {
  const fromCentre = Math.hypot(...point)
  return (
    fromCentre > PLAZA_RADIUS + margin &&
    roads.every((road) => distanceToRoad(point, road) > road.width / 2 + margin)
  )
}

const isUnoccupied = ([x, z]: Point) =>
  clearings.every(({ point, radius }) => Math.hypot(x - point[0], z - point[1]) > radius)

export interface Plant {
  point: Point
  scale: number
  /** A random number from 0 to 1, for picking a colour. */
  variety: number
}

function plant(
  count: number,
  margin: number,
  spacing: number,
  seed: number,
  avoid: Plant[] = [],
  pondMargin = 1.4,
): Plant[] {
  const random = seededRandom(seed)
  const plants: Plant[] = []
  for (let attempt = 0; attempt < 30000 && plants.length < count; attempt++) {
    const point: Point = [(random() * 2 - 1) * PARK_REACH, (random() * 2 - 1) * PARK_REACH]
    const spaced = [...avoid, ...plants].every(
      (other) => Math.hypot(point[0] - other.point[0], point[1] - other.point[1]) > spacing,
    )
    if (
      spaced &&
      isInsidePark(point, 2) &&
      !isInPond(point, pondMargin) &&
      isUnoccupied(point) &&
      isOnGrass(point, margin)
    ) {
      plants.push({ point, scale: 0.8 + random() * 0.55, variety: random() })
    }
  }
  return plants
}

export const trees = plant(170, 1.6, 4.6, 7, [], 6.5)
export const bushes = plant(160, 0.7, 2.2, 19, trees)
export const rocks = plant(70, 0.5, 2, 31, [...trees, ...bushes])
export const flowers = plant(560, 0.4, 0.7, 43, trees)

/** Woods all around the outside of the fence, thinning out in the distance. */
export const woods: Plant[] = (() => {
  const random = seededRandom(53)
  const plants: Plant[] = []
  for (let attempt = 0; attempt < 20000 && plants.length < 260; attempt++) {
    const point: Point = [(random() * 2 - 1) * 185, (random() * 2 - 1) * 165]
    // Thicker by the fence, thinner further off.
    const near = Math.min(...fencePosts.map(([x, z]) => Math.hypot(x - point[0], z - point[1])))
    if (near < 5 || random() > Math.exp(-(near - 5) / 26)) continue
    // Leaves the road to the gate open.
    const onRoad = point[1] > 60 && Math.abs(point[0]) < 16
    if (onRoad || isInsidePark(point)) continue
    if (plants.some((other) => Math.hypot(point[0] - other.point[0], point[1] - other.point[1]) < 5)) continue
    plants.push({ point, scale: 1.2 + random() * 1.1, variety: random() })
  }
  return plants
})()
