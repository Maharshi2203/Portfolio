import { useEffect } from 'react'
import { readyTours, useParkStore, type AttractionTour } from '../store/useParkStore'

/** Announces that a tour can start, now that its model is in the park. */
export function useTour(tour: AttractionTour) {
  useEffect(() => {
    readyTours.add(tour)
    return () => {
      readyTours.delete(tour)
    }
  }, [tour])
  return useParkStore((state) => state.tour === tour)
}
