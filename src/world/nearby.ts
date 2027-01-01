import type { Vector3 } from 'three'
import { roomAt } from '../attractions/StoryHouse/rooms'
import { attractions, PROMPT_DISTANCE, zipLine, type PlaceId } from '../data/park'
import { isDriving, useParkStore } from '../store/useParkStore'

const places = [...attractions, zipLine]

/** Offers the closest place, if one is in reach, and notes which room the visitor is in. */
export function updateNearby({ x, z }: Vector3) {
  const { room, setRoom, nearby: offered, setNearby } = useParkStore.getState()
  const inside = roomAt(x, z)
  // Not halfway through a journey, when the visitor hasn't moved yet.
  if (inside !== room && isDriving()) setRoom(inside)

  let nearby: PlaceId | null = inside ? 'story-house' : null
  let closest = inside ? 0 : PROMPT_DISTANCE
  for (const { id, arrival } of places) {
    const distance = Math.hypot(arrival[0] - x, arrival[1] - z)
    if (distance < closest) {
      closest = distance
      nearby = id
    }
  }
  if (nearby !== offered) setNearby(nearby)
}
