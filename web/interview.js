// Only the local editing server offers questions. A static copy stays read-only.
async function mountInterview() {
  const host = $('#interview')
  const r = await fetch('/interview', { cache: 'no-store' }).catch(() => null)
  if (
    !host.isConnected ||
    !r?.ok ||
    !r.headers.get('content-type')?.startsWith('application/json')
  )
    return
  const { questions, revision } = await r.json()
  if (!questions.length) return
  const answered = new Set(Object.values(S).map(([s]) => s.split(' · ').at(-1)))
  const available = questions.filter((q) => !answered.has(q))
  if (!available.length) return
  host.innerHTML = `<form><div class="eyebrow">My autobiography</div><h2><label for="memory"></label></h2>
    <textarea rows="3" maxlength="4000" id="memory" required placeholder="In your own words…" spellcheck="false"></textarea>
    <div><button class="action">Save to my biography</button><button type="button" class="uline">Another question</button></div>
    <small role="status">Saved locally with your name. Included in the next site export.</small></form>`
  let i = 0
  const input = $('textarea', host),
    label = $('label', host),
    next = $('[type=button]', host)
  const status = $('[role=status]', host)
  label.textContent = available[i]
  next.onclick = () => {
    i = (i + 1) % available.length
    label.textContent = available[i]
  }
  input.oninput = () => {
    next.disabled = !!input.value.trim()
  }
  $('form', host).onsubmit = async (e) => {
    e.preventDefault()
    const save = $('.action', host)
    save.disabled = next.disabled = input.disabled = true
    try {
      const response = await fetch('/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: revision,
          question: available[i],
          answer: input.value,
        }),
      })
      if (response.ok) location.assign(personHref(rootId))
      else status.textContent = await response.text()
    } catch {
      status.textContent =
        'Check the local server. Copy your answer before leaving.'
    } finally {
      save.disabled = input.disabled = false
      next.disabled = !!input.value.trim()
    }
  }
}
