import { attachRecords } from './import.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { prepare } from './model.mjs'
import { exportFiles } from './exports.mjs'

export function readModel(data, demo = false) {
  if (!demo && fs.existsSync('archive/import.json'))
    attachRecords(
      data,
      JSON.parse(fs.readFileSync('archive/import.json', 'utf8')),
    )
  return prepare(data, demo)
}

export async function buildSite(demo = false) {
  const input = demo ? 'example' : 'archive'
  const out = demo ? 'demo-dist' : 'dist'
  if (!fs.existsSync(input + '/family.json'))
    throw Error(
      'Start with npm start or npm run begin. For the separate fictional archive use npm run demo.',
    )
  const data = JSON.parse(fs.readFileSync(input + '/family.json', 'utf8'))
  const model = readModel(data, demo)
  const staging = fs.mkdtempSync('.build-')
  try {
    for (const file of fs.readdirSync('web')) {
      if (file !== 'welcome.html')
        fs.cpSync('web/' + file, staging + '/' + file, { recursive: true })
    }
    function copy(file, dest) {
      const source = path.resolve(input, file)
      if (fs.realpathSync(source) !== source)
        throw Error('Use a regular file inside ' + input)
      fs.copyFileSync(source, staging + '/' + dest)
    }
    fs.mkdirSync(staging + '/img')
    fs.mkdirSync(staging + '/files')
    for (const file of Object.keys(model.gallery))
      copy('images/' + file, 'img/' + file)
    for (const file of Object.keys(data.reports || {}))
      copy('reports/' + file, 'files/' + file)
    exportFiles(staging + '/files', model)
    const vars = Object.keys(model).join(',')
    fs.writeFileSync(
      staging + '/data.js',
      'const {' +
        vars +
        '} = JSON.parse(' +
        JSON.stringify(JSON.stringify(model)) +
        ')\n' +
        "const P=Object.fromEntries(Object.entries(directoryIndex).filter(([,p])=>p.status!=='Tree lead'))\n",
    )
    await build({
      entryPoints: ['src/globe.js'],
      bundle: true,
      minify: true,
      outfile: staging + '/globe.js',
    })
    fs.rmSync(out, { recursive: true, force: true })
    fs.renameSync(staging, out)
    console.log(
      out + ':',
      Object.keys(model.directoryIndex).length,
      'profiles,',
      model.atlas.events.length,
      'dated places,',
      Object.keys(model.S).length,
      'sources',
    )
  } finally {
    fs.rmSync(staging, { recursive: true, force: true })
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  await buildSite(process.argv.includes('--demo'))
