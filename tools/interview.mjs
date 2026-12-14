import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { readModel } from './build.mjs'

const file = 'archive/family.json'
const revision = (body) => createHash('sha256').update(body).digest('hex')
export function prompts() {
  const md = fs.readFileSync('prompts/interview.md', 'utf8')
  const questions = Array.from(md.matchAll(/^- (.+\?)$/gm), (m) => m[1])
  return { questions, revision: revision(fs.readFileSync(file)) }
}
export function saveMemory({ question = '', answer, version }) {
  const { questions, revision: current } = prompts()
  if (current !== version)
    throw Error(
      'The archive changed. Copy your answer and reload this page before saving.',
    )
  if (question !== '' && !questions.includes(question))
    throw Error('Choose an available prompt or write freely.')
  if (typeof answer !== 'string' || !answer.trim())
    throw Error('Enter a biography note first.')
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))
  const person = data.people[data.root]
  data.sources ??= {}
  let id = 'memory-1'
  for (let n = 2; Object.hasOwn(data.sources, id); n++) id = 'memory-' + n
  const date = new Date().toISOString().slice(0, 10)
  data.sources[id] = [
    ['Recollection by ' + person.name, date, question]
      .filter(Boolean)
      .join(' · '),
  ]
  const row = [answer.trim(), [id]]
  if (!person.bio) person.bio = { intro: row, sections: [] }
  else {
    const sections = (person.bio.sections ??= [])
    const heading = question || 'Notes'
    const section = sections.find(([title]) => title === heading)
    if (section) section.push(row)
    else sections.push([heading, row])
  }
  readModel(structuredClone(data))
  const temp = file + '.new'
  fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', {
    flag: 'wx',
    mode: 0o600,
  })
  fs.renameSync(temp, file)
}
