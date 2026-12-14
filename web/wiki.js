// A person in the archive and an encyclopedia subject are different links.
const termPattern = (terms) =>
  !terms.length
    ? /(?!)/gu
    : new RegExp(
        '(?<![\\p{L}\\p{N}-])(' +
          [...terms]
            .sort((a, b) => b.length - a.length)
            .map((x) => x.replace(/[.*+?^{}$()|[\]\\]/g, '\\$&'))
            .join('|') +
          ')(?![\\p{L}\\p{N}-])',
        'gu',
      )
const wikiPattern = termPattern([
  ...Object.keys(topics),
  ...Object.keys(topicAliases),
])
const localNames = new Map()
for (const p of bySlug.values()) {
  if (p.status === 'Tree lead') continue
  for (const name of [p.name, ...(p.aliasLabel ? [] : p.aka || [])]) {
    if (!name.includes(' ')) continue
    if (localNames.has(name) && localNames.get(name) !== p.id)
      localNames.set(name, null)
    else localNames.set(name, p.id)
  }
}
const localPattern = termPattern([...localNames.keys()])
function topicLink(name, label = name) {
  const topic = topics[name]
  return `<a class="wikilink" data-topic="${esc(name)}" href="${esc(topic.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(topic.title)} on Wikipedia">${esc(label)}</a>`
}
function topicsIn(text) {
  const out = []
  for (const m of text.matchAll(wikiPattern)) {
    const key = Object.hasOwn(topicAliases, m[0]) ? topicAliases[m[0]] : m[0]
    out.push(key)
  }
  return out
}
function placeLink(place) {
  const key = topicsIn(place)[0]
  return key ? topicLink(key, 'Wikipedia') : ''
}
function articleText([content, , , links = []]) {
  let html = '',
    cursor = 0
  for (const { type, key, at, length } of links) {
    html += esc(content.slice(cursor, at))
    const label = content.slice(at, at + length)
    if (type === 'person')
      html +=
        '<a class="person-mention" data-person="' +
        esc(key) +
        '" href="' +
        personHref(key) +
        '">' +
        esc(label) +
        '</a>'
    if (type === 'wiki') html += topicLink(key, label)
    if (type === 'story')
      html +=
        '<a class="article-link" href="#story/' +
        esc(key) +
        '">' +
        esc(label) +
        '</a>'
    if (type === 'source') html += external(key, label)
    if (type === 'scan')
      html +=
        '<button class="article-link" data-img="' +
        esc(key) +
        '">' +
        esc(label) +
        '</button>'
    cursor = at + length
  }
  return html + esc(content.slice(cursor))
}
function linkPassages(root, id) {
  const seen = new Set()
  // Walk plain text only. Rewriting innerHTML would drop listeners, touch
  // citations or put anchors inside links that already lead to the globe.
  const paras = root.querySelectorAll(
    'article p, article td, article figcaption, .person-bio p:not(.aliases), .life-section p, .tree-notes p, .address-body p, .index-page > p',
  )
  for (const p of paras) {
    for (const a of p.querySelectorAll('[data-person],[data-topic]'))
      seen.add(
        a.dataset.person
          ? 'person:' + a.dataset.person
          : 'wiki:' + a.dataset.topic,
      )
  }
  for (const p of paras) {
    if (p.closest('.refs,.sources,button,a')) continue
    for (const node of Array.from(p.childNodes)) {
      if (node.nodeType !== Node.TEXT_NODE) continue
      const text = node.data,
        hits = []
      for (const m of text.matchAll(localPattern)) {
        const target = localNames.get(m[0])
        if (!target || target === String(id)) continue
        hits.push({ at: m.index, label: m[0], target })
      }
      for (const m of text.matchAll(wikiPattern)) {
        const key = Object.hasOwn(topicAliases, m[0])
          ? topicAliases[m[0]]
          : m[0]
        hits.push({ at: m.index, label: m[0], key })
      }
      if (!hits.length) continue
      hits.sort((a, b) => a.at - b.at || b.label.length - a.label.length)
      const frag = document.createDocumentFragment()
      let i = 0
      for (const hit of hits) {
        if (hit.at < i) continue
        const k = hit.target || hit.key
        const tag = (hit.target ? 'person:' : 'wiki:') + k
        if (seen.has(tag)) continue
        seen.add(tag)
        const a = document.createElement('a')
        a.textContent = hit.label
        if (hit.target) {
          a.className = 'person-mention'
          a.href = personHref(hit.target)
        } else {
          a.className = 'wikilink'
          a.dataset.topic = hit.key
          a.href = topics[k].url
          a.target = '_blank'
          a.rel = 'noopener noreferrer'
          a.setAttribute('aria-label', topics[k].title + ' on Wikipedia')
        }
        frag.append(text.slice(i, hit.at), a)
        i = hit.at + hit.label.length
      }
      if (i) {
        frag.append(text.slice(i))
        node.replaceWith(frag)
      }
    }
  }
}
function portraitFile(a) {
  return a.portrait
}
function factRow(title, value) {
  return value ? `<div><dt>${esc(title)}</dt><dd>${value}</dd></div>` : ''
}
function infoBox(a, tree = false) {
  const id = a.id,
    p = P[id],
    events = profileEvents.get(id) || [],
    lead = portraitFile(a)
  const relatives = familyGroups(a),
    known = wikiPeople[id]
  const date = profileDates(a)
  const recorded = events.filter((e) => !e.lead && !e.imported && !e.memory)
  const birth = recorded.find((e) => e.kind === 'Birth')
  const death = recorded.find((e) => e.kind === 'Death')
  function vital(e) {
    if (!e) return ''
    const probable = e.evidence === 'Probable match'
    return (
      (probable ? 'Possible match<br>' : '') +
      esc(e.date) +
      '<br>' +
      esc(e.place)
    )
  }
  const rows = [
    factRow('Relation', esc(profileLabel(a))),
    factRow(a.bio ? 'Family link' : 'Evidence', esc(profileStatus(a))),
    factRow(
      'Dates',
      !birth && !death && date && !(a.bio && date.startsWith('Recorded '))
        ? esc(date)
        : '',
    ),
    factRow('Born', vital(birth)),
    factRow('Died', vital(death)),
  ]
  if (a.bio && !tree) {
    if (a.aka) rows.push(factRow('Also known as', esc(a.aka.join(', '))))
    for (const [title, value] of Object.entries(a.bio.facts))
      rows.push(factRow(title, esc(value)))
    rows.push(
      factRow(
        'Links',
        Object.entries(a.bio.links)
          .map(([label, key]) => external(key, label + ' ↗'))
          .join('<br>'),
      ),
    )
  }
  for (const key of [
    'Parents',
    'Other parent in tree',
    'Marriages',
    'Siblings',
    'Children',
    'First cousins',
    'Partners',
  ]) {
    const ids = relatives[key]
    if (!ids?.length) continue
    const list = ids.map((i) => {
      const person = directoryIndex[i],
        status = profileStatus(person)
      const uncertain = [
        'Proposed',
        'Lead',
        'Disputed',
        'Probable',
        'Tree lead',
      ].includes(status)
      const href = tree && P[i] ? '#tree/' + i : personHref(i)
      return `<a href="${href}">${esc(person.name)}</a>${uncertain ? ' (' + esc(status.toLowerCase()) + ')' : ''}`
    })
    rows.push(
      factRow(
        key === 'Other parent in tree' ? 'Other parent' : key,
        list.join('<br>'),
      ),
    )
  }
  const subjects = new Set([
    ...(known ? [known] : []),
    ...(a.bio?.topics || []),
    ...events.filter((e) => !e.lead).flatMap((e) => topicsIn(e.place)),
    ...topicsIn(a.note || p?.note || ''),
  ])
  const links = [...subjects].filter(
    (x) => !Object.values(wikiPeople).includes(x) || x === known,
  )

  if (links.length)
    rows.push(
      factRow(
        'Wikipedia',
        links
          .slice(0, 5)
          .map((key) => topicLink(key))
          .join(' · '),
      ),
    )
  const title = tree
    ? `<a href="${personHref(id)}">${esc(a.name)} ↗</a>`
    : esc(a.name)
  const actions = tree
    ? `<div class="card-links"><a href="${personHref(id)}">Full profile ↗</a>${events.length ? `<a href="#globe/${id}">Globe</a><a href="#homes/${id}">Timeline</a>` : ''}</div>`
    : ''
  return `<aside ${tree ? 'class="info-card profile" id="profile"' : 'class="info-card" id="bio-facts" tabindex="-1"'} aria-label="${esc(a.name)} facts">
  <h2>${title}</h2>${lead ? profilePortrait(lead) : ''}${actions}
  <dl>${rows.join('')}</dl>
 </aside>`
}
function storyIndex(key) {
  document.body.classList.add('has-reference')
  const article = $('article'),
    list = $('.toc', article)
  const links = [
    ...new Set($$('a[data-topic]', article).map((a) => a.dataset.topic)),
  ]
  const ids = [
    ...new Set([
      String(stories[key].focus),
      ...(stories[key].people || []),
      ...$$('p a[href^="/person/"]', article)
        .map((a) => bySlug.get(a.pathname.split('/').pop())?.id)
        .filter(Boolean),
    ]),
  ]
  const side = document.createElement('aside')
  side.className = 'info-card story-index'
  side.setAttribute('aria-label', 'Story guide')
  side.innerHTML = `<h2>In this story</h2>
   ${
     list
       ? '<ol>' +
         $$('nav a', list)
           .map((a) => '<li>' + a.outerHTML + '</li>')
           .join('') +
         '</ol>'
       : ''
   }
   <dl>${factRow(
     'People',
     ids
       .slice(0, 6)
       .map((i) => personAnchor(i))
       .join('<br>'),
   )}${factRow(
     'Wikipedia',
     links
       .slice(0, 6)
       .map((k) => topicLink(k))
       .join(' · '),
   )}</dl>`
  article.after(side)
}

// Local text is available immediately. A hover can only request a curated
// public article title, never a search string, a person slug or a family file.
const wikiCache = new Map()
function wikiSummary(title) {
  const slug = encodeURIComponent(title.replaceAll(' ', '_'))
  if (!wikiCache.has(title))
    wikiCache.set(
      title,
      fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + slug, {
        referrerPolicy: 'no-referrer',
        credentials: 'omit',
      })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    )
  return wikiCache.get(title)
}
let showing
function resetPreview() {
  showing = null
  document.querySelector('.wiki-panel')?.remove()
}
function leavePreview(e) {
  const next = e.relatedTarget
  if (next?.closest?.('.wiki-panel') || (next && showing?.contains(next)))
    return
  resetPreview()
}
function showPreview(link, pointer) {
  if (!link.isConnected || document.querySelector('dialog[open]')) return
  resetPreview()
  const topic = link.hasAttribute('data-topic') && topics[link.dataset.topic]
  const entry =
    link.pathname.startsWith('/person/') &&
    bySlug.get(link.pathname.split('/')[2])
  if (!topic && !entry) return
  showing = link
  const el = document.createElement('aside')
  el.className = 'wiki-panel'
  const image = entry && portraitFile(entry)
  const dst = topic ? topic.url : link.pathname + link.search
  const title = topic ? topic.title : entry.name
  const note = topic
    ? topic.description
    : entry.bio?.intro[0] ||
      entry.note ||
      P[entry.id]?.note ||
      profileEvents.get(entry.id)?.[0]?.note
  el.setAttribute('aria-label', title)
  el.innerHTML = `<header><a href="${esc(dst)}" ${topic ? 'target="_blank" rel="noopener noreferrer"' : ''}>${esc(title)} ↗</a><button aria-label="Close preview">×</button></header>
  ${image ? `<img alt="" width="98" height="108" src="img/${image}">` : ''}
  ${entry ? `<small>${esc(entry.bio?.work || [profileDates(entry), profileStatus(entry)].filter(Boolean).join(' · '))}</small>` : ''}
  ${note ? '<p>' + esc(note) + '</p>' : ''}
  ${topic ? '<button class="readwiki">Read article here</button>' : `<a class="readwiki" href="${dst}">Full profile ↗</a>`}`
  // Anchor to the hovered line, even when a name wraps. A flush edge lets
  // the pointer cross into the card without a timer or a forced panel layout.
  const r =
    [...link.getClientRects()].find(
      (box) => pointer.clientY >= box.top && pointer.clientY <= box.bottom,
    ) || link.getBoundingClientRect()
  const above = r.top > innerHeight - r.bottom
  const space = above ? r.top : innerHeight - r.bottom
  el.style.setProperty('--anchor', (r.left + r.right) / 2 + 'px')
  el.style[above ? 'bottom' : 'top'] = Math.floor(innerHeight - space) + 'px'
  el.style.maxHeight = Math.max(60, space - 8) + 'px'
  el.onpointerleave = el.onfocusout = leavePreview
  $('header button', el).onclick = resetPreview
  document.body.append(el)
  if (!topic) return
  if (liveWikipedia)
    wikiSummary(topic.title).then((summary) => {
      const url = summary?.thumbnail?.source
      if (
        !el.isConnected ||
        !$('p', el) ||
        !/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(url)
      )
        return
      const img = Object.assign(document.createElement('img'), {
        alt: '',
        referrerPolicy: 'no-referrer',
        src: url,
      })
      img.onload = () => {
        if ($('p', el)) {
          $('p', el).before(img)
        }
      }
    })
  $('.readwiki', el).onclick = () => {
    el.onpointerleave = el.onfocusout = null
    const frame = Object.assign(document.createElement('iframe'), {
      title,
      src: dst + '?useskin=minerva',
      referrerPolicy: 'no-referrer',
    })
    frame.setAttribute(
      'sandbox',
      'allow-scripts allow-same-origin allow-popups',
    )
    $('img', el)?.remove()
    $('p', el).replaceWith(frame)
    $('.readwiki', el).remove()
  }
}
const previewSelector =
  'main a[data-topic], main a[href^="/person/"]:not(.node,.front-photo,.expanded-person,.bio-anchor)'
function previewIntent(e) {
  const a = e.target.closest(previewSelector)
  if (!a || (e.relatedTarget && a.contains(e.relatedTarget))) return
  if (a !== showing) showPreview(a, e)
}
document.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'mouse' && matchMedia('(any-hover: hover)').matches)
    previewIntent(e)
})
document.addEventListener('focusin', (e) => {
  if (e.target.matches(':focus-visible')) previewIntent(e)
})
for (const type of ['pointerout', 'focusout']) {
  document.addEventListener(type, (e) => {
    if (showing?.contains(e.target)) leavePreview(e)
  })
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') resetPreview()
})
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.wiki-panel')) resetPreview()
})
document.addEventListener(
  'scroll',
  (e) => {
    if (!e.target.closest?.('.wiki-panel')) resetPreview()
  },
  { passive: true, capture: true },
)
