const ord = (n) =>
  n + ([, 'st', 'nd', 'rd'][n % 100 < 11 || n % 100 > 13 ? n % 10 : 0] || 'th')
function friendPage() {
  return `<div class="friend-intro">
    <a class="kin-return" href="#tree/cousins">‹ ${esc(directoryIndex[rootId].name)}’s family</a>
    <div class="kin-intro"><h2>Are we cousins?</h2></div>
    <p>Compare a friend’s family with ${esc(directoryIndex[rootId].name)}’s tree. Review each possible match before drawing the two lines.</p>
  </div>
  <form class="friend-form" id="friend-form" autocomplete="off">
    <label for="friend-name">Friend’s name</label>
    <input id="friend-name" required maxlength="120" pattern=".*\\S.*" placeholder="Full name" spellcheck="false">
    <label for="friend-notes">What do you know about their family?</label>
    <p id="friend-help">Include names, towns, dates or profile IDs. For a known line, write one generation at a time, starting with a parent.</p>
    <textarea id="friend-notes" maxlength="6000" spellcheck="false" aria-describedby="friend-help" placeholder="Add a name and any known places.&#10;Parent > Grandparent > Great-grandparent"></textarea>
    <div class="friend-controls"><button class="action">Check the archive</button><button class="uline" type="reset">Clear</button><button class="uline" type="button" data-example>Try an example</button></div>
    <p>${icon('lock')} Your entries stay in this tab. The archive doesn’t save them.</p>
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
    if (!self && !mentioned) continue
    const chain = chains.find((c) => terms.includes(words(c.at(-1))))
    // A date or place can sort namesakes, but never supplies a link.
    const context = words(item.context).trim().split(' ')
    const overlap = context.filter((word) => clues.has(word)).length
    matches.push({ id, item, self, chain, overlap })
  }
  return matches.sort(
    (a, b) =>
      Number(b.self) - Number(a.self) ||
      Number(!!b.chain) - Number(!!a.chain) ||
      b.overlap - a.overlap,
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
    example.disabled = true
    result.innerHTML = `<h3 tabindex="-1">${hits.length ? 'Review possible matches' : 'No matching profile yet'}</h3>
      <p>${
        hits.length
          ? 'Check the family, dates and places. Choose the person only if the details fit.'
          : 'That leaves the question open. Try a grandparent’s birth name, a different spelling, or a FamilySearch or WikiTree ID. A town or surname alone cannot establish a relationship.'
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
        'Check both trees for common ancestors. Cite each parent link, flag gaps and keep namesakes separate.',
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
            'Use the entered line (' + chain.length + ' generations)',
            'chain',
          ),
        )
      for (let i = 0; i <= 40; i++)
        depth.add(
          new Option(
            ['My friend', 'Parent', 'Grandparent', 'Great-grandparent'][i] ||
              ord(i - 2) + ' great-grandparent',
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
                () => ({ name: 'Unknown' }),
              )
        if (depth.value !== '0') prefix.unshift({ name })
        const lookup = (k) => entries.get(k)
        const left = route.left.map(lookup),
          right = [...prefix, ...route.right.map(lookup)]
        const common = route.common.map(lookup)
        const flags = [
          'Disputed',
          'Unconfirmed identity',
          'Lead',
          'Proposed',
          'FamilySearch lead',
          'WikiTree lead',
          'Probable',
        ]
        const path = [...left, ...right, ...common]
        const weak = flags
          .map((status) => path.find((p) => p.status === status))
          .find(Boolean)
        const note = [
          'If the match to ' +
            item.name +
            ' is correct, this is one path in the archive.',
          weak && weak.name + ' is marked “' + weak.status + '”.',
          prefix.length && 'The added generations come from your notes.',
        ]
          .filter(Boolean)
          .join(' ')
        drawKinship(
          output,
          { left, right, common, note, heading: 'Possible relationship' },
          ord,
        )
        const print = document.createElement('button')
        print.className = 'uline friend-print'
        print.textContent = 'Print or save as PDF'
        print.onclick = () => window.print()
        output.append(print)
      }
      output.focus()
    }
  }
}
