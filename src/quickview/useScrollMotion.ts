import { useEffect, useLayoutEffect, useState, type RefObject } from 'react'

/** Everything that makes an entrance as it scrolls into view. Matches the list in motion.css. */
const ENTERING = [
  'h2',
  '.section-bio p',
  '.section-project',
  '.section-skills > div',
  '.section-timeline li',
  '.section-memories li',
  '.section-contact li',
].join(',')

/** Marks page content with `data-seen` once it has been scrolled to. */
export function useEntrances(page: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const items = page.current?.querySelectorAll<HTMLElement>(ENTERING) ?? []
    const observer = new IntersectionObserver(
      (entries) => {
        let order = 0
        for (const { target, isIntersecting, boundingClientRect } of entries) {
          // Also counts content that a link jumped straight past.
          if (!isIntersecting && boundingClientRect.top > 0) continue
          const item = target as HTMLElement
          item.style.setProperty('--order', String(order++))
          item.dataset.seen = ''
          observer.unobserve(item)
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    )
    items.forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [page])
}

/**
 * Writes scroll positions straight to the page, so scrolling never re-renders it:
 * `--ride` (0 to 1) on the navigation bar and on each timeline.
 * Returns the id of the section being read.
 */
export function useScrollRide(page: RefObject<HTMLElement | null>) {
  const [current, setCurrent] = useState('')

  useEffect(() => {
    const root = page.current
    if (!root) return
    const nav = root.querySelector<HTMLElement>('.qv-nav')
    const timelines = [...root.querySelectorAll<HTMLElement>('.section-timeline')]
    const sections = [...root.querySelectorAll<HTMLElement>('main > section')]
    const clamp = (value: number) => Math.min(Math.max(value, 0), 1)

    let frame = 0
    const update = () => {
      frame = 0
      const height = window.innerHeight
      const room = document.documentElement.scrollHeight - height
      const scrolled = room > 0 ? clamp(window.scrollY / room) : 0
      nav?.style.setProperty('--ride', scrolled.toFixed(4))

      for (const timeline of timelines) {
        const box = timeline.getBoundingClientRect()
        const ride = scrolled > 0.995 ? 1 : clamp((height * 0.65 - box.top) / box.height)
        timeline.style.setProperty('--ride', ride.toFixed(4))
      }

      const reached = sections.filter((section) => section.getBoundingClientRect().top < height * 0.4)
      const active = scrolled > 0.995 ? sections.at(-1) : reached.at(-1)
      setCurrent(active?.id ?? '')
    }
    const request = () => {
      frame ||= requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [page])

  return current
}

/** Whether an element is on screen, so its animation can rest when it isn't. */
export function useOnScreen(target: RefObject<HTMLElement | null>) {
  const [onScreen, setOnScreen] = useState(true)
  useEffect(() => {
    if (!target.current) return
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    observer.observe(target.current)
    return () => observer.disconnect()
  }, [target])
  return onScreen
}
