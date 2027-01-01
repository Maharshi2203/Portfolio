// Lists what is left to do before the site goes public. Run with: npm run check-launch
import { existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { content } from '../src/data/content.ts'

const LARGE_IMAGE = 600 * 1024
const todo = []
const placeholders = []

/** Visits every piece of text in content.ts. */
function visit(value, name) {
  if (typeof value === 'string') {
    if (/\[[^\]]+\]/.test(value)) placeholders.push(`${name}: ${value}`)
    // Files on the site itself, such as /images/project-1.webp
    if (/^\/[\w-]/.test(value)) {
      const file = path.join('public', value)
      if (!existsSync(file)) todo.push(`${name}: ${file} doesn't exist`)
      else if (/\.(jpe?g|png|webp|avif|gif)$/i.test(file) && statSync(file).size > LARGE_IMAGE)
        todo.push(`${name}: ${file} is large. Put the original in "photos" and run: npm run images`)
    }
  } else if (Array.isArray(value)) value.forEach((item, index) => visit(item, `${name}[${index + 1}]`))
  else if (value && typeof value === 'object')
    for (const [key, item] of Object.entries(value)) visit(item, name ? `${name}.${key}` : key)
}
visit(content, '')

const { contact, projects, memories, resume } = content
if (!contact.formId) todo.push('contact.formId is empty, so the contact form is hidden')
if (!contact.email && !contact.linkedin && !contact.github)
  todo.push('contact: there is no way to reach you yet')
if (!resume) todo.push('resume is empty, so visitors cannot download it')
const plain = projects.filter((project) => !project.image).length
if (plain) todo.push(`${plain} of ${projects.length} projects have no image`)
const unlinked = projects.filter((project) => !project.liveUrl && !project.codeUrl).length
if (unlinked) todo.push(`${unlinked} of ${projects.length} projects have no live or code link`)
const unseen = memories.filter((memory) => !memory.photo).length
if (unseen) todo.push(`${unseen} of ${memories.length} memories have no photo`)

const show = (title, lines) =>
  lines.length && console.log(`\n${title}\n${lines.map((line) => `  - ${line}`).join('\n')}`)
show(`${placeholders.length} placeholders to replace in src/data/content.ts`, placeholders)
show('Missing or worth a look', todo)
if (placeholders.length + todo.length === 0) console.log('Everything is filled in.')
console.log('\nAlso run: npm run check-links')
process.exitCode = placeholders.length ? 1 : 0
