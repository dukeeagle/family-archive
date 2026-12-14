import { readComparisons } from './friends.mjs'
import { createServer } from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { startFamily } from './begin.mjs'
import { prompts, saveMemory } from './interview.mjs'
import { buildSite } from './build.mjs'

let updating = false
const editable =
  !process.argv.includes('--demo') && !process.argv.includes('--preview')
const demo = process.argv.includes('--demo')
const friends = process.argv.includes('--friends')
const port = Number(
  process.env.PORT || (demo ? 49373 : friends ? 49374 : 49372),
)
const host = '127.0.0.1:' + port
const output = demo ? 'demo-dist' : 'dist'
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.csv': 'text/csv',
  '.txt': 'text/plain',
}
let blank = !demo && !fs.existsSync('archive/family.json')
if (process.argv.includes('--preview')) {
  if (!fs.existsSync(output + '/data.js')) throw Error('Build the site first.')
  blank = false
} else if (!blank) await buildSite(demo)

createServer(async (req, res) => {
  const fail = (code, message) =>
    res.writeHead(code, { 'Content-Type': 'text/plain' }).end(message)
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Frame-Options', 'DENY')
  if (req.headers.host !== host)
    return fail(403, 'Use the printed loopback URL.')
  if (editable && !blank && req.method === 'GET' && req.url === '/interview') {
    return res
      .writeHead(200, { 'Content-Type': 'application/json' })
      .end(JSON.stringify(prompts()))
  }
  if (
    editable &&
    req.method === 'POST' &&
    req.url === (blank ? '/begin' : '/interview')
  ) {
    if (
      req.headers.origin !== 'http://' + host ||
      req.headers['content-type'] !== 'application/json'
    )
      return fail(403, 'Local form only.')
    let body = ''
    req.setEncoding('utf8')
    for await (const part of req) {
      body += part
      if (body.length > 20000) return fail(413, 'Shorten your entry.')
    }
    if (updating) return fail(409, 'A save is already in progress.')
    updating = true
    try {
      if (blank) startFamily(JSON.parse(body))
      else saveMemory(JSON.parse(body))
      await buildSite(false)
      blank = false
      return res.end('Created')
    } catch (error) {
      if (!blank) return fail(409, error.message)
      if (fs.existsSync('archive/family.json'))
        return fail(
          409,
          'Your file already exists. Check archive/family.json then restart the editor.',
        )
      return fail(400, 'Check your name and each parent’s details.')
    } finally {
      updating = false
    }
  }
  if (!['GET', 'HEAD'].includes(req.method))
    return fail(405, 'Method not allowed')
  let file = req.url.split('?')[0].slice(1)
  if (blank) {
    if (!file) file = 'welcome.html'
    if (
      ![
        'welcome.html',
        'palette.css',
        'oak.svg',
        'fonts/serif.woff',
        'fonts/italic.woff',
        'fonts/sans.woff',
      ].includes(file)
    )
      return fail(404, 'Start at /')
  } else if (!file || file.startsWith('person/')) file = 'index.html'
  if (
    !/^[a-zA-Z0-9_./-]+$/.test(file) ||
    file.split('/').some((p) => p.startsWith('.'))
  )
    return fail(404, 'Not found')
  const root = path.resolve(blank ? 'web' : output)
  const dest = path.join(root, file)
  try {
    if (fs.realpathSync(dest) !== dest || !fs.statSync(dest).isFile())
      return fail(404, 'Not found')
    res.setHeader(
      'Content-Type',
      types[path.extname(file).toLowerCase()] || 'application/octet-stream',
    )
    if (!blank && file === 'index.html' && (demo || friends)) {
      // Only ever embed inert JSON. Never expose private paths or serve files from there.
      let cases
      try {
        cases = JSON.stringify(readComparisons(demo)).replaceAll('<', '\\u003c')
      } catch (error) {
        return fail(500, error.message)
      }
      const html = fs.readFileSync(dest, 'utf8')
      return res.end(
        html.replace(
          '</head>',
          () =>
            '<script type="application/json" id="friend-reports">' +
            cases +
            '</script></head>',
        ),
      )
    }
    res.end(fs.readFileSync(dest))
  } catch {
    fail(404, 'Not found')
  }
}).listen(port, '127.0.0.1', () => console.log('http://' + host + '/'))
