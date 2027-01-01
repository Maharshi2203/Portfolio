// Shrinks photos for the web. Put originals of any size in the "photos" folder,
// then run: npm run images
// Each one is saved to public/images as WebP. Location and camera details are removed.
import { mkdir, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const FROM = 'photos'
const TO = 'public/images'
const LONGEST_SIDE = 1600
const QUALITY = 78

await mkdir(FROM, { recursive: true })
await mkdir(TO, { recursive: true })
const files = (await readdir(FROM)).filter((name) => /\.(jpe?g|png|webp|avif|tiff?|gif)$/i.test(name))
if (files.length === 0) console.log(`No photos yet. Put them in the "${FROM}" folder and run this again.`)

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`
const results = await Promise.allSettled(
  files.map(async (name) => {
    const source = path.join(FROM, name)
    const webName = `${path
      .parse(name)
      .name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}.webp`
    const target = path.join(TO, webName)
    // rotate() turns phone photos the right way up before that detail is removed.
    await sharp(source)
      .rotate()
      .resize({ width: LONGEST_SIDE, height: LONGEST_SIDE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toFile(target)
    const [before, after] = await Promise.all([stat(source), stat(target)])
    return `${name}: ${kb(before.size)} to ${kb(after.size)}. In content.ts use '/images/${webName}'`
  }),
)
results.forEach((result, index) => {
  if (result.status === 'fulfilled') console.log(result.value)
  else {
    console.error(`${files[index]}: could not be read (${result.reason.message})`)
    process.exitCode = 1
  }
})
