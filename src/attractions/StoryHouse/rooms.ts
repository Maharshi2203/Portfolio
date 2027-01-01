import { getAttraction } from '../../data/park'

export type RoomId = 'hall' | 'about' | 'experience' | 'education' | 'skills'

/** The house, measured from its middle. +z is the front, with the door and porch. */
export const HOUSE = { halfWidth: 8.6, halfDepth: 6.4, hall: 2.3, floor: 0.18, ceiling: 3.3 }
/** Doorways from the hall, this far in front of and behind the middle. */
export const DOOR_Z = 3.2

export interface Room {
  id: RoomId
  name: string
  /** What its board is about. */
  topic: string
  /** The edges, in the house's own space. */
  west: number
  east: number
  north: number
  south: number
}

const { halfWidth, halfDepth, hall } = HOUSE
export const rooms: Room[] = [
  {
    id: 'hall',
    name: 'Entrance hall',
    topic: 'Projects',
    west: -hall,
    east: hall,
    north: -halfDepth,
    south: halfDepth,
  },
  {
    id: 'about',
    name: 'Living room',
    topic: 'About me',
    west: -halfWidth,
    east: -hall,
    north: 0,
    south: halfDepth,
  },
  {
    id: 'experience',
    name: 'Study',
    topic: 'Experience',
    west: -halfWidth,
    east: -hall,
    north: -halfDepth,
    south: 0,
  },
  {
    id: 'education',
    name: 'Library',
    topic: 'Education',
    west: hall,
    east: halfWidth,
    north: 0,
    south: halfDepth,
  },
  {
    id: 'skills',
    name: 'Workshop',
    topic: 'Skills',
    west: hall,
    east: halfWidth,
    north: -halfDepth,
    south: 0,
  },
]
export const getRoom = (id: RoomId) => rooms.find((room) => room.id === id)!

const [houseX, houseZ] = getAttraction('story-house').position

/** The room someone is standing in, if they are in the house at all. */
export function roomAt(x: number, z: number): RoomId | null {
  const [insideX, insideZ] = [x - houseX, z - houseZ]
  const room = rooms.find(
    ({ west, east, north, south }) =>
      insideX >= west && insideX < east && insideZ >= north && insideZ < south,
  )
  return room?.id ?? null
}

export function roomCentre(id: RoomId) {
  const { west, east, north, south } = getRoom(id)
  return { x: houseX + (west + east) / 2, z: houseZ + (north + south) / 2 }
}

/** Just inside the front door, facing in. */
export const DOORSTEP = { point: [houseX, houseZ + 4.9] as const, heading: Math.PI }
