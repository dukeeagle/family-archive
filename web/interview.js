// Only the local editor accepts biography entries.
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
  const answered = new Set(Object.values(S).map(([s]) => s.split(' · ').at(-1)))
  host.innerHTML = `<details><summary>Add to my biography</summary>
    <form>
      <select aria-label="Writing prompt"><option value="">Write freely</option></select>
      <textarea rows="3" maxlength="4000" id="memory" aria-label="Biography entry" required spellcheck="false"></textarea>
      <button class="action">Save</button>
      <small role="status">Included in the exported site.</small>
    </form></details>`
  const input = $('textarea', host)
  const select = $('select', host)
  for (const question of questions)
    if (!answered.has(question)) select.add(new Option(question))
  const status = $('[role=status]', host)
  $('form', host).onsubmit = async (e) => {
    e.preventDefault()
    const save = $('button', host)
    save.disabled = select.disabled = input.disabled = true
    try {
      const response = await fetch('/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: revision,
          question: select.value,
          answer: input.value,
        }),
      })
      if (response.ok) location.assign(personHref(rootId))
      else status.textContent = await response.text()
    } catch {
      status.textContent = 'Save failed. Copy your text before reloading.'
    } finally {
      save.disabled = select.disabled = input.disabled = false
    }
  }
}
