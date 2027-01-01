// Inspect a character without entering the activation or combat flow.
// The overlay never becomes part of the saved game.
let rangeView = null
const rangeGlyph =
  '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M1 12h6m10 0h6M12 1v6m0 10v6"/></svg>'
function canShowRange(u) {
  return (
    u?.hp > 0 &&
    !u.site &&
    u.side !== 'N' &&
    $id(u.id) === u &&
    !homeOpen &&
    (scouting || (g.phase === 'play' && !choice() && !autoSide()))
  )
}
function rangeButton(u, compact = false) {
  if (!canShowRange(u)) return ''
  return btn(
    'range ' + u.id,
    rangeGlyph + '<span>' + (compact ? 'Range' : 'Show attack range') + '</span>',
    'showRange',
    false,
    'Show attack range · ' + u.name
  )
}
function rangeAttacks(u) {
  // The next activation refreshes AP and clears temporary buffs and free strikes.
  // Use the current position and real sight cache, without executing Fire or other triggers.
  const now = u === actor()
  const a = now ? u : { ...u, buff: [], left: activationAP(u), fury: false, berserk: false, followUp: 0 }
  let reason = ''
  if (has(a, 'Knockdown')) reason = 'Stand up before attacking.'
  else if (a.buff.includes('Shell')) reason = 'A Shell cannot attack.'
  else if (choosingForm(a)) reason = 'Choose a form before attacking.'
  else if (!now && has(a, 'Fire') && a.hp === 1 && !(a.tough && a.max > 1))
    reason = 'Fire would defeat this model on activation.'
  const attacks = []
  if (!reason)
    for (const k of lineup(a)) {
      const [name, cost, stat] = actions[k]
      if (!stat && k !== 'curse' && k !== 'storm') continue
      const distance = reach(a, k)
      const blocked = !legal(a, k)
        ? cost > a.left
          ? 'Needs ' + cost + ' AP'
          : missileBlocked(a, k)
            ? 'Enemy adjacent'
            : has(a, 'Pacify')
              ? 'Pacified'
              : 'Unavailable'
        : ''
      const cells = new Map()
      if (!blocked) {
        // A direct target must have one and the same visible, in-range square.
        // A secondary splash is shown separately when the player aims the attack.
        const local = k === 'curse' || k === 'storm'
        const valid = new Set(local ? area(a, k, a) : targets(a, k))
        const n = a.n || 1
        for (let y = a.y - distance; y < a.y + n + distance; y++)
          for (let x = a.x - distance; x < a.x + n + distance; x++) {
            const p = { x, y }
            if (!targetFloor(x, y) || !range(a, p)) continue
            const occupant = at(x, y)
            if (occupant && (!hostile(a, occupant) || !valid.has(occupant))) continue
            if (!canFocusSquare(a, k, p)) continue
            cells.set(key(x, y), { x, y, occupant })
          }
      }
      attacks.push({ k, name, cost, distance, blocked, cells })
    }
  return { u, ap: a.left, attacks, reason }
}
function showRange(u) {
  if (!canShowRange(u) || rangeView) return
  rangeView = {
    view: captureCamera(),
    opener: document.activeElement,
    modal: modal.open,
    scroll: modal.scrollTop,
    pocket: isPocket()
  }
  if (modal.open) modal.close()
  clearHover()
  mouse4 = null
  drag = null
  finger.clear()
  $('guideTip').hidden = true
  document.body.classList.add('checkingRange')
  $('rangePanel').hidden = false
  setRangeSubject(u)
  $('rangePanel').querySelector('[data-do="hideRange"]').focus({ preventScroll: true })
}
function setRangeSubject(u) {
  if (!canShowRange(u)) return
  Object.assign(rangeView, rangeAttacks(u))
  selectRange('all')
  sizeBoard()
  frameUnit(u)
}
function hideRange() {
  const snapshot = rangeView
  if (!snapshot) return
  rangeView = null
  $('rangePanel').hidden = true
  $('rangePanel').replaceChildren()
  document.body.classList.remove('checkingRange')
  for (const el of $('rail').querySelectorAll('.checking')) el.classList.remove('checking')
  clearHover()
  mouse4 = null
  drag = null
  finger.clear()
  if (snapshot.pocket !== isPocket() && !scouting) render()
  if (snapshot.modal) {
    modal.showModal()
    modal.scrollTop = snapshot.scroll
  }
  restoreCamera(snapshot.view)
  snapshot.opener?.focus({ preventScroll: true })
  if (snapshot.modal) modal.scrollTop = snapshot.scroll
}
function selectRange(id) {
  const r = rangeView
  if (!r || (id !== 'all' && !r.attacks.some((t) => t.k === id && !t.blocked))) return
  r.selected = id
  r.cells = new Map()
  r.targets = new Set()
  r.probe = null
  for (const t of r.attacks)
    if (id === 'all' || id === t.k) {
      for (const [i, p] of t.cells) {
        r.cells.set(i, p)
        if (p.occupant) r.targets.add(p.occupant)
      }
    }
  const refocus = $('rangePanel').contains(document.activeElement)
  drawRangePanel(r)
  if (refocus) $('rangePanel').querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true })
  paint()
}
function rangeHint(r, p) {
  if (r.reason) return r.reason
  if (!r.cells.size) return r.ap ? 'No legal attack squares from here.' : 'No AP left to attack.'
  if (!p)
    return isPocket()
      ? 'Gold marks visible range. Tap a figure to compare.'
      : 'Gold shows attack range from this position.'
  if (!range(r.u, p)) return r.u.name + ' · Current position'
  if (!targetFloor(p.x, p.y)) return tileAt(p.x,p.y)==='#' ? 'Wall · Cannot target' : 'Structure · Cannot target'
  const d = range(r.u, p),
    label = d + (d === 1 ? ' square' : ' squares') + ' · '
  const here = key(p.x, p.y)
  if (r.cells.has(here))
    return (
      label +
      r.attacks
        .filter((t) => (r.selected === 'all' || r.selected === t.k) && t.cells.has(here))
        .map((t) => t.name)
        .join(', ')
    )
  if (!sight(r.u, p)) return label + 'Line of sight blocked'
  const target = at(p.x, p.y)
  if (target?.site && adventure()==='drakk' && r.attacks.some(t=>
      (r.selected==='all'||r.selected===t.k) && d<=reach(r.u,t.k) && d>targetReach(r.u,t.k,p)))
    return label+'Shadows & Fog · range reduced by 2'
  if (target && !hostile(r.u, target)) return label + 'Cannot target this model'
  return label + 'Out of attack range'
}
function drawRangePanel(r) {
  const { u, ap, attacks, selected, targets } = r
  const timing = u === actor() ? 'Active' : turnState(u) === 'spent' ? 'Next activation' : 'Before activation'
  const filter = (k, name, detail, disabled = false) =>
    '<button data-do="rangeFilter ' +
    k +
    '" aria-pressed="' +
    (k === selected) +
    '" ' +
    (disabled ? 'disabled' : '') +
    '><b>' +
    name +
    '</b><span>' +
    detail +
    '</span></button>'
  const status = targets.size + (targets.size === 1 ? ' target' : ' targets')
  const host = $('rangePanel')
  host.innerHTML =
    '<div class="rangeHead">' +
    art('figure-' + miniatureFor(u)) +
    '<div><span>Attack range</span><h2>' +
    u.name +
    '</h2></div>' +
    btn('hideRange', 'Hide range', 'primary') +
    '</div>' +
    '<div class="rangeSummary"><span>' +
    timing +
    ' · ' +
    ap +
    ' AP</span><b>' +
    status +
    '</b></div>' +
    (attacks.length
      ? '<div class="rangeFilters" role="group" aria-label="Preview an attack">' +
        filter('all', 'All attacks', '') +
        list(attacks, (t) => filter(t.k, t.name, t.blocked || 'Range ' + t.distance, !!t.blocked)) +
        '</div>'
      : '') +
    '<div id="rangeReadout" aria-live="polite">' +
    rangeHint(r) +
    '</div>' +
    '<p class="rangeHelp">Only visible squares within direct range are marked. Pick an attack to see its reach. Select a square to check it or another figure to compare. Movement and splash damage are excluded.</p>'
  hydrate(host)

  for (const el of $('rail').querySelectorAll('.portrait'))
    el.classList.toggle('checking', el.dataset.do === 'rail ' + u.id)
}
function checkRangeSquare(p) {
  if (!rangeView) return
  const u = at(p.x, p.y)
  if (u !== rangeView.u && canShowRange(u)) return setRangeSubject(u)
  rangeView.probe = p
  $('rangeReadout').textContent = rangeHint(rangeView, p)
  paint()
}
// Paint the cells below badges. Never recolor an unseen quadrant of a large base.
function paintRange(c, r) {
  c.save()
  const edgePath = new Path2D()
  for (const p of r.cells.values()) {
    const [x, y] = center(p)
    c.fillStyle = p.occupant ? '#ffb83144' : '#ffad2050'
    c.fillRect(x - 0.49, y - 0.49, 0.98, 0.98)
    c.strokeStyle = '#ffda7c9e'
    c.lineWidth = 0.024
    c.strokeRect(x - 0.472, y - 0.472, 0.944, 0.944)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      if (r.cells.has(key(p.x + dx, p.y + dy)) && roomIndex(p.x + dx, p.y + dy) === roomIndex(p.x, p.y))
        continue
      edgePath.moveTo(x + (dx - dy) * 0.48, y + (dy + dx) * 0.48)
      edgePath.lineTo(x + (dx + dy) * 0.48, y + (dy - dx) * 0.48)
    }
  }
  c.strokeStyle = '#48210c'
  c.lineWidth = 0.114
  c.stroke(edgePath)
  c.strokeStyle = '#ffda69'
  c.lineWidth = 0.068
  c.stroke(edgePath)
  c.restore()
}
function markRange(c, r) {
  c.save()
  for (const p of r.cells.values())
    if (p.occupant) {
      const [x, y] = center(p)
      c.beginPath()
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          if (
            r.cells.get(key(p.x + i, p.y))?.occupant === p.occupant ||
            r.cells.get(key(p.x, p.y + j))?.occupant === p.occupant
          )
            continue
          c.moveTo(x + i * 0.26, y + j * 0.46)
          c.lineTo(x + i * 0.46, y + j * 0.46)
          c.lineTo(x + i * 0.46, y + j * 0.26)
        }
      c.lineJoin = 'round'
      c.strokeStyle = '#56201b'
      c.lineWidth = 0.13
      c.stroke()
      c.strokeStyle = '#fffbd4'
      c.lineWidth = 0.078
      c.stroke()
    }
  const [x, y] = center(r.u),
    n = r.u.n || 1
  c.beginPath()
  c.arc(x, y, n * 0.5, 0, Math.PI * 2)
  c.strokeStyle = '#041126'
  c.lineWidth = 0.16
  c.stroke()
  c.strokeStyle = '#64f7fa'
  c.lineWidth = 0.096
  c.stroke()
  if (r.probe) {
    const p = r.probe,
      [X, Y] = center(p)
    c.lineWidth = 0.095
    c.strokeStyle = r.cells.has(key(p.x, p.y)) ? 'white' : '#ff6178'
    c.strokeRect(X - 0.425, Y - 0.425, 0.85, 0.85)
  }
  c.restore()
}
