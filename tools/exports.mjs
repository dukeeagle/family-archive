import fs from 'node:fs'
function csv(rows) {
  return (
    rows
      .map((row) =>
        row
          .map((value) => {
            const s = String(value ?? '')
            const safe =
              /^\s*[=+@-]/.test(s) && typeof value !== 'number' ? "'" + s : s
            return '"' + safe.replaceAll('"', '""') + '"'
          })
          .join(','),
      )
      .join('\r\n') + '\r\n'
  )
}
function gedcom(model, research) {
  const people = Object.values(model.directoryIndex).filter(
    (p) => research || ['Documented', 'Family account'].includes(p.status),
  )
  const index = new Map(people.map((p, i) => [p.id, '@I' + (i + 1) + '@']))
  const families = new Map()
  function group(ids, child) {
    const members = ids.filter((id) => index.has(id)).sort()
    if (!members.length) return
    // GEDCOM has two partner slots per family. Keep additional parent links.
    for (let i = 0; i < members.length; i += 2) {
      const adults = members.slice(i, i + 2),
        key = adults.join(',')
      if (!families.has(key))
        families.set(key, {
          key: '@F' + (families.size + 1) + '@',
          adults,
          children: [],
        })
      if (child) families.get(key).children.push(child)
    }
  }
  for (const p of people) {
    group(p.relations.Parents || [], p.id)
    for (const other of [
      ...(p.relations.Partners || []),
      ...(p.relations.Marriages || []),
    ])
      if (index.has(other)) group([p.id, other])
  }
  const lines = ['0 HEAD', '1 SOUR FamilyArchive', '1 GEDC', '2 VERS 7.0']
  function field(tag, value) {
    if (!value) return
    const [first, ...more] = String(value)
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((l) =>
        tag.endsWith('FAMS') || tag.endsWith('FAMC')
          ? l
          : l.replace(/^@/, '@@'),
      )
    lines.push(
      tag + ' ' + first,
      ...more.map((v) => tag[0] * 1 + 1 + ' CONT' + (v ? ' ' + v : '')),
    )
  }
  for (const p of people) {
    lines.push('0 ' + index.get(p.id) + ' INDI')
    field('1 NAME', p.name)
    for (const name of p.aka || []) field('1 NAME', name)
    field('1 NOTE', [p.status, p.life, p.note].filter(Boolean).join(' · '))
    for (const ref of p.refs) field('1 NOTE', model.S[ref].join(' · '))
    for (const e of model.atlas.events) {
      if (e.id !== p.id || (!research && e.lead)) continue
      const tag =
        {
          Birth: 'BIRT',
          Death: 'DEAT',
          Residence: 'RESI',
          Baptism: 'BAPM',
          Burial: 'BURI',
        }[e.kind] || 'EVEN'
      lines.push('1 ' + tag)
      if (tag === 'EVEN') field('2 TYPE', e.kind)
      field('2 DATE', e.until ? 'FROM ' + e.year + ' TO ' + e.until : e.year)
      field('2 PLAC', e.place)
      field(
        '2 NOTE',
        [
          e.lead ? 'Lead' : e.evidence,
          e.date,
          e.note,
          ...e.refs.map((k) => model.S[k][0]),
        ]
          .filter(Boolean)
          .join(' · '),
      )
    }
    for (const f of families.values()) {
      if (f.adults.includes(p.id)) field('1 FAMS', f.key)
      if (f.children.includes(p.id)) field('1 FAMC', f.key)
    }
  }
  for (const f of families.values()) {
    lines.push('0 ' + f.key + ' FAM')
    f.adults.forEach((id, i) =>
      lines.push('1 ' + (i ? 'WIFE' : 'HUSB') + ' ' + index.get(id)),
    )
    for (const id of f.children) lines.push('1 CHIL ' + index.get(id))
  }
  return [...lines, '0 TRLR', ''].join('\n')
}
export function exportFiles(out, m) {
  function write(name, content) {
    fs.writeFileSync(out + '/' + name, content)
  }
  write('Tree.ged', gedcom(m, false))
  write('Research.ged', gedcom(m, true))
  const people = Object.values(m.directoryIndex)
  const sources = (refs) => refs.map((k) => m.S[k].join(' · ')).join(' | ')
  write(
    'Archive.csv',
    csv([
      [
        'ID',
        'Name',
        'Other names',
        'Status',
        'Dates',
        'Branch',
        'Parents',
        'Sources',
      ],
      ...people.map((p) => [
        p.id,
        p.name,
        p.aka,
        p.status,
        p.life,
        p.branch,
        p.relations.Parents,
        sources(p.refs),
      ]),
    ]),
  )
  write(
    'Coverage.csv',
    csv([
      [
        'ID',
        'Name',
        'Status',
        'Sources on profile',
        'Dated places',
        'Non-lead places',
        'Lead places',
        'First year',
        'Last year',
      ],
      ...people.map((p) => {
        const rows = m.atlas.events.filter((e) => e.id === p.id)
        const leads = rows.filter((e) => e.lead).length
        return [
          p.id,
          p.name,
          p.status,
          p.refs.length,
          rows.length,
          rows.length - leads,
          leads,
          rows.at(0)?.year,
          rows.at(-1)?.year,
        ]
      }),
    ]),
  )
  write(
    'Places.csv',
    csv([
      [
        'ID',
        'Name',
        'Year',
        'Date',
        'Kind',
        'Place',
        'Latitude',
        'Longitude',
        'Note',
        'Evidence',
        'Lead',
        'Sources',
      ],
      ...m.atlas.events.map((e) => [
        e.id,
        m.directoryIndex[e.id].name,
        e.year,
        e.date,
        e.kind,
        e.place,
        e.lat,
        e.lon,
        e.note,
        e.evidence,
        e.lead,
        sources(e.refs),
      ]),
    ]),
  )
  for (const [file, index] of [
    ['WikiTree', m.surnameIndex],
    ['FamilySearch', m.fsIndex],
  ]) {
    write(
      file + '.csv',
      csv([
        [
          'ID',
          'Name',
          'Born',
          'Birthplace',
          'Died',
          'Death place',
          'Archive ID',
          'Possible',
          'Link',
          'Records',
        ],
        ...index.profiles.map((p) => [
          p.key,
          p.name,
          p.birth.date,
          p.birth.place,
          p.death.date,
          p.death.place,
          p.person,
          p.compare,
          p.url || 'https://www.wikitree.com/wiki/' + p.key,
          p.records,
        ]),
      ]),
    )
  }
}
