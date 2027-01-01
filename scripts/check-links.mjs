// Checks every link in src/data/content.ts, and whether each live demo allows
// itself to be shown inside the demo pavilion. Run with: npm run check-links
import { content } from '../src/data/content.ts'

const TIMEOUT_MS = 15000

/** Reads the headers a site uses to refuse being shown inside another page. */
function refusesEmbedding(headers) {
  if (/deny|sameorigin/i.test(headers.get('x-frame-options') ?? '')) return true
  const ancestors = /frame-ancestors([^;]*)/i.exec(headers.get('content-security-policy') ?? '')
  return ancestors !== null && !/(^|\s)(\*|https?:)(\s|$)/i.test(ancestors[1])
}

async function check(label, url, embed) {
  const notes = []
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    await response.body?.cancel()
    if (!response.ok) notes.push(`answered with status ${response.status}`)
    if (embed !== undefined) {
      const refuses = refusesEmbedding(response.headers)
      if (refuses && embed) notes.push('refuses to be embedded, so set embed: false')
      if (!refuses && !embed) notes.push('allows embedding, so you could set embed: true')
      if (url.startsWith('http:')) notes.push('uses http, which browsers block inside an https page')
    }
  } catch (error) {
    notes.push(`could not be reached (${error.cause?.code ?? error.name})`)
  }
  console.log(
    `${notes.length ? 'CHECK' : 'OK   '} ${label}: ${url}${notes.length ? `\n      ${notes.join('\n      ')}` : ''}`,
  )
  return notes.length === 0
}

const checks = content.projects.flatMap(({ title, liveUrl, codeUrl, embed }) => [
  ...(liveUrl ? [check(`${title}, live`, liveUrl, embed)] : []),
  ...(codeUrl ? [check(`${title}, code`, codeUrl)] : []),
])
for (const name of ['linkedin', 'github']) {
  if (content.contact[name]) checks.push(check(name, content.contact[name]))
}

const { formId } = content.contact
if (!formId) console.log('No contact form yet. Add your Formspree form ID as contact.formId.')
else if (!/^[a-z0-9]+$/i.test(formId)) {
  console.log(`CHECK contact.formId: "${formId}" should be only the last part of the address, after /f/`)
  process.exitCode = 1
}

if (checks.length === 0) console.log('No links yet. Add them in src/data/content.ts.')
const results = await Promise.all(checks)
if (!results.every(Boolean)) process.exitCode = 1
