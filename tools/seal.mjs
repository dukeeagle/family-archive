import fs from 'node:fs'
import path from 'node:path'
import { createCipheriv, randomBytes } from 'node:crypto'

const { files = [], homes = [] } = JSON.parse(
  fs.readFileSync('private/files.json', 'utf8'),
)
if (!fs.existsSync('dist/data.js')) throw Error('Run npm run build first.')
const link = 'private/family-link.txt'
const prefix =
  new URL(process.env.SITE_ORIGIN || 'http://127.0.0.1:49372').origin +
  '/#family/'
if (!fs.existsSync(link)) {
  if (fs.existsSync('dist/sealed'))
    throw Error('Restore private/family-link.txt first.')
  fs.writeFileSync(
    link,
    prefix + randomBytes(32).toString('base64url') + '\n',
    { mode: 0o600, flag: 'wx' },
  )
}
const code = fs.readFileSync(link, 'utf8').trim().split('#family/').pop()
if (!/^[a-zA-Z0-9_-]{43}$/.test(code)) throw Error('Check the family key')
const key = Buffer.from(code, 'base64url')
const stage = fs.mkdtempSync('.build-seal-')
function seal(id, bytes) {
  const iv = randomBytes(12),
    cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from(id))
  fs.writeFileSync(
    stage + '/' + id + '.bin',
    Buffer.concat([
      iv,
      cipher.update(bytes),
      cipher.final(),
      cipher.getAuthTag(),
    ]),
  )
}
try {
  const portraits = new Map()
  const entries = files.map(
    ({ file, title, group, caption, faces = [] }, index) => {
      if (
        path.basename(file) !== file ||
        file === 'family-link.txt' ||
        file.startsWith('.')
      )
        throw Error('Use a simple filename in private/originals/')
      const source = path.resolve('private/originals', file)
      if (fs.realpathSync(source) !== source) throw Error('Use regular files')
      const id = randomBytes(16).toString('hex')
      seal(id, fs.readFileSync(source))
      for (const { name, x, y, size } of faces) {
        if (x < 0 || y < 0 || size <= 0 || ![x, y, size].every(Number.isFinite))
          throw Error('Check portrait corners')
        if (!portraits.has(name) || portraits.get(name).size < size)
          portraits.set(name, { name, x, y, size, file: index })
      }
      return {
        file,
        id,
        title: title || file,
        group: group || 'Family papers',
        caption,
      }
    },
  )
  seal(
    'index',
    Buffer.from(
      JSON.stringify({
        homes,
        files: entries,
        portraits: [...portraits.values()],
      }),
    ),
  )
  fs.rmSync('dist/sealed', { recursive: true, force: true })
  fs.renameSync(stage, 'dist/sealed')
  console.log(
    'Sealed',
    files.length,
    'files. Keep private/family-link.txt secret. Use npm run preview without rebuilding.',
  )
} finally {
  fs.rmSync(stage, { recursive: true, force: true })
}
