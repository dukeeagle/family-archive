// Each side starts with the subject and ends just below the common ancestor.
// Paths use person keys, never names. Keep the shortest visit through a collapse.
function sharedLine(left, right, parents) {
  function paths(start) {
    const seen = new Map([[start, [start]]])
    for (const [id, path] of seen) {
      for (const parent of parents(id)) {
        if (!seen.has(parent)) seen.set(parent, [...path, parent])
      }
    }
    return seen
  }
  const a = paths(left),
    b = paths(right)
  const both = [...a.keys()].filter((id) => b.has(id))
  const distance = (id) => a.get(id).length + b.get(id).length
  both.sort((x, y) => distance(x) - distance(y))
  if (!both.length) return null
  const first = both[0]
  // Display a couple only if both parents lead to the same two children.
  const common = both.filter(
    (id) =>
      a.get(id).at(-2) === a.get(first).at(-2) &&
      b.get(id).at(-2) === b.get(first).at(-2),
  )
  return {
    common,
    left: a.get(first).slice(0, -1),
    right: b.get(first).slice(0, -1),
  }
}

function kinDegree(a, b, ordinal) {
  const depth = Math.min(a, b),
    gap = Math.abs(a - b)
  if (!depth) {
    if (!gap) return 'Same person'
    return gap === 1
      ? 'Parent and child'
      : gap === 2
        ? 'Grandparent and grandchild'
        : 'Direct descent'
  }
  if (depth === 1) {
    if (!gap) return 'Siblings'
    return (
      (gap === 1 ? '' : gap === 2 ? 'Great-' : ordinal(gap - 1) + ' great-') +
      (gap === 1 ? 'Aunt' : 'aunt') +
      ' or uncle and niece or nephew'
    )
  }
  const removed =
    ['', ', once removed', ', twice removed'][gap] ??
    ', ' + gap + ' times removed'
  return ordinal(depth - 1) + ' cousins' + removed
}

// Shared by the interactive comparison and private research plates. Use text
// nodes for names and notes, including text supplied in the comparison form.
function drawKinship(target, { left, right, common, note, heading }, ordinal) {
  const make = (tag, cls, value) => {
    const el = document.createElement(tag)
    el.className = cls
    if (value) el.textContent = value
    return el
  }
  const person = (p) => {
    const el = make(p.href ? 'a' : 'span', 'line-name', p.name)
    if (p.href) {
      el.href = p.href
      el.target = '_blank'
      el.rel = 'noopener noreferrer'
    }
    if (p.detail) el.append(make('small', '', p.detail))
    return el
  }
  const plate = make('figure', 'kin-plate')
  const words = [
    '',
    'First',
    'Second',
    'Third',
    'Fourth',
    'Fifth',
    'Sixth',
    'Seventh',
    'Eighth',
    'Ninth',
    'Tenth',
  ]
  const title = kinDegree(
    left.length,
    right.length,
    (n) => words[n] || ordinal(n),
  )
  const names = [left[0] || common[0], right[0] || common[0]]
  plate.append(
    make('div', 'line-kicker', heading),
    make('h2', '', title),
    make('div', 'line-subjects', names.map((p) => p.name).join(' & ')),
  )
  if (note) plate.append(make('p', 'line-note', note))
  const root = make('div', 'line-root')
  common.forEach((p, i) => {
    if (i) root.append(' & ')
    root.append(person(p))
  })
  plate.append(root)
  const paired = left.length && right.length
  if (paired) plate.append(make('div', 'line-fork'))
  for (let row = 1; row <= Math.max(left.length, right.length); row++) {
    const pair = make('div', paired ? 'line-row' : 'line-row single')
    for (const line of [left, right]) {
      const entry = line.at(-row)
      const cell = make(
        'div',
        'line-cell' + (entry && row === line.length ? ' end' : ''),
      )
      if (entry) {
        cell.append(person(entry))
        if (entry.gap) cell.classList.add('break')
      }
      if (paired || line.length) pair.append(cell)
      if (line === left && paired) {
        const label =
          row <= Math.min(left.length, right.length)
            ? kinDegree(row, row, ordinal)
            : '+' + (row - Math.min(left.length, right.length))
        pair.append(make('div', 'line-rank', label))
      }
    }
    plate.append(pair)
  }
  if (paired && left.length !== right.length) {
    const extra = Math.abs(left.length - right.length)
    const deeper = names[Number(right.length > left.length)].name
    const explanation = extra === 1 ? 'one generation' : extra + ' generations'
    plate.append(
      make(
        'figcaption',
        'line-gap',
        deeper + ' is ' + explanation + ' farther down the tree.',
      ),
    )
  }
  target.replaceChildren(plate)
}
