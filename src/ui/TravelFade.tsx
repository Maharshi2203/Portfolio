import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { getAttraction } from '../data/park'
import { useParkStore } from '../store/useParkStore'
import { buggy, walker } from '../world/state'

/** Fast travel: fades out, moves the visitor to the attraction, and fades back in. */
export function TravelFade() {
  const travellingTo = useParkStore((state) => state.travellingTo)
  const finishTravel = useParkStore((state) => state.finishTravel)
  const cover = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!travellingTo) return
    const { arrival, position } = getAttraction(travellingTo)
    const spot = useParkStore.getState().travelSpot
    const timeline = gsap
      .timeline({ onComplete: finishTravel })
      .to(cover.current, { autoAlpha: 1, duration: 0.25 })
      .call(() => {
        const { mode, setMode } = useParkStore.getState()
        if (spot) {
          if (mode !== 'walk') setMode('walk')
          walker.position.set(spot.point[0], 0, spot.point[1])
          walker.placeAt = { ...spot }
          return
        }
        const traveller = mode === 'walk' ? walker : buggy
        traveller.placeAt = {
          point: arrival,
          heading: Math.atan2(position[0] - arrival[0], position[1] - arrival[1]),
        }
      })
      .to(cover.current, { autoAlpha: 0, duration: 0.4 }, '+=0.15')
    return () => {
      timeline.kill()
    }
  }, [travellingTo, finishTravel])

  return <div ref={cover} className="travel-fade" />
}
