import fs from 'node:fs'
import { comparisonRoutes, kinDegree } from '../src/relationships.js'
import { readModel } from './build.mjs'

// Only the opt-in loopback server reads these. Do not include them in the
// model sent to the static build, the search index or the GEDCOM exporter.
export function readComparisons(demo) {
  const dir = demo ? 'example/friends' : 'private/friends'
  if (!fs.existsSync(dir)) return []
  if (fs.lstatSync(dir).isSymbolicLink())
    throw Error('Use a regular comparison directory.')
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => {
      try {
        return JSON.parse(fs.readFileSync(dir + '/' + entry.name, 'utf8'))
      } catch {
        throw Error('Invalid JSON in ' + entry.name)
      }
    })
}

if (import.meta.main) {
  const demo = process.argv.includes('--demo')
  const input = demo ? 'example' : 'archive'
  const { directoryIndex, rootId } = readModel(
    JSON.parse(fs.readFileSync(input + '/family.json', 'utf8')),
    demo,
  )
  const people = Object.fromEntries(
    Object.entries(directoryIndex).filter(([, p]) => p.status !== 'Tree lead'),
  )
  const reports = readComparisons(demo)
  if (!reports.length) console.log('No saved comparisons.')
  for (const report of reports) {
    const routes = comparisonRoutes(report, rootId, people)
    const count = new Set(routes.flatMap((r) => r.added)).size
    console.log(
      report.name,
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
