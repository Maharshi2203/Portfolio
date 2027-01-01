import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useParkStore } from '../store/useParkStore'
import { releaseControls } from '../world/state'

interface PanelProps {
  title: string
  /** Colour of the ticket stub along the top. */
  color?: string
  /** Uses more of the screen, for live demos. */
  wide?: boolean
  children: ReactNode
}

/**
 * The popup used by every attraction, the map and the passport. A native
 * dialog keeps keyboard focus inside and closes with Escape.
 */
export function Panel({ title, color = '#128a8c', wide = false, children }: PanelProps) {
  const closeOverlay = useParkStore((state) => state.closeOverlay)
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const pressedBackdrop = useRef(false)

  useEffect(() => {
    const element = dialog.current!
    releaseControls()
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className={wide ? 'panel panel-wide' : 'panel'}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        closeOverlay()
      }}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        // Clicks on the backdrop land on the dialog itself. A drag that only ends there doesn't count.
        if (pressedBackdrop.current && event.target === event.currentTarget) closeOverlay()
      }}
    >
      <div className="panel-ticket">
        <header className="panel-header" style={{ borderTopColor: color }}>
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="button button-plain" onClick={closeOverlay}>
            Close
          </button>
        </header>
        <div className="panel-body">{children}</div>
      </div>
    </dialog>
  )
}
