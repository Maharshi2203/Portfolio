const ENDPOINT = 'https://formspree.io/f/'
const TIMEOUT_MS = 15_000

export const FIELDS = ['name', 'email', 'message'] as const
export type Field = (typeof FIELDS)[number]
export type Message = Record<Field, string>
export type FieldErrors = Partial<Record<Field, string>>

export type SendResult = { sent: true } | { sent: false; reason: string; fields?: FieldErrors }

export const LIMITS: Record<Field, number> = { name: 100, email: 254, message: 5000 }

/** What is wrong with each field, in words that say how to fix it. */
export function validate({ name, email, message }: Message): FieldErrors {
  const errors: FieldErrors = {}
  if (!name.trim()) errors.name = 'Enter your name.'
  if (!email.trim()) errors.email = 'Enter your email address, so I can reply.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(email.trim())) {
    errors.email = 'Enter a full email address, like name@example.com.'
  }
  if (!message.trim()) errors.message = 'Write a message.'
  return errors
}

const isField = (name: unknown): name is Field => FIELDS.includes(name as Field)

/** Sends a message through Formspree, which forwards it to the inbox set up there. */
export async function sendMessage(
  formId: string,
  message: Message,
  topic: string,
  trap: string,
): Promise<SendResult> {
  const body = new FormData()
  for (const field of FIELDS) body.append(field, message[field].trim())
  // The subject line of the email that arrives.
  body.append('_subject', `${topic}: a message from ${message.name.trim()}`)
  // Formspree drops anything that fills this in.
  body.append('_gotcha', trap)

  try {
    const response = await fetch(ENDPOINT + encodeURIComponent(formId), {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const reply: { errors?: { code?: string; field?: string; message?: string }[]; error?: string } =
      await response.json().catch(() => ({}))
    if (response.ok && !reply.errors && !reply.error) return { sent: true }

    const fields: FieldErrors = {}
    for (const error of reply.errors ?? []) {
      if (isField(error.field))
        fields[error.field] = `This was not accepted: ${error.message ?? 'please check it'}.`
    }
    if (Object.keys(fields).length > 0) return { sent: false, reason: 'Check the marked fields.', fields }
    if (response.status === 429) {
      return { sent: false, reason: 'Too many messages were sent just now. Wait a minute, then try again.' }
    }
    // Details for the site's owner: a wrong form ID, or a setting on formspree.io.
    console.warn('Formspree refused the message:', response.status, reply)
    return { sent: false, reason: 'The message could not be delivered.' }
  } catch (error) {
    const slow = error instanceof DOMException && error.name === 'TimeoutError'
    return {
      sent: false,
      reason: slow
        ? 'That took too long, so the message may not have arrived. Try again.'
        : 'Could not reach the post office. Check your connection, then try again.',
    }
  }
}
