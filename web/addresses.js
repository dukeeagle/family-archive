// Each row belongs to an observation, not a span of continuous occupancy.
const mapHref = (e) => '#globe/' + e.id + '/' + e.year + '/' + e.ordinal
const eventName = (id) => directoryIndex[id].name

function mountAddresses(path = '') {
  const [id, raw, scope, order] = path.split('/')
  const people = [...new Set(atlas.events.map((e) => String(e.id)))].sort(
    (a, b) => eventName(a).localeCompare(eventName(b)),
  )
  const initial = people.includes(id) ? id : ''
  const quick = featured
    .filter((id) => people.includes(id))
    .map((id) => [id, eventName(id)])
  const select = people
    .map(
      (key) =>
        `<option value="${key}">${esc(eventName(key))}${profileDates(directoryIndex[key]) ? ' · ' + esc(profileDates(directoryIndex[key])) : ''}</option>`,
    )
    .join('')
  main.innerHTML = `<section class="wrap subpage address-book">
   <div class="sectiontitle"><h1>Homes and addresses</h1><a class="uline" href="files/Places.csv" download>CSV ↓</a></div>
   <div class="address-jumps">${quick.map(([i, label]) => `<a href="#homes/${i}">${esc(label)}</a>`).join('')}</div>
   <div class="address-filters">
    <select aria-label="Person" id="resident"><option value="">Everyone</option>${select}</select>
    <label class="field">${icon('search')}<input type="search" id="street" aria-label="Search places, names or years" placeholder="Street, name, town or year"></label>
   </div>
   <div class="address-tabs">
    <button data-kind="home">Addresses</button>
    <button data-kind="all">All records</button>
    <button id="order"></button>
   </div>
   <div class="address-info"><span id="total" aria-live="polite"></span><span id="address-links"></span></div>
   <div id="entries"></div>
  </section>`
  const person = $('#resident'),
    search = $('#street'),
    sort = $('#order'),
    target = $('#entries')
  person.value = initial
  try {
    search.value = decodeURIComponent(raw || '')
  } catch {
    search.value = raw
  }
  let homesOnly = scope ? scope === 'home' : !initial,
    descending = order ? order === 'desc' : !initial
  function change() {
    const who = person.value,
      parts = [who || 'all', encodeURIComponent(search.value)]
    if (homesOnly !== !who || descending !== !who)
      parts.push(homesOnly ? 'home' : 'all', descending ? 'desc' : 'asc')
    while (parts.length > 1 && !parts.at(-1)) parts.pop()
    history.replaceState(
      null,
      '',
      !who && parts.length === 1 ? '#homes' : '#homes/' + parts.join('/'),
    )
    update()
  }
  const query = new Map(
    atlas.events.map((e) => [
      e,
      norm(
        [
          eventName(e.id),
          P[e.id]?.aka,
          e.place,
          e.year,
          e.date,
          e.kind,
          e.note,
        ].join(' '),
      ),
    ]),
  )
  function update() {
    const who = person.value
    const terms = search.value.trim().split(/\s+/).map(norm)
    const rows = atlas.events.filter(
      (e) =>
        (!who || String(e.id) === who) &&
        (!homesOnly || e.address) &&
        terms.every((word) => query.get(e).includes(word)),
    )
    if (descending) rows.reverse()
    sort.textContent = descending ? 'Newest first ↓' : 'Oldest first ↑'
    for (const tab of $$('[data-kind]'))
      tab.setAttribute(
        'aria-pressed',
        String((tab.dataset.kind === 'home') === homesOnly),
      )
    $('#total').textContent =
      rows.length + (rows.length === 1 ? ' entry' : ' entries')
    $('#address-links').innerHTML =
      (who ? `<a href="${personHref(who)}">Profile ↗</a>` : '') +
      `<a href="#globe${who ? '/' + who : ''}">Globe ↗</a>`
    target.innerHTML =
      recordRows(rows, who) ||
      `<p class="no-entries">${homesOnly ? 'No matching addresses.' : 'No matching records.'}</p>`
    if (who) linkPassages(target, who)
  }
  search.oninput = change
  person.onchange = () => {
    const who = person.value
    homesOnly = !who
    descending = !who
    change()
  }
  sort.onclick = () => {
    descending = !descending
    change()
  }
  for (const tab of $$('[data-kind]'))
    tab.onclick = () => {
      homesOnly = tab.dataset.kind === 'home'
      change()
    }
  update()
}

function recordRows(rows, who) {
  // Combine people only where the source, date, location and transcription match.
  const groups = new Map()
  for (const e of rows) {
    const key = JSON.stringify([
      e.date,
      e.kind,
      e.place,
      e.note,
      e.refs,
      e.evidence || 'Source record',
    ])
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(e)
  }
  return [...groups.values()]
    .map((group) => {
      const e = group[0]
      const tag =
        e.evidence ||
        (e.lead
          ? 'Tree lead'
          : e.imported
            ? 'Ancestry'
            : e.memory
              ? 'Family account'
              : '')
      return `<section class="address-entry">
       <div class="address-date"><time>${esc(e.date)}</time><small>${esc(e.kind)}${tag && tag !== 'Source record' ? ' · ' + esc(tag) : ''}</small></div>
       <div class="address-body">
        <h2><a href="${mapHref(e)}">${esc(e.place)} ↗</a></h2>
        ${who ? '' : `<div class="residents">${group.map((x) => `<a href="${personHref(x.id)}">${esc(eventName(x.id))}</a>`).join(' · ')}</div>`}
        <p>${esc(e.note)}</p>
        <div class="address-evidence">${e.scan ? `<button class="uline" data-img="${e.scan}">View scan</button>` : ''}${refs(e.refs)}${placeLink(e.place)}</div>
       </div>
      </section>`
    })
    .join('')
}
