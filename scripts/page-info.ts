import { datesOf } from '../src/data/dates.ts'
import { pathToFileURL } from 'node:url'
import type { Plugin } from 'vite'
import type { Content } from '../src/data/types'

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
/** Whether any [PLACEHOLDER] is left in content.ts. */
const hasPlaceholders = (content: Content) => /\[[A-Z][^\]]*\]/.test(JSON.stringify(content))

const list = (items: string[]) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`
const link = (url: string | null, label: string) => (url ? ` <a href="${escape(url)}">${label}</a>` : '')

/** Everything in plain HTML, for search engines and anyone without JavaScript. */
function plainPage({ profile, projects, skillGroups, timeline, memories, contact, resume }: Content) {
  const e = escape
  return [
    `<h1>${e(profile.name)}</h1><p>${e(profile.role)}</p><p>${e(profile.tagline)}</p>`,
    ...profile.bio.map((line) => `<p>${e(line)}</p>`),
    '<h2>Projects</h2>',
    list(
      projects.map(
        (project) =>
          `<h3>${e(project.title)}</h3><p>${e(project.description)}</p>${project.myRole && `<p>${e(project.myRole)}</p>`}` +
          `<p>${e(project.tech.join(', '))}</p>${link(project.liveUrl, 'Live demo')}${link(project.codeUrl, 'View code')}`,
      ),
    ),
    '<h2>Skills</h2>',
    list(skillGroups.map(({ title, skills }) => `${e(title)}: ${e(skills.join(', '))}`)),
    '<h2>Experience and education</h2>',
    list(
      timeline.map(
        (entry) =>
          `${e(entry.title)}, ${e(entry.organisation)}. ${datesOf(entry) ? `${e(datesOf(entry))}. ` : ''}${e(entry.achievement)}`,
      ),
    ),
    '<h2>Memories</h2>',
    list(memories.map(({ caption, date }) => e(date ? `${caption}, ${date}` : caption))),
    '<h2>Contact</h2>',
    `<p>${link(contact.email && `mailto:${contact.email}`, 'Email')}${link(contact.linkedin, 'LinkedIn')}` +
      `${link(contact.github, 'GitHub')}${link(resume, 'Resume')}</p>`,
  ].join('\n')
}

/**
 * Runs on every build. Writes the title, description, link preview and plain
 * text from content.ts into index.html, and makes quick.html for /quick.
 */
export function pageInfo(): Plugin {
  return {
    name: 'page-info',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_, bundle) {
      const page = bundle['index.html']
      if (page?.type !== 'asset') this.error('index.html is missing from the build')

      // Read by Node itself, so editing content.ts doesn't restart the dev server.
      const load = (file: string) => import(pathToFileURL(file).href)
      const { content }: { content: Content } = await load('src/data/content.ts')
      const { pageTitle }: typeof import('../src/data/pageTitle') = await load('src/data/pageTitle.ts')

      const { profile } = content
      const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
      const site = (content.siteUrl ?? (host ? `https://${host}` : '')).replace(/\/+$/, '')
      const unfinished = hasPlaceholders(content)
      if (!site) this.warn('No siteUrl in content.ts, so link previews will have no picture.')

      const write = (view: 'park' | 'quick') => {
        const title = escape(pageTitle(profile, view))
        const url = `${site}${view === 'quick' ? '/quick' : '/'}`
        const tags = [
          `<meta name="description" content="${escape(profile.tagline)}" />`,
          // Placeholder text shouldn't turn up in search results.
          unfinished && '<meta name="robots" content="noindex" />',
          '<meta property="og:type" content="website" />',
          `<meta property="og:title" content="${title}" />`,
          `<meta property="og:description" content="${escape(profile.tagline)}" />`,
          `<meta property="og:site_name" content="${escape(profile.name)}" />`,
          '<meta name="twitter:card" content="summary_large_image" />',
          // Link previews only accept full addresses.
          ...(site
            ? [
                `<link rel="canonical" href="${escape(url)}" />`,
                `<meta property="og:url" content="${escape(url)}" />`,
                `<meta property="og:image" content="${escape(site)}/social.jpg" />`,
                '<meta property="og:image:width" content="1200" />',
                '<meta property="og:image:height" content="630" />',
                '<meta property="og:image:alt" content="A theme park at night, with a fountain, a roller coaster and a Ferris wheel" />',
              ]
            : []),
        ].filter(Boolean)
        // Replaced through functions, because text such as "$&" has a special meaning in a plain replacement.
        return String(page.source)
          .replace(/<title>.*<\/title>/, () => `<title>${title}</title>\n    ${tags.join('\n    ')}`)
          .replace(
            '<div id="root"></div>',
            () => `<div id="root"></div>\n    <noscript>\n${plainPage(content)}\n    </noscript>`,
          )
      }

      const quick = write('quick')
      page.source = write('park')
      this.emitFile({ type: 'asset', fileName: 'quick.html', source: quick })
    },
  }
}
