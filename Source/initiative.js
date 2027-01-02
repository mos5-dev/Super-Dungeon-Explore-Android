// Page 10. Pick a living model per side, roll WILL once, then let the winner choose.
const onInitiative = () => !choice() && (g.phase === 'initiative' || g.phase === 'order')
const canPickHero = (b) =>
  onInitiative() && g.phase === 'initiative' && g.setup.role !== 'C' && heroes().includes(b)
const rollParty = () => enemies().concat(sites())
function prepareRollers() {
  const saved = g.initChoice?.round === g.round ? g.initChoice : null
  const best = () =>
    nearest(
      heroes(),
      (h) => -[...pool(h, 'WILL')].reduce((s, c) => s + ({ B: 4, R: 7, G: 12 }[c] || Number(c) * 6), 0)
    )
  const choose = (options, now, was) => options.find((u) => u.id === now) || options.find((u) => u.id === was)
  selected = ((g.setup.role !== 'C' && choose(heroes(), selected, saved?.hero)) || best())?.id
  foe = ((g.setup.human && choose(rollParty(), foe, saved?.foe)) || bestWill())?.id
  g.initChoice = { round: g.round, hero: selected, foe }
}
const rollScreen = $('initiative')
// Keep scouting separate from the saved turn. The dice and turn choice stay in g.
let scouting = false,
  playView = null,
  scoutView = null
const mapGlyph =
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/></svg>'
const mapButton =
  '<button class="duelMap" data-do="viewMap" aria-label="View map" title="View map (V)">' +
  mapGlyph +
  '<span>View map</span></button>'
function captureCamera() {
  const { w, h } = tableBounds()
  return {
    x: camera.x,
    y: camera.y,
    z: camera.z,
    room: camera.focusRoom,
    fit: Math.abs(camera.z - Math.min((W - 16) / w, (boardHeight() - 16) / h)) < 0.05
  }
}
function restoreCamera(view) {
  sizeBoard()
  if (!view || view.fit) fitAll()
  else if (view.room != null) roomView(view.room)
  else cameraTo(view.x, view.y, view.z)
}
function viewInitiativeMap() {
  if (scouting || rollScreen.hidden || homeOpen || modal.open || !onInitiative()) return
  playView = captureCamera()
  scouting = true
  clearHover()
  $('guideTip').hidden = true
  document.body.classList.add('viewingDungeon')
  $('mapRound').textContent = 'Round ' + g.round
  rollScreen.hidden = true
  document.querySelector('main').inert = false
  restoreCamera(scoutView)
  setBoardVisibility()
  $('backToRoll').focus({ preventScroll: true })
}
function leaveInitiativeMap() {
  scoutView = captureCamera()
  scouting = false
  finger.clear()
  drag = null
  mouse4 = null
  clearHover()
  $('guideTip').hidden = true
  document.body.classList.remove('viewingDungeon')
  restoreCamera(playView)
  playView = null
}
function returnToInitiative() {
  if (!scouting || modal.open) return
  leaveInitiativeMap()
  showInitiative(onInitiative())
  hydrate(rollScreen)
}
rollScreen.onchange = (e) => {
  if (scouting) return
  if (
    e.target.id !== 'opponent' ||
    g.phase !== 'initiative' ||
    !g.setup.human ||
    !rollParty().includes($id(e.target.value))
  )
    return
  foe = +e.target.value
  render()
}
function inspectRoller(u) {
  show(
    u.name,
    cardRack(u) + tags(u) + sources(diceSources(u, 'WILL')) + btn('close', 'Back to initiative', 'primary')
  )
}
function willPenalty(u) {
  return hasFx(u, 'gold') ? 'Fool’s Gold' : has(u, 'Stun') ? 'Stun' : ''
}
function matchupSide(u, side, roll, win) {
  const ai = side === 'H' ? g.setup.role === 'C' : !g.setup.human
  const label = side === 'H' ? 'Heroes' : 'Consul'
  const name = side === 'H' ? g.lastRoll?.hero : g.lastRoll?.foe
  const title =
    '<div class="ribbon">' +
    label +
    ' <span>' +
    (ai ? 'Computer' : g.setup.role === 'both' ? 'Player ' + (side === 'H' ? 1 : 2) : 'You') +
    '</span></div>'
  const pen = u ? willPenalty(u) : ''
  const dice = roll ? null : pool(u, 'WILL')
  const body = roll
    ? '<div class="rolled">' +
      (u ? art('figure-' + miniatureFor(u), 'winnerArt') : '') +
      '<b>' +
      name +
      '</b>' +
      animatedPool(roll) +
      '</div>'
    : '<div class="duelCard" role="button" tabindex="0" aria-label="Inspect ' +
      u.name +
      ' card" data-inspect="' +
      u.id +
      '">' +
      cardBody(u, false, false, false, true) +
      '</div>' +
      '<div class="willPool"><div><b>WILL</b>' +
      poolView(dice) +
      '</div><strong>' +
      poolWords(dice) +
      '</strong>' +
      (pen ? '<small>' + pen + ' · Drop highest die</small>' : '') +
      '</div>'
  return '<div class="challenger ' + side + (win === side ? ' takesLead' : '') + '">' + title + body + '</div>'
}
function heroChoices() {
  if (g.setup.role === 'C') return ''
  const listH = heroes()
  return (
    '<div class="partyPick"><b>Choose your hero</b><div class="candidates" style="--party:' +
    listH.length +
    '">' +
    list(listH, (u) => {
      const dice = pool(u, 'WILL'),
        pen = willPenalty(u)
      return (
        '<button data-do="contender ' +
        u.id +
        '" aria-pressed="' +
        (selected === u.id) +
        '" aria-label="' +
        u.name +
        ', WILL ' +
        poolWords(dice) +
        (pen ? ', ' + pen : '') +
        '">' +
        art('figure-' + miniatureFor(u)) +
        '<span>' +
        u.name +
        '</span>' +
        poolView(dice) +
        (pen ? '<em>↓</em>' : '') +
        '</button>'
      )
    }) +
    '</div></div>'
  )
}
function consulChoices() {
  if (!g.setup.human) return ''
  const all = rollParty()
  const opts = all.map((u) => {
    const like = all.filter((t) => t.type === u.type)
    const id = like.length > 1 ? ' #' + (like.indexOf(u) + 1) + ' · R' + (roomOf(u) + 1) : ''
    return [u.id, u.name + id + ' · ' + poolWords(pool(u, 'WILL')) + (willPenalty(u) ? ' ↓' : '')]
  })
  return '<label class="enemyPick"><b>Choose your monster</b>' + select('opponent', opts, foe) + '</label>'
}
function orderControls(l) {
  const auto = l.win === 'H' ? g.setup.role === 'C' : !g.setup.human
  const winner = l.win === 'H' ? 'Heroes' : 'Consul'
  const ties = l.h.total === l.c.total ? '<b>Tie · Heroes win ties</b>' :
    '<b>'+winner+' · '+Math.max(l.h.total,l.c.total)+' to '+Math.min(l.h.total,l.c.total)+' stars</b>'
  return (
    '<div class="startOrder">' +
    ties +
    '<p>' +
    (auto
      ? 'The computer chooses to go first.'
      : g.setup.role === 'both'
        ? l.win === 'H'
          ? 'Heroes choose who goes first.'
          : 'The Consul chooses who goes first.'
        : 'You choose who goes first.') +
    '</p></div>' +
    '<div class="firstMoves">' +
    (auto
      ? btn('first ' + l.win, 'Continue · ' + winner + ' first', 'primary')
      : btn('first H', 'Heroes first', 'primary') + btn('first C', 'Consul first', 'primary')) +
    '</div>'
  )
}
let resultTimer
function showInitiative(active) {
  const host = rollScreen,
    was = !host.hidden
  if (scouting && active) return
  if (scouting) leaveInitiativeMap()
  if (!active) scoutView = null
  if (!active && !was) return
  if (active && !was) hidePeek()
  host.hidden = !active
  for (const el of document.querySelectorAll('body>header,body>main,body>footer')) el.inert = active
  setBoardVisibility()
  clearTimeout(resultTimer)
  if (!active) {
    host.replaceChildren()
    return
  }
  const l = g.phase === 'order' ? g.lastRoll : null
  const fromLog = (side, id, name) => $id(id) || live().find((u) => u.side === side && u.name === name)
  const h = l ? fromLog('H', l.heroId, l.hero) : $id(selected),
    c = l ? fromLog('C', l.foeId, l.foe) : $id(foe)
  const caption = l ? (l.win === 'H' ? 'Heroes win' : 'Consul wins') : 'Roll for initiative'
  const controls = l
    ? orderControls(l)
    : heroChoices() +
      consulChoices() +
      '<div class="rollGo">' +
      btn('roll', 'Roll initiative', 'primary') +
      '<p>The winner picks who starts. Heroes win ties.</p></div>'
  const fresh = l && host.dataset.stage === 'initiative' && was
  const last = host.contains(document.activeElement) ? document.activeElement.dataset.do : ''
  host.dataset.stage = g.phase
  host.className =
    (l ? 'rolledOut' : 'selecting') +
    (fresh ? ' tumbling' : '') +
    (g.setup.role === 'both' ? ' twoPlayers' : '')
  host.innerHTML =
    '<div class="matchTable"><div class="matchTop">' +
    mapButton +
    '<div class="roundLine">Round ' +
    g.round +
    '</div><h1 id="initTitle" aria-live="polite">' +
    caption +
    '</h1>' +
    btn('phoneMenu', '☰', 'duelMenu', false, 'Table menu') +
    '</div>' +
    '<div class="headToHead">' +
    matchupSide(h, 'H', l?.h, l?.win) +
    '<div class="versus" aria-hidden="true">VS</div>' +
    matchupSide(c, 'C', l?.c, l?.win) +
    '</div>' +
    '<div class="matchChoices">' +
    controls +
    '</div></div>'
  if (fresh) {
    const buttons = host.querySelectorAll('.firstMoves button')
    for (const b of buttons) b.disabled = true
    resultTimer = setTimeout(() => {
      for (const b of buttons) b.disabled = false
    }, 850)
  }
  if (!modal.open) {
    const again = last && [...host.querySelectorAll('button')].find((el) => el.dataset.do === last)
    ;(again || host).focus({ preventScroll: true })
  }
}
function zoomContender(e) {
  const tile = e.target.closest('[data-inspect]')
  if (!tile || modal.open) return
  if (e.type === 'keydown' && ![' ', 'Enter'].includes(e.key)) return
  e.stopPropagation()
  e.preventDefault()
  inspectRoller($id(tile.dataset.inspect))
}
rollScreen.addEventListener('click', zoomContender)
rollScreen.addEventListener('keydown', zoomContender)
