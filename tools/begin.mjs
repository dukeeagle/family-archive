import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { createInterface } from 'node:readline/promises'

export function startFamily({ name, parents = [], memory = '' }) {
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    !Array.isArray(parents) ||
    !parents.every((p) => typeof p === 'string') ||
    typeof memory !== 'string'
  )
    throw Error('Check the names and try again.')
  const people = { me: { name: name.trim(), parents: [], refs: ['account'] } }
  for (const parent of parents.map((p) => p.trim()).filter(Boolean)) {
    const id = 'parent-' + (people.me.parents.length + 1)
    people.me.parents.push(id)
    people[id] = { name: parent, refs: ['account'] }
  }
  if (memory.trim())
    people.me.bio = { intro: [memory.trim(), ['account']], sections: [] }
  const family = {
    title: name.trim() + ' · Family archive',
    root: 'me',
    people,
    sources: { account: ['First-person account by ' + name.trim()] },
    events: [],
    topics: {},
    stories: {},
  }
  fs.mkdirSync('archive', { recursive: true, mode: 0o700 })
  fs.writeFileSync(
    'archive/family.json',
    JSON.stringify(family, null, 2) + '\n',
    { flag: 'wx', mode: 0o600 },
  )
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = createInterface({
    input: process.stdin,
    output: process.stdout,
  })
  try {
    if (fs.existsSync('archive/family.json'))
      throw Error(
        'An archive already exists. Edit archive/family.json to continue.',
      )
    if (!process.stdin.isTTY) {
      let data = ''
      for await (const line of input) data += line + '\n'
      startFamily(JSON.parse(data))
    } else {
      const name = await input.question('Your name (a nickname is fine) → ')
      const parents = []
      while (true) {
        const parent = await input.question(
          'Parent or caregiver to link as a parent (Enter to finish) → ',
        )
        if (!parent.trim()) break
        parents.push(parent)
      }
      const memory = await input.question(
        'One memory in your own words (optional) → ',
      )
      startFamily({ name, parents, memory })
    }
    console.log('Created archive/family.json. Run npm start to see your tree.')
  } finally {
    input.close()
  }
}
