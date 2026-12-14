const $ = (s, p = document) => p.querySelector(s),
  $$ = (s, p = document) => Array.from(p.querySelectorAll(s))
const main = $('main'),
  header = $('header'),
  viewer = $('#viewer'),
  searchDialog = $('#search')
const icons = {
  globe:
    '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.7" ry="9.5"/><path d="M3 9h18M3 15h18"/>',
  search: '<circle cx="10.4" cy="10.4" r="6.8"/><path d="m15.7 15.7 5.1 5.1"/>',
  tree: '<rect x="9" y="2.8" width="6" height="5" rx="1"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/><path d="M12 8v4m-7 4v-4h14v4"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  menu: '<path d="M2 7h20M2 16h20"/>',
  expand: '<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',
  book: '<path d="M12 6q-4-3-10-2v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15"/>',
  file: '<path d="M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6M9 17h6"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  minus: '<path d="M4 12h16"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3M12 14v3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7h.01"/>',
}
const icon = (k) =>
  '<svg class="icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
  icons[k] +
  '</svg>'
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;')
    .replace(/>/g, '&gt;')
const norm = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')
const sourceKeys = Object.keys(S)
const people = Object.values(P),
  storyKeys = Object.keys(stories)
const sectionId = (heading, i) =>
  (heading
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'section') +
  '-' +
  (i + 1)
const sections = [
  ['home', 'Home'],
  ['people', 'People'],
  ['tree', 'Family tree'],
  ['friends', 'Connection to friends'],
  ['homes', 'Addresses'],
  ['globe', 'Globe'],
  ['stories', 'Stories'],
  ['memorials', 'Memorials'],
  ['records', 'Records'],
  ['family', 'Family files'],
]
const branch = (i) => directoryIndex[i].branch || ''
const parentsOf = (i) => P[i].relations.Parents || []
const childIds = (i) => P[i].relations.Children || []
const ancestors = (i) => {
  const path = []
  while (i) {
    path.unshift(i)
    i = predecessor[i]
  }
  return path[0] === rootId ? path : []
}
const external = (key, text) =>
  S[key][1]
    ? '<a target="_blank" rel="noopener noreferrer" href="' +
      esc(S[key][1]) +
      '">' +
      esc(text || S[key][0]) +
      '</a>'
    : '<span>' + esc(text || S[key][0]) + '</span>'
const keys = (ks) =>
  Array.isArray(ks) ? ks : ks?.split(' ').filter(Boolean) || []
const sourceList = (ks) =>
  '<ul class="sources">' +
  keys(ks)
    .map((k) => '<li>' + external(k) + '</li>')
    .join('') +
  '</ul>'
const refs = (ks) =>
  !keys(ks).length
    ? ''
    : '<details class="refs"><summary>' +
      icon('book') +
      ' ' +
      (keys(ks).length === 1 ? 'Source' : keys(ks).length + ' sources') +
      '</summary>' +
      sourceList(ks) +
      '</details>'
const archivePhotos = Object.keys(gallery).filter((file) => !artworks[file])
function artworkCredit(file) {
  const [credit, key] = gallery[file]
  return `<figcaption class="art-note">${external(key, credit)} · ${esc(artworks[file].context)}</figcaption>`
}
function landscape(file) {
  const art = artworks[file]
  return `<figure class="landscape"><button class="panorama" data-img="${file}"><img loading="lazy" style="object-position:center ${art.position}%" src="img/${file}" alt="${esc(art.alt)}"><span>${esc(gallery[file][0])} ${icon('expand')}</span></button>${artworkCredit(file)}</figure>`
}

const brand =
  '<a class="brand" href="#home"><img src="oak.svg" alt="">Family archive</a>'
const nav = (active) =>
  sections
    .map(
      ([k, t]) =>
        '<a href="#' +
        k +
        '" ' +
        (k === active ? 'aria-current="page"' : '') +
        '>' +
        t +
        '</a>',
    )
    .join('')
function shell(active) {
  header.classList.remove('open')
  document.body.className = 'page-' + active
  $('#demo').hidden = !isDemo
  header.innerHTML = `<div class="bar">${brand}<nav>${nav(active)}</nav><div class="actions"><button data-search aria-label="Search the archive">${icon('search')}<span>Search</span></button><button data-menu aria-label="Navigation" aria-expanded="false">${icon('menu')}</button></div><div class="rail-links">${featured.map((i) => personAnchor(i)).join('')}</div><span class="private">${icon('book')} ${isDemo ? 'Fictional demo' : people.length + ' profiles'}</span></div>`
  $('footer').innerHTML =
    '<div class="footwrap">' + brand + '<nav>' + nav('') + '</nav></div>'
}
const action = (href, label, ico = 'tree') =>
  '<a class="action" href="#' + href + '">' + icon(ico) + esc(label) + '</a>'
const eyebrow = (str) => '<div class="eyebrow">' + str + '</div>'
function cards(group) {
  return (
    '<div class="stories">' +
    group
      .map((key) => {
        const o = stories[key]
        return `<a class="story" href="#story/${key}">${o.image ? `<div class="thumb"><img alt="" src="img/${o.image}"></div>` : ''}${eyebrow(esc(o.date))}<h3>${esc(o.title)}</h3><p>${esc(o.summary)}</p></a>`
      })
      .join('') +
    '</div>'
  )
}
function home() {
  const start = P[rootId]
  const intro = description || start.bio?.intro[0] || start.note
  const cover = archivePhotos[0]
  const section = (title, href, content) =>
    content
      ? `<div class="sectiontitle"><h2>${title}</h2><a class="uline" href="#${href}">See all ↗</a></div>${content}`
      : ''
  const highlights = atlas.events.filter((e) => !e.lead).slice(-6)
  return `<div class="wrap subpage index-page">
 <h1>${esc(archiveTitle)}</h1>
 ${intro ? `<p>${esc(intro)}</p>` : ''}
 <div class="index-links">${action('tree', 'Family tree')}${action('tree/cousins', 'Cousins')}${action('globe', 'Migration globe', 'globe')}</div>
 ${cover ? `<button class="front-photo" data-img="${cover}"><img alt="" src="img/${cover}"><span>${esc(gallery[cover][0])}</span></button>` : ''}
 <div id="interview"></div><div class="stats"><a href="#people">${bySlug.size} <span>${bySlug.size === 1 ? 'profile' : 'profiles'}</span></a><a href="#homes/all//all/asc">${atlas.events.length} <span>places & dates</span></a><a href="#stories">${storyKeys.length} <span>${storyKeys.length === 1 ? 'story' : 'stories'}</span></a><a href="#records">${sourceKeys.length} <span>${sourceKeys.length === 1 ? 'source' : 'sources'}</span></a></div>
 ${section('People', 'people', featured.map(directoryRow).join(''))}
 ${section('Biographies', 'people/biographies', biographies.slice(0, 5).map(biographyRow).join(''))}
 ${section('Places in the record', 'globe', highlights.length ? `<div class="places-rows">${highlights.map((e) => `<a href="${mapHref(e)}"><time>${e.year}</time><span>${esc(eventName(e.id))}</span><span>${esc(e.place)}</span><small>${esc(e.kind)}</small><b>↗</b></a>`).join('')}</div>` : '')}
 ${section('Family stories', 'stories', storyKeys.length ? cards(storyKeys.slice(0, 3)) : '')}
 ${section('Memorials', 'memorials', memorialRows(memorials.slice(0, 2)))}
 ${section('Documents', 'records', archivePhotos.length ? galleryGrid(archivePhotos.slice(0, 3)) : '')}
 ${panorama ? landscape(panorama) : ''}
 </div>`
}
function story(key) {
  const o = stories[key]
  const links = []
  const chapter = o.sections
    .map(([heading, ...rows], i) => {
      const slug = sectionId(heading, i)
      const link = `<a href="#story/${key}/${slug}">${esc(heading)}</a>`
      links.push(link)
      return (
        `<h2 tabindex="-1" id="sec-${slug}">${link}</h2>` +
        rows
          .map(
            (row) =>
              `<p>${articleText(row)}</p>${refs(row[1])}${row[2] ? galleryGrid([row[2]]) : ''}`,
          )
          .join('')
      )
    })
    .join('')
  document.title = o.title + ' · ' + archiveTitle
  return `<section class="banner" ${o.image ? 'style="--bg:url(img/' + o.image + ');--focus:' + (artworks[o.image]?.position ?? 50) + '%"' : ''}><div>${eyebrow(esc(o.date))}<h1>${esc(o.title)}</h1></div>${o.image ? `<button class="credit" data-img="${o.image}">View image ${icon('expand')}</button>` : ''}</section>
 ${artworks[o.image] ? `<figure class="wrap">${artworkCredit(o.image)}</figure>` : ''}
 <section class="articlewrap"><nav class="chapters"><a href="#stories" class="eyebrow">Family stories</a>${storyKeys.map((k) => `<a ${k === key ? 'aria-current="page"' : ''} href="#story/${k}">${esc(stories[k].title)}</a>`).join('')}${action('tree/' + o.focus, 'Family tree')}</nav><article><p class="deck">${esc(o.summary)}</p><details class="toc"><summary>In this chapter</summary><nav>${links.join('')}</nav></details>${chapter}<div class="bottomlinks">${personAnchor(o.focus)}${action('records', 'All records', 'file')}</div></article></section>`
}
function storiesPage() {
  return (
    '<section class="wrap subpage"><h1>Family stories</h1>' +
    (storyKeys.length ? cards(storyKeys) : '<p>No stories yet.</p>') +
    '</section>'
  )
}
function galleryGrid(arr) {
  return (
    '<div class="gallery">' +
    arr
      .map(
        (n) =>
          '<button data-img="' +
          n +
          '"><span><img src="img/' +
          n +
          '" alt="" loading="lazy"><i>' +
          icon('expand') +
          '</i></span>' +
          esc(gallery[n][0]) +
          '</button>',
      )
      .join('') +
    '</div>'
  )
}
function records() {
  return `<section class="wrap subpage"><h1>Records</h1>
 <div class="downloads">${downloads.map(([file, label, note]) => `<a href="files/${file}" download>${icon('file')}<span>${esc(label)}<small>${esc(note)}</small></span></a>`).join('')}</div>
 <p class="archive-link"><a class="uline" href="#familysearch">FamilySearch</a> · <a class="uline" href="#wikitree">WikiTree ↗</a> · <a class="uline" href="#family">Family photos and original files ↗</a></p>
 ${archivePhotos.length ? '<h2>Original documents</h2>' + galleryGrid(archivePhotos) : ''}
 <section class="bibliography" id="citations"><h2>Source index</h2>
 <label class="field">${icon('search')}<input type="search" placeholder="Find a record, archive or date" id="rquery" aria-label="Search sources"></label><div id="rresults"></div></section></section>`
}
function filterSources() {
  let q = norm($('#rquery').value),
    res = sourceKeys
      .filter((k) => norm(S[k][0] + k).includes(q))
      .sort((a, b) => S[a][0].localeCompare(S[b][0]))
  $('#rresults').innerHTML = res.length
    ? sourceList(res)
    : '<p>No matches. Try a surname or year.</p>'
}
let view = 'pedigree',
  selected = rootId
const personLink = directoryRow
const statusHelp =
  '<details class="evidence"><summary>How to read the evidence</summary><p>Family accounts preserve recollections. Documented connections cite records. Proposed links and leads need more evidence. Disputed links have conflicting accounts. An uncertain step affects every generation beyond it.</p></details>'
function profile(i) {
  const a = P[i],
    path = ancestors(i),
    gap = path.find((k) =>
      ['Proposed', 'Disputed', 'Probable', 'Lead'].includes(P[k].status),
    )
  return `<div class="tree-notes"><h2>${personAnchor(i)} ↗</h2>
  <p>${esc(a.note || a.bio?.intro[0])}</p>
  ${gap && gap !== i ? '<div class="breakpoint">This path depends on the ' + esc(P[gap].status.toLowerCase()) + ' link to ' + personAnchor(gap) + '.</div>' : ''}
  ${refs(a.refs)}
  ${(a.stories || []).map((st) => '<a href="#story/' + st + '" class="read-story">' + icon('book') + esc(stories[st].title) + '</a>').join('')}
  ${path.length > 1 ? '<div class="path"><span class="eyebrow">Line from ' + esc(P[rootId].name) + '</span><div>' + path.map((k) => '<a href="#tree/' + k + '">' + esc(P[k].name) + '</a>').join('<span> › </span>') + '</div></div>' : ''}</div>`
}
function treePage(i) {
  selected = i
  let buttons = [
    ['pedigree', 'Pedigree'],
    ['cousins', 'Cousins'],
    ['map', 'Full tree'],
    ['list', 'Tree index'],
  ]
  return `<section class="wrap subpage treepage"><div class="sectiontitle"><h1>Family tree</h1><button class="uline" data-search>${icon('search')} Find a person</button></div>
 <div class="tabs">${buttons.map(([k, v]) => '<button data-view="' + k + '" aria-pressed="' + (view === k) + '">' + v + '</button>').join('')}<button data-reset aria-label="Reset to starting person"><span>Reset</span></button></div>
 <div class="quick"${view === 'cousins' ? ' hidden' : ''}><span>Jump to</span>${featured.map((n) => '<a href="#tree/' + n + '">' + esc(P[n].name) + '</a>').join('')}</div>
 ${view === 'cousins' ? cousinsPage() : view === 'list' ? listPage() + statusHelp : `<div class="tree-layout">${diagram()}${infoBox(directoryIndex[i], true)}${profile(i)}<div class="guide">${statusHelp}</div></div>`}</section>`
}
function listPage() {
  return (
    '<div class="filters"><label class="field">' +
    icon('search') +
    '<input type="search" id="personq" placeholder="Name, place or year" aria-label="Filter people"></label><select id="line" aria-label="Branch"><option value="">All branches</option>' +
    branches.map((n) => '<option>' + esc(n) + '</option>').join('') +
    '</select></div><div id="matches"></div>'
  )
}
function filterList() {
  const lives = $('.biography-index'),
    treeOnly = $('.treepage'),
    f = $('#line').value,
    q = $('#personq').value
  const a = findPeople(q).filter(
    (i) =>
      (!lives || i.bio) &&
      (!treeOnly || canViewFamily(i)) &&
      (!f || branch(i.id) === f),
  )
  if (lives && !q)
    a.sort((x, y) => Number(y.id === rootId) - Number(x.id === rootId))
  $('#matches').innerHTML =
    '<div class="eyebrow">' +
    a.length +
    ' ' +
    (a.length === 1 ? 'person' : 'people') +
    '</div>' +
    (a.length
      ? a.map((i) => (lives ? biographyRow(i) : personLink(i.id))).join('')
      : '<p>No matches in this branch.</p>')
}
// One person may have two homes in a year. Link to the matching observation.
function searchPlaces(query) {
  if (query.length < 2) return ''
  const matches = atlas.events.filter((e) =>
    norm(
      eventName(e.id) + ' ' + e.place + ' ' + e.date + ' ' + e.note,
    ).includes(query),
  )
  if (!matches.length) return ''
  return (
    eyebrow('Places & dates · ' + matches.length) +
    matches
      .map((e) => {
        return (
          '<a class="found place-hit" href="' +
          mapHref(e) +
          '"><span>' +
          esc(e.date) +
          ' · ' +
          esc(e.place) +
          '</span><small>' +
          esc(eventName(e.id)) +
          ' · ' +
          esc(e.kind) +
          (e.lead ? ' · Lead' : '') +
          '</small></a>'
        )
      })
      .join('')
  )
}
function search() {
  searchDialog.innerHTML =
    '<div class="dialogtop"><label class="field">' +
    icon('search') +
    '<input autocomplete="off" id="lookup" type="search" aria-label="Search the archive" placeholder="Names, addresses, places and records"></label><button data-close aria-label="Close">' +
    icon('close') +
    '</button></div><div id="searchresults"></div>'
  const run = () => {
    let q = $('#lookup').value,
      f = norm(q),
      ps = q ? findPeople(q) : featured.map((i) => P[i]),
      ss = storyKeys.filter(
        (k) => !q || norm(JSON.stringify(stories[k])).includes(f),
      ),
      rr = q ? sourceKeys.filter((k) => norm(S[k][0]).includes(f)) : []
    $('#searchresults').innerHTML =
      (ps.length
        ? eyebrow(q ? 'People · ' + ps.length : 'Start with a name') +
          ps.map((a) => personLink(a.id)).join('')
        : '') +
        (ss.length
          ? eyebrow('Stories') +
            ss
              .map(
                (k) =>
                  '<a class="found" href="#story/' +
                  k +
                  '">' +
                  esc(stories[k].title) +
                  '</a>',
              )
              .join('')
          : '') +
        wtSuggestion(q, true) +
        wtSuggestion(q) +
        searchPlaces(f) +
        (rr.length ? eyebrow('Records') + sourceList(rr) : '') ||
      '<p>No matches. Try a different spelling or surname.</p>'
  }
  run()
  $('#lookup').oninput = run
  searchDialog.showModal()
  $('#lookup').focus()
}
let leavePage
function render() {
  leavePage?.()
  leavePage = null
  resetPreview()
  let [, page, id] = location.hash.match(/^#([^/]+)(?:\/(.+))?/) || []
  const personPath = location.pathname.match(/^\/person\/([^/]+)\/?$/)
  if (personPath && (!page || page.startsWith('bio-'))) {
    page = 'person'
    id = personPath[1]
  }
  if (
    ![
      'home',
      'people',
      'person',
      'stories',
      'story',
      'memorials',
      'wikitree',
      'familysearch',
      'tree',
      'friends',
      'records',
      'globe',
      'homes',
      'family',
    ].includes(page)
  )
    page = 'home'
  if (page === 'story' && id) id = id.split('/')[0]
  if (page === 'story' && !storyKeys.includes(id)) page = 'stories'
  let active =
    page === 'story'
      ? 'stories'
      : page === 'person' || page === 'wikitree' || page === 'familysearch'
        ? 'people'
        : page
  shell(active)
  document.title =
    (active === 'home'
      ? ''
      : sections.find((a) => a[0] === active)[1] + ' · ') + archiveTitle
  if (page !== 'tree') {
    expanded = false
    treeScale = {}
  }
  if (page === 'tree' && id?.split('/')[0] === 'cousins') view = 'cousins'
  else if (view === 'cousins') view = 'pedigree'
  if (page === 'friends' && id === 'family') {
    leavePage = mountFamily(null, true)
    return
  }
  if (page === 'friends') return mountFriendsPage(id)
  if (page === 'person') {
    mountPerson(id)
    return
  }
  if (page === 'wikitree' || page === 'familysearch') {
    mountSurnameIndex(id, page)
    return
  }
  if (page === 'memorials') {
    main.innerHTML = memorialIndex()
    return
  }
  if (page === 'people') {
    if (id === 'biographies') {
      document.title = 'Biographies · ' + archiveTitle
      main.innerHTML =
        '<section class="wrap subpage people-page biography-index"><div class="sectiontitle"><h1>Biographies</h1><a class="uline" href="#people">All people ↗</a></div>' +
        listPage() +
        '</section>'
      $('#personq').placeholder = 'Name, place or subject'
    } else {
      main.innerHTML =
        '<section class="wrap subpage people-page"><div class="sectiontitle"><h1>People</h1><div class="people-refs"><a href="#people/biographies" class="uline">Biographies</a><a href="#familysearch" class="uline">FamilySearch</a><a href="#wikitree" class="uline">WikiTree</a><a href="#memorials" class="uline">Memorials</a></div></div><p class="directory-help">The tree includes ' +
        people.length +
        ' people. Imported leads stay separate until reviewed.</p>' +
        listPage() +
        statusHelp +
        '</section>'
    }
    $('#personq').oninput = filterList
    $('#line').onchange = filterList
    filterList()
    return
  }
  if (page === 'family') {
    leavePage = mountFamily(id)
    return
  }
  if (page === 'homes') {
    mountAddresses(id)
    return
  }
  if (page === 'globe') {
    leavePage = mountGlobe(...(id || '').split('/'))
    return
  }
  main.innerHTML =
    page === 'home'
      ? home()
      : page === 'stories'
        ? storiesPage()
        : page === 'story'
          ? story(id)
          : page === 'tree'
            ? treePage(id && Object.hasOwn(P, id) ? id : rootId)
            : records()
  if (page === 'tree') {
    if (view === 'cousins') {
      mountCousins()
      return
    }
    if (view !== 'list') {
      linkPassages(main, selected)
      leavePage = mountDiagram()
    }
    if (view === 'list') {
      $('#personq').oninput = filterList
      $('#line').onchange = filterList
      filterList()
    }
  }
  if (page === 'story') {
    linkPassages(main)
    storyIndex(id)
  }
  if (page === 'home') {
    linkPassages(main, rootId)
    if (!isDemo && location.hostname === '127.0.0.1') mountInterview()
  }
  if (page === 'records') {
    $('#rquery').oninput = filterSources
    filterSources()
  }
}
function route() {
  // Native jumps between paragraphs and footnotes keep the same document.
  const anchor = location.hash.startsWith('#bio-') && location.hash.slice(1)
  if (anchor && $('.life-page') && document.getElementById(anchor)) {
    resetPreview()
    document.getElementById(anchor).focus({ preventScroll: true })
    document.getElementById(anchor).scrollIntoView()
    return
  }
  // Keep the chart in place while following a branch on a scrolled page.
  const chart =
    !location.hash.startsWith('#tree/cousins') &&
    location.hash.startsWith('#tree/') &&
    $('.tree-frame')
  const y =
    chart && !expanded && chart.getBoundingClientRect().bottom > 80
      ? Math.min(scrollY, chart.getBoundingClientRect().top + scrollY)
      : 0
  if (!location.hash.startsWith('#tree')) view = 'pedigree'
  if (searchDialog.open) searchDialog.close()
  if (viewer.open) viewer.close()
  render()
  const slug = location.hash.split('/')[2]
  const target = anchor
    ? document.getElementById(anchor)
    : slug && document.getElementById('sec-' + slug)
  if (target) {
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'start' })
  } else window.scrollTo(0, y)
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('button,a')
  if (e.target.tagName === 'DIALOG' && e.target === searchDialog) {
    let r = searchDialog.getBoundingClientRect()
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      searchDialog.close()
  }
  if (!el) return
  let d = el.dataset
  if ('menu' in d) {
    let state = header.classList.toggle('open')
    el.setAttribute('aria-expanded', String(state))
    el.innerHTML = icon(state ? 'close' : 'menu')
    return
  }
  if ('close' in d) {
    el.closest('dialog').close()
    return
  }
  if ('search' in d) {
    header.classList.remove('open')
    $('[data-menu]').innerHTML = icon('menu')
    $('[data-menu]').setAttribute('aria-expanded', 'false')
    search()
    return
  }
  if ('img' in d) {
    viewImg(d.img)
    return
  }
  if ('view' in d) {
    if (view === d.view) return
    if (d.view === 'cousins') {
      location.hash = 'tree/cousins'
      return
    }
    if (view === 'cousins') history.replaceState(null, '', '#tree/' + rootId)
    view = d.view
    render()
    return
  }
  if ('reset' in d && view === 'cousins' && familyViewpoint().id !== rootId) {
    location.hash = 'tree/cousins'
    return
  }
  if ('reset' in d) {
    treeScale = {}
    view = 'pedigree'
    if (location.hash === '#tree/' + rootId) route()
    else location.hash = 'tree/' + rootId
    return
  }
  if (
    el.tagName === 'A' &&
    el.hash &&
    el.getAttribute('href').startsWith('#')
  ) {
    if (el.classList.contains('skip')) {
      e.preventDefault()
      main.setAttribute('tabindex', '-1')
      main.focus()
      return
    }
    header.classList.remove('open')
    if (el.hash.startsWith('#tree') && !el.closest('.treepage'))
      view = 'pedigree'
    if (el.hash.startsWith('#tree') && view === 'list') view = 'pedigree'
    if (el.hash === location.hash) {
      e.preventDefault()
      route()
    }
  }
})
document.addEventListener('keydown', (e) => {
  if (expanded && e.key === 'Escape') {
    document.querySelector('[data-wide]')?.click()
    return
  }
  if (e.key === 'Escape' && header.classList.contains('open'))
    $('[data-menu]').click()
  if (
    (e.key === '/' || (e.key === 'k' && (e.ctrlKey || e.metaKey))) &&
    !$('dialog[open]') &&
    !['INPUT', 'SELECT'].includes(e.target.tagName)
  ) {
    e.preventDefault()
    search()
  }
})
// WebKit restores the top of a reloaded page after the deferred scripts run.
window.addEventListener('pageshow', (e) => {
  if (e.persisted || !location.hash.startsWith('#bio-')) return
  const anchor = location.hash
  document.fonts.ready.then(() =>
    requestAnimationFrame(() => {
      if (location.hash === anchor)
        document.getElementById(anchor.slice(1))?.scrollIntoView()
    }),
  )
})
window.addEventListener('hashchange', route)
route()
