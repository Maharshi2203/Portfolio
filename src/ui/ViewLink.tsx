import type { MouseEvent, ReactNode } from 'react'
import { goToView, VIEW_URLS, type View } from '../hooks/useView'

interface ViewLinkProps {
  to: View
  className?: string
  children: ReactNode
}

/** A real link between the park and Quick View that switches without a reload. */
export function ViewLink({ to, className, children }: ViewLinkProps) {
  function handleClick(event: MouseEvent) {
    // Leave "open in new tab" and similar clicks to the browser.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    goToView(to)
  }

  return (
    <a href={VIEW_URLS[to]} className={className} onClick={handleClick}>
      {children}
    </a>
  )
}
