import fs from 'node:fs'
import { createInterface } from 'node:readline/promises'

export function startFamily({ name, parents = [], memory = '' }) {
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    !Array.isArray(parents) ||
    typeof memory !== 'string'
  )
    throw Error('Check the names and try again.')
  const people = { me: { name: name.trim(), parents: [], refs: ['account'] } }
  for (const parent of parents) {
    const {
      name,
      life = '',
      place = '',
    } = typeof parent === 'string' ? { name: parent } : (parent ?? {})
    if (![name, life, place].every((field) => typeof field === 'string'))
      throw Error('Check the parent’s name, dates and place.')
    if (!name.trim()) {
      if (life.trim() || place.trim()) throw Error('Enter a parent’s name.')
      continue
    }
    const id = 'parent-' + (people.me.parents.length + 1)
    people.me.parents.push(id)
    people[id] = { name: name.trim(), refs: ['account'] }
    if (life.trim()) people[id].life = life.trim()
    if (place.trim()) people[id].place = place.trim()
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

async function readNames() {
  const input = createInterface({
    input: process.stdin,
    output: process.stdout,
  })
  try {
    const name = await input.question('Your name → ')
    const parents = []
    while (true) {
      const parent = await input.question('Parent (Enter to finish) → ')
      if (!parent.trim()) break
      parents.push(parent)
    }
    return { name, parents }
  } finally {
    input.close()
  }
}

if (import.meta.main) {
  if (fs.existsSync('archive/family.json'))
    throw Error('Edit the existing archive/family.json to continue.')
  startFamily(process.stdin.isTTY ? await readNames() : await Bun.stdin.json())
  console.log(
    'Created archive/family.json. Run bun run start to see your tree.',
  )
}
