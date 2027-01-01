interface StampProps {
  name: string
  color: string
  /** Plays the stamping animation. */
  fresh?: boolean
}

/** An inked passport stamp. */
export function Stamp({ name, color, fresh = false }: StampProps) {
  return (
    <div className="stamp" data-fresh={fresh || undefined} style={{ borderColor: color }}>
      <span>{name}</span>
    </div>
  )
}
