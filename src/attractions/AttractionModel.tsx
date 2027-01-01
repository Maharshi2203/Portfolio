import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react'
import type { AttractionId, ParkAttraction } from '../data/park'
import { useParkStore } from '../store/useParkStore'
import { PlaceholderBuilding } from './PlaceholderBuilding'

export interface AttractionProps {
  attraction: ParkAttraction
}

/** Attractions that have been built. Each is a separate download. */
const built: Partial<Record<AttractionId, LazyExoticComponent<ComponentType<AttractionProps>>>> = {
  'welcome-booth': lazy(() => import('./WelcomeBooth/WelcomeBooth')),
  'ferris-wheel': lazy(() => import('./FerrisWheel/FerrisWheel')),
  'demo-pavilion': lazy(() => import('./DemoPavilion/DemoPavilion')),
  'story-house': lazy(() => import('./StoryHouse/StoryHouse')),
  'memory-lane': lazy(() => import('./MemoryLane/MemoryLane')),
  carousel: lazy(() => import('./Carousel/Carousel')),
  'game-zone': lazy(() => import('./GameZone/GameZone')),
  'post-office': lazy(() => import('./PostOffice/PostOffice')),
  'roller-coaster': lazy(() => import('./RollerCoaster/RollerCoaster')),
}

/** Shows the real attraction once the gate is up, so it never delays the first view. */
export function AttractionModel({ attraction }: AttractionProps) {
  const loading = useParkStore((state) => state.status === 'loading')
  const Built = built[attraction.id]
  const placeholder = <PlaceholderBuilding attraction={attraction} />

  if (!Built || loading) return placeholder
  return (
    <Suspense fallback={placeholder}>
      <Built attraction={attraction} />
    </Suspense>
  )
}
