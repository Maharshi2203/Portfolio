import { useEffect, useState } from 'react'
import { useParkStore } from '../../store/useParkStore'
import { ProjectTabs } from '../../ui/ProjectTabs'
import { liveLabel, Picture } from '../../ui/sections'
import { demos, type Demo } from './demos'

/** After this long, suggest opening the demo in its own tab instead. */
const SLOW_MS = 10_000

/** Runs one live demo at a time, starting with the screen the visitor clicked. */
export default function DemoTheatre() {
  const chosen = useParkStore((state) => state.chosenId)
  const [selected, setSelected] = useState(chosen ?? demos[0]?.id)
  const demo = demos.find(({ id }) => id === selected)
  if (!demo) return <p>[ADD A LIVE LINK TO A PROJECT]</p>

  return (
    <>
      <ProjectTabs label="Demos" projects={demos} selected={demo.id} onSelect={setSelected} />
      <div className="demo-bar">
        <h3>{demo.title}</h3>
        <a className="button" href={demo.liveUrl} target="_blank" rel="noreferrer">
          {liveLabel(demo.liveUrl) === 'Live demo' ? 'Open live demo' : liveLabel(demo.liveUrl)}
        </a>
      </div>
      {demo.embed ? <EmbeddedDemo key={demo.id} demo={demo} /> : <DemoPreview key={demo.id} demo={demo} />}
    </>
  )
}

function EmbeddedDemo({ demo }: { demo: Demo }) {
  const [state, setState] = useState<'loading' | 'slow' | 'ready'>('loading')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setState((current) => (current === 'loading' ? 'slow' : current))
    }, SLOW_MS)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <>
      <div className="demo-screen">
        {state !== 'ready' && (
          <p role="status">{state === 'loading' ? 'Starting the demo…' : 'This is taking a while…'}</p>
        )}
        <iframe
          src={demo.liveUrl}
          title={`Live demo of ${demo.title}`}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          allow="fullscreen"
          referrerPolicy="no-referrer"
          onLoad={() => setState('ready')}
        />
      </div>
      <p className="demo-note">Demo blank or not working? Use “Open live demo” to run it in its own tab.</p>
    </>
  )
}

/** For sites that refuse to run inside another page. */
function DemoPreview({ demo }: { demo: Demo }) {
  return (
    <>
      {demo.video ? (
        <video className="section-picture" src={demo.video} controls muted playsInline preload="metadata" />
      ) : (
        <Picture image={demo.image} emptyLabel="[PROJECT VIDEO OR IMAGE]" />
      )}
      <p className="demo-note">This one only opens in its own tab.</p>
    </>
  )
}
