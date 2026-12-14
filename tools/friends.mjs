import fs from 'node:fs'
import { comparisonRoutes, kinDegree } from '../src/relationships.js'
import { readModel } from './build.mjs'

// The local server loads every case. Sealing requires an explicit selection
// from the same directory and never reads unlisted cases.
export function readComparisons(demo, selected) {
  const dir = demo ? 'example/friends' : 'private/friends'
  if (!fs.existsSync(dir) && !selected?.length) return []
  if (fs.lstatSync(dir).isSymbolicLink())
    throw Error('Use a regular comparison directory.')
  const files = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => entry.name)
  return (selected ?? files).map((name) => {
    if (!files.includes(name)) throw Error('Choose a JSON file in ' + dir)
    try {
      return JSON.parse(fs.readFileSync(dir + '/' + name, 'utf8'))
    } catch {
      throw Error('Invalid JSON in ' + name)
    }
  })
}

export function checkComparisons(demo, reports) {
  const input = demo ? 'example' : 'archive'
  const { directoryIndex, rootId } = readModel(
    JSON.parse(fs.readFileSync(input + '/family.json', 'utf8')),
    demo,
  )
  const people = Object.fromEntries(
    Object.entries(directoryIndex).filter(([, p]) => p.status !== 'Tree lead'),
  )
  return reports.map((report) => comparisonRoutes(report, rootId, people))
}

if (import.meta.main) {
  const demo = process.argv.includes('--demo')
  const reports = readComparisons(demo)
  if (!reports.length) console.log('No saved comparisons.')
  for (const [i, routes] of checkComparisons(demo, reports).entries()) {
    const count = new Set(routes.flatMap((r) => r.added)).size
    console.log(
      reports[i].name,
      '·',
      count,
      count === 1 ? 'new profile' : 'new profiles',
    )
    for (const r of routes) {
      console.log(
        ' ',
        r.label,
        '·',
        r.marriage
          ? 'Marriage link only'
          : 'Possible ' + kinDegree(r.left.length, r.right.length),
        '·',
        r.sources.length,
        r.sources.length === 1 ? 'source' : 'sources',
      )
    }
  }
}
