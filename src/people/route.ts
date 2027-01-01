import { getAttraction, PLAZA_RADIUS, streets, type PlaceId, type Point } from '../data/park'

interface Node {
  point: Point
  links: { to: number; length: number }[]
}

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const JOIN = 3.6
const RING = 20

/** The streets as a web of points, with a ring around the fountain in place of its middle. */
const nodes: Node[] = []
const link = (a: number, b: number) => {
  const length = distance(nodes[a].point, nodes[b].point)
  nodes[a].links.push({ to: b, length })
  nodes[b].links.push({ to: a, length })
}
for (const { points } of streets) {
  let previous = -1
  for (const point of points) {
    if (Math.hypot(...point) < PLAZA_RADIUS - 3.5) {
      previous = -1
      continue
    }
    nodes.push({ point, links: [] })
    if (previous >= 0) link(previous, nodes.length - 1)
    previous = nodes.length - 1
  }
}
const ringStart = nodes.length
for (let index = 0; index < RING; index++) {
  const angle = (index / RING) * Math.PI * 2
  nodes.push({
    point: [Math.sin(angle) * (PLAZA_RADIUS - 4), Math.cos(angle) * (PLAZA_RADIUS - 4)],
    links: [],
  })
  if (index > 0) link(ringStart + index - 1, ringStart + index)
}
link(ringStart, ringStart + RING - 1)
for (let a = 0; a < nodes.length; a++) {
  for (let b = a + 2; b < nodes.length; b++) if (distance(nodes[a].point, nodes[b].point) < JOIN) link(a, b)
}

const nearest = (point: Point) =>
  nodes.reduce(
    (best, node, index) => (distance(node.point, point) < distance(nodes[best].point, point) ? index : best),
    0,
  )

/** The shortest walk along the streets from a spot to an attraction. */
export function findRoute(from: Point, id: PlaceId): Point[] {
  const { arrival } = getAttraction(id)
  const start = nearest(from)
  const end = nearest(arrival)
  const reach = nodes.map(() => Infinity)
  const cameFrom = nodes.map(() => -1)
  const open = new Set([start])
  reach[start] = 0
  while (open.size > 0) {
    let here = -1
    for (const index of open) if (here < 0 || reach[index] < reach[here]) here = index
    if (here === end) break
    open.delete(here)
    for (const { to, length } of nodes[here].links) {
      if (reach[here] + length >= reach[to]) continue
      reach[to] = reach[here] + length
      cameFrom[to] = here
      open.add(to)
    }
  }
  const route: Point[] = [arrival]
  for (let index = end; index >= 0; index = cameFrom[index]) route.unshift(nodes[index].point)
  return [from, ...route]
}
