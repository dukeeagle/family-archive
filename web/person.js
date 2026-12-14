const bySlug = new Map(Object.values(directoryIndex).map((p) => [p.slug, p]))
// A shared viewpoint belongs to the link, so two tabs may differ.
function familyViewpoint() {
  const page = location.hash.split('/')
  const slug =
    page[0] === '#tree' && page[1] === 'cousins'
      ? page[2]
      : (!location.hash || location.hash.startsWith('#bio-')) &&
          location.pathname.startsWith('/person/')
        ? new URLSearchParams(location.search).get('from')
        : ''
  const person = bySlug.get(slug)
  return person && canViewFamily(person) ? person : directoryIndex[rootId]
}
const personHref = (id) => {
  const path = '/person/' + directoryIndex[id].slug
  const from = familyViewpoint()
  return from.id === rootId ? path : path + '?from=' + from.slug
}
const personAnchor = (id, label) =>
  `<a class="uline" href="${personHref(id)}">${esc(label ?? directoryIndex[id].name)}</a>`
const profileEvents = new Map()
for (const e of atlas.events) {
  const id = String(e.id)
  if (!profileEvents.has(id)) profileEvents.set(id, [])
  profileEvents.get(id).push(e)
}
function profileLabel(a) {
  return (
    relativeLabel(a) ||
    a.kin ||
    a.branch ||
    (a.status === 'Tree lead' ? 'Imported record' : 'Family')
  )
}
function profileDates(a) {
  const events = profileEvents.get(a.id) || []
  const recorded =
    events.length &&
    [...new Set([events[0].year, events.at(-1).year])].join('–')
  return a.life || P[a.id]?.life || (recorded ? 'Recorded ' + recorded : '')
}
function profileStatus(a) {
  return a.status
}
function directoryRow(id) {
  const a = directoryIndex[id],
    status = profileStatus(a)
  const summary = [
    a.bio?.work || profileDates(a),
    a.place || P[id]?.place || profileEvents.get(a.id)?.[0].place,
  ].filter(Boolean)
  if (a.unmapped && a.tree?.length)
    summary.push('Tree entry · line ' + a.tree[0].line)
  return `<a class="personrow" href="${personHref(id)}"><span>${esc(a.name)}<small>${esc(summary.join(' · '))}</small></span><small>${esc(profileLabel(a))}</small><span class="badge ${status.split(' ')[0]}">${esc(status)}</span></a>`
}
function findPeople(q) {
  const query = norm(q)
  const terms = q.trim().split(/\s+/).map(norm)
  const matches = []
  for (const a of bySlug.values()) {
    const p = P[a.id],
      primary = norm(a.name),
      other = a.aka || []
    const key = norm(
      [
        a.name,
        p?.alias,
        ...other,
        profileDates(a),
        a.place,
        p?.place,
        a.slug,
        a.wikitree,
        fsByPerson.get(a.id)?.key,
        fsByPerson.get(a.id)?.name,
        biographyText.get(a.id),
        a.memorial?.memory,
        ...Object.values(a.memorial?.links || {}),
        ...(profileEvents.get(a.id) || []).map((e) =>
          [e.place, e.year].join(' '),
        ),
      ].join(' '),
    )
    if (!terms.every((t) => key.includes(t))) continue
    const strong = [primary, ...other.map(norm)].includes(query)
    let score = strong
      ? 6
      : primary.startsWith(query)
        ? 4
        : key.includes(query)
          ? 2
          : 1
    if (a.status === 'Tree lead') score -= 5
    if (strong && a.id === rootId) score += 1
    matches.push({ a, score })
  }
  return matches
    .sort(
      (a, b) =>
        (query ? b.score - a.score : 0) ||
        a.a.name.localeCompare(b.a.name) ||
        a.a.slug.localeCompare(b.a.slug),
    )
    .map((x) => x.a)
}
function familyRows(rows) {
  return Object.entries(rows)
    .map(([label, ids]) =>
      ids.length
        ? `<div><dt>${esc(label)}</dt><dd>${ids
            .map((id) => {
              const status = profileStatus(directoryIndex[id])
              const flag = [
                'Proposed',
                'Disputed',
                'Lead',
                'Tree lead',
                'Probable',
              ].includes(status)
              return (
                personAnchor(id) +
                (flag
                  ? ' <small>(' + esc(status.toLowerCase()) + ')</small>'
                  : '')
              )
            })
            .join(' · ')}</dd></div>`
        : '',
    )
    .join('')
}
function immediateFamily(a) {
  return { ...a.relations }
}
// Follow only explicit family links, never the separate imported leads.
function familyGroups(a) {
  const links = immediateFamily(a)
  const through = (ids, role) =>
    [
      ...new Set(
        (ids || []).flatMap(
          (id) => immediateFamily(directoryIndex[id])[role] || [],
        ),
      ),
    ].filter((id) => id !== a.id)
  const add = (label, ids) => {
    if (ids.length) links[label] = [...new Set(ids)]
  }
  const elders = through(links.Parents, 'Siblings')
  add('Grandparents', through(links.Parents, 'Parents'))
  add('Grandchildren', through(links.Children, 'Children'))
  add('Aunts and uncles', [...elders, ...through(elders, 'Marriages')])
  add('First cousins', through(elders, 'Children'))
  add(
    'Nieces and nephews',
    through(
      [...(links.Siblings || []), ...through(links.Marriages, 'Siblings')],
      'Children',
    ),
  )
  return links
}
function closeFamily(a) {
  const p = P[a.id]
  const rows = familyRows(familyGroups(a))
  const path =
    p && p.id !== rootId && familyViewpoint().id === rootId
      ? ancestors(p.id)
      : []
  const gap = path.find(
    (k) =>
      P[k] &&
      ['Proposed', 'Lead', 'Disputed', 'Probable'].includes(P[k].status),
  )
  const line = path.length
    ? `<div class="descent"><dt>Line from ${esc(P[rootId].name)}</dt><dd>${path.map((id) => (String(id) === a.id ? esc(a.name) : personAnchor(id))).join(' <span>›</span> ')}</dd></div>`
    : ''
  return rows || line
    ? `<section><h2>Family</h2><dl class="relatives">${rows}${line}</dl>${gap && gap !== p.id ? `<p class="route-note">This line depends on the ${P[gap].status === 'Lead' ? 'possible' : P[gap].status.toLowerCase()} connection to ${personAnchor(gap)}.</p>` : ''}</section>`
    : ''
}
function transcription(a) {
  if (!a.tree && !a.leads) return ''
  const heading = 'Imported family tree'
  const entries = (a.tree || [])
    .map(
      (t) =>
        `<p>${esc(t.name)} · line ${esc(t.line)}</p>${t.facts.length ? `<dl class="relatives">${t.facts.map(([type, date, place, partner, books]) => `<div><dt>${esc(type)}</dt><dd>${partner ? personAnchor(partner) + ' · ' : ''}${esc([date, place].filter(Boolean).join(' · '))}${books.length ? '<small>' + esc(books.join(' · ')) + '</small>' : ''}</dd></div>`).join('')}</dl>` : ''}`,
    )
    .join('')
  const relatives = a.leads
    ? `<dl class="relatives">${familyRows(a.leads)}</dl>`
    : ''
  return `<details class="tree-reading" ${a.status === 'Tree lead' ? 'open' : ''}><summary>${heading}</summary><p>These entries come from the family tree. They may repeat a person or disagree with other records.</p>${entries}${relatives}</details>`
}
function profileGallery(files) {
  if (!files.length) return ''
  return `<section><h2>Photographs and records</h2>${galleryGrid(files)}</section>`
}
function profilePortrait(file) {
  const [caption, source] = gallery[file]
  return `<figure class="portrait"><button data-img="${file}" aria-label="Enlarge ${esc(caption)}"><img alt="${esc(caption)}" src="img/${file}">${icon('expand')}</button><figcaption>${external(source, caption)}</figcaption></figure>`
}
function namesakes(a) {
  const others = [...bySlug.values()].filter(
    (p) =>
      p !== a && (norm(p.name) === norm(a.name) || a.compare?.includes(p.id)),
  )
  if (!others.length) return ''
  return `<div class="namesakes"><h2>Compare profiles</h2>${others.map((p) => personAnchor(p.id, [p.name, profileDates(p), p.place].filter(Boolean).join(' · '))).join('')}</div>`
}
// Profile, index and home page all use the same source links.
const memorials = [...bySlug.values()]
  .filter((a) => a.memorial)
  .sort(
    (a, b) => b.memorial.year - a.memorial.year || a.name.localeCompare(b.name),
  )
function tributeLinks(a) {
  return `<div class="tribute-links">${Object.entries(a.memorial.links)
    .map(([key, label]) => external(key, label + ' ↗'))
    .join('')}</div>`
}
function remembrance(a) {
  return `<p>${esc(a.memorial.memory)}</p>${tributeLinks(a)}`
}
function memorialRows(entries) {
  return entries
    .map(
      (a) => `<section class="memorial-entry">
 <div><h2>${personAnchor(a.id)}</h2><small>${esc([a.life || P[a.id]?.life, profileLabel(a)].filter(Boolean).join(' · '))}</small></div>
 <div>${remembrance(a)}</div></section>`,
    )
    .join('')
}
function memorialIndex() {
  return `<section class="wrap subpage memorial-index">
 <div class="sectiontitle"><h1>Memorials</h1><a class="uline" href="#people">All people</a></div>
 ${memorialRows(memorials) || '<p>No remembrances have been added yet.</p>'}</section>`
}
function familyMemorials(a) {
  const relatives = new Set(Object.values(familyGroups(a)).flat())
  const related = memorials.filter((other) => relatives.has(other.id))
  if (!related.length) return ''
  return `<section class="family-memorials"><div class="person-heading"><h2>Family memorials</h2><a class="uline" href="#memorials">See all</a></div>
 ${related.map((other) => `<div>${personAnchor(other.id)}${tributeLinks(other)}</div>`).join('')}</section>`
}
const biographies = [...bySlug.values()].filter((a) => a.bio)
const biographyText = new Map(
  biographies.map(({ id, bio }) => [
    id,
    [
      bio.work,
      ...Object.values(bio.facts),
      bio.intro[0],
      ...bio.sections.flatMap(([heading, ...rows]) => [
        heading,
        ...rows.map((row) => row[0]),
      ]),
    ].join(' '),
  ]),
)

function biographyRow(a) {
  const file = portraitFile(a)
  return `<a class="life-row" href="${personHref(a.id)}">
    ${file ? `<img src="img/${file}" width="42" height="48" loading="lazy" alt="">` : ''}
    <span>${esc(a.name)}<small>${esc(a.bio.work)}</small></span>
    <small>${esc(profileLabel(a))}</small><b aria-hidden="true">↗</b></a>`
}

function biography(a, sources, events) {
  const path = personHref(a.id)
  const used = new Set()
  const link = (id, label, title = '') =>
    `<a class="bio-anchor" href="${path}#bio-${id}"${title ? ` title="${esc(title)}"` : ''}>${esc(label)}</a>`
  const paragraph = (row) => {
    const refs = row[1]
    const citations = keys(refs).map((key) => {
      const n = sources.indexOf(key) + 1
      const anchor = used.has(n) ? '' : ` id="bio-ref-${n}" tabindex="-1"`
      used.add(n)
      return `<sup${anchor}>${link('note-' + n, '[' + n + ']', S[key][0])}</sup>`
    })
    return `<p>${articleText(row)}${citations.join('')}</p>`
  }
  const intro = paragraph(a.bio.intro)
  const toc = []
  const sections = a.bio.sections.map(([heading, ...rows]) => {
    const slug = sectionId(heading, toc.length)
    toc.push(link(slug, heading))
    const related = a.bio.topics?.includes(heading)
      ? topicLink(heading, 'Wikipedia')
      : ''
    return `<section class="life-section"><h2 tabindex="-1" id="bio-${slug}">${esc(heading)}${related}</h2>${rows.map(paragraph).join('')}</section>`
  })
  toc.push(link('facts', 'Facts'))
  if (events.length) toc.push(link('timeline', 'Timeline'))
  if (sources.length) toc.push(link('sources', 'Sources'))
  const notes = sources.map((key, i) => {
    const n = i + 1
    const back = used.has(n)
      ? link('ref-' + n, '↑', 'Return to reference ' + n)
      : ''
    return `<li id="bio-note-${n}" tabindex="-1">${back} ${external(key)}</li>`
  })
  return {
    intro,
    article: `<nav class="life-nav" aria-label="In this biography">${toc.join('')}</nav>${sections.join('')}`,
    notes: `<ol class="life-notes">${notes.join('')}</ol>`,
  }
}

function mountPerson(slug) {
  const a = bySlug.get(slug)
  if (!a) {
    document.title = 'Person not found · ' + archiveTitle
    main.innerHTML = `<section class="wrap subpage"><h1>Person not found</h1>${action('people', 'Browse all people', 'list')}</section>`
    return
  }
  const p = P[a.id],
    events = profileEvents.get(a.id) || []
  const status = profileStatus(a),
    photos = a.photos || []
  const lead = portraitFile(a)
  const galleryFiles = photos.filter((f) => f !== lead)
  const storiesHere = (a.stories || []).map(
    (k) => `<a class="uline" href="#story/${k}">${esc(stories[k].title)} ↗</a>`,
  )
  const sources = [
    ...new Set([
      ...(a.refs || []),
      ...Object.keys(a.memorial?.links || {}),
      ...events.flatMap((e) => e.refs),
      ...photos.map((f) => gallery[f][1]),
    ]),
  ]
  const controls = [
    p ? action('tree/' + a.id, 'Family tree') : '',
    p && a.id !== rootId && lineToRoot(a.id)
      ? action(
          'friends/line/' + a.slug,
          'Line to ' + familyShortName(P[rootId]),
        )
      : '',
    canViewFamily(a)
      ? action(cousinsPath(a), 'View as ' + familyShortName(a))
      : '',
    events.length ? action('globe/' + a.id, 'Globe', 'globe') : '',
    events.some((e) => e.address)
      ? action('homes/' + a.id + '//home/asc', 'Addresses', 'list')
      : '',
  ].join('')
  const dates = profileDates(a)
  const subtitle = [profileLabel(a), a.bio?.work].filter(
    (t) => t && t !== 'Starting person',
  )
  const life = a.bio && biography(a, sources, events)
  const note = a.note || p?.note
  document.title = [a.name, a.bio?.work || dates, archiveTitle]
    .filter(Boolean)
    .join(' · ')
  main.innerHTML = `<section class="wrap subpage person-page${life ? ' life-page' : ''}">
   <div class="person-breadcrumb"><span><a href="#people">‹ All people</a>${life ? ' · <a href="#people/biographies">Biographies</a>' : ''}</span><button id="share-person">Copy link</button></div>
   <div class="person-layout"><div class="person-intro">
     <div class="person-bio">${familyReturn()}${life && lead ? `<div class="life-thumb">${profilePortrait(lead)}</div>` : ''}<h1>${esc(a.name)}</h1>
     ${
       life
         ? `<div class="person-ident">${esc(subtitle.join(' · '))}</div>${life.intro}`
         : `
     <div class="person-meta">${esc([dates, (a.place || p?.place) !== status ? a.place || p?.place : ''].filter(Boolean).join(' · '))}</div>
     <div class="person-ident">${esc(profileLabel(a))} <span>· ${esc(status)}</span></div>
     ${a.memorial ? `<div class="remembrance">${remembrance(a)}</div>` : ''}
     ${note ? `<p>${esc(note)}</p>` : ''}`
     }
     ${!life && a.aka ? `<p class="aliases">${esc(a.aliasLabel || 'Other names and spellings')} · ${esc(a.aka.join(', '))}</p>` : ''}
     ${a.wikitree ? `<p class="wt-match">${wtOriginal(a.wikitree, 'WikiTree · ' + a.wikitree)} · <a href="${wtHref(a.wikitree)}">Surname index</a></p>` : ''}
     <div class="person-actions">${controls}</div></div>
   </div>${infoBox(a)}<div class="person-sections">
   ${fsPersonNote(a.id)}
   ${life?.article || ''}
   ${life && a.memorial ? `<section><h2>Remembrance</h2>${remembrance(a)}</section>` : ''}
   ${namesakes(a)}
   ${closeFamily(a)}
   ${familyMemorials(a)}
   ${events.length ? `<section><div class="person-heading"><h2 id="bio-timeline" tabindex="-1">Timeline</h2><a class="uline" href="#globe/${a.id}">View on globe ↗</a></div>${recordRows(events, true)}</section>` : ''}
   ${profileGallery(galleryFiles)}
   ${transcription(a)}
   ${storiesHere.length ? `<section><h2>Family stories</h2><div class="person-stories">${storiesHere.join('')}</div></section>` : ''}
   ${sources.length ? `<section class="person-sources"><h2 id="bio-sources" tabindex="-1">Sources</h2>${life?.notes || sourceList(sources)}</section>` : ''}
   </div></div></section>`
  document.body.classList.add('has-reference')
  linkPassages(main, a.id)
  const button = $('#share-person')
  button.onclick = async () => {
    const href =
      location.origin +
      personHref(a.id) +
      (location.hash.startsWith('#bio-') ? location.hash : '')
    try {
      await navigator.clipboard.writeText(href)
      button.textContent = 'Copied'
      setTimeout(() => (button.textContent = 'Copy link'), 1800)
    } catch {
      window.prompt('Copy this profile link', href)
    }
  }
}
