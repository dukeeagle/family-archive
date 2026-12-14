import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { readModel } from './build.mjs'

const file = 'archive/family.json'
const revision = (body) => createHash('sha256').update(body).digest('hex')
export function prompts() {
  const questions = []
  for (const name of fs.readdirSync('prompts').sort()) {
    if (!name.endsWith('.md')) continue
    const md = fs.readFileSync('prompts/' + name, 'utf8')
    for (const [, q] of md.matchAll(/^- (.+\?)$/gm)) questions.push(q)
  }
  return { questions, revision: revision(fs.readFileSync(file)) }
}
export function saveMemory({ question, answer, version }) {
  const { questions, revision: current } = prompts()
  if (current !== version)
    throw Error(
      'The archive changed. Copy your answer and reload this page before saving.',
    )
  if (
    !questions.includes(question) ||
    typeof answer !== 'string' ||
    !answer.trim()
  )
    throw Error('Write a memory first.')
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))
  const person = data.people[data.root]
  data.sources ??= {}
  let id = 'memory-1'
  for (let n = 2; Object.hasOwn(data.sources, id); n++) id = 'memory-' + n
  data.sources[id] = [
    'Recollection by ' +
      person.name +
      ' · recorded ' +
      new Date().toISOString().slice(0, 10) +
      ' · ' +
      question,
  ]
  const row = [answer.trim(), [id]]
  if (!person.bio) person.bio = { intro: row, sections: [] }
  else (person.bio.sections ??= []).push([question, row])
  readModel(structuredClone(data))
  const temp = file + '.new'
  fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', {
    flag: 'wx',
    mode: 0o600,
  })
  fs.renameSync(temp, file)
}
