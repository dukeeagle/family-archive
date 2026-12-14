import { test } from 'bun:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import {
  comparisonRoutes,
  sharedLine,
  kinDegree,
} from '../src/relationships.js'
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
  const skills = fs
    .readdirSync('.claude/skills')
    .map((name) => '.claude/skills/' + name)
  for (const dir of ['.', 'prompts', 'docs', ...skills])
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
      const md = fs.readFileSync(path.join(dir, file), 'utf8')
      if (dir === 'prompts' && file !== 'README.md')
        assert.ok(index.includes('(' + file + ')'), file)
      for (const [, url] of md
        .replace(/`[^`]*`/g, '')
        .matchAll(/\]\(([^)]+)\)/g)) {
        if (!url.startsWith('http'))
          assert.ok(
            fs.existsSync(path.join(dir, url.split('#')[0])),
            file + ' links to ' + url,
          )
      }
    }
})

test('shortest descent retains joint parents, skips older and unrelated branches', () => {
  const parents = {
    a: ['p', 'q'],
    b: ['c'],
    c: ['d'],
    p: ['x', 'y'],
    q: ['z'],
    d: ['x', 'y'],
    x: ['z'],
  }
  const find = (a, b) => sharedLine(a, b, (id) => parents[id] || [])
  const path = find('a', 'b')
  assert.deepEqual(path, {
    left: ['a', 'p'],
    right: ['b', 'c', 'd'],
    common: ['x', 'y'],
  })
  assert.equal(
    kinDegree(path.left.length, path.right.length),
    '1st cousins, once removed',
  )
  assert.equal(kinDegree(12, 14), '11th cousins, twice removed')
  assert.deepEqual(find('a', 'p'), { left: ['a'], right: [], common: ['p'] })
  assert.equal(find('a', 'unrelated'), null)
})

test('private routes use existing IDs, distinguish marriage and reject unrelated additions', () => {
  const data = one()
  data.people.a.parents = ['parent']
  data.people.parent = { name: 'Same Name' }
  data.people.other = { name: 'Same Name' }
  const { directoryIndex } = prepare(data)
  const check = (route) =>
    comparisonRoutes(
      { name: 'Friend', routes: [{ label: 'Clue', via: 'parent', ...route }] },
      'a',
      directoryIndex,
    )[0]
  const route = check({ added: ['parent', 'parent'], line: ['A relative'] })
  assert.deepEqual(route.added, ['parent'])
  assert.deepEqual(
    route.right.map((p) => p.name),
    ['Friend', 'A relative'],
  )
  const proposal = {
    left: [{ name: 'Unconfirmed relative', gap: true }],
    common: ['Ancestor A', 'Ancestor B'],
  }
  assert.throws(() => check({ proposal }), /evidence note/)
  const possible = check({ proposal, note: 'Parent link missing' })
  assert.equal(possible.left.at(-1).gap, true)
  assert.deepEqual(
    possible.common.map((p) => p.name),
    proposal.common,
  )
  assert.equal(Object.keys(directoryIndex).length, 3)
  const marriage = check({
    marriage: { couple: ['A', 'B'], left: [], caption: 'Marriage register' },
  })
  assert.deepEqual(marriage.common, [])
  assert.deepEqual(
    marriage.left.map((p) => p.id),
    ['a', 'parent'],
  )
  assert.throws(() => check({ via: 'other' }), /No shared ancestor/)
  assert.throws(() => check({ added: ['other'] }), /only new archive IDs/)
  assert.throws(
    () => check({ sources: [['Record', 'javascript:alert(1)']] }),
    /web URL/,
  )
})

test('inline article references keep readable text, backlinks and source citations', () => {
  const data = one()
  data.people.b = { name: 'A' }
  data.sources = {
    scan: ['Photo'],
    news: ['Newspaper', 'https://example.org/issue'],
  }
  data.gallery = { 'event.png': ['A photo', 'scan'] }
  data.topics = { 'Portland (OR)': ['Portland, Oregon', 'An Oregon city.'] }
  data.stories = {
    trip: {
      focus: 'a',
      title: 'Trip',
      sections: [
        ['The move', ['[B](person:b) left [town](wiki:Portland (OR)).', []]],
      ],
    },
  }
  data.people.a.bio = {
    intro: [
      '[The trip](story:trip) in [print](source:news) and [photos](scan:event.png).',
      [],
    ],
  }
  const archive = prepare(structuredClone(data))
  const paragraph = archive.stories.trip.sections[0][1]
  assert.equal(paragraph[0], 'B left town.')
  assert.equal(paragraph[3][1].key, 'Portland (OR)')
  const intro = archive.directoryIndex.a.bio.intro
  assert.equal(intro[0], 'The trip in print and photos.')
  assert.deepEqual(intro[1], ['news', 'scan'])
  assert.deepEqual(archive.directoryIndex.b.stories, ['trip'])
  assert.deepEqual(archive.directoryIndex.a.stories, ['trip'])
  assert.equal(
    archive.topics['Portland (OR)'].url,
    'https://en.wikipedia.org/wiki/Portland%2C_Oregon',
  )
  for (const type of ['person', 'story', 'wiki', 'scan', 'source']) {
    const broken = structuredClone(data)
    broken.people.a.bio.intro = ['[Missing](' + type + ':missing)', []]
    assert.throws(() => prepare(broken), /Unknown reference/)
  }
})
