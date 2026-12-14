// Keep public surname evidence independent of pedigree membership.
const fsById = new Map(fsIndex.profiles.map((r) => [r.key, r]))
const fsByPerson = new Map(
  fsIndex.profiles.filter((r) => r.person).map((r) => [r.person, r]),
)
const fsHref = (key) => '#familysearch/' + encodeURIComponent(key)
function fsPersonNote(id) {
  const r = fsByPerson.get(String(id))
  const [source, text] = fsIndex.related[id] || []
  if (!r && !text) return ''
  const heading = r
    ? r.compare
      ? 'Possible FamilySearch match'
      : 'FamilySearch'
    : 'FamilySearch'
  const link = r
    ? '<a href="' + fsHref(r.key) + '">' + heading + ' · ' + r.key + '</a>'
    : wtLink(source, heading)
  return (
    '<section class="fs-note wt-match"><h2>' +
    link +
    '</h2><p>' +
    esc(r ? r.note : text) +
    '</p></section>'
  )
}
function fsDetail(r) {
  const wiki = directoryIndex[r.person]?.wikitree
  const links = ['parent', 'sibling', 'spouse', 'child']
    .map((role, i) => {
      const kin = Object.keys(r.kin)
        .filter((k) => r.kin[k] === role)
        .map((k) => fsById.get(k))
      kin.sort((a, b) =>
        (a.birth.date || '9999').localeCompare(b.birth.date || '9999'),
      )
      if (!kin.length) return ''
      return (
        '<div><b>' +
        ['Parents', 'Siblings', 'Spouses', 'Children'][i] +
        ' in this index</b> ' +
        kin
          .map(
            (p) =>
              '<a href="' +
              fsHref(p.key) +
              '">' +
              esc(p.name) +
              (p.birth.date ? ' (' + esc(p.birth.date.slice(0, 4)) + ')' : '') +
              '</a>',
          )
          .join(' · ') +
        '</div>'
      )
    })
    .join('')
  const records = r.records
    .map((u) => wtLink(u, u.split(':').at(-1)))
    .join(' · ')
  return `<div class="wt-more">
    ${r.person ? `<div><b>${r.compare ? 'Possible connection' : 'Archive profile'}</b> ${personAnchor(r.person)}</div><p>${esc(r.note)}</p>` : ''}
    ${r.variants ? '<div><b>Birth dates in different entries</b> ' + esc(r.variants.replace('birthDate: ', '')) + '</div>' : ''}
    ${wiki ? `<div><b>Compare</b> <a href="${wtHref(wiki)}">WikiTree · ${esc(wiki)}</a></div>` : ''}
    ${links}
    ${records ? '<div><b>Historical records cited</b> ' + records + '</div>' : ''}
    <div>${wtLink(r.url, r.direct ? 'FamilySearch biography' : 'FamilySearch page listing this relative')} · <a href="${fsHref(r.key)}">Link to this entry</a></div>
  </div>`
}
const fsGroups = [
  ['all', 'All entries', () => true],
  ['family', 'Our family', (r) => r.person && !r.compare],
  ['compare', 'Possible matches', (r) => r.compare],
  ['branch', 'Selected branch', (r) => r.branch],
  ['directory', 'Directory', (r) => r.direct],
  ['relatives', 'Relatives only', (r) => !r.direct],
  ['us', 'U.S. events', (r) => r.us],
  ['links', 'Record links', (r) => r.records.length],
]
function fsIntroduction(count) {
  return `<p class="directory-help">${count((r) => r.direct)} direct entries and ${count((r) => !r.direct)} historical relatives. A shared name alone cannot establish kinship.</p>
    <p class="directory-help fs-start"><a href="#familysearch/family">${count((r) => r.person && !r.compare)} archive matches</a> · <a href="#familysearch/compare">Possible matches</a> · <a href="#wikitree">Compare WikiTree</a></p>`
}
