import { test } from 'bun:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import { prepare } from '../tools/model.mjs'
import { selectRecords, attachRecords } from '../tools/import.mjs'
import { exportFiles } from '../tools/exports.mjs'

const one = () => ({ title: 'A', root: 'a', people: { a: { name: 'A' } } })
test('partial families, shared parents, no inferred partnership or self ancestry', () => {
  const data = one()
  const people = data.people
  people.a.parents = ['b', 'c', 'd']
  people.b = { name: 'B', parents: ['e'] }
  people.c = { name: 'C', parents: ['e'] }
  people.d = { name: 'D' }
  people.e = { name: 'E' }
  people.f = { name: 'F', parents: ['c'] }
  const model = prepare(data)
  assert.deepEqual(model.directoryIndex.a.relations.Siblings, ['f'])
  assert.deepEqual(model.directoryIndex.c.relations.Children, ['a', 'f'])
  assert.equal(model.directoryIndex.b.relations.Marriages, undefined)
  assert.equal(model.predecessor.e, 'b')
  people.e.parents = ['a']
  assert.throws(() => prepare(data), /Circular/)
})
test('reject broken citations, invalid locations, unsafe links and ambiguous URLs', () => {
  const data = one()
  data.people.a.bio = { intro: ['A memory', ['source']] }
  assert.throws(() => prepare(data), /Unknown reference/)
  data.sources = { source: ['An account', 'javascript:example'] }
  assert.throws(() => prepare(data), /ordinary web/)
  data.sources.source.pop()
  data.people.b = { name: 'B', slug: 'a' }
  assert.throws(() => prepare(data), /Duplicate profile/)
  delete data.people.b.slug
  data.events = [
    { kind: 'Visit', year: 1950, id: 'a', place: 'A', lat: 93, lon: 10 },
  ]
  assert.throws(() => prepare(data), /coordinates/)
})
test('selected GEDCOM entries stay separate and unconfirmed events stay out of the core tree', () => {
  const data = one()
  const row = (id, line, parents = []) => ({
    name: id,
    id,
    line,
    events: [],
    parents,
    spouses: [],
    children: [],
  })
  const index = {
    people: [
      row('I1', 1, ['I2', 'I4']),
      row('I2', 2),
      row('I3', 3),
      row('I4', 4),
    ],
  }
  const selection = selectRecords(index, { I1: 'a', I2: 'b', I3: 'a' })
  assert.deepEqual(
    selection.a.tree.map((t) => t.line),
    [1, 3],
  )
  assert.deepEqual(selection.a.leads.Parents, ['b'])
  assert.doesNotMatch(JSON.stringify(selection), /I4/)
  attachRecords(data, selection)
  const e = {
    id: 'a',
    kind: 'Residence',
    year: 1972,
    lat: -2,
    lon: 1,
    place: 'First',
  }
  data.events = [
    e,
    { ...e, place: 'Next' },
    { ...e, id: 'b', place: 'Uncertain' },
  ]
  const m = prepare(data)
  assert.deepEqual(
    m.atlas.events.map((e) => e.ordinal),
    [0, 1, 0],
  )
  assert.equal(m.atlas.events[2].lead, true)
  assert.deepEqual(m.directoryIndex.a.relations, {})
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'archive-export-'))
  try {
    exportFiles(dir, m)
    assert.doesNotMatch(fs.readFileSync(dir + '/Tree.ged', 'utf8'), /Uncertain/)
    assert.match(fs.readFileSync(dir + '/Research.ged', 'utf8'), /Uncertain/)
  } finally {
    fs.rmSync(dir, { recursive: true })
  }
})
test('all local guide links resolve and each prompt is in the index', () => {
  const index = fs.readFileSync('prompts/README.md', 'utf8')
  for (const dir of ['.', 'prompts', 'docs'])
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
      const md = fs.readFileSync(path.join(dir, file), 'utf8')
      if (dir === 'prompts' && file !== 'README.md')
        assert.ok(index.includes('(' + file + ')'), file)
      for (const [, url] of md.matchAll(/\]\(([^)]+)\)/g)) {
        if (!url.startsWith('http'))
          assert.ok(
            fs.existsSync(path.join(dir, url.split('#')[0])),
            file + ' links to ' + url,
          )
      }
    }
})
