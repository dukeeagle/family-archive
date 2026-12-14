import fs from 'node:fs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

// Convert an explicit selection into a review file. The build never opens private/.
export function selectRecords(index, matches) {
  const rows = {}
  const indexed = new Map(index.people.map((p) => [p.id, p]))
  for (const [key, id] of Object.entries(matches)) {
    assert(indexed.has(key), 'Missing GEDCOM ID ' + key)
    assert(
      typeof id === 'string' && /^[a-z0-9-]+$/.test(id) && !(id in {}),
      'Invalid destination ID',
    )
    const p = indexed.get(key)
    const record = (rows[id] ??= { name: p.name, tree: [], leads: {} })
    const facts = p.events.map((e) => [
      e.kind || e.type,
      e.date,
      e.place,
      null,
      e.sources.map((s) =>
        [index.sources[s.id]?.title || s.id, s.page]
          .filter(Boolean)
          .join(' · '),
      ),
    ])
    record.tree.push({ line: p.line, name: p.name, facts })
    for (const [field, role] of [
      ['parents', 'Parents'],
      ['spouses', 'Partners'],
      ['children', 'Children'],
    ]) {
      const related = p[field]
        .map((k) => matches[k])
        .filter((other) => other && other !== id)
      if (related.length)
        record.leads[role] = [
          ...new Set([...(record.leads[role] || []), ...related]),
        ]
    }
  }
  return rows
}
export function attachRecords(data, rows) {
  for (const [id, record] of Object.entries(rows)) {
    assert(!(id in {}))
    const p = (data.people[id] ??= { name: record.name, status: 'Tree lead' })
    p.tree = record.tree
    p.leads = record.leads
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = (name) =>
    JSON.parse(fs.readFileSync('private/' + name + '.json', 'utf8'))
  const rows = selectRecords(read('ancestry'), read('matches'))
  fs.writeFileSync(
    'private/review.json',
    JSON.stringify(rows, null, 2) + '\n',
    { flag: 'wx', mode: 0o600 },
  )
  console.log(
    'Review private/review.json and redact it before copying cleared material to archive/import.json.',
  )
}
