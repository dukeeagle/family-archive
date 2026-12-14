// The scroll port keeps native momentum, scrollbars and trackpad scrolling.
// Only a pinch or an explicit zoom changes scale. The point between the
// fingers stays in the same place as the size of the scrollable area changes.
function zoomControls(tree) {
  return `<div class="zoom-strip">
    <button data-scale="out" aria-label="Zoom out" title="Zoom out (−)">${icon('minus')}</button>
    <button data-scale="reset" aria-label="Reset zoom" title="Reset zoom (0)">100%</button>
    <button data-scale="in" aria-label="Zoom in" title="Zoom in (+)">${icon('plus')}</button>
    <button data-scale="fit" title="Fit everything in view">Fit${tree ? ' all' : ''}</button>
    ${tree ? `<button data-scale="center" title="Center on the selected person">Center</button><button data-wide aria-label="Expand tree" title="Expand tree" aria-pressed="false">${icon('expand')}</button>` : ''}
  </div>`
}
function scaleView(
  host,
  { image = false, overview = false, initial, onScale } = {},
) {
  const port = $('.scroll-view', host),
    pane = port.firstElementChild,
    scene = pane.firstElementChild
  const display = $('[data-scale=reset]', host)
  const abort = new AbortController()
  const listen = (el, type, fn, passive = false) =>
    el.addEventListener(type, fn, { signal: abort.signal, passive })
  let width,
    height,
    scale = 1,
    min,
    max,
    base,
    fit,
    left = 0,
    top = 0,
    vw = 0,
    vh = 0,
    drag,
    pinch,
    ignoreClick = false
  const bounded = (k) => Math.min(max, Math.max(min, k))
  const center = () => ({ x: vw / 2, y: vh / 2 })
  function local(x, y) {
    const r = port.getBoundingClientRect()
    return { x: x - r.left - port.clientLeft, y: y - r.top - port.clientTop }
  }
  const content = (p) => ({
    x: (p.x + port.scrollLeft - left) / scale,
    y: (p.y + port.scrollTop - top) / scale,
  })
  function draw(next, origin, at = center()) {
    scale = bounded(next)
    const w = width * scale,
      h = height * scale
    left = Math.max(0, (vw - w) / 2)
    top = Math.max(0, (vh - h) / 2)
    pane.style.width = Math.ceil(Math.max(vw, w)) + 'px'
    pane.style.height = Math.ceil(Math.max(vh, h)) + 'px'
    scene.style.transform = `translate(${left}px,${top}px) scale(${scale})`
    port.scrollLeft = left + origin.x * scale - at.x
    port.scrollTop = top + origin.y * scale - at.y
    display.textContent = Math.round((scale / base) * 100) + '%'
    $('[data-scale=out]', host).disabled = scale <= min + 0.00001
    $('[data-scale=in]', host).disabled = scale >= max - 0.00001
    onScale?.(scale)
  }
  function selection() {
    const item = $('.chosen', scene)
    if (!item) return { x: width / 2, y: height / 2 }
    const r = item.getBoundingClientRect(),
      box = scene.getBoundingClientRect()
    return {
      x: (r.left + r.width / 2 - box.left) / scale,
      y: (r.top + r.height / 2 - box.top) / scale,
    }
  }
  function focus(next = base) {
    const point = selection()
    if (!overview && width * next <= vw + 1 && height * next <= vh + 1)
      draw(next, { x: width / 2, y: height / 2 })
    else draw(next, point)
  }
  function resize() {
    if (
      !port.isConnected ||
      !port.clientWidth ||
      (image && !scene.naturalWidth)
    )
      return
    const anchor = vw ? content(center()) : null,
      prevFit = scale === fit,
      ratio = scale / (base || 1)
    vw = port.clientWidth
    if (!overview && !image) {
      scene.style.width = Math.max(380, Math.min(vw, 1110)) + 'px'
      scene.classList.toggle('compact', vw < 610)
    }
    width = image ? scene.naturalWidth : scene.offsetWidth
    height = image ? scene.naturalHeight : scene.offsetHeight
    if (!image && !overview)
      port.style.setProperty(
        '--branch-height',
        Math.ceil(height * Math.min(1, vw / width)) + 'px',
      )
    vh = port.clientHeight
    fit = Math.min(vw / width, vh / height)
    base = image ? fit : 1
    min = image ? fit : Math.min(0.5, fit)
    max = image ? Math.max(fit * 6, 2) : 3.5
    const opening = overview
      ? Math.min(1, vw / (scene.querySelector('.mnode').offsetWidth * 2 + 74))
      : Math.min(base, fit)
    if (!anchor) focus(initial ?? opening)
    else if (prevFit) draw(fit, { x: width / 2, y: height / 2 })
    else if (overview || image) draw(base * ratio, anchor)
    else focus(ratio)
  }
  // Reflow changes the height of the same scroll port. Resize after
  // this observer delivery so a rotation cannot trigger a loop in WebKit.
  let frame
  const observer = new ResizeObserver(() => {
    if (port.clientWidth === vw && port.clientHeight === vh) return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(resize)
  })
  observer.observe(port)
  if (image) listen(scene, 'load', resize)
  resize()
  function step(command) {
    if (!vw) return
    if (command === 'fit') draw(fit, { x: width / 2, y: height / 2 })
    else if (command === 'center')
      focus(
        overview ? Math.max(scale, 0.85) : Math.max(scale, Math.min(fit, 1)),
      )
    else if (command === 'reset') focus(base)
    else draw(scale * (command === 'in' ? 1.3 : 1 / 1.3), content(center()))
  }
  for (const button of $$('[data-scale]', host))
    button.onclick = () => step(button.dataset.scale)
  listen(host, 'keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const command = {
      '+': 'in',
      '=': 'in',
      '-': 'out',
      0: 'reset',
      Home: 'center',
    }[e.key]
    if (command) {
      e.preventDefault()
      step(command)
    }
  })
  listen(port, 'wheel', (e) => {
    if (!vw || (!e.ctrlKey && !e.metaKey)) return
    e.preventDefault()
    const at = local(e.clientX, e.clientY)
    draw(
      scale * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.12 : 0.012)),
      content(at),
      at,
    )
  })
  function pair(touches) {
    const [a, b] = touches
    return {
      at: local((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2),
      distance: Math.max(
        1,
        Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
      ),
    }
  }
  listen(port, 'touchstart', (e) => {
    if (e.touches.length === 1) {
      ignoreClick = false
      return
    }
    if (!vw) return
    e.preventDefault()
    const { at, distance } = pair(e.touches)
    pinch = { origin: content(at), scale, distance }
    ignoreClick = true
  })
  listen(port, 'touchmove', (e) => {
    if (!pinch || e.touches.length < 2) return
    e.preventDefault()
    const { at, distance } = pair(e.touches)
    draw((pinch.scale * distance) / pinch.distance, pinch.origin, at)
  })
  for (const type of ['touchend', 'touchcancel'])
    listen(port, type, (e) => {
      if (e.touches.length < 2) pinch = null
    })
  // macOS Safari delivers trackpad pinches as GestureEvents.
  let gesture
  listen(port, 'gesturestart', (e) => {
    e.preventDefault()
    if (!vw || pinch) return
    const at = e.clientX ? local(e.clientX, e.clientY) : center()
    gesture = { scale, at, origin: content(at) }
  })
  listen(port, 'gesturechange', (e) => {
    e.preventDefault()
    if (!pinch && gesture)
      draw(gesture.scale * e.scale, gesture.origin, gesture.at)
  })
  listen(port, 'gestureend', () => (gesture = null))
  listen(port, 'dragstart', (e) => e.preventDefault())
  listen(port, 'pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    ignoreClick = false
    drag = {
      x: e.clientX,
      y: e.clientY,
      sx: port.scrollLeft,
      sy: port.scrollTop,
    }
  })
  listen(port, 'pointermove', (e) => {
    if (!drag || e.pointerType !== 'mouse' || !(e.buttons & 1)) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!ignoreClick && Math.hypot(dx, dy) < 4) return
    if (!ignoreClick) port.setPointerCapture(e.pointerId)
    ignoreClick = true
    port.scrollLeft = drag.sx - dx
    port.scrollTop = drag.sy - dy
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    listen(port, type, () => (drag = null))
  listen(port, 'click', (e) => {
    if (ignoreClick && e.detail) {
      e.preventDefault()
      e.stopPropagation()
      return
    }
    if (!vw || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const at = local(e.clientX, e.clientY)
    if (image) {
      if (scale > fit * 1.02) step('fit')
      else draw(Math.max(fit * 2.5, 1), content(at))
    } else if (overview && scale < 0.4 && e.detail) {
      e.preventDefault()
      e.stopPropagation()
      draw(0.88, content(at))
    }
  })
  if (!image)
    listen(port, 'dblclick', (e) => {
      if (e.target.closest('a')) return
      const at = local(e.clientX, e.clientY)
      draw(scale * 1.6, content(at), at)
    })
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    abort.abort()
  }
}

function node(i) {
  const a = P[i]
  if (!a) return '<div class="node none">Unknown</div>'
  const uncertain = ['Probable', 'Proposed', 'Disputed', 'Lead'].includes(
    a.status,
  )
  const sub =
    a.life && uncertain ? a.life + ' · ' + a.status : a.life || a.status
  const chosen = i === selected
  const full = chosen && view === 'pedigree'
  const photo = view === 'pedigree' && portraitFile(directoryIndex[i])
  return `<a class="node ${chosen ? 'chosen ' : ''}${a.status.split(' ')[0]}" href="${full ? personHref(i) : '#tree/' + i}" ${chosen ? 'aria-current="true"' : ''} draggable="false">${photo ? `<img width="36" height="42" alt="" src="img/${photo}" draggable="false">` : ''}<span>${esc(a.name)}</span><small>${esc(sub)}</small></a>`
}
function pedigree(i) {
  const parents = parentsOf(i).filter((id) => P[id]),
    kids = childIds(i)
  const above = parents
    .map((j) => {
      const grand = parentsOf(j)
      const pair = grand.some((id) => P[id])
        ? `<div class="grand" style="--count:${grand.length}">${grand.map(node).join('')}</div>`
        : '<div class="stopline">Earliest in this branch</div>'
      return `<div class="couple">${pair}${node(j)}</div>`
    })
    .join('')
  return `<div class="familyview" style="--parents:${parents.length};--children:${kids.length};min-width:${Math.max(380, parents.length * 185, kids.length * 113)}px">
  ${above ? `<div class="parentrow ${parents.length === 1 ? 'one' : ''}">${above}</div>` : ''}
  <div class="focal ${!parents.length ? 'single' : ''}">${node(i)}</div>
  ${kids.length ? `<div class="descendants">${kids.map(node).join('')}</div>` : ''}
 </div>`
}

// Walk both directions so collateral relatives and children are selectable too.
// Keep positions stable when the reader changes the selection.
function mapPage() {
  const levels = new Map()
  for (const start of [rootId, ...Object.keys(P)]) {
    if (levels.has(start)) continue
    levels.set(start, 0)
    const queue = [start]
    for (const i of queue) {
      const r = P[i].relations
      for (const [role, delta] of [
        ['Parents', 1],
        ['Children', -1],
        ['Siblings', 0],
        ['Partners', 0],
        ['Marriages', 0],
      ]) {
        for (const j of r[role] || [])
          if (!levels.has(j)) {
            levels.set(j, levels.get(i) + delta)
            queue.push(j)
          }
      }
    }
  }
  const min = Math.min(...levels.values())
  const columns = Array.from(
    { length: Math.max(...levels.values()) - min + 1 },
    () => [],
  )
  const positions = new Map()
  for (const [i, level] of levels) {
    const g = level - min
    positions.set(i, [g, columns[g].length])
    columns[g].push(i)
  }
  const narrow = matchMedia('(max-width: 540px)').matches
  const w = narrow ? 170 : 210,
    h = narrow ? 102 : 86,
    dx = w + (narrow ? 36 : 58),
    dy = h + 19
  const width = (columns.length - 1) * dx + w + 48,
    height = Math.max(...columns.map((c) => c.length)) * dy + 32
  function point(g, k) {
    return [
      24 + g * dx,
      (height - h) / 2 + (k - (columns[g].length - 1) / 2) * dy,
    ]
  }
  const edges = []
  for (const [i, pos] of positions) {
    for (const j of parentsOf(i)) {
      const [sx, sy] = point(...pos),
        [tx, ty] = point(...positions.get(j))
      const x = sx + w,
        y = sy + h / 2,
        b = ty + h / 2
      edges.push(
        `<path d="M${x} ${y} C${x + 32} ${y} ${tx - 32} ${b} ${tx} ${b}"/>`,
      )
    }
  }
  const nodes = columns.flatMap((ids, g) =>
    ids.map((id, k) => {
      const [x, y] = point(g, k)
      return `<div class="mnode" style="left:${x}px;top:${y}px">${node(id)}</div>`
    }),
  )
  return `<div id="canvas" style="--card-w:${w}px;--card-h:${h}px;width:${width}px;height:${height}px"><svg width="${width}" height="${height}" stroke="#879a90" fill="none" stroke-width="1.5" aria-hidden="true">${edges.join('')}</svg>${nodes.join('')}</div>`
}
let treeScale = {},
  expanded = false
function diagram() {
  return `<div class="tree-frame ${view}${expanded ? ' expanded' : ''}">
  <div class="tree-controls">${zoomControls(true)}<small>${view === 'map' ? 'Drag to move' : 'Pinch or drag to explore'}</small></div>
  <div id="viewport" class="scroll-view" tabindex="0" role="region" aria-label="Family tree. Scroll or drag to move. Use plus and minus to zoom, zero to reset."><div id="pane">${view === 'map' ? mapPage() : pedigree(selected)}</div></div>
  <a class="expanded-person" href="${personHref(selected)}">${esc(P[selected].name)} · Full profile ↗</a>
 </div>`
}
function mountDiagram() {
  const host = $('.tree-frame'),
    wide = $('[data-wide]', host)
  const mode = view
  const stop = scaleView(host, {
    overview: mode === 'map',
    initial: treeScale[mode],
    onScale: (s) => (treeScale[mode] = s),
  })
  function toggle(value) {
    expanded = value
    host.classList.toggle('expanded', value)
    wide.title = value ? 'Exit expanded view' : 'Expand tree'
    wide.setAttribute('aria-label', wide.title)
    wide.setAttribute('aria-pressed', String(value))
    wide.innerHTML = icon(value ? 'close' : 'expand')
    for (const element of $$(
      '.sectiontitle,.tabs,.quick,#profile,.tree-notes,.guide,body > header,body > footer,.skip',
    ))
      element.inert = value
    document.body.classList.toggle('wide-tree', value)
  }
  function escape(e) {
    if (!expanded) return
    if (e.key === 'Escape') {
      toggle(false)
      wide.focus()
    }
    if (e.key === '/') e.stopPropagation()
  }
  toggle(expanded)
  wide.onclick = () => toggle(!expanded)
  host.addEventListener('keydown', escape)
  if (expanded) $('#viewport').focus({ preventScroll: true })
  return () => {
    stop()
    for (const el of $$('.skip,body > header,body > footer')) el.inert = false
    document.body.classList.remove('wide-tree')
  }
}
let stopImage
function viewImg(id) {
  stopImage?.()
  const [t, k] = gallery[id]
  const owner = Object.values(directoryIndex).find((p) =>
    p.photos?.includes(id),
  )
  const profile = owner ? personAnchor(owner.id, 'Profile') : ''
  viewer.innerHTML = `<div class="viewtop"><button data-close aria-label="Close">${icon('close')}</button><span>${esc(t)}</span>${profile}${external(k, 'Source')}${zoomControls(false)}</div><div class="lightbox scroll-view" tabindex="0" role="region" aria-label="Image. Pinch, or use plus and minus to zoom."><div><img alt="${esc(t)}" src="img/${id}" draggable="false"></div></div>`
  if (!viewer.open) viewer.showModal()
  stopImage = scaleView(viewer, { image: true })
  viewer.onclose = () => {
    stopImage?.()
    stopImage = null
  }
}

// The cousins view and the profile's Family section read the same relationships.
function canViewFamily(a) {
  return Boolean(P[a.id])
}
function familyShortName(a) {
  return a.short || a.name
}
function cousinsPath(a) {
  return 'tree/cousins' + (a.id === rootId ? '' : '/' + a.slug)
}
function kinSections(a) {
  const rel = familyGroups(a)
  const rows = []
  const add = (role, ids) => {
    if (ids?.length) rows.push([role, ids])
  }
  add('First cousins', rel['First cousins'])
  add('Siblings', rel.Siblings)
  add('Partners', rel.Partners)
  add('Spouse', rel.Marriages)
  add('Children', rel.Children)
  add('Parents', rel.Parents)
  add('Aunts and uncles', rel['Aunts and uncles'])
  add('Nieces and nephews', rel['Nieces and nephews'])
  add('Grandchildren', rel.Grandchildren)
  add('Grandparents', rel.Grandparents)
  add('Other parent in tree', rel['Other parent in tree'])
  // Bring the next generation into reach even when no cousin is indexed.
  const parentsCousins = (rel.Parents || []).flatMap(
    (id) => familyGroups(directoryIndex[id])['First cousins'] || [],
  )
  add('Parents’ first cousins', [...new Set(parentsCousins)])
  const inLaws = (rel.Marriages || []).flatMap(
    (id) => immediateFamily(directoryIndex[id]).Siblings || [],
  )
  add('Spouse’s siblings', [...new Set(inLaws)])
  return rows
}
function relativeLabel(person) {
  const from = familyViewpoint()
  if (person === from) return 'Starting person'
  const role = kinSections(from).find(([, ids]) => ids.includes(person.id))?.[0]
  const terms = {
    'First cousins': 'first cousin',
    Siblings: 'sibling',
    Parents: 'parent',
    Partners: 'partner',
    Spouse: 'spouse',
    Children: 'child',
    Grandparents: 'grandparent',
    Grandchildren: 'grandchild',
    'Aunts and uncles': 'aunt or uncle',
    'Nieces and nephews': 'niece or nephew',
    'Spouse’s siblings': 'sibling-in-law',
    'Parents’ first cousins': 'first cousin once removed',
  }
  const label = terms[role]
  if (label) return familyShortName(from) + '’s ' + label
  const path = ancestors(person.id)
  if (from.id === rootId && path.length >= 4)
    return (
      familyShortName(from) +
      '’s ' +
      'great-'.repeat(path.length - 3) +
      'grandparent'
    )
  return ''
}
function familyReturn() {
  const from = familyViewpoint()
  if (from.id === rootId) return ''
  return `<a class="kin-return" href="#${cousinsPath(from)}">‹ ${esc(familyShortName(from))}’s family</a>`
}
function cousinsPage() {
  if (location.hash === '#tree/cousins/compare') return friendPage()
  const from = familyViewpoint()
  const options = [...bySlug.values()]
    .filter(canViewFamily)
    .sort((a, b) => a.name.localeCompare(b.name))
  const choose = options
    .map(
      (a) =>
        `<option value="${a.slug}"${a === from ? ' selected' : ''}>${esc(a.name)}</option>`,
    )
    .join('')
  const relatives = kinSections(from)
  function entry(id) {
    const a = directoryIndex[id]
    const photo = portraitFile(a)
    const status = profileStatus(a)
    const flag = [
      'Disputed',
      'Proposed',
      'Lead',
      'Probable',
      'Tree lead',
    ].includes(status)
    const name = a.name
    return `<li>
      <a class="kin-profile" href="${personHref(id)}">${photo ? `<img src="img/${photo}" width="36" height="40" alt="">` : ''}<span>${esc(name)}${flag ? ` <small>· ${esc(status)}</small>` : ''}</span></a>
      <a class="kin-switch" href="#${cousinsPath(a)}" aria-label="View as ${esc(a.name)}">View as <span aria-hidden="true">→</span></a>
    </li>`
  }
  const groups = relatives.map(
    ([role, ids]) =>
      `<section class="kin-group"><h2>${esc(role)} <small>${ids.length}</small></h2><ul>${ids.map(entry).join('')}</ul></section>`,
  )
  return `<div class="kin-view">
    <div class="kin-toolbar"><label for="kin-person">View as</label><select id="kin-person">${choose}</select>
    <button id="kin-copy" class="uline">Copy link</button></div>
    <div class="kin-intro"><h2>${esc(familyShortName(from))}’s family</h2><a class="uline" href="${personHref(from.id)}">Full profile ↗</a></div>
    <a class="friend-link action" href="#tree/cousins/compare">Compare a friend</a><div class="kin-list">${groups.join('')}</div>
    <p class="kin-foot">These are the relatives linked so far. A name opens a profile. “View as” shows that person’s family.</p>
  </div>`
}
function mountCousins() {
  if ($('#friend-form')) return mountFriend()
  const from = familyViewpoint()
  document.title = familyShortName(from) + '’s family · ' + archiveTitle
  const select = $('#kin-person')
  select.onchange = () => {
    location.hash = cousinsPath(bySlug.get(select.value))
  }
  const copy = $('#kin-copy')
  copy.onclick = async () => {
    const url = location.origin + '/#' + cousinsPath(from)
    try {
      await navigator.clipboard.writeText(url)
      copy.textContent = 'Copied'
      setTimeout(() => {
        copy.textContent = 'Copy link'
      }, 1600)
    } catch {
      window.prompt('Copy this family link', url)
    }
  }
}
