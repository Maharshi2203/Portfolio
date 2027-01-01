import { useState, type ReactNode } from 'react'
import { content } from '../data/content'
import { ContactForm, showContactForm } from './ContactForm'
import './contact.css'

const { contact } = content

const icons = {
  email: (
    <>
      <rect x="2" y="4.5" width="20" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
      <path
        d="m3.5 7 8.5 6.5L20.5 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  linkedin: (
    <>
      <circle cx="4.6" cy="4.6" r="2.4" />
      <path d="M2.6 9h4v12.5h-4zM9.3 9h3.8v1.8c.7-1.2 2-2.1 4-2.1 3.6 0 4.9 2.3 4.9 5.9v6.9h-4v-6.3c0-1.8-.5-3-2.1-3-1.8 0-2.6 1.2-2.6 3.1v6.2h-4z" />
    </>
  ),
  github: (
    <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3" />
  ),
}

/** Everything about getting in touch: the letter to fill in, and the direct links. */
export function Contact({ onSent }: { onSent?: () => void }) {
  return (
    <div className="contact">
      {contact.note && <p className="contact-note">{contact.note}</p>}
      <div className="contact-columns">
        {showContactForm && <ContactForm onSent={onSent} />}
        <ContactCards />
      </div>
    </div>
  )
}

function ContactCards() {
  const { email, linkedin, github } = contact
  if (!email && !linkedin && !github) return <p>[ADD YOUR EMAIL, LINKEDIN AND GITHUB]</p>

  return (
    <ul className="section-contact">
      {email && (
        <li>
          <Card kind="email" label="Email" detail={email} href={`mailto:${email}`} />
          <CopyButton text={email} />
        </li>
      )}
      {linkedin && (
        <li>
          <Card kind="linkedin" label="LinkedIn" detail="See my profile" href={linkedin} />
        </li>
      )}
      {github && (
        <li>
          <Card kind="github" label="GitHub" detail="See my code" href={github} />
        </li>
      )}
    </ul>
  )
}

interface CardProps {
  kind: keyof typeof icons
  label: string
  detail: ReactNode
  href: string
}

function Card({ kind, label, detail, href }: CardProps) {
  const away = href.startsWith('http')
  return (
    <a
      className="contact-card"
      data-kind={kind}
      href={href}
      {...(away && { target: '_blank', rel: 'noreferrer' })}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {icons[kind]}
      </svg>
      <span>
        <strong>{label}</strong> <span className="contact-card-detail">{detail}</span>
      </span>
    </a>
  )
}

function CopyButton({ text }: { text: string }) {
  const [said, setSaid] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setSaid('Copied')
    } catch {
      setSaid('Could not copy')
    }
    window.setTimeout(() => setSaid(''), 2500)
  }

  return (
    <button type="button" className="contact-copy" onClick={copy}>
      <span aria-live="polite">{said || 'Copy email address'}</span>
    </button>
  )
}
