// The family link is a bearer secret. Its fragment never belongs in a request.
function mountFamily(fragment, chartsOnly = false) {
  if (fragment) history.replaceState(null, '', '#family')
  const session = new AbortController()
  let alive = true,
    key,
    objectURL,
    selected = 0
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  async function read(id) {
    const response = await fetch('sealed/' + id + '.bin', {
      signal: session.signal,
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
    })
    if (!response.ok) throw Error('File unavailable')
    const body = new Uint8Array(await response.arrayBuffer())
    return crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: body.subarray(0, 12),
        additionalData: encoder.encode(id),
      },
      key,
      body.subarray(12),
    )
  }
  function closeFile() {
    selected++
    if (objectURL) URL.revokeObjectURL(objectURL)
    objectURL = null
    const dialog = $('#family-file')
    if (dialog) {
      dialog.close()
      dialog.replaceChildren()
    }
  }
  function dispose() {
    alive = false
    session.abort()
    closeFile()
    for (const canvas of $$('.family-portraits canvas')) canvas.width = 0
    key = null
    main.replaceChildren()
    window.removeEventListener('pagehide', lock)
  }
  function lock() {
    // Rendering this route again disposes the old session.
    route()
  }
  window.addEventListener('pagehide', lock)
  async function preview(file, subject) {
    closeFile()
    const request = selected
    const dialog = $('#family-file')
    dialog.innerHTML = `<div class="dialogtop"><h2>${esc(subject || file.title)}</h2><button aria-label="Close file">${icon('close')}</button></div>
      <div class="family-preview"><p role="status">Opening file…</p></div>`
    $('button', dialog).onclick = closeFile
    dialog.oncancel = closeFile
    dialog.showModal()
    const body = $('.family-preview', dialog)
    try {
      const content = await read(file.id)
      if (!alive || request !== selected) return
      const ext = file.file.split('.').pop().toLowerCase()
      const type =
        {
          png: 'image/png',
          jpg: 'image/jpeg',
          webp: 'image/webp',
          jpeg: 'image/jpeg',
          pdf: 'application/pdf',
        }[ext] || 'text/plain;charset=utf-8'
      objectURL = URL.createObjectURL(new Blob([content], { type }))
      const actions = `<a class="uline" download="${esc(file.file)}" href="${objectURL}">Save a copy</a>`
      if (type.startsWith('image/')) {
        body.innerHTML = `<img alt="${esc(file.title)}" src="${objectURL}">${file.caption ? '<p>Family labels · ' + esc(file.caption) + '</p>' : ''}${actions}`
      } else if (ext === 'pdf') {
        body.innerHTML = `<div><a class="uline" target="_blank" rel="noopener noreferrer" href="${objectURL}">Open PDF ↗</a> ${actions}</div><iframe title="${esc(file.title)}" src="${objectURL}"></iframe>`
      } else {
        body.innerHTML = actions + '<pre></pre>'
        $('pre', body).textContent = decoder.decode(content)
      }
      dialog.scrollTop = 0
    } catch {
      if (alive && request === selected)
        body.textContent =
          'Couldn’t open this file. Check the connection and try again.'
    }
  }
  // Each original can supply several portraits. Decode one at a time so
  // the phone never has to hold five full-resolution photographs at once.
  function mountPortraits(portraits, files) {
    const section = $('.family-portraits')
    const pending = new Map()
    for (const [i, button] of $$('.family-portraits button').entries()) {
      const portrait = portraits[i]
      const file = files[portrait.file]
      button.onclick = () => preview(file, portrait.name)
      if (!pending.has(file.id)) pending.set(file.id, [])
      pending.get(file.id).push({ portrait, canvas: $('canvas', button) })
    }
    let loading = false
    const status = $('[role=status]', section)
    section.ontoggle = async () => {
      if (!section.open || loading || !pending.size) return
      loading = true
      status.textContent = 'Opening portraits…'
      for (const [id, targets] of pending) {
        if (!alive || !section.open) break
        try {
          const bytes = await read(id)
          if (!alive) return
          const image = await createImageBitmap(
            new Blob([bytes], { type: 'image/jpeg' }),
          )
          try {
            if (!alive) return
            for (const {
              portrait: { x, y, size },
              canvas,
            } of targets) {
              // Allow room around the labeled face, keeping the square inside the original.
              const edge = Math.min(
                size * 0.14,
                x,
                y,
                image.width - x - size,
                image.height - y - size,
              )
              const side = size + 2 * edge
              const ctx = canvas.getContext('2d')
              ctx.imageSmoothingQuality = 'high'
              ctx.drawImage(
                image,
                x - edge,
                y - edge,
                side,
                side,
                0,
                0,
                canvas.width,
                canvas.height,
              )
            }
            pending.delete(id)
          } finally {
            image.close()
          }
        } catch {
          if (!alive) return
          // The original remains available through the button. Reopening retries failed crops.
        }
      }
      loading = false
      status.textContent = pending.size
        ? 'Reopen Portraits to retry missing pictures.'
        : ''
    }
  }
  // Decrypted comparisons stay in this session. Never register them in the
  // public lookup, the location hash, or the local import list.
  function renderCharts(charts) {
    main.innerHTML = `<section class="wrap subpage friends-page">
      <div class="sectiontitle"><h1>Connection to friends</h1>
        <button class="action" id="family-lock">${icon('lock')} Lock</button></div>
      <div class="friend-list" role="group" aria-label="Family charts"></div>
      <div id="report"></div></section>`
    $('#family-lock').onclick = lock
    const tabs = charts.map((chart) => {
      const tab = document.createElement('button')
      tab.textContent = chart.name
      tab.onclick = () => {
        for (const other of tabs)
          other.setAttribute('aria-pressed', String(tab === other))
        showReport($('#report'), chart)
      }
      $('.friend-list').append(tab)
      return tab
    })
    tabs[0].click()
    window.scrollTo(0, 0)
  }
  function renderFiles({ homes, files, portraits, charts = [] }) {
    const groups = [...new Set(files.map((f) => f.group))]
    main.innerHTML = `<section class="wrap subpage family-papers">
      <div class="sectiontitle"><h1>Family papers</h1><button class="action" id="family-lock">${icon('lock')} Lock</button></div>
      <p>Leaving this page locks the files. Keep your family link to open them again.</p>
      <div class="family-jumps">${charts.length ? '<button class="uline" id="family-charts">Connection to friends</button>' : ''}${groups.map((group, i) => `<button class="uline" data-family-section="${i}">${esc(group)}</button>`).join('')}</div>
      <details class="family-portraits">
        <summary>Portraits · ${portraits.length}</summary>
        <p role="status"></p>
        <div class="family-faces">${portraits.map((p) => `<button><canvas width="256" height="256" aria-hidden="true"></canvas>${esc(p.name)}</button>`).join('')}</div>
      </details>
      <details class="family-homes" open><summary>Addresses · ${homes.length}</summary>
        ${homes
          .map(
            (h) => `<div class="family-row"><time>${esc(h.date)}</time>
          <div><strong>${esc(h.name)}</strong><div>${esc(h.address)}</div><p>${esc(h.note)}</p></div></div>`,
          )
          .join('')}
      </details>
      ${groups
        .map(
          (
            group,
            i,
          ) => `<h2 tabindex="-1" id="family-group-${i}">${esc(group)}</h2>
        ${files
          .map((f, i) =>
            f.group === group
              ? `<button class="family-row" data-family-file="${i}"><small>${esc(f.file.split('.').pop().toUpperCase())}</small>
        <span>${esc(f.title)}${f.caption ? '<span class="family-caption">' + esc(f.caption) + '</span>' : ''}</span>${icon('expand')}</button>`
              : '',
          )
          .join('')}`,
        )
        .join('')}
      <dialog id="family-file" aria-label="Family document"></dialog></section>`
    $('#family-lock').onclick = lock
    if (charts.length) $('#family-charts').onclick = () => renderCharts(charts)
    mountPortraits(portraits, files)
    for (const b of $$('[data-family-section]')) {
      b.onclick = () => {
        const section = $('#family-group-' + b.dataset.familySection)
        section.focus({ preventScroll: true })
        section.scrollIntoView({ block: 'start' })
      }
    }
    for (const b of $$('[data-family-file]'))
      b.onclick = () => preview(files[Number(b.dataset.familyFile)])
  }
  main.innerHTML = `<section class="wrap subpage family-papers">
    <div class="sectiontitle"><h1>${chartsOnly ? 'Connection to friends' : 'Family papers'}</h1>${icon('lock')}</div>
    <p>Paste your family link or key to open ${chartsOnly ? 'saved charts and their sources' : 'photographs, addresses and original records'}. Anyone with the link or key can open all family files.</p>
    <form id="family-entry" autocomplete="off">
      <label for="family-code">Family link or key</label>
      <div><input id="family-code" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required><button type="submit" class="action">Unlock</button></div>
      <p role="status"></p>
    </form></section>`
  const form = $('#family-entry')
  const field = $('#family-code')
  const status = $('[role=status]', form)
  async function unlock(value) {
    const button = $('button', form)
    if (button.disabled) return
    button.disabled = true
    field.value = ''
    status.textContent = 'Opening family papers…'
    try {
      const code = value.trim().split('#family/').pop()
      if (!/^[A-Za-z0-9_-]{43}$/.test(code)) throw Error('Invalid key')
      const bytes = Uint8Array.from(
        atob(code.replaceAll('-', '+').replaceAll('_', '/') + '='),
        (c) => c.charCodeAt(0),
      )
      const imported = await crypto.subtle.importKey(
        'raw',
        bytes,
        'AES-GCM',
        false,
        ['decrypt'],
      )
      bytes.fill(0)
      if (!alive) return
      key = imported
      const data = JSON.parse(decoder.decode(await read('index')))
      if (!alive) return
      if (chartsOnly && data.charts?.length) renderCharts(data.charts)
      else renderFiles(data)
    } catch {
      key = null
      if (!alive) return
      status.textContent =
        'Couldn’t unlock the files. Check the link and your connection.'
      button.disabled = false
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    unlock(field.value)
  }
  if (fragment) unlock(fragment)
  fragment = null
  return dispose
}
