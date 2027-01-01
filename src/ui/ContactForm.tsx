import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { content } from '../data/content'
import {
  FIELDS,
  LIMITS,
  sendMessage,
  validate,
  type Field,
  type FieldErrors,
  type Message,
} from './sendMessage'

const { formId, email: ownEmail } = content.contact

const TOPICS = ['A freelance project', 'A job or internship', 'Just saying hello']

/** People take longer than this to write a message. Simple bots don't. */
const FASTEST_MS = 2500

const EMPTY: Message = { name: '', email: '', message: '' }
/** Kept while the page is open, so closing the panel doesn't lose a half-written message. */
let draft = EMPTY
let draftTopic = TOPICS[0]

const LABELS: Record<Field, string> = { name: 'Your name', email: 'Your email', message: 'Message' }

/** Visitors never see a form that can't send. While developing, it shows with a reminder. */
export const showContactForm = formId !== null || import.meta.env.DEV

interface ContactFormProps {
  /** Runs after a message is sent, such as to launch the balloon. */
  onSent?: () => void
}

export function ContactForm({ onSent }: ContactFormProps) {
  const [message, setMessage] = useState(draft)
  const [topic, setTopic] = useState(draftTopic)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [problem, setProblem] = useState<string | null>(null)
  const [status, setStatus] = useState<'writing' | 'sending' | 'sent'>('writing')
  const form = useRef<HTMLFormElement>(null)
  const thanks = useRef<HTMLDivElement>(null)
  const trap = useRef<HTMLInputElement>(null)
  const openedAt = useRef(0)
  const mounted = useRef(false)
  const id = useId()

  useEffect(() => {
    openedAt.current = Date.now()
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    if (status === 'sent') thanks.current?.focus()
  }, [status])

  function change(field: Field, value: string) {
    draft = { ...message, [field]: value }
    setMessage(draft)
    if (errors[field]) setErrors({ ...errors, [field]: undefined })
  }

  function showErrors(found: FieldErrors) {
    setErrors(found)
    const first = FIELDS.find((field) => found[field])
    if (first) form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (status === 'sending') return
    setProblem(null)

    const found = validate(message)
    showErrors(found)
    if (Object.keys(found).length > 0) return
    if (!formId) {
      setProblem('This form is not connected yet, so nothing was sent.')
      return
    }
    const trapped = trap.current?.value ?? ''
    if (trapped || Date.now() - openedAt.current < FASTEST_MS) {
      setProblem('That looked automated, so it was not sent. Wait a moment, then try again.')
      if (trap.current) trap.current.value = ''
      return
    }

    setStatus('sending')
    const result = await sendMessage(formId, message, topic, trapped)
    if (result.sent) draft = EMPTY
    if (!mounted.current) return
    if (result.sent) {
      setMessage(EMPTY)
      setStatus('sent')
      onSent?.()
    } else {
      setStatus('writing')
      setProblem(result.reason)
      if (result.fields) showErrors(result.fields)
    }
  }

  if (status === 'sent') {
    return (
      <div className="contact-letter">
        <div ref={thanks} className="message-sent" role="status" tabIndex={-1}>
          <FlyingLetter />
          <div>
            <h3>Your message is on its way</h3>
            <p>Thank you for writing.</p>
            <button
              type="button"
              className="button"
              onClick={() => {
                openedAt.current = Date.now()
                setStatus('writing')
              }}
            >
              Write another
            </button>
          </div>
        </div>
      </div>
    )
  }

  function renderField(field: Field) {
    const error = errors[field]
    const shared = {
      id: `${id}-${field}`,
      name: field,
      value: message[field],
      required: true,
      maxLength: LIMITS[field],
      'aria-invalid': error ? true : undefined,
      'aria-describedby': error ? `${id}-${field}-error` : undefined,
    }
    return (
      <div key={field} className="contact-field">
        <label htmlFor={shared.id}>{LABELS[field]}</label>
        {field === 'message' ? (
          <textarea {...shared} rows={5} onChange={(event) => change(field, event.target.value)} />
        ) : (
          <input
            {...shared}
            type={field === 'email' ? 'email' : 'text'}
            autoComplete={field}
            onChange={(event) => change(field, event.target.value)}
          />
        )}
        {error && (
          <p id={`${id}-${field}-error`} className="contact-error">
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="contact-letter">
      <form ref={form} className="contact-form" noValidate onSubmit={submit} aria-busy={status === 'sending'}>
        {!formId && (
          <div className="contact-setup">
            <p>[ADD YOUR FORMSPREE FORM ID] in content.ts to receive messages. Only you see this note.</p>
            {onSent && (
              <button type="button" className="link-button" onClick={onSent}>
                Preview the balloon without sending
              </button>
            )}
          </div>
        )}

        <div className="contact-letter-top">
          <p>
            A letter to <strong>{content.profile.name}</strong>
          </p>
          <Postage />
        </div>

        <fieldset className="contact-topics">
          <legend>What’s it about?</legend>
          <div>
            {TOPICS.map((name) => (
              <label key={name}>
                <input
                  type="radio"
                  name={`${id}-topic`}
                  checked={topic === name}
                  onChange={() => {
                    draftTopic = name
                    setTopic(name)
                  }}
                />
                {name}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="contact-pair">{FIELDS.slice(0, 2).map(renderField)}</div>
        {renderField('message')}

        {/* A field people never see or reach. Only bots fill it in. */}
        <div className="contact-trap" aria-hidden="true">
          <label htmlFor={`${id}-trap`}>Leave this empty</label>
          <input ref={trap} id={`${id}-trap`} name="_gotcha" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <div role="alert">
          {problem && (
            <p className="contact-error contact-problem">
              {problem}
              {ownEmail && formId && (
                <>
                  {' '}
                  You can also write to <a href={`mailto:${ownEmail}`}>{ownEmail}</a>.
                </>
              )}
            </p>
          )}
        </div>
        <button type="submit" className="button contact-send" aria-disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : 'Send message'}
          <PaperPlane />
        </button>
      </form>
    </div>
  )
}

/** A stamp with the park's Ferris wheel, and the postmark across it. */
function Postage() {
  return (
    <svg className="contact-postage" viewBox="0 0 120 88" aria-hidden="true">
      <rect
        x="48"
        y="4"
        width="68"
        height="78"
        rx="2"
        fill="#fff"
        stroke="#c8243f"
        strokeWidth="3"
        strokeDasharray="5 4"
      />
      <rect x="55" y="11" width="54" height="64" fill="#d5eceb" />
      <g stroke="#0c5c5e" strokeWidth="2.5" fill="none">
        <circle cx="82" cy="38" r="18" />
        <path d="M82 20v36M64 38h36M69.3 25.3l25.4 25.4M94.700 25.3 69.3 50.7M82 38 71 70M82 38l11 32" />
      </g>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((seat) => (
        <circle
          key={seat}
          cx={82 + Math.cos((seat * Math.PI) / 4) * 18}
          cy={38 + Math.sin((seat * Math.PI) / 4) * 18}
          r="4"
          fill={seat % 2 ? '#ffc93c' : '#c8243f'}
        />
      ))}
      <g fill="none" stroke="#2b2340" strokeWidth="2" opacity="0.55">
        <circle cx="34" cy="48" r="25" />
        <circle cx="34" cy="48" r="18" />
        <path d="M58 38q8-5 16 0t16 0M60 47q8-5 16 0t16 0M58 56q8-5 16 0t16 0" />
      </g>
      <path
        d="M24 42h20v13H24zm0 0 10 8 10-8"
        fill="none"
        stroke="#2b2340"
        strokeWidth="1.8"
        opacity="0.55"
      />
    </svg>
  )
}

function PaperPlane() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22.300 1.700 1.800 9.600c-.8.300-.8 1.400 0 1.700l6.600 2.300L18 6.500l-7.300 9 .2 5.800c0 .9 1.100 1.200 1.600.5l2.700-3.800 4.500 1.600c.6.200 1.200-.1 1.300-.7L23.500 2.800c.1-.8-.5-1.400-1.200-1.100" />
    </svg>
  )
}

/** The balloon, for Quick View and for visitors who prefer less motion. */
function FlyingLetter() {
  return (
    <svg className="flying-letter" viewBox="0 0 80 150" aria-hidden="true">
      <g>
        <path d="M40 82 L28 112 M40 82 L52 112" stroke="#2b2340" strokeWidth="1.5" />
        <path d="M34 76 L46 76 L40 68 Z" fill="#c8243f" />
        <ellipse cx="40" cy="40" rx="28" ry="33" fill="#c8243f" />
        <ellipse cx="30" cy="28" rx="5" ry="10" fill="#fff" opacity="0.45" transform="rotate(20 30 28)" />
        <rect x="18" y="110" width="44" height="30" rx="3" fill="#fff" stroke="#2b2340" strokeWidth="2.5" />
        <path d="M19 113 L40 128 L61 113" fill="none" stroke="#2b2340" strokeWidth="2.5" />
      </g>
    </svg>
  )
}
