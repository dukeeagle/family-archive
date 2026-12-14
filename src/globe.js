import {
  geoInterpolate,
  geoOrthographic,
  geoPath,
  geoGraticule10,
  geoDistance,
  geoCircle,
} from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import world from 'world-atlas/countries-50m.json'
import simple from 'world-atlas/land-110m.json'
import localWater from './local-water.json'
import lakes from './lakes.json'
import rivers from './rivers.json'

const land = feature(world, world.objects.land),
  coarse = feature(simple, simple.objects.land)
const borders = mesh(world, world.objects.countries, (a, b) => a !== b)
const grid = geoGraticule10(),
  sphere = { type: 'Sphere' }
const coord = (e) => [e.lon, e.lat]
const byName = (id) => directoryIndex[id].name
const peopleIds = [...new Set(atlas.events.map((e) => String(e.id)))].sort(
  (a, b) => byName(a).localeCompare(byName(b)),
)
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const palette = [
  '#f3007b',
  '#008ca5',
  '#ed6009',
  '#8230da',
  '#1749c9',
  '#8e1946',
]
const colors = Object.fromEntries(
  branches.map((name, i) => [name, palette[i % palette.length]]),
)
const color = (e) => colors[branch(e.id)] || '#c3126b'
const option = (value, text) =>
  `<option value="${esc(value)}">${esc(text)}</option>`
const focusIds = featured.filter((i) => peopleIds.includes(i))
function html() {
  return `<div class="map-heading"><h1>Family migrations</h1>
     <select id="who" aria-label="Family or person"><option value="">All families</option>
     <optgroup label="Branches">${Object.keys(colors)
       .map((b) => option(b, b + ' family'))
       .join('')}</optgroup>
     <optgroup label="Featured">${focusIds.map((id) => option(id, byName(id))).join('')}</optgroup>
     <optgroup label="People">${peopleIds
       .filter((id) => !focusIds.includes(id))
       .map((id) =>
         option(
           id,
           byName(id) +
             (profileDates(directoryIndex[id])
               ? ' · ' + profileDates(directoryIndex[id])
               : ''),
         ),
       )
       .join('')}</optgroup></select></div>
  <section class="atlas" aria-label="Family migrations">
  <div class="ocean">
   <div class="earth"><canvas aria-label="Drag or use arrow keys to rotate. Pinch, hold Ctrl while scrolling, or press plus or minus to zoom." tabindex="0"></canvas>
    <div class="earthtools">
     <button aria-label="Zoom in" data-zoom-map="in">${icon('plus')}</button><button aria-label="Zoom out" data-zoom-map="out">${icon('minus')}</button>
     <button aria-label="Fit places" data-zoom-map="fit">${icon('expand')}</button>
    </div>
    <div class="legend">${Object.entries(colors)
      .map(([k, c]) => `<span style="--dot:${c}">${esc(k)}</span>`)
      .join('')}</div>
    <div class="maplabel" hidden></div>
   </div>
   <div class="timebox"><div class="timebar"><output for="year"></output><div id="stamp"></div>
    <button id="prev" aria-label="Previous record"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="m12 4-6 6 6 6"/></svg></button><button id="play" aria-label="Play timeline"></button><button id="next" aria-label="Next record"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="m8 4 6 6-6 6"/></svg></button></div>
    <div class="rail"><div class="bars"></div><input id="year" type="range" aria-label="Year"></div><div class="years"></div>
   </div>
  </div>
  <div class="ledger">
    <div class="ledgerhead">
     <div class="eventtabs" aria-label="Event type"><button data-scope="all">All events</button><button data-scope="homes">Addresses & regions</button></div>
     <div id="evidence"></div>
    </div>
    <div class="ledgerlist" tabindex="0" aria-label="Dated places"></div>
  </div>
 </section>
 <details class="mapkey"><summary>Dates, routes and sources</summary>
 <p>The globe accumulates records through the selected year. Solid dots mark recent entries. The bars count records by period. Rings indicate regions. Pins use town centers, even when a street address survives. Lines connect places recorded for one person. The borders are modern. The route between them is unknown.</p>
 <p>A mailing address may differ from a home. Undated observations stay off the timeline.</p>
 <p>Opening an individual timeline also shows that person’s unverified records. <label><input type="checkbox" id="leads"> Include unverified events</label> A place in the archive can belong to a proposed relative.</p>
 <p>Natural Earth · U.S. Census Bureau TIGER/Line 2024 · <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">© GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · <a href="map-credits.txt">Map credits</a></p>
 </details>`
}
function mount(start, startYear, ordinal) {
  main.innerHTML = html()
  const canvas = $('.earth canvas'),
    box = $('.earth'),
    ctx = canvas.getContext('2d'),
    cache = document.createElement('canvas')
  const base = cache.getContext('2d'),
    projection = geoOrthographic().precision(0.45)
  const list = $('.ledgerlist'),
    who = $('#who'),
    slider = $('#year'),
    play = $('#play'),
    label = $('.maplabel')
  let picked,
    rows = [],
    seen = [],
    scope = 'all',
    year,
    lo,
    hi,
    interval,
    lon = -43,
    lat = 37,
    zoom = 1,
    w,
    h,
    scale,
    drag,
    frame,
    visible = [],
    last = '',
    dead = false
  who.value =
    peopleIds.includes(start) || Object.hasOwn(colors, start) ? start : ''
  const radius = () => Math.min(w * 0.45, h * 0.435) * zoom
  const atlasLabels = [
    [-35, 17, 'Atlantic Ocean'],
    [-143, 16, 'Pacific Ocean'],
    [164, -12, 'Pacific Ocean'],
    [75, -19, 'Indian Ocean'],
    [-61, -11, 'South America'],
    [16, 17, 'Africa'],
    [91, 43, 'Asia'],
    [135, -25, 'Australia'],
    [29, 53, 'Europe'],
    [-108, 58, 'Canada'],
    [-104, 35, 'United States'],
    [-42, 74, 'Greenland'],
  ]
  function drawBase() {
    const key = [lon, lat, zoom, w, h, !!drag].join()
    if (key === last) return
    last = key
    const R = radius(),
      x = w / 2,
      y = h * 0.54
    projection
      .translate([x, y])
      .rotate([-lon, -lat])
      .scale(R)
      .clipExtent([
        [0, 0],
        [w, h],
      ])
    const path = geoPath(projection, base)
    function paint(shape, fill, line, size) {
      base.beginPath()
      path(shape)
      if (fill) {
        base.fillStyle = fill
        base.fill()
      }
      if (line) {
        base.strokeStyle = line
        base.lineWidth = size
        base.stroke()
      }
    }
    base.clearRect(0, 0, w, h)
    base.save()
    const sea = base.createRadialGradient(
      x - 0.35 * R,
      y - 0.55 * R,
      0,
      x,
      y,
      R,
    )
    sea.addColorStop(0, '#ffffff')
    sea.addColorStop(0.55, '#edf3ff')
    sea.addColorStop(0.86, '#d3dbff')
    sea.addColorStop(1, '#888fe7')
    paint(sphere, sea, '#8e95e4', 1)
    paint(grid, null, '#5c6de04d', 0.65)
    const quick = drag && zoom < 3
    const coast = quick ? coarse : land
    const ink = base.createLinearGradient(x - R, y - R, x + R, y + R)
    ink.addColorStop(0, '#65caff')
    ink.addColorStop(0.32, '#3031fc')
    ink.addColorStop(0.64, '#1717d9')
    ink.addColorStop(1, '#100e76')
    // Lighten the land as the view closes in on individual towns.
    base.globalAlpha = clamp(3 / zoom, 0.16, 1)
    paint(coast, ink, '#1416c9', 0.65)
    base.globalAlpha = 1
    if (!quick) {
      paint(borders, null, '#abb6ffad', 0.65)
      if (zoom > 8 && Math.abs(lon + 92) < 14 && Math.abs(lat - 45) < 11)
        paint(localWater, '#f1f6ff')
      paint(lakes, '#e6edff')
      paint(rivers, null, '#9dccffbb', Math.min(1.2, 0.4 * zoom))
    }
    const shade = base.createRadialGradient(x, y, R * 0.82, x, y, R)
    shade.addColorStop(0, '#2021c000')
    shade.addColorStop(0.75, '#2922c635')
    shade.addColorStop(0.94, '#e4ebff99')
    shade.addColorStop(1, '#9197f869')
    paint(sphere, shade, '#8b90d9', 0.9)
    if (zoom <= 1.04) {
      base.beginPath()
      base.arc(x, y, R + 4, 0, 2 * Math.PI)
      base.lineWidth = 0.6
      base.strokeStyle = '#c0c6ff'
      base.stroke()
    }
    base.restore()
  }
  function letterMap() {
    if (drag || zoom > 6) return
    const used = []
    ctx.save()
    ctx.textAlign = 'center'
    for (const [lng, latitude, name] of atlasLabels) {
      const water = name.endsWith('Ocean')
      const point = [lng, latitude]
      if (geoDistance(point, [lon, lat]) > 1.17) continue
      const [x, y] = projection(point)
      const size = clamp(w / 38, 11, 14)
      ctx.font = (water ? 'italic ' : '') + size + 'px Georgia, serif'
      const half = ctx.measureText(name).width / 2
      if (
        x < half + 8 ||
        x + half > w - 8 ||
        y < 48 ||
        y > h - 14 ||
        Math.hypot(Math.abs(x - w / 2) + half, y - h * 0.54) > radius() - 6 ||
        used.some(
          ([a, b, c]) => Math.abs(x - a) < half + c + 6 && Math.abs(y - b) < 20,
        ) ||
        visible.some(
          (p) => Math.abs(x - p.x) < half + 7 && Math.abs(y - p.y) < 18,
        )
      )
        continue
      ctx.lineJoin = 'round'
      ctx.lineWidth = 2.5
      ctx.strokeStyle = water ? '#ffffffbf' : '#131583b8'
      ctx.strokeText(name, x, y)
      ctx.fillStyle = water ? '#434792' : '#ffffff'
      ctx.fillText(name, x, y)
      used.push([x, y, half])
    }
    ctx.restore()
  }
  function draw() {
    if (dead || !w) return
    drawBase()
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(cache, 0, 0, w, h)
    const path = geoPath(projection, ctx),
      prior = new Map(),
      track = new Map()
    visible = []
    for (const e of seen) {
      if (
        e.precision !== 'town' ||
        e.lead ||
        e.memory ||
        !['Residence', 'Birth', 'Arrival', 'Death', 'Baptism'].includes(e.kind)
      )
        continue
      const prev = prior.get(e.id)
      if (
        prev &&
        geoDistance(coord(prev), coord(e)) > 0.0005 &&
        (who.value == e.id ||
          e.year >= year - 125 ||
          geoDistance(coord(prev), coord(e)) > 0.4 ||
          e.id === picked?.id)
      ) {
        const key = [prev.lon, prev.lat, e.lon, e.lat, color(e)].join()
        if (!track.has(key) || e.id === picked?.id) track.set(key, [prev, e])
      }
      prior.set(e.id, e)
    }
    for (const [a, b] of track.values()) {
      const active = b.id === picked?.id
      ctx.beginPath()
      path({ type: 'LineString', coordinates: [coord(a), coord(b)] })
      ctx.globalAlpha = active ? 1 : 0.6
      if (active) {
        ctx.strokeStyle = '#ffffffde'
        ctx.lineWidth = 4
        ctx.stroke()
      }
      ctx.strokeStyle = color(b)
      ctx.lineWidth = active ? 2.1 : 1.1
      ctx.stroke()
      if (active && movement < 1 && b === picked) {
        const point = geoInterpolate(coord(a), coord(b))(movement)
        if (geoDistance(point, [lon, lat]) < 1.56) {
          const [x, y] = projection(point)
          ctx.beginPath()
          ctx.arc(x, y, 5, 0, 7)
          ctx.fillStyle = '#fff'
          ctx.fill()
          ctx.stroke()
        }
      }
    }
    ctx.globalAlpha = 1
    // Keep all events selectable, but ink each overlapping pin just once.
    const pins = new Map()
    for (const e of seen) {
      const c = coord(e)
      if (geoDistance(c, [lon, lat]) > 1.57) continue
      const [x, y] = projection(c)
      if (x < 0 || x > w || y < 0 || y > h) continue
      const pin = { x, y, e }
      visible.push(pin)
      pins.set(Math.round(x / 3) + ',' + Math.round(y / 3), pin)
    }
    letterMap()
    for (const { x, y, e } of pins.values()) {
      const current = e === picked,
        old = e.year < year - 25 && !(e.until >= year) && !current
      if (
        e.kind === 'Region' &&
        (current || who.value == e.id || e.until >= year)
      ) {
        ctx.beginPath()
        path(geoCircle().center(coord(e)).radius(0.45)())
        ctx.fillStyle = color(e) + '40'
        ctx.fill()
        ctx.strokeStyle = color(e)
        ctx.lineWidth = 1
        ctx.stroke()
      }
      ctx.globalAlpha = old ? 0.72 : 1
      ctx.beginPath()
      ctx.arc(x, y, old ? 2.4 : 3.8, 0, 2 * Math.PI)
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 1.1
      ctx.fillStyle = color(e)
      ctx.fill()
      ctx.stroke()
      if (e.precision !== 'town' && !old) {
        ctx.beginPath()
        ctx.arc(x, y, 8, 0, 7)
        ctx.strokeStyle = '#11113cbb'
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    if (!drag && who.value && !(who.value in colors) && zoom > 2) {
      const active = visible.find((p) => p.e === picked)
      const used = active
        ? [
            [active.x, active.y],
            [active.x, active.y - 32],
          ]
        : []
      const labeled = new Set(active ? [active.e.place.split(',')[0]] : [])
      for (const p of visible.slice().reverse()) {
        if (
          p.e === picked ||
          p.e.place === picked?.place ||
          (p.e.precision !== 'town' && p.e.kind !== 'Region')
        )
          continue
        const name = p.e.place.split(',')[0]
        if (labeled.has(name)) continue
        const vacant = (x, y) =>
          x > 36 &&
          x < w - 36 &&
          y > 24 &&
          y < h - 5 &&
          !used.some(
            ([x0, y0]) => Math.abs(x - x0) < 91 && Math.abs(y - y0) < 22,
          )
        let x = p.x,
          y = p.y + 22
        if (!vacant(x, y)) {
          if (p.e.kind !== 'Residence') continue
          const offset = p.x < active?.x ? -1 : 1
          const fallback = [
            [x, p.y - 16],
            [x + 95 * offset, p.y + 3],
            [x - 95 * offset, p.y + 3],
          ].find((pos) => vacant(...pos))
          if (!fallback) continue
          ;[x, y] = fallback
          if (x !== p.x) {
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(x + Math.sign(p.x - x) * 32, y - 4)
            ctx.lineWidth = 1
            ctx.strokeStyle = '#363985'
            ctx.stroke()
          }
        }
        labeled.add(name)
        ctx.font = 'bold 13px DM, sans-serif'
        ctx.textAlign = 'center'
        ctx.lineWidth = 3
        ctx.strokeStyle = '#ffffff'
        ctx.fillStyle = '#161747'
        ctx.strokeText(name, x, y)
        ctx.fillText(name, x, y)
        used.push([x, y])
      }
    }
    const hit = visible.find((p) => p.e === picked)
    if (hit) {
      ctx.beginPath()
      ctx.arc(hit.x, hit.y, 6, 0, 7)
      ctx.fillStyle = color(picked)
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = '#fff'
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(hit.x, hit.y, 9.5, 0, 7)
      ctx.strokeStyle = color(picked)
      ctx.lineWidth = 1.3
      ctx.stroke()
    }
    showLabel(hit)
  }
  function showLabel(p) {
    label.hidden = !p
    if (!p) return
    const name = p.e.place.split(',')[0]
    if (label.textContent !== name) label.textContent = name
    label.style.left = clamp(p.x, 90, w - 90) + 'px'
    label.style.top = (p.y < 60 ? p.y + 19 : p.y - 49) + 'px'
  }
  function fit() {
    lon = rows.at(-1)?.lon ?? 0
    lat = rows.at(-1)?.lat ?? 20
    zoom = 1
    if (who.value && !(who.value in colors) && rows.length) {
      const xs = rows.map((e) => e.lon),
        ys = rows.map((e) => e.lat)
      lon = (Math.min(...xs) + Math.max(...xs)) / 2
      lat = (Math.min(...ys) + Math.max(...ys)) / 2
      const angle = Math.max(
        ...rows.map((e) => geoDistance(coord(e), [lon, lat])),
      )
      zoom = clamp(0.69 / Math.max(0.001, Math.sin(angle)), 1, 70)
    }
    draw()
  }
  function resize() {
    w = box.clientWidth
    h = box.clientHeight
    scale = Math.min(devicePixelRatio, 2)
    for (const c of [canvas, cache]) {
      c.width = Math.round(w * scale)
      c.height = Math.round(h * scale)
      c.getContext('2d').scale(scale, scale)
    }
    last = ''
    draw()
  }
  const observer = new ResizeObserver(resize)
  function pause() {
    clearInterval(interval)
    interval = null
    play.innerHTML =
      '<svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M4 2L18 10 4 18Z"/></svg>'
    play.setAttribute('aria-label', 'Play timeline')
  }
  let movement = 1,
    motionFrame
  function show(next, choice) {
    const previous = picked
    cancelAnimationFrame(motionFrame)
    movement = 1
    $('#evidence').scrollTop = 0
    year = clamp(+next, lo, hi)
    seen = rows.filter((e) => e.year <= year)
    picked = choice || seen.at(-1)
    slider.value = year
    $('.timebar output').textContent =
      picked?.until && picked?.kind === 'Region' && who.value == picked.id
        ? picked.year + 's'
        : year
    $('#stamp').textContent = picked
      ? picked.place.split(',')[0] + ' · ' + picked.date
      : ''
    $('.rail').style.setProperty(
      '--through',
      (100 * (year - lo)) / (hi - lo) + '%',
    )
    const index = rows.indexOf(picked)
    $('#prev').disabled = index <= 0
    $('#next').disabled = index >= rows.length - 1
    list.querySelector('[aria-current]')?.removeAttribute('aria-current')
    if (picked) {
      const row = list.children[index]
      row.setAttribute('aria-current', 'true')
      list.scrollTop = row.offsetTop
      const e = picked
      const badgeText =
        e.evidence ||
        (e.lead ? 'Tree lead' : e.memory ? 'Family account' : 'Source record')
      $('#evidence').innerHTML =
        `<div class="detailtop"><span>${esc(e.date)} · ${esc(e.kind)}</span><span>${esc(badgeText)}</span></div>
    <h2>${esc(e.place)}</h2><div class="detailname">${personAnchor(e.id, byName(e.id) + ' ↗')}
    ${e.scan ? `<button class="uline" data-img="${e.scan}">View scan</button>` : ''}</div>
    <p>${esc(e.note)}</p>${refs(e.refs)}`
      if (
        previous !== picked &&
        previous?.id === picked.id &&
        previous.year <= picked.year &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        const begin = performance.now()
        function animate(now) {
          movement = clamp((now - begin) / 900, 0, 1)
          draw()
          if (movement < 1) motionFrame = requestAnimationFrame(animate)
        }
        motionFrame = requestAnimationFrame(animate)
      }
      if (geoDistance([lon, lat], coord(picked)) > 1.39 / zoom) {
        lon = picked.lon
        lat = picked.lat
      }
    } else
      $('#evidence').innerHTML =
        '<p>No mapped records yet. Add a year and town coordinates to a place in your archive.</p>'
    draw()
  }
  function refresh(initial = false) {
    pause()
    const f = who.value
    rows = atlas.events.filter(
      (e) =>
        (!f || String(e.id) === f || branch(e.id) === f) &&
        (!e.lead || $('#leads').checked || String(e.id) === f) &&
        (scope === 'all' || e.address),
    )
    lo = rows[0]?.year || new Date().getFullYear() - 1
    hi = Math.max(lo + 1, ...rows.map((e) => e.until || e.year))
    slider.min = lo
    slider.max = hi
    const bins = Array(90).fill(0)
    for (const e of rows) bins[Math.floor(((e.year - lo) / (hi - lo)) * 89)]++
    $('.bars').innerHTML = bins
      .map(
        (n) =>
          `<i style="height:${Math.sqrt(n / Math.max(1, ...bins)) * 100}%"></i>`,
      )
      .join('')
    $('.years').innerHTML = [
      lo,
      ...[0.25, 0.5, 0.75]
        .filter((x) => hi - lo > 5)
        .map((x) => Math.round(lo + (hi - lo) * x)),
      hi,
    ]
      .map((t) => `<span>${t}</span>`)
      .join('')
    list.innerHTML = rows
      .map(
        (e, i) =>
          `<button data-pick="${i}"><time>${e.until ? esc(e.date.split(' ')[0]) : e.year}</time><span>${esc(e.place)}<small>${esc(byName(e.id))} · ${esc(e.kind)}${e.lead ? ' · Lead' : ''}</small></span></button>`,
      )
      .join('')
    for (const el of $$('[data-scope]'))
      el.setAttribute('aria-pressed', el.dataset.scope === scope)
    for (const el of [slider, play]) el.disabled = rows.length < 2
    fit()

    const atYear = rows.filter((e) => e.year === Number(startYear))
    const linked =
      initial &&
      (atYear[Number(ordinal)] || atYear.find((e) => e.kind === 'Residence'))
    if (linked) return show(linked.year, linked)
    show(hi)
  }
  function choose(e) {
    if (!e) return
    pause()
    show(e.year, e)
  }
  function step(delta) {
    choose(rows[rows.indexOf(picked) + delta])
  }
  $('#prev').onclick = () => step(-1)
  $('#next').onclick = () => step(1)
  play.onclick = () => {
    if (interval) return pause()
    if (picked === rows.at(-1)) show(lo, rows[0])
    play.textContent = 'Ⅱ'
    play.setAttribute('aria-label', 'Pause timeline')
    interval = setInterval(
      () => {
        const next = rows[rows.indexOf(picked) + 1]
        if (!next) return pause()
        show(next.year, rows.length < 35 ? next : null)
        if (picked === rows.at(-1)) pause()
      },
      rows.length < 35 ? 1500 : 550,
    )
  }
  slider.oninput = () => {
    pause()
    show(slider.value)
  }
  list.onclick = (e) => {
    const el = e.target.closest('button')
    if (el) choose(rows[el.dataset.pick])
  }
  who.onchange = () => {
    scope = 'all'
    history.replaceState(null, '', who.value ? '#globe/' + who.value : '#globe')
    refresh()
  }
  $('#leads').onchange = () => refresh()
  for (const el of $$('[data-scope]'))
    el.onclick = () => {
      scope = el.dataset.scope
      refresh()
    }
  function magnify(by) {
    if (by > 1 && zoom <= 1.01 && picked) {
      lon = picked.lon
      lat = picked.lat
    }
    zoom = clamp(zoom * by, 0.67, 320)
    draw()
  }
  for (const el of $$('[data-zoom-map]'))
    el.onclick = () => {
      const dir = el.dataset.zoomMap
      if (dir === 'fit') fit()
      else magnify(dir === 'in' ? 2 : 0.5)
    }
  function nearest(evt) {
    const r = canvas.getBoundingClientRect()
    let best,
      dist = 16
    for (const p of visible) {
      const d = Math.hypot(p.x - evt.clientX + r.x, p.y - evt.clientY + r.y)
      if (d <= dist) {
        best = p
        dist = d
      }
    }
    return best
  }
  // Measure the gesture from the globe centre. Moving its midpoint rotates
  // the globe, while changing its span zooms toward the place under it.
  const pointers = new Map()
  let tap, safariScale
  function gesture(a, b = a) {
    const r = canvas.getBoundingClientRect()
    return {
      x: (a.clientX + b.clientX) / 2 - r.left - w / 2,
      y: (a.clientY + b.clientY) / 2 - r.top - h * 0.54,
      span: Math.max(
        1,
        Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
      ),
    }
  }
  function transform(from, to, by) {
    const before = radius()
    zoom = clamp(zoom * by, 0.67, 320)
    const after = radius(),
      degrees = 180 / Math.PI
    lon +=
      ((from.x / before - to.x / after) * degrees) /
      Math.max(0.3, Math.cos(lat / degrees))
    lat = clamp(lat + (to.y / after - from.y / before) * degrees, -88, 88)
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        draw()
      })
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || pointers.size === 2) return
    pause()
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    drag = gesture(...pointers.values())
    tap = pointers.size === 1 ? drag : null
  }
  canvas.onpointermove = (e) => {
    if (!drag) {
      const p = nearest(e)
      canvas.style.cursor = p ? 'pointer' : 'grab'
      showLabel(p || visible.find((p) => p.e === picked))
      return
    }
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, e)
    const next = gesture(...pointers.values())
    if (tap && Math.hypot(tap.x - next.x, tap.y - next.y) < 5) return
    tap = null
    transform(drag, next, next.span / drag.span)
    drag = next
  }
  function release(e) {
    if (!pointers.delete(e.pointerId)) return
    // Rebase the remaining finger so lifting one never jumps or selects a pin.
    drag = pointers.size ? gesture(...pointers.values()) : null
    if (tap && e.type === 'pointerup') choose(nearest(e)?.e)
    tap = null
    if (!frame) draw()
  }
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      release
  function zoomAt(e, by) {
    if (interval) pause()
    const point = gesture(e)
    transform(point, point, by)
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      if (!safariScale && !drag)
        zoomAt(e, Math.exp(-e.deltaY * (e.deltaMode ? 0.16 : 0.01)))
    },
    { passive: false },
  )
  // Safari on macOS reports trackpad pinches as gestures. Touchscreens
  // already deliver both fingers through Pointer Events.
  canvas.addEventListener('gesturestart', (e) => {
    e.preventDefault()
    safariScale = e.scale
  })
  canvas.addEventListener('gesturechange', (e) => {
    e.preventDefault()
    if (safariScale && !drag) zoomAt(e, e.scale / safariScale)
    safariScale = e.scale
  })
  canvas.addEventListener('gestureend', () => {
    safariScale = null
  })
  canvas.onpointerleave = () => showLabel(visible.find((p) => p.e === picked))
  canvas.onkeydown = (e) => {
    if (
      ![
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        '+',
        '-',
        '=',
      ].includes(e.key)
    )
      return
    e.preventDefault()
    if (e.key.length === 1) return magnify(e.key === '-' ? 0.5 : 2)
    lon += ({ ArrowLeft: -10, ArrowRight: 10 }[e.key] || 0) / zoom
    lat = clamp(
      lat + ({ ArrowUp: 10, ArrowDown: -10 }[e.key] || 0) / zoom,
      -88,
      88,
    )
    draw()
  }
  observer.observe(box)
  resize()
  refresh(true)
  return () => {
    dead = true
    observer.disconnect()
    cancelAnimationFrame(frame)
    cancelAnimationFrame(motionFrame)
    clearInterval(interval)
  }
}
window.mountGlobe = mount
