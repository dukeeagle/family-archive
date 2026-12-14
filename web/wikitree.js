// This is a surname index, separate from the people in the pedigree.
const wtProfiles = new Map(surnameIndex.profiles.map((p) => [p.key, p]))
const wtChildren = new Map()
for (const r of wtProfiles.values())
  for (const key of r.parents) {
    if (!wtChildren.has(key)) wtChildren.set(key, [])
    wtChildren.get(key).push(r.key)
  }
const wtDate = ({ date, qualifier }) => {
  if (!date) return ''
  const [year, month, day] = date.split('-')
  const prefix = { guess: 'c.', after: 'after', before: 'before' }[qualifier]
  const name =
    month &&
    'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[
      Number(month) - 1
    ]
  return [prefix, day && Number(day), name, year].filter(Boolean).join(' ')
}
const wtLink = (url, label) =>
  `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`
const wtOriginal = (key, label) =>
  wtLink('https://www.wikitree.com/wiki/' + encodeURIComponent(key), label)
const wtHref = (key) => '#wikitree/' + encodeURIComponent(key)
function wtSearch(r) {
  return norm(
    [
      r.key,
      r.name,
      r.other,
      r.alias,
      r.note,
      r.birth.date,
      r.birth.place,
      r.death.date,
      r.death.place,
      wtDate(r.birth),
      wtDate(r.death),
      ...r.records,
    ].join(' '),
  )
}
function wtResults(query, familySearch = false) {
  const profiles = familySearch ? fsIndex.profiles : surnameIndex.profiles
  if (familySearch && fsById.has(query.trim().toUpperCase()))
    return [fsById.get(query.trim().toUpperCase())]
  const exact =
    /^[\p{L}_]+-\d+$/u.test(query.trim()) &&
    profiles.find((r) => r.key.toLowerCase() === query.trim().toLowerCase())
  if (exact) return [exact]
  if (!query.trim()) return profiles.slice()
  const terms = query.trim().split(/\s+/).map(norm)
  return profiles.filter((r) => {
    const field = wtSearch(r)
    return terms.every((word) => field.includes(word))
  })
}
function wtSuggestion(q, familySearch = false) {
  if (q.trim().length < 2) return ''
  const count = wtResults(q, familySearch).length
  if (familySearch) {
    if (!count && !norm(q).includes('familysearch')) return ''
    const url = count
      ? '#familysearch/all/name/' + encodeURIComponent(q)
      : '#familysearch'
    return `<a class="found" href="${url}"><span>FamilySearch · surname index</span><small>${count || fsById.size} ${count === 1 ? 'entry' : 'entries'}</small></a>`
  }
  if (!count && !norm(q).includes('wikitree')) return ''
  return `<a href="${count ? '#wikitree/all/name/' + encodeURIComponent(q) : '#wikitree'}" class="found"><span>WikiTree · surname index</span><small>${count || wtProfiles.size} ${count === 1 ? 'entry' : 'entries'}</small></a>`
}
function wtRecordLabel(url) {
  const u = new URL(url)
  if (u.hostname === 'data.matricula-online.eu')
    return 'Matricula · scan ' + u.searchParams.get('pg')
  if (u.hostname === 'www.findagrave.com')
    return 'Find a Grave · ' + u.pathname.split('/').at(-1)
  return u.hostname + ' · ' + u.pathname.split(/[:/]/).at(-1)
}
function wtDetail(r) {
  const comparison = fsByPerson.get(String(r.person))
  const family = [
    ['Parents', r.parents],
    ['Spouses', r.spouses],
    ['Children', wtChildren.get(r.key) || []],
  ]
  const rel = family
    .filter(([, ids]) => ids.length)
    .map(
      ([label, ids]) =>
        `<div><b>${label} in this index</b> ${ids.map((key) => `<a href="${wtHref(key)}">${esc(wtProfiles.get(key).name)}</a>`).join(' · ')}</div>`,
    )
    .join('')
  const records = r.records.map((u) => wtLink(u, wtRecordLabel(u))).join(' · ')
  return `<div class="wt-more">
 ${r.person ? `<div><b>${r.compare ? 'Possible connection' : 'Family connection'}</b> ${personAnchor(r.person)} · ${esc(profileLabel(directoryIndex[r.person]))}</div><p>${esc(r.note)}</p>` : ''}
 ${comparison ? `<div><b>Compare</b> <a href="${fsHref(comparison.key)}">FamilySearch · ${esc(comparison.name)}</a></div>` : ''}
 ${r.other ? `<div><b>Other surnames</b> ${esc(r.other)}</div>` : ''}
 ${rel}
 ${records ? `<div><b>Links cited on WikiTree</b> ${records}</div>` : ''}
 <div>${wtOriginal(r.key, 'Full WikiTree profile')} · <a href="${wtHref(r.key)}">Link to this entry</a>${r.edited ? ' · Edited ' + esc(wtDate({ date: r.edited })) : ''}</div>
 </div>`
}
function wtEntry(r, open, fs) {
  function cell(label, event) {
    if (!event.date && !event.place) return '<span class="wt-blank">—</span>'
    return `<span class="wt-place"><span><i>${label} </i>${esc(wtDate(event))}</span><small>${esc(event.place)}</small></span>`
  }
  const evidence = fs
    ? r.direct
      ? wtLink(r.url, r.key)
      : esc(r.key) + ' · Relative'
    : wtOriginal(r.key, r.key)
  const disputed = r.disputed
  return `<article class="wt-row">
 <div><button aria-expanded="${open}" aria-controls="wt-${esc(r.key)}">${esc(r.name)}</button>
 <small>${evidence}${r.person ? ' · ' + personAnchor(r.person, r.compare ? 'Possible match' : disputed ? 'Compare birth dates' : 'Family page') : ''}</small></div>
 ${cell('Born', r.birth)}${cell('Died', r.death)}
 <div id="wt-${esc(r.key)}" class="wt-details" ${open ? '' : 'hidden'}>${open ? (fs ? fsDetail(r) : wtDetail(r)) : ''}</div></article>`
}
function mountSurnameIndex(path = '', route) {
  const fs = route === 'familysearch'
  const title = fs ? 'FamilySearch' : 'WikiTree'
  const pageTitle = title + ' · ' + archiveTitle
  const index = fs ? fsById : wtProfiles
  const parse = (s) => {
    try {
      return decodeURIComponent(s)
    } catch {
      return s
    }
  }
  const [section, order, raw = ''] = path.split('/')
  const focus = index.get(parse(section))
  const all = fs ? fsIndex.profiles : surnameIndex.profiles,
    count = (f) => all.filter(f).length
  const groups = fs
    ? fsGroups
    : [
        ['all', 'All profiles', () => true],
        ['family', 'Our family', (r) => r.person && !r.compare],
        ['compare', 'Possible matches', (r) => r.compare],
        ['birth', 'Birth surname', (r) => r.group === 'birth'],
        ['other', 'Other names', (r) => r.group !== 'birth'],
        ['links', 'Record links', (r) => r.records.length],
      ]
  const when =
    wtDate({ date: (fs ? fsIndex : surnameIndex).checked }) || 'Undated'
  document.title = (focus ? focus.name + ' · ' : '') + pageTitle
  main.innerHTML = `<section class="wrap subpage wt-page">
 <div class="sectiontitle"><h1>${title}</h1><a class="uline" href="files/${title}.csv" download>CSV ↓</a></div>
 ${fs ? fsIntroduction(count) : `<p class="directory-help">${all.length} indexed profiles. <a href="#wikitree/family">See the ${count((r) => r.person)} family matches</a>. <a href="#familysearch">Compare FamilySearch</a>.</p>`}
 <div class="wt-tools">
 <label class="field">${icon('search')}<input type="search" id="wt-search" placeholder="Name, place, year or ID" aria-label="Search ${title} index"></label>
 <select id="wt-group" aria-label="Show profiles">${groups.map(([value, label, f]) => `<option value="${value}">${label} (${count(f)})</option>`).join('')}</select>
 <select id="wt-sort" aria-label="Sort profiles"><option value="family">Family first</option><option value="name">Name</option><option value="birth">Birth date</option><option value="death">Death date</option>${fs ? '' : '<option value="hub">Hub order</option><option value="edited">Last edit</option>'}</select>
 </div>
 <div class="wt-count"><span aria-live="polite" id="wt-total"></span><button class="uline" id="wt-reset">Show all</button></div>
 <div class="wt-labels"><span>Name &amp; record links</span><span>Born</span><span>Died</span></div>
 <div id="wt-rows"></div>
 <p class="directory-help">${title} contributors · ${when}. Select a name for family and source links. Check the original record before relying on a date.</p></section>`
  const input = $('#wt-search'),
    group = $('#wt-group'),
    sorting = $('#wt-sort'),
    target = $('#wt-rows')
  input.value = focus ? focus.key : parse(raw)
  if (groups.some(([k]) => k === section)) group.value = section
  if ([...sorting.options].some((o) => o.value === order)) sorting.value = order
  function update(initial) {
    const specific = initial && focus
    if (!initial) {
      const link =
        !input.value && group.value === 'all' && sorting.value === 'family'
          ? '#' + route
          : '#' +
            route +
            '/' +
            group.value +
            '/' +
            sorting.value +
            '/' +
            encodeURIComponent(input.value)
      history.replaceState(null, '', link)
      document.title = pageTitle
    }
    const filter = groups.find(([k]) => k === group.value)[2]
    const key = sorting.value
    const rows = specific ? [focus] : wtResults(input.value, fs).filter(filter)
    rows.sort((a, b) => {
      let result = 0
      if (key === 'family')
        result =
          Number(!!b.person && !b.compare) - Number(!!a.person && !a.compare)
      if (key === 'birth' || key === 'death')
        result = (a[key].date || '9999').localeCompare(b[key].date || '9999')
      if (key === 'hub') result = (a.rank || Infinity) - (b.rank || Infinity)
      if (key === 'edited') result = b.edited.localeCompare(a.edited)
      return (
        result || a.name.localeCompare(b.name) || a.key.localeCompare(b.key)
      )
    })
    $('#wt-total').textContent =
      rows.length +
      (fs
        ? rows.length === 1
          ? ' entry'
          : ' entries'
        : rows.length === 1
          ? ' profile'
          : ' profiles') +
      ' · ' +
      when
    target.innerHTML =
      rows.map((r) => wtEntry(r, !!specific, fs)).join('') ||
      '<p>No matching profiles. Try another surname or place.</p>'
  }
  target.onclick = (e) => {
    const button = e.target.closest('button[aria-controls]')
    if (!button) return
    const node = document.getElementById(button.getAttribute('aria-controls'))
    node.hidden = !node.hidden
    button.setAttribute('aria-expanded', String(!node.hidden))
    if (!node.hidden && !node.children.length)
      node.innerHTML = (fs ? fsDetail : wtDetail)(index.get(node.id.slice(3)))
  }
  input.oninput = group.onchange = sorting.onchange = () => update(false)
  $('#wt-reset').onclick = () => {
    input.value = ''
    group.value = 'all'
    sorting.value = 'family'
    update(false)
  }
  update(true)
}
