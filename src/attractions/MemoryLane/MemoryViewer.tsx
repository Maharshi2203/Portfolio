import { useState } from 'react'
import { content } from '../../data/content'
import { useParkStore } from '../../store/useParkStore'
import { Picture } from '../../ui/sections'

const { memories } = content

/** One memory at a time, starting with the frame the visitor clicked, with the rest as a photo strip. */
export default function MemoryViewer() {
  const chosen = useParkStore((state) => state.chosenId)
  const [index, setIndex] = useState(() =>
    Math.max(
      memories.findIndex(({ id }) => id === chosen),
      0,
    ),
  )
  const memory = memories[index]
  if (!memory) return <p>[ADD YOUR MEMORIES]</p>

  return (
    <div className="memory-view">
      <figure aria-live="polite">
        <Picture key={memory.id} image={memory.photo} emptyLabel="[PHOTO]" />
        <figcaption>
          {memory.caption}
          {memory.date && <span className="section-muted">{memory.date}</span>}
        </figcaption>
      </figure>
      {memories.length > 1 && (
        <ul className="memory-strip" aria-label="All memories">
          {memories.map(({ id, caption, photo }, position) => (
            <li key={id}>
              <button
                type="button"
                aria-label={caption}
                aria-current={position === index}
                onClick={() => setIndex(position)}
              >
                {photo ? (
                  <img src={photo.src} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span aria-hidden="true">{position + 1}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
