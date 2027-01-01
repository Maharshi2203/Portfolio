/** Text whose letters hop in one after another. Screen readers get it as ordinary text. */
export function HopText({ text }: { text: string }) {
  let order = 0
  return (
    <>
      <span className="visually-hidden">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, index) => (
          <span key={index}>
            {index > 0 && ' '}
            <span className="qv-word">
              {[...word].map((letter, i) => (
                <span key={i} className="qv-letter" style={{ animationDelay: `${order++ * 45}ms` }}>
                  {letter}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </>
  )
}
