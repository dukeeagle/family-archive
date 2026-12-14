// Each side starts with the subject and ends just below the common ancestor.
// Paths use person keys, never names. Keep the shortest visit through a collapse.
export function sharedLine(left, right, parents) {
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

export const ordinal = (n) =>
  n + ([, 'st', 'nd', 'rd'][n % 100 < 11 || n % 100 > 13 ? n % 10 : 0] || 'th')
export function kinDegree(a, b, format = ordinal) {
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
    if (gap === 1) return 'Aunt or uncle and niece or nephew'
    const prefix = gap === 2 ? 'great-' : format(gap - 1) + ' great-'
    return (
      prefix[0].toUpperCase() + prefix.slice(1) + 'aunt or ' + prefix + 'uncle'
    )
  }
  const removed =
    ['', ', once removed', ', twice removed', ', three times removed'][gap] ??
    ', ' + gap + ' times removed'
  return format(depth - 1) + ' cousins' + removed
}

// A case lives outside the family tree. Only existing person IDs may connect
// the two sides. Names supplied by a friend are labels, never identity keys.
export function comparisonRoutes(record, root, people) {
  const check = (ok, message) => {
    if (!ok) throw Error(message)
  }
  const text = (s) => typeof s === 'string' && s.trim()
  const known = (id) => typeof id === 'string' && Object.hasOwn(people, id)
  const person = (id) => ({
    id,
    name: people[id].name,
    status: people[id].status,
  })
  const guest = (p) => {
    if (typeof p === 'string') p = { name: p }
    check(
      text(p?.name) && (p.detail == null || text(p.detail)),
      'Check the names in the family line.',
    )
    return { name: p.name, detail: p.detail, gap: !!p.gap }
  }
  check(
    text(record?.name) && Array.isArray(record.routes) && record.routes.length,
    'A comparison needs a name and at least one route.',
  )
  return record.routes.map(
    ({
      label,
      via,
      line = [],
      self = false,
      marriage,
      proposal,
      added = [],
      note,
      sources = [],
    }) => {
      check(
        text(label) && known(via),
        'Each route needs a label and a matching person ID in this archive.',
      )
      check(
        Array.isArray(line) &&
          typeof self === 'boolean' &&
          !(self && (line.length || marriage || proposal)),
        'Check the line to the matching person.',
      )
      check(note == null || text(note), 'Check the evidence note.')
      check(
        Array.isArray(sources) &&
          sources.every(
            (s) =>
              Array.isArray(s) &&
              text(s[0]) &&
              (s.length === 1 ||
                (s.length === 2 &&
                  text(s[1]) &&
                  /^https?:\/\//i.test(s[1]) &&
                  URL.canParse(s[1]))),
          ),
        'Use a source label and an optional web URL.',
      )
      const path = sharedLine(
        root,
        via,
        (id) => people[id].relations.Parents || [],
      )
      check(
        path,
        'No shared ancestor for ' +
          people[via].name +
          ' in the linked parent records.',
      )
      const right = self ? [] : [guest(record.name), ...line.map(guest)]
      let left = path.left.map(person),
        common = path.common.map(person)
      if (proposal) {
        check(
          !marriage &&
            path.right.length === 0 &&
            Array.isArray(proposal.left) &&
            Array.isArray(proposal.common) &&
            proposal.common.length &&
            proposal.common.every(text) &&
            text(note),
          'Give the proposed common ancestors, your line and an evidence note.',
        )
        left.push(person(via), ...proposal.left.map(guest))
        common = proposal.common.map(guest)
      } else if (marriage) {
        check(
          path.right.length === 0 &&
            Array.isArray(marriage.couple) &&
            marriage.couple.length === 2 &&
            marriage.couple.every(text) &&
            Array.isArray(marriage.left) &&
            text(marriage.caption),
          'A marriage route needs an ancestor on your side, a couple, a left line and a caption.',
        )
        left.push(person(via), ...marriage.left.map(guest))
        common = []
      } else right.push(...path.right.map(person))
      const ownIds = new Set([...path.left, ...path.common])
      check(
        Array.isArray(added) &&
          added.every((id) => ownIds.has(id) && id !== root),
        'Count only new archive IDs on your side of this route.',
      )
      return {
        label,
        left,
        right,
        common,
        marriage,
        added: [...new Set(added)],
        note,
        sources,
      }
    },
  )
}
