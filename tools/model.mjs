import assert from 'node:assert/strict'

function identifier(key) {
  assert(
    typeof key === 'string' &&
      /^[a-z0-9][a-z0-9-]*$/.test(key) &&
      !(key in {}) &&
      !['all', 'cousins', 'compare'].includes(key),
    'Use a unique lowercase ID, e.g. person-3. Check ' + key,
  )
}
function text(value) {
  assert(typeof value === 'string' && value.trim(), 'Missing text or name')
  return value
}
function url(value) {
  const u = new URL(text(value))
  assert(
    ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password,
    'Expected an ordinary web link',
  )
  return u.href
}
function unique(items) {
  return [...new Set(items)]
}
function webIndex(index = {}, people, fs) {
  const { profiles = [], checked = '' } = index
  const ids = new Set(profiles.map((r) => r.key))
  assert(ids.size === profiles.length, 'Duplicate external ID')
  const rows = profiles.map((r, i) => {
    assert(/^[\p{L}\p{M}\p{N}_-]+$/u.test(text(r.key)), 'Invalid external ID')
    text(r.name)
    if (r.person)
      assert(Object.hasOwn(people, r.person), 'Unknown match ' + r.person)
    for (const key of [
      ...(r.parents || []),
      ...(r.spouses || []),
      ...Object.keys(r.kin || {}),
    ])
      assert(ids.has(key), 'Unknown external relative ' + key)
    if (fs) r.url = url(r.url)
    if (r.records) r.records = r.records.map(url)
    for (const d of [checked, r.birth?.date, r.death?.date, r.edited])
      if (d)
        assert(
          /^\d{4}(-\d{2}){0,2}$/.test(d),
          'Expected YYYY, YYYY-MM or YYYY-MM-DD',
        )
    const profile = {
      birth: {},
      death: {},
      records: [],
      parents: [],
      spouses: [],
      kin: {},
      edited: '',
      rank: i + 1,
      direct: true,
      ...r,
    }
    if (!fs && r.person && !r.compare) people[r.person].wikitree = r.key
    return profile
  })
  return { checked, profiles: rows, related: {} }
}

export function prepare(data, isDemo = false) {
  const {
    root: rootId,
    people: raw,
    sources: S = {},
    gallery = {},
    topicAliases = {},
    stories = {},
  } = data
  const requireKey = (obj, key) =>
    assert(Object.hasOwn(obj, key), 'Unknown reference: ' + key)
  const checkPerson = (id) => requireKey(raw, id)
  const checkRefs = (refs = []) => {
    assert(Array.isArray(refs), 'Citations must be arrays')
    for (const ref of refs) requireKey(S, ref)
    return refs
  }
  const checkImage = (file) => requireKey(gallery, file)
  checkPerson(rootId)
  for (const [key, [title, href]] of Object.entries(S)) {
    identifier(key)
    text(title)
    if (href) S[key][1] = url(href)
  }
  for (const [file, [caption, source]] of Object.entries(gallery)) {
    assert(
      /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(file),
      'Expected a simple image filename: ' + file,
    )
    text(caption)
    checkRefs([source])
  }
  const artworks = data.artworks || {}
  const panorama = data.panorama
  for (const [file, art] of Object.entries(artworks)) {
    checkImage(file)
    text(art.alt)
    text(art.context)
    art.position ??= 50
    assert(
      Number.isFinite(art.position) && art.position >= 0 && art.position <= 100,
      'Check artwork position',
    )
    assert(S[gallery[file][1]][1], 'Supply the collection link for ' + file)
  }
  if (panorama) requireKey(artworks, panorama)
  const topics = Object.fromEntries(
    Object.entries(data.topics || {}).map(([key, [title, description]]) => {
      text(key)
      text(title)
      text(description)
      return [
        key,
        {
          title,
          description,
          url:
            'https://en.wikipedia.org/wiki/' +
            encodeURIComponent(title.replaceAll(' ', '_')),
        },
      ]
    }),
  )
  for (const [alias, key] of Object.entries(topicAliases)) {
    text(alias)
    requireKey(topics, key)
  }
  const wikiPeople = {}
  const directoryIndex = {}
  const P = {}
  const slugs = new Set()
  // Keep plain text for search, hover previews and exports. Only the
  // article renderer needs the validated link positions.
  function paragraph(row) {
    const [content, refs = [], image] = row
    text(content)
    if (image) checkImage(image)
    checkRefs(refs)
    const links = []
    let plain = '',
      cursor = 0
    for (const match of content.matchAll(
      /\[([^\[\]\n]+)\]\((person|wiki|story|source|scan):((?:[^()\n]|\([^()\n]*\))+)\)/g,
    )) {
      const [, label, type, key] = match
      const targets = {
        person: raw,
        story: stories,
        wiki: topics,
        source: S,
        scan: gallery,
      }
      requireKey(targets[type], key)
      if (type === 'source')
        assert(S[key][1], 'Inline source needs a URL: ' + key)
      const cite =
        type === 'source' ? key : type === 'scan' ? gallery[key][1] : null
      if (cite && !refs.includes(cite)) refs.push(cite)
      plain += content.slice(cursor, match.index)
      links.push({ type, key, at: plain.length, length: label.length })
      plain += label
      cursor = match.index + match[0].length
    }
    if (links.length) {
      row[0] = plain + content.slice(cursor)
      row[1] = refs
      row[3] = links
    } else row.length = Math.min(3, row.length)
    return refs
  }
  function section([heading, ...rows]) {
    text(heading)
    assert(rows.length, 'Section needs a paragraph: ' + heading)
    return rows.flatMap(paragraph)
  }
  function linkedIds(type, sections, intro) {
    const rows = sections.flatMap(([, ...rows]) => rows)
    if (intro) rows.push(intro)
    return rows.flatMap((row) =>
      (row[3] || [])
        .filter((link) => link.type === type)
        .map((link) => link.key),
    )
  }
  for (const [id, p] of Object.entries(raw)) {
    identifier(id)
    const {
      name,
      slug = id,
      short,
      status = 'Family account',
      life,
      place,
      aka,
      branch,
      kin,
      note,
      bio,
      memorial,
      portrait,
      compare = [],
      tree,
      leads,
    } = p
    identifier(slug)
    text(name)
    assert(!slugs.has(slug), 'Duplicate profile slug: ' + slug)
    slugs.add(slug)
    assert(
      [
        'Documented',
        'Family account',
        'Probable',
        'Lead',
        'Disputed',
        'Proposed',
        'Tree lead',
      ].includes(status),
      'Check evidence status for ' + id,
    )
    for (const other of compare) checkPerson(other)
    for (const other of Object.values(leads || {}).flat()) checkPerson(other)
    for (const entry of tree || []) {
      for (const [type, date, place, partner, books] of entry.facts) {
        if (partner) checkPerson(partner)
        assert(Array.isArray(books), 'Expected a citation list in the import')
      }
    }
    if (aka) {
      assert(Array.isArray(aka))
      aka.forEach(text)
    }
    const refs = [...checkRefs(p.refs)]
    if (bio) {
      bio.sections ??= []
      bio.work ??= ''
      bio.facts ??= {}
      bio.links ??= {}
      refs.push(
        ...paragraph(bio.intro),
        ...bio.sections.flatMap(section),
        ...checkRefs(Object.values(bio.links)),
      )
      for (const topic of bio.topics || []) requireKey(topics, topic)
    }
    if (p.wikipedia) {
      requireKey(topics, p.wikipedia)
      wikiPeople[id] = p.wikipedia
    }
    if (memorial) {
      text(memorial.memory)
      memorial.links ??= {}
      refs.push(...checkRefs(Object.keys(memorial.links)))
    }
    const photos = unique([
      ...(portrait ? [portrait] : []),
      ...(p.photos || []),
    ])
    for (const file of photos) checkImage(file)
    const a = {
      id,
      name,
      slug,
      short,
      status,
      life,
      place,
      aka,
      branch,
      kin,
      note,
      bio,
      memorial,
      portrait,
      compare,
      tree,
      leads,
      photos,
      refs: unique(refs),
      stories: bio ? unique(linkedIds('story', bio.sections, bio.intro)) : [],
      relations: {},
    }
    directoryIndex[id] = a
    if (status !== 'Tree lead') P[id] = a
  }
  requireKey(P, rootId)
  function connect(id, role, other) {
    requireKey(P, other)
    assert(id !== other, 'Self link: ' + id)
    const ids = (P[id].relations[role] ??= [])
    if (!ids.includes(other)) ids.push(other)
  }
  for (const id of Object.keys(P)) {
    const p = raw[id]
    for (const parent of p.parents || []) {
      connect(id, 'Parents', parent)
      connect(parent, 'Children', id)
    }
    for (const [field, role] of [
      ['partners', 'Partners'],
      ['spouses', 'Marriages'],
      ['siblings', 'Siblings'],
    ]) {
      for (const other of p[field] || []) {
        connect(id, role, other)
        connect(other, role, id)
      }
    }
    for (const [label, others] of Object.entries(p.relations || {})) {
      assert(
        !(label in {}) &&
          ![
            'Parents',
            'Children',
            'Marriages',
            'Partners',
            'Siblings',
          ].includes(label),
        'Use the primary fields for ' + label,
      )
      for (const other of others) connect(id, label, other)
    }
  }
  const visited = new Set(),
    path = new Set()
  function visit(id) {
    assert(!path.has(id), 'Circular parent link: ' + id)
    if (visited.has(id)) return
    path.add(id)
    for (const parent of P[id].relations.Parents || []) {
      visit(parent)
      for (const sibling of P[parent].relations.Children)
        if (sibling !== id) connect(id, 'Siblings', sibling)
    }
    path.delete(id)
    visited.add(id)
  }
  for (const id of Object.keys(P)) visit(id)
  const predecessor = {},
    queue = [rootId]
  for (const id of queue)
    for (const parent of P[id].relations.Parents || []) {
      if (Object.hasOwn(predecessor, parent)) continue
      predecessor[parent] = id
      queue.push(parent)
    }
  const featured =
    data.featured || unique([...queue, ...Object.keys(P)]).slice(0, 6)
  for (const id of featured) requireKey(P, id)
  const branches = unique(
    Object.values(directoryIndex)
      .map((p) => p.branch)
      .filter(Boolean),
  )
  for (const b of branches)
    assert(
      !Object.hasOwn(directoryIndex, b) && !(b in {}) && !/[?#/]/.test(b),
      'Use a distinct branch label: ' + b,
    )
  for (const [id, story] of Object.entries(stories)) {
    identifier(id)
    text(story.title)
    requireKey(P, story.focus)
    if (story.image) checkImage(story.image)
    story.sections.forEach(section)
    for (const person of unique([
      story.focus,
      ...(story.people || []),
      ...linkedIds('person', story.sections),
    ])) {
      checkPerson(person)
      const related = directoryIndex[person].stories
      if (!related.includes(id)) related.push(id)
    }
  }
  const ordinals = new Map()
  const events = (data.events || [])
    .map((e) => {
      checkPerson(e.id)
      text(e.place)
      text(e.kind)
      assert(
        Number.isInteger(e.year) && e.year > 0 && e.year < 10000,
        'Expected a year for ' + e.id,
      )
      if (e.until)
        assert(
          Number.isInteger(e.until) && e.until >= e.year,
          'Check event range',
        )
      assert(
        Number.isFinite(e.lat) &&
          Math.abs(e.lat) <= 90 &&
          Number.isFinite(e.lon) &&
          Math.abs(e.lon) <= 180,
        'Check coordinates for ' + e.place,
      )
      if (e.scan) checkImage(e.scan)
      if (e.date) text(e.date)
      const countKey = e.id + '/' + e.year
      const ordinal = ordinals.get(countKey) || 0
      ordinals.set(countKey, ordinal + 1)
      return {
        date: String(e.year),
        note: '',
        precision: 'town',
        address: ['Residence', 'Region'].includes(e.kind),
        ...e,
        lead: !P[e.id] || !!e.lead,
        refs: checkRefs(e.refs),
        ordinal,
      }
    })
    .sort((a, b) => a.year - b.year)
  const surnameIndex = webIndex(data.wikitree, directoryIndex, false)
  const fsIndex = webIndex(data.familysearch, directoryIndex, true)
  const downloads = [
    ['Tree.ged', 'Core tree', 'GEDCOM · documented and family links'],
    ['Research.ged', 'Research tree', 'GEDCOM · includes disputed links'],
    ['Archive.csv', 'People', 'CSV · profiles and citations'],
    ['Coverage.csv', 'Coverage', 'CSV · evidence and gaps'],
    ['Places.csv', 'Places and dates', 'CSV · includes leads'],
    ['WikiTree.csv', 'WikiTree', 'CSV · surname index'],
    ['FamilySearch.csv', 'FamilySearch', 'CSV · comparison index'],
  ]
  for (const [file, label] of Object.entries(data.reports || {})) {
    assert(/^[a-zA-Z0-9_-]+\.pdf$/.test(file), 'Expected PDF filename')
    downloads.push([file, text(label), 'PDF · research report'])
  }
  return {
    rootId,
    archiveTitle: text(data.title),
    description: data.description || '',
    isDemo,
    featured,
    branches,
    predecessor,
    directoryIndex,
    topics,
    topicAliases,
    wikiPeople,
    liveWikipedia: data.liveWikipedia === true,
    stories,
    artworks,
    panorama: panorama || null,
    gallery,
    S,
    atlas: { events },
    surnameIndex,
    fsIndex,
    downloads,
  }
}
