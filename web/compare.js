function friendPage() {
  return `<div class="friend-intro">
    ${location.hash.startsWith('#tree/') ? '<a class="kin-return" href="#tree/cousins">‹ Cousins</a>' : ''}
    <div class="kin-intro"><h2>Are we cousins?</h2></div>
  </div>
  <form class="friend-form" id="friend-form" autocomplete="off">
    <label for="friend-name">Friend’s name</label>
    <input id="friend-name" required maxlength="120" pattern=".*\\S.*" spellcheck="false">
    <label for="friend-notes">Family details</label>
    <p id="friend-help">Enter names, towns, dates or profile IDs. For a known line, start with a parent and separate generations with &gt;.</p>
    <textarea id="friend-notes" maxlength="6000" spellcheck="false" aria-describedby="friend-help" placeholder="Parent > Grandparent > Great-grandparent"></textarea>
    <div class="friend-controls"><button class="action">Check the archive</button><button class="uline" type="reset">Clear</button><button class="uline" type="button" data-example>Try an example</button></div>
    <p>${icon('lock')} Entries stay in this tab unless you download them.</p>
    <small>Searches ${bySlug.size} archive profiles, ${fsById.size} FamilySearch entries and ${wtProfiles.size} WikiTree entries saved here.</small>
  </form>
  <div class="friend-result"></div>`
}

// Use established cross-references only. Tentative FamilySearch comparisons
// remain distinct even when the corresponding names are identical.
function friendIndex() {
  const entries = new Map()
  for (const p of bySlug.values()) {
    entries.set(p.id, {
      name: p.name,
      href: personHref(p.id),
      terms: [p.name, ...(p.aka || [])],
      sources: [],
      status: profileStatus(p),
      context: [profileDates(p), p.place || P[p.id]?.place]
        .filter(Boolean)
        .join(' · '),
      parents: immediateFamily(p).Parents || [],
    })
  }
  for (const [profiles, label, href] of [
    [fsById, 'FamilySearch', fsHref],
    [wtProfiles, 'WikiTree', wtHref],
  ]) {
    const key = (r) => (r.person && !r.compare ? r.person : label + ':' + r.key)
    for (const r of profiles.values()) {
      const id = key(r)
      if (!entries.has(id)) {
        const ids =
          label === 'WikiTree'
            ? r.parents
            : Object.keys(r.kin).filter((k) => r.kin[k] === 'parent')
        entries.set(id, {
          name: r.name,
          href: href(r.key),
          terms: [],
          sources: [],
          status: r.compare ? 'Unconfirmed identity' : label + ' lead',
          context: [wtDate(r.birth), r.birth.place].filter(Boolean).join(' · '),
          parents: ids.map((k) => key(profiles.get(k))),
        })
      }
      const item = entries.get(id)
      item.terms.push(r.name, r.key)
      item.sources.push([label + ' · ' + r.key, href(r.key)])
    }
  }
  return entries
}

function friendMatches(entries, name, notes) {
  // Match whole words within prose. A first/last pair can suggest a profile
  // with a middle name, but only the reader can identify the person.
  const words = (s) =>
    ' ' +
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim() +
    ' '
  const friend = words(name)
  const text = words(notes)
  const chains = notes
    .split('\n')
    .filter((line) => line.includes('>'))
    .map((line) => line.split('>').map((t) => t.trim()))
    .filter((chain) => chain.every(Boolean))
  const clues = new Set(
    text
      .trim()
      .split(' ')
      .filter((word) => word.length >= 4),
  )
  const matches = []
  for (const [id, item] of entries) {
    const terms = item.terms
      .flatMap((t) => {
        const parts = t.trim().split(/\s+/)
        return parts.length > 2 ? [t, parts[0] + ' ' + parts.at(-1)] : [t]
      })
      .map(words)
      .filter((t) => t.trim())
    const self = terms.includes(friend)
    const mentioned = terms.some(
      (t) =>
        (t.trim().includes(' ') ||
          item.sources.some(([key]) => words(key.split(' · ')[1]) === t)) &&
        text.includes(t),
    )
    const line = chains.find((c) =>
      c.some((part) => terms.includes(words(part))),
    )
    const chain = line?.slice(
      0,
      line.findIndex((part) => terms.includes(words(part))) + 1,
    )
    if (!self && !mentioned && !chain) continue
    // A date or place can sort namesakes, but never supplies a link.
    const context = words(item.context).trim().split(' ')
    const overlap = context.filter((word) => clues.has(word)).length
    matches.push({ id, item, self, chain, overlap })
  }
  return matches.sort(
    (a, b) =>
      Number(b.self) - Number(a.self) ||
      Number(!!b.chain) - Number(!!a.chain) ||
      b.overlap - a.overlap ||
      (a.chain?.length || 0) - (b.chain?.length || 0),
  )
}

function mountFriend() {
  document.title = 'Are we cousins? · ' + archiveTitle
  const form = $('#friend-form'),
    result = $('.friend-result')
  const entries = friendIndex()
  const link = (label, href) =>
    `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`
  const reset = () => result.replaceChildren()
  const example = $('[data-example]', form)
  example.onclick = () => {
    $('#friend-name').value = (
      directoryIndex[familyGroups(P[rootId])['First cousins']?.[0]] ||
      P[parentsOf(rootId)[0]] ||
      P[rootId]
    ).name
    form.requestSubmit()
  }
  form.oninput = () => {
    reset()
    example.disabled = !!($('#friend-name').value || $('#friend-notes').value)
  }
  form.onreset = () => {
    reset()
    example.disabled = false
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    const name = $('#friend-name').value.trim()
    const notes = $('#friend-notes').value.trim()
    const hits = friendMatches(entries, name, notes)
    const saved = reports()
      .map((r, i) =>
        norm(r?.name) === norm(name)
          ? '<a class="uline" href="#friends/' +
            (i + 1) +
            '">Open saved comparison for ' +
            esc(r.name) +
            ' ↗</a>'
          : '',
      )
      .join('')
    example.disabled = true
    result.innerHTML = `<h3 tabindex="-1">${hits.length ? 'Review possible matches' : saved ? 'Saved comparison' : 'No matching profile yet'}</h3>${saved}
      <p>${
        hits.length
          ? 'Check dates, places and relatives before linking.'
          : 'Try a birth name, another spelling or a FamilySearch or WikiTree ID.'
      }</p>
      <div data-review></div>
      <div data-plate tabindex="-1"></div>
      <details><summary>Continue with the original records</summary>
      <p>Look for a record naming both a child and a parent. The links open blank searches. Only enter details you’re comfortable sharing with those sites.</p>
      <div class="friend-sources">${link('FamilySearch', 'https://www.familysearch.org/en/search/')}${link('WikiTree', 'https://www.wikitree.com/')}${link('Ancestry', 'https://www.ancestry.com/search/')}${link('Archive records', '#records')}</div>
      <button class="uline" data-brief>Save research notes</button></details>`
    $('[data-brief]', result).onclick = () => {
      const brief = [
        'Compare ' + directoryIndex[rootId].name + ' and ' + name,
        notes,
        'Use the compare-friends skill. Trace both sides to the nearest shared ancestor. Cite each parent link, flag gaps and keep namesakes separate.',
        'Profiles to check',
        ...hits.map(
          ({ item }) =>
            item.name +
            ' · ' +
            item.status +
            ' · ' +
            new URL(item.href, location.href).href,
        ),
      ].join('\n')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([brief], { type: 'text/plain' }))
      a.download = 'family-research.txt'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    }
    $('h3', result).focus()
    if (!hits.length) return
    const review = $('[data-review]', result),
      output = $('[data-plate]', result)
    review.innerHTML = `<label for="friend-match">Possible match (${hits.length})</label>
      <select id="friend-match">${hits.map(({ item }, i) => `<option value="${i}">${esc([item.name, item.context, item.status].filter(Boolean).join(' · '))}</option>`).join('')}</select>
      <div data-evidence></div>
      <form class="friend-controls"><label>Who is this to your friend?
        <select required id="friend-depth"></select></label>
        <button class="action">Draw the line</button>
      </form>`
    const select = $('#friend-match'),
      depth = $('#friend-depth')
    const current = () => hits[select.selectedIndex]
    select.onchange = () => {
      const { id, item, self, chain } = current()
      output.replaceChildren()
      const sources = [...item.sources]
      if (directoryIndex[id]) sources.unshift(['Archive profile', item.href])
      $('[data-evidence]', review).innerHTML =
        `<p>${esc([item.context, item.status].filter(Boolean).join(' · '))}</p>
        <div class="friend-sources">${sources.map(([title, url]) => link(title, url)).join('')}</div>`
      depth.replaceChildren(new Option('Choose relationship', ''))
      if (chain)
        depth.add(
          new Option(
            'Use the entered line (' +
              chain.length +
              (chain.length === 1 ? ' generation)' : ' generations)'),
            'chain',
          ),
        )
      for (let i = 0; i <= 40; i++)
        depth.add(
          new Option(
            ['My friend', 'Parent', 'Grandparent', 'Great-grandparent'][i] ||
              ordinal(i - 2) + ' great-grandparent',
            String(i),
          ),
        )
      depth.value = self ? '0' : chain ? 'chain' : ''
    }
    select.onchange()
    depth.onchange = () => output.replaceChildren()
    $('form', review).onsubmit = (e) => {
      e.preventDefault()
      const { id, item, chain } = current()
      const route = sharedLine(rootId, id, (k) => entries.get(k).parents)
      if (!route) {
        output.innerHTML =
          '<p>No shared ancestor in the linked parent records for ' +
          esc(item.name) +
          '. Try another branch. Spouses and unlinked records cannot establish descent.</p>'
      } else {
        const prefix =
          depth.value === 'chain'
            ? chain.slice(0, -1).map((name) => ({ name }))
            : Array.from(
                { length: Math.max(0, Number(depth.value) - 1) },
                () => ({ name: 'Unknown', gap: true }),
              )
        if (depth.value !== '0') prefix.unshift({ name })
        const lookup = (k) => entries.get(k)
        const left = route.left.map(lookup),
          right = [...prefix, ...route.right.map(lookup)]
        const common = route.common.map(lookup)
        const record = Object.hasOwn(P, id)
          ? {
              name,
              routes: [
                {
                  label: item.name,
                  via: id,
                  self: depth.value === '0',
                  line: prefix.slice(1),
                  note:
                    'Check the match to ' +
                    item.name +
                    ' and each parent link.',
                  sources: notes ? [[notes]] : [],
                },
              ],
            }
          : null
        drawRoute(
          output,
          {
            left,
            right,
            common,
            label: 'Possible relationship',
            note:
              'If the match to ' +
              item.name +
              ' is correct, this is one path in the archive.' +
              (prefix.length
                ? ' The added generations come from your notes.'
                : ''),
          },
          record,
        )
      }
      output.focus()
    }
  }
}

const localReports = JSON.parse(
  document.getElementById('friend-reports')?.textContent || '[]',
)
let importedReport
const reports = () =>
  importedReport ? [...localReports, importedReport] : localReports
const lineToRoot = (id) => sharedLine(rootId, id, parentsOf)

function drawRoute(output, path, record) {
  const { left, right, common, marriage, label, note } = path
  const gaps = [...left, ...right, ...common].filter(
    (p) => p.status && !['Documented', 'Family account'].includes(p.status),
  )
  const warning = gaps.map((p) => p.name + ' (' + p.status + ')').join(', ')
  const explanation = [note, warning && 'Check ' + warning + '.']
    .filter(Boolean)
    .join(' ')
  const linked = (line) =>
    line.map((p) => (p.id ? { ...p, href: personHref(p.id) } : p))
  drawKinship(output, {
    left: linked(left),
    right: linked(right),
    common: linked(common),
    marriage,
    heading: path.direct && gaps.length ? 'Possible relationship' : label,
    proposed: !path.direct || gaps.length > 0,
    note: explanation,
  })
  const tools = document.createElement('div')
  tools.className = 'chart-actions'
  tools.append(pngButton(output))
  function tool(title, click) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'uline'
    b.textContent = title
    b.onclick = click
    tools.append(b)
  }
  tool('Print or save as PDF', () => window.print())
  if (record)
    tool('Save comparison', () => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(record, null, 2)], {
          type: 'application/json',
        }),
      )
      a.download = 'comparison.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    })
  output.append(tools)
}

function showReport(host, record) {
  const paths = comparisonRoutes(record, rootId, P)
  const added = [...new Set(paths.flatMap((p) => p.added))]
  host.innerHTML = `<details class="added-family"><summary></summary><ul>${added
    .map(
      (id) =>
        '<li>' +
        personAnchor(id) +
        ' · ' +
        esc(P[id].status) +
        ' · ' +
        esc(
          paths
            .filter((p) => p.added.includes(id))
            .map((p) => p.label)
            .join(' & '),
        ) +
        '</li>',
    )
    .join('')}</ul></details>
    <div class="comparison-tools"><div role="group" aria-label="Compare routes"></div><a class="uline" href="#sources">Sources ↓</a></div>
    <div data-plate></div><section class="route-sources" tabindex="-1"><h2>Sources</h2><ol></ol></section>`
  const evidence = $('.route-sources', host)
  const link = $('.comparison-tools a', host)
  link.onclick = (e) => {
    e.preventDefault()
    evidence.focus()
    evidence.scrollIntoView()
  }
  const buttons = paths.map((path) => {
    const button = document.createElement('button')
    button.textContent = path.label
    button.onclick = () => {
      for (const b of buttons)
        b.setAttribute('aria-pressed', String(b === button))
      const count = $('.added-family', host)
      count.hidden = !added.length
      $('summary', count).textContent =
        added.length +
        ' new ' +
        (added.length === 1 ? 'profile' : 'profiles') +
        ' in ' +
        familyShortName(P[rootId]) +
        '’s tree · ' +
        path.added.length +
        ' on this route'
      const refs = path.sources
      link.hidden = evidence.hidden = !refs.length
      $('ol', evidence).innerHTML = refs
        .map(
          ([title, url]) =>
            '<li>' +
            (url
              ? '<a href="' +
                esc(url) +
                '" target="_blank" rel="noopener noreferrer">' +
                esc(title) +
                ' ↗</a>'
              : esc(title)) +
            '</li>',
        )
        .join('')
      drawRoute(
        $('[data-plate]', host),
        { ...path, label: path.label + ' · Unverified' },
        record,
      )
    }
    $('[role=group]', host).append(button)
    return button
  })
  buttons[0].click()
}

function mountFriendsPage(id) {
  const files = reports()
  const profile = id?.startsWith('line/') && bySlug.get(id.slice(5))
  const selected = id === 'new' || profile ? null : files[Number(id || 1) - 1]
  const unlock = document.body.hasAttribute('data-family-charts')
    ? '<a class="action" href="#friends/family">Unlock family charts</a>'
    : ''
  main.innerHTML = `<section class="wrap subpage friends-page">
    <div class="sectiontitle"><h1>Connection to friends</h1>
    ${id === 'new' || (!selected && !profile) ? unlock : '<a class="action" href="#friends/new">Compare a friend</a>'}</div>
    ${files.length ? '<nav class="friend-list" aria-label="Saved comparisons">' + files.map((r, i) => '<a href="#friends/' + (i + 1) + '" ' + (r === selected ? 'aria-current="page"' : '') + '>' + esc(r?.name || 'Check comparison ' + (i + 1)) + '</a>').join('') + '</nav>' : ''}
    ${selected || profile ? '<div id="report"></div>' : friendPage()}
    ${location.hostname === '127.0.0.1' ? '<div class="open-report"><label class="uline" for="import-friend">Open a comparison file</label><input type="file" accept=".json" id="import-friend"><span role="status"></span></div>' : ''}
  </section>`
  const host = $('#report')
  if (profile) {
    const route = P[profile.id] && lineToRoot(profile.id)
    if (!route)
      host.textContent = 'No shared ancestor in the linked parent records.'
    else {
      const lookup = (id) => P[id]
      drawRoute(host, {
        left: route.left.map(lookup),
        right: route.right.map(lookup),
        common: route.common.map(lookup),
        direct: true,
        label: archiveTitle,
      })
    }
  } else if (selected) {
    try {
      showReport(host, selected)
    } catch (err) {
      host.textContent = 'Check the comparison file. ' + err.message
    }
  } else mountFriend()
  const input = $('#import-friend')
  if (input)
    input.onchange = async () => {
      const file = input.files[0]
      if (!file) return
      try {
        const data = JSON.parse(await file.text())
        if (!input.isConnected) return
        comparisonRoutes(data, rootId, P)
        importedReport = data
        const hash = '#friends/' + reports().length
        if (location.hash === hash) mountFriendsPage(String(reports().length))
        else location.hash = hash
      } catch {
        $('.open-report [role=status]').textContent =
          'Choose a comparison JSON file for this archive.'
      }
    }
}
