import fs from 'node:fs'
import { prepare } from './model.mjs'

// Manual only. Builds and link validation never send archive text anywhere.
const dir = process.argv.includes('--demo') ? 'example' : 'archive'
const { topics } = prepare(
  JSON.parse(fs.readFileSync(dir + '/family.json', 'utf8')),
)
const checked = new Set()
for (const { url } of Object.values(topics)) {
  if (checked.has(url)) continue
  checked.add(url)
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'FamilyArchive/1.0 (https://github.com/dukeeagle/family-archive)',
      },
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) throw Error('HTTP ' + res.status)
    if (new URL(res.url).hostname !== 'en.wikipedia.org')
      throw Error('Unexpected redirect')
    const html = await res.text()
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]
    if (!title || html.includes('class="noarticletext'))
      throw Error('No article found')
    if (/id="disambigbox"|property="mw:PageProp\/disambiguation"/i.test(html))
      throw Error('Choose a specific article')
    console.log(title, res.url)
  } catch (e) {
    process.exitCode = 1
    console.error('Review', url, e.message)
  }
}
