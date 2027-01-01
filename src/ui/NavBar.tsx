import type { MouseEvent, ReactNode } from 'react'
import { toggleSound } from '../audio/sound'
import { content } from '../data/content'
import { attractions } from '../data/park'
import { toggleNight } from '../hooks/useInput'
import { toggleVoice } from '../people/speech'
import { useParkStore } from '../store/useParkStore'
import { switchMode } from '../world/switchMode'
import { ViewLink } from './ViewLink'
import './navBar.css'

/** Drawn on a 24 by 24 grid, in the current text colour. */
const icons = {
  map: <path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6Zm0 0v14m6-12v14" />,
  passport: (
    <path d="M6.5 3h11A1.5 1.5 0 0 1 19 4.500v15a1.5 1.5 0 0 1-1.5 1.500h-11A1.5 1.5 0 0 1 5 19.500v-15A1.5 1.5 0 0 1 6.5 3ZM12 7.300a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.600ZM8.7 10.600h6.600M9 17.500h6" />
  ),
  drive: (
    <path d="M3.5 16.500v-3.300l2-1L8 7.500h7.500l3 4.3 2 1v3.700h-2.200m-3.6 0H9.300m-3.6 0H3.500M7.5 18.300a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.600Zm9 0a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.600ZM6 12h12" />
  ),
  walk: (
    <path d="M13 5.800a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.200ZM12.5 8.2 9.5 9.7 8.3 13M12.5 8.200l-1 5.8 3.3 2.800L16 21.500M12.5 8.200l2.2 3.3 2.9 1M11.3 14l-1.3 3.600L7.3 21.5" />
  ),
  night: <path d="M19.5 14.500A8 8 0 0 1 9.5 4.500a8 8 0 1 0 10 10Z" />,
  day: (
    <path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-13.500v2M12 19.500v2M2.5 12h2m15 0h2M5.3 5.300l1.4 1.400m10.6 10.6 1.4 1.400m0-13.4-1.4 1.400M6.7 17.300l-1.4 1.4" />
  ),
  soundOn: (
    <path d="M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm10-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z" />
  ),
  soundOff: (
    <path d="M9 18V9m0-3 10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm10-2a2.5 2.5 0 0 1-4 2M3.5 3.500l17 17" />
  ),
  voiceOn: <path d="M4 5h16v11h-8l-4.5 4v-4H4Zm4.5 4.200h7M8.5 12h4.5" />,
  voiceOff: <path d="M8 5h12v11h-1.500M14 16h-2l-4.5 4v-4H4V5M3.5 3l17 18" />,
  page: <path d="M6 3h8.500L19 7.500V21H6Zm8 0v5h5M9 12.500h7M9 16h7" />,
}

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
      {icons[name]}
    </svg>
  )
}

interface NavButtonProps {
  icon: keyof typeof icons
  label: string
  /** The keyboard shortcut. */
  shortcut?: string
  /** For buttons that switch something on and off. */
  on?: boolean
  onPress: () => void
  children?: ReactNode
}

function NavButton({ icon, label, shortcut, on, onPress, children }: NavButtonProps) {
  return (
    <button
      type="button"
      className="nav-button"
      aria-keyshortcuts={shortcut}
      aria-pressed={on}
      title={shortcut && `${label} (${shortcut})`}
      onClick={(event: MouseEvent<HTMLElement>) => {
        // Clicks leave a button focused, and then Space would press it again instead of braking.
        if (event.detail > 0) event.currentTarget.blur()
        onPress()
      }}
    >
      <Icon name={icon} />
      <span className="nav-label">{label}</span>
      {children}
    </button>
  )
}

/** The little Ferris wheel in front of the name. */
function Emblem() {
  return (
    <svg className="nav-emblem" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 19 12 37M20 19l8 18M10 37h20" stroke="#fff6e0" strokeWidth="2.2" strokeLinecap="round" />
      <g className="nav-wheel">
        <circle cx="20" cy="18" r="12.5" fill="none" stroke="#ffc93c" strokeWidth="2.2" />
        {[0, 60, 120].map((angle) => (
          <path
            key={angle}
            d="M7.5 18h25"
            stroke="#ffc93c"
            strokeWidth="1.3"
            transform={`rotate(${angle} 20 18)`}
          />
        ))}
        {[0, 60, 120, 180, 240, 300].map((angle, index) => (
          <circle
            key={angle}
            cx="32.5"
            cy="18"
            r="3.1"
            fill={index % 2 ? '#ff8f9f' : '#fff6e0'}
            transform={`rotate(${angle} 20 18)`}
          />
        ))}
      </g>
      <circle cx="20" cy="18" r="2.6" fill="#fff6e0" />
    </svg>
  )
}

/** The bar across the top of the park, under a striped awning. */
export function NavBar() {
  const openOverlay = useParkStore((state) => state.openOverlay)
  const stamps = useParkStore((state) => state.stamps.length)
  const onFoot = useParkStore((state) => state.mode === 'walk')
  const night = useParkStore((state) => state.night)
  const soundOn = useParkStore((state) => state.soundOn)
  const voiceOn = useParkStore((state) => state.voiceOn)
  const { name, role } = content.profile

  return (
    <header className="nav">
      <div className="nav-brand">
        <Emblem />
        <p>
          <strong>{name}</strong>
          <span>{role}</span>
        </p>
      </div>
      <nav className="nav-group" aria-label="Park">
        <NavButton icon="map" label="Map" shortcut="M" onPress={() => openOverlay('map')} />
        <NavButton icon="passport" label="Passport" shortcut="P" onPress={() => openOverlay('passport')}>
          <span className="nav-count">
            {stamps}/{attractions.length}
            <span className="visually-hidden"> stamps</span>
          </span>
        </NavButton>
        <NavButton
          icon={onFoot ? 'drive' : 'walk'}
          label={onFoot ? 'Drive' : 'Walk'}
          shortcut="V"
          onPress={switchMode}
        />
      </nav>
      <div className="nav-group nav-settings" role="group" aria-label="Settings">
        <NavButton
          icon={night ? 'night' : 'day'}
          label="Night"
          shortcut="N"
          on={night}
          onPress={toggleNight}
        />
        <NavButton
          icon={soundOn ? 'soundOn' : 'soundOff'}
          label="Sound"
          shortcut="O"
          on={soundOn}
          onPress={toggleSound}
        />
        <NavButton icon={voiceOn ? 'voiceOn' : 'voiceOff'} label="Voice" on={voiceOn} onPress={toggleVoice} />
      </div>
      <ViewLink to="quick" className="nav-quick">
        <Icon name="page" />
        <span>Quick View</span>
      </ViewLink>
      <div className="nav-awning" aria-hidden="true" />
    </header>
  )
}
