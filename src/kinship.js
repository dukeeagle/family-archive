import {
  sharedLine,
  kinDegree,
  comparisonRoutes,
  ordinal,
} from './relationships.js'

// Shared by the interactive comparison and private research plates. Use text
// nodes for names and notes, including text supplied in the comparison form.
function drawKinship(
  target,
  { left, right, common, note, heading, marriage, proposed },
) {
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
  // A marriage between collateral relatives supplies no shared ancestor.
  // Keep the two lines separate, including in the downloaded picture.
  const title = marriage
    ? 'A possible link by marriage'
    : kinDegree(left.length, right.length, (n) => words[n] || ordinal(n))
  const names = [left[0] || common[0], right[0] || common[0]]
  const paired = left.length && right.length
  const subjects = make('div', 'line-subjects')
  for (const [i, line] of [left, right].entries()) {
    const side = make('div', 'line-side', names[i].name)
    if (paired && !marriage)
      side.append(
        make(
          'small',
          '',
          line.length + (line.length === 1 ? ' generation' : ' generations'),
        ),
      )
    subjects.append(side)
  }
  plate.append(
    make('div', 'line-kicker', heading),
    make('h2', '', title),
    subjects,
  )
  if (marriage) plate.append(make('p', 'line-gap', marriage.caption))
  else if (paired && left.length !== right.length) {
    const extra = Math.abs(left.length - right.length)
    const deeper = Number(right.length > left.length)
    const parent = [left, right][deeper][extra]
    const level = Math.min(left.length, right.length)
    const same =
      extra === 1 && level > 1 && parent.name !== 'Unknown'
        ? names[1 - deeper].name +
          ' and ' +
          parent.name +
          (proposed ? ' would be ' : ' are ') +
          kinDegree(level, level) +
          '. '
        : ''
    const explanation = extra === 1 ? 'one generation' : extra + ' generations'
    plate.append(
      make(
        'p',
        'line-gap',
        same +
          names[deeper].name +
          ' is ' +
          explanation +
          ' farther down the tree.',
      ),
    )
  }
  const kind = marriage
    ? 'Marriage under review'
    : !paired
      ? left.length || right.length
        ? 'Direct ancestor'
        : 'Same person'
      : (proposed ? 'Proposed common ' : 'Common ') +
        (common.length === 1 ? 'ancestor' : 'ancestors')
  plate.append(make('div', 'line-label', kind))
  const root = make('div', 'line-root')
  const top = marriage ? marriage.couple.map((name) => ({ name })) : common
  top.forEach((p, i) => {
    if (i) root.append(' & ')
    root.append(person(p))
  })
  plate.append(root)
  if (marriage) plate.classList.add('by-marriage')
  else if (paired) plate.append(make('div', 'line-fork'))
  for (let row = 1; row <= Math.max(left.length, right.length); row++) {
    const pair = make('div', paired ? 'line-row' : 'line-row single')
    for (const line of [left, right]) {
      const entry = marriage
        ? line[Math.max(left.length, right.length) - row]
        : line.at(-row)
      const cell = make(
        'div',
        'line-cell' + (entry && entry === line[0] ? ' end' : ''),
      )
      if (entry) {
        cell.append(person(entry))
        if (entry.gap) cell.classList.add('break')
      }
      if (paired || line.length) pair.append(cell)
      if (line === left && paired) {
        const back = Math.max(left.length, right.length) - row
        const extra = row - Math.min(left.length, right.length)
        const label = marriage
          ? ['Today', 'Parents'][back] || back + ' back'
          : extra <= 0
            ? kinDegree(row, row)
            : (['', 'Once', 'Twice'][extra] || extra + ' times') + ' removed'
        pair.append(make('div', 'line-rank', label))
      }
    }
    plate.append(pair)
  }
  if (note) plate.append(make('figcaption', 'line-note', note))
  target.replaceChildren(plate)
}

function pngButton(holder) {
  const button = document.createElement('button')
  button.className = 'action chart-download'
  button.textContent = 'Download PNG'
  button.type = 'button'
  button.onclick = async () => {
    const plate = holder.querySelector('.kin-plate')
    button.disabled = true
    try {
      await document.fonts.ready
      const canvas = chartImage(plate)
      const link = document.createElement('a')
      link.download =
        [...plate.querySelectorAll('.line-side,.line-kicker')]
          .map((el) => el.firstChild.nodeValue)
          .join(' ')
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, '-')
          .slice(0, 110) + '.png'
      link.href = canvas.toDataURL('image/png')
      link.click()
    } finally {
      button.disabled = false
    }
  }
  return button
}

// Render the selected chart at a fixed print width regardless of phone size.
// Measure before painting so long names and unequal lines keep their space.
function chartImage(plate) {
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')
  const palette = getComputedStyle(plate)
  const tone = (name) => palette.getPropertyValue('--' + name).trim()
  const ink = tone('ink'),
    gold = tone('violet'),
    muted = tone('stone'),
    paper = tone('wash')
  const colors = [tone('accent'), tone('berry')],
    serif = 'Cormorant, Georgia, serif',
    sans = 'DM, Arial, sans-serif'
  const content = (cls) => plate.querySelector('.' + cls)?.textContent || ''
  const rows = [...plate.querySelectorAll('.line-row')]
  const jobs = []
  let y = 48
  function rule(x1, y1, x2, y2, color = gold, dash = false) {
    jobs.push(() => {
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.strokeStyle = color
      ctx.lineWidth = 1.6
      ctx.setLineDash(dash ? [5, 5] : [])
      ctx.stroke()
    })
  }
  function label(
    value,
    x,
    top,
    maxWidth,
    size,
    color,
    font = serif,
    weight = '',
  ) {
    if (!value) return 0
    const style = weight + ' ' + size + 'px ' + font
    ctx.font = style
    const lines = ['']
    for (const word of value.trim().split(/\s+/)) {
      const next = (lines.at(-1) + ' ' + word).trim()
      if (lines.at(-1) && ctx.measureText(next).width > maxWidth)
        lines.push(word)
      else lines[lines.length - 1] = next
    }
    const step = size * 1.18
    jobs.push(() => {
      ctx.font = style
      ctx.fillStyle = color
      lines.forEach((line, i) =>
        ctx.fillText(line, x, top + step * (i + 0.5), maxWidth),
      )
    })
    return step * lines.length
  }
  rule(38, 30, 1042, 30)
  y +=
    label(
      content('line-kicker').toUpperCase(),
      540,
      y,
      950,
      19,
      gold,
      sans,
      'bold',
    ) + 12
  y +=
    label(
      plate.querySelector('h2').textContent,
      540,
      y,
      985,
      60,
      ink,
      serif,
      'bold',
    ) + 4
  const marriage = plate.classList.contains('by-marriage')
  const paired = marriage || !!plate.querySelector('.line-fork')
  const centers = paired ? [250, 830] : [540]
  const sides = [...plate.querySelectorAll('.line-side')]
  const subjectTop = y + 12
  y =
    subjectTop +
    Math.max(
      ...sides.map((el, i) =>
        label(
          el.firstChild.nodeValue,
          [250, 830][i],
          subjectTop,
          414,
          38,
          colors[i],
          serif,
          'bold',
        ),
      ),
    )
  if (paired && !marriage)
    y +=
      Math.max(
        ...sides.map((el, i) =>
          label(
            el.querySelector('small').textContent,
            [250, 830][i],
            y + 3,
            414,
            21,
            colors[i],
            sans,
          ),
        ),
      ) + 6
  y +=
    label(content('line-gap'), 540, y + 12, 907, 25, ink, serif, 'italic') + 32
  rule(58, y, 476, y)
  rule(604, y, 1022, y)
  label('◆', 540, y - 10, 50, 18, gold)
  y +=
    label(
      content('line-label').toUpperCase(),
      540,
      y + 20,
      935,
      20,
      gold,
      sans,
      'bold',
    ) + 26
  y += label(content('line-root'), 540, y, 974, 47, ink, serif, 'bold') + 13
  if (marriage) {
    rule(80, y, 1000, y)
    y += 22
  } else {
    rule(540, y, 540, y + 16)
    if (paired) rule(250, y + 16, 830, y + 16)
    for (const x of centers) rule(x, y + 16, x, y + 37)
    y += 44
  }
  for (const row of rows) {
    const heights = [...row.querySelectorAll('.line-cell')].map((cell, i) => {
      const node = cell.querySelector('.line-name')
      if (!node) return 0
      const end = cell.classList.contains('end'),
        x = centers[i],
        color = colors[i]
      const w = paired ? 400 : 860
      let h = 0
      if (end)
        jobs.push(() => {
          ctx.fillStyle = color
          ctx.fillRect(x - w / 2 - 6, top - 7, w + 12, h + 14)
        })
      const top = y
      h += label(
        node.firstChild.nodeValue,
        x,
        y,
        w - 10,
        end ? 33 : 29,
        end ? 'white' : color,
        serif,
        end ? 'bold' : '',
      )
      h += label(
        node.querySelector('small')?.textContent,
        x,
        y + h,
        w,
        16,
        end ? 'white' : muted,
        sans,
      )
      if (!end)
        rule(
          x,
          y + h + 3,
          x,
          y + h + 20,
          color,
          cell.classList.contains('break'),
        )
      return h
    })
    const height = Math.max(...heights)
    if (paired) {
      const rank = row.querySelector('.line-rank').textContent
      label(rank, 540, y + 6, 160, 17, ink, sans, 'bold')
      rule(462, y + 16, 479, y + 16, gold, true)
      rule(601, y + 16, 618, y + 16, gold, true)
    }
    y += height + 26
  }
  rule(38, y, 1042, y)
  if (content('line-note')) {
    y += label(content('line-note'), 540, y + 16, 924, 20, ink, sans) + 36
    rule(38, y, 1042, y)
  }
  const scale = Math.min(
    2,
    8000 / (y + 30),
    Math.sqrt(15000000 / (1080 * (y + 30))),
  )
  canvas.width = Math.ceil(1080 * scale)
  canvas.height = Math.ceil((y + 30) * scale)
  ctx.scale(scale, scale)
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1080, y + 30)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const paint of jobs) paint()
  return canvas
}

Object.assign(window, {
  sharedLine,
  drawKinship,
  pngButton,
  comparisonRoutes,
  ordinal,
})
