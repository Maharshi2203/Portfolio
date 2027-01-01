# Putting the park online

## 1. Fill in your details

1. Replace everything in `[SQUARE BRACKETS]` in `src/data/content.ts`.
2. Put your photos in a folder called `photos`, then run `npm run images`. It shrinks
   them and removes their location data. Use the paths it prints in `content.ts`.
3. Put your resume in `public` (for example `public/resume.pdf`) and set `resume: '/resume.pdf'`.
4. Create a form at [formspree.io](https://formspree.io) and put its ID in `contact.formId`.
5. Run `npm run check-launch` and `npm run check-links` until nothing important is left.

While any placeholder is left, the site asks search engines not to list it.

## 2. Before you publish

- Get permission from everyone who appears in your memory photos.
- Remove private details, such as your home address, from photos, text and your resume.
- Anything in `content.ts` and `public` can be read by anyone once the site is live.

## 3. Publish on Vercel

1. Create a free account at [vercel.com](https://vercel.com).
2. In this folder, run `npx vercel`. Sign in when asked and accept the suggested
   settings. This gives you a test address. Open it and check the site.
3. When you're happy, run `npx vercel --prod`. This is the public address to share.

To update the site later, change your files and run `npx vercel --prod` again.

If you use your own domain, add it under Settings, Domains in Vercel, then set
`siteUrl` in `content.ts` to that address and publish again.

## 4. Check the live site

- [ ] The park opens on your computer and on a phone, and stays smooth.
- [ ] `/quick` opens, and every link works.
- [ ] A message sent from the post office reaches your inbox, and one from Quick View does too.
- [ ] Sharing the address in a chat shows the picture of the park.
- [ ] Three people try it without instructions. Watch where they get stuck.

If a phone struggles, open the map and choose Light under Graphics.
