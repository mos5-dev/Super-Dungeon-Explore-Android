function homeScreen() {
  homeOpen = true
  show(
    'Super Dungeon Explore',
    '<div class="intro"><h1>'+art('shelf-logo','','Super Dungeon Explore')+'</h1></div>' +
      '<div class="openingChoices">' +
      (liveSave
        ? btn('resume', g.winner ? 'View result' : g.round ? 'Resume · Round ' + g.round : 'Resume setup', 'primary')
        : '') +
      btn('startGame', 'Start game', liveSave ? 'newJourney' : 'newJourney primary') +
      '<div class="editionLine">' + btn('tutorial', 'Tutorial', 'learnButton') + rulebook.button() +
      '</div><small>Android · __VERSION__</small></div>',
    true
  )
  modal.classList.add('home', 'titleScreen')
  modal.querySelector('.title').remove()
  modal.setAttribute('aria-label', 'Super Dungeon Explore')
  window.dungeonUpdates?.title()
}
function chestHint(a, chest) {
  if (!a || a.side !== 'H') return 'Choose a hero, move next to the chest and spend 1 AP.'
  if (range(a, chest) !== 1 || !sight(a, chest))
    return 'Move next to the chest with a clear line of sight. Opening costs 1 AP.'
  if (!a.left) return 'Opening costs 1 AP. You have 0 AP left. End this activation or undo the move.'
  return has(a, 'Knockdown')
    ? 'Stand up before opening this chest.'
    : 'Click to open for 1 AP and draw Treasure.'
}
// An immobilized hero can lack even a single usable action. Waiting spends
// that hero's turn and resolves the same start effects as any other action.
function needsHeroWait(a) {
  if (!a || a !== readyHero || !choosingHero() || skill || moving.size) return false
  return !lineup(a).some(k => {
    if (!targets(a, k).length) return false
    if (k === 'flicker' || k === 'ghost') return flickerSpots(a).length > 0
    if (k === 'mend') return boneSpots(a, 6).length > 0
    return true
  })
}
function runControl(a) {
  if (needsHeroWait(a)) return btn('waitHero ' + a.id, 'Wait · No moves or actions', 'runButton')
  const ready = lineup(a).includes('run') && legal(a, 'run')
  const condition = a.ran
    ? 'Running · ' + a.move + ' SPD'
    : has(a, 'Knockdown')
      ? 'Knockdown'
      : has(a, 'Immobile')
        ? 'Immobile'
        : !a.left
          ? 'No AP'
          : 'AP spent'
  const label = ready ? 'Run · 2× SPD' : a.ran ? condition : 'Run · ' + condition
  return btn(
    'action run',
    label,
    'runButton' + (a.ran ? ' running' : ''),
    !ready,
    'Run · Page 17. Forfeit all AP to double total Speed for this activation.'
  )
}
function liveCardPanel(a, msg) {
  if (choosingForm(a))
    return (
      rangeButton(a) +
      '<div class="eyebrow">Roxor · Molten Core</div><h3>Choose a form</h3>' +
      btn('action rockform', 'Rock Form · +1 green ARM and status immunity') +
      btn('action fireform', 'Fire Form · +1 green ATT and Fire') +
      (canUndoActivation() ? btn('unpick', 'Undo activation') : '') +
      '<p>Choose again at the start of each activation.</p>'
    )

  const chest = live().find((b) => b.type === 'chest' && a.side === 'H' && range(a, b) === 1 && sight(a, b))
  const extra = chest
    ? btn('action open', 'Open chest · 1 AP', 'primary', !targets(a, 'open').length)
    : ''
  const hint =
    skill === 'shift'
      ? 'Choose a blue anchor for the new base.'
      : skill
        ? actions[skill][0] +
          ' · ' +
          (canAim(a, skill)
            ? 'Aim at any square. Walls block sight, models do not (p. 23). Use Cancel to stop aiming.'
            : aims.length
              ? 'Choose a highlighted target.'
              : 'Choose a blue square.')
        : a.left === 0
          ? 'No AP left.' + (a.move ? ' You can still move.' : '')
          : a.n === 2
            ? 'Select the upper left square of your new base.'
            : 'Select a blue square to move or a skill to act.'
  return (
    '<div class="split"><span class="eyebrow">' +
    (a.side === 'H' && !isPocket() ? a.name + ' · ' + a.left + ' AP · ' + a.move + ' SPD · ' + a.hp + ' HP' : msg) +
    '</span>' +
    (!isPocket() ? btn('review ' + a.id, 'Expand', 'plain sky') : '') +
    '</div>' +
    (!isPocket() && !skill ? rangeButton($id(a.id)) : '') +
    (flying(a)
      ? '<div class="flight">✦ Fly · ' +
        (a.buff.includes('Wizard Wings')
          ? 'Wizard Wings'
          : effects(a).find((c) => c.fx === 'fly')?.name || 'Innate') +
        '</div>'
      : '') +
    (a.type === 'roxor' && a.form ? '<div class="eyebrow">' + actions[a.form][0] + '</div>' : '') +
    charmShortcut(a) +
    (a.side === 'H' ? heroActions(a,true) : cardRack(a, true)) +
    (tags(a) ? '<div>' + tags(a) + '</div>' : '') +
    '<div class="split">' +
    btn('move', skill ? 'Cancel target' : 'Move · ' + a.move, 'plain sky', !skill) +
    btn('undo', 'Undo move', 'plain dim', !undo) +
    '</div>' +
    (skill || !a.left || a.n === 2 ? '<p class="tiny">' + hint + '</p>' : '') +
    extra +
    runControl(a) +
    (a === actor() ? btn('finish', 'End activation', 'primary endTurn') : '')
  )
}
function gearPreview(t, c, slot) {
  const replaced = t.gear[slot],
    after = { ...t, gear: { ...t.gear, [slot]: c } }
  if(kingRules(g.setup)&&isTreasure(c))
    for(const k in after.gear)if(k!==slot&&isTreasure(after.gear[k]))delete after.gear[k]
  if (!hasFx(after, 'greed')) for (let k of ['I2', 'A2', 'W2']) delete after.gear[k]
  const value = (a, s) =>
    s === 'HP' ? cards[a.type].hp + sumBonus(a, s) : s === 'AP' ? a.ap + sumBonus(a, s) : poolView(pool(a, s))
  const changes = [...stats, 'HP', 'AP']
    .filter((s) => bonus(t, s) !== bonus(after, s))
    .map(
      (s) =>
        '<span>' +
        s +
        ' ' +
        value(t, s) +
        ' → ' +
        value(after, s) +
        (s === 'AP' ? ' next activation' : '') +
        '</span>'
    )
  const lost = Object.keys(t.gear)
    .filter((k) => !after.gear[k])
    .map((k) => t.gear[k].name)
  if (g.phase === 'end') {
    const loss = [...(replaced ? [replaced.name] : []), ...lost]
    return targetLabel(t, '<b>Equip · '+t.name+'</b>' +
      (loss.length ? '<small>Replaces '+loss.join(', ')+'</small>' : ''))
  }
  const heading =
    '<b>' +
    t.name +
    '</b><span>' +
    slotWord(c.slot) + (slot.length > 1 ? ' 2' : '') + ' · ' +
    (replaced ? 'Replaces ' + replaced.name : 'Empty slot') +
    '</span>'
  return (
    targetLabel(t, heading) +
    changes.join('') +
    (replaced ? '<small>Lose ' + gearLine(replaced) + '</small>' : '') +
    (lost.length ? '<small>Also lose ' + lost.join(', ') + '</small>' : '')
  )
}
function canUseSymbol(d, t) {
  if (!d || !['h', 'p'].includes(d.kind) || t.side !== 'H' || !t.hp || (d.target && d.target !== t.id))
    return false
  return (
    ((d.kind === 'h' || d.luck) && (t.hp < t.max || t.bad.length)) ||
    ((d.kind === 'p' || d.luck) && t.pot < t.cap)
  )
}
function cleanSymbols() {
  let n = 0
  while (
    g.pending.length &&
    ['h', 'p'].includes(g.pending[0].kind) &&
    !heroes().some((t) => canUseSymbol(g.pending[0], t))
  ) {
    g.pending.shift()
    n++
  }
  if (n) note(n + ' unused reward' + (n === 1 ? '' : 's') + ' · No eligible hero.')
}
function howMany() {
  const d = g.pending[0]
  let n = 0
  for (const p of g.pending) {
    if (p.replaced!==d.replaced || p.healer !== d.healer || p.kind !== d.kind || p.target !== d.target || p.luck !== d.luck) break
    n++
  }
  return n
}
function skipSymbols() {
  const n = howMany()
  g.pending.splice(0, n)
  note('Passed ' + n + ' reward' + (n === 1 ? '' : 's') + '.')
}
function spendSymbol(t, multiple = false) {
  const d = g.pending[0]
  if ((d.kind === 'h' || d.luck) && t.hp < t.max) {
    const n = multiple ? Math.min(howMany(), t.max - t.hp) : 1
    for (let j = 0; j < n; j++) resolveDrop('heal', t)
  } else if ((d.kind === 'p' || d.luck) && t.pot < t.cap) resolveDrop('potion', t)
  else if (t.bad.length === 1) resolveDrop('clear', t, t.bad[0])
  else {
    document.querySelector('[data-do^="drop clear ' + t.id + ' "]')?.focus()
    return
  }
  render()
}
function symbolsPanel() {
  const d = g.pending[0],
    n = howMany(),
    heart = d.kind === 'h',
    noun = (heart ? 'heart' : 'potion') + (n > 1 ? 's' : '')
  return (
    headline(
      d.replaced ? 'Treasure discarded · '+d.replaced : d.healer ? 'Healer · Double hearts' : 'Reward',
      n + ' ' + noun + ' available',
      heart
        ? 'Heal a wound or clear a status. Choose a hero here or on the map.'
        : 'Refill one bottle. The hero can use it later for any recipe below.'
    ) +
    list(
      heroes().filter((t) => canUseSymbol(d, t)),
      (t) => {
        const dam = t.max - t.hp
        return (
          '<div class="rewardHero"><div class="supplyHead">' +
          targetPortrait(t) +
          '<b>' +
          t.name +
          '</b><span>♥ ' +
          t.hp +
          '/' +
          t.max +
          '</span></div>' +
          ((heart || d.luck) && dam
            ? btn('drop heal ' + t.id, healLabel(t)) +
              (dam > 1 && n > 1 ? btn('multiHeal ' + t.id, healLabel(t, Math.min(dam, n)), 'primary') : '')
            : '') +
          (heart || d.luck ? list(t.bad, (s) => clearButton(t, s, true)) : '') +
          ((!heart || d.luck) && t.pot < t.cap
            ? list(recipes(t), ([p]) => '<p><b>' + p + '</b> · ' + potionText(p)[1] + '</p>') +
              btn('drop potion ' + t.id, 'Refill · ' + t.pot + ' → ' + (t.pot + 1) + ' of ' + t.cap, 'primary')
            : '') +
          '</div>'
        )
      }
    ) +
    btn('skipGroup', 'Pass ' + (n > 1 ? 'all ' + n + ' ' : '') + noun, 'plain dim')
  )
}
function mobLabel(r) {
  const count = r?.src?.find(([name]) => name === 'Mob')?.[1].length
  return count ? ' <span class="mobBonus">Mob +' + count + ' blue</span>' : ''
}
function sources(src) {
  return (
    '<div class="sources">' +
    list(
      src || [],
      ([name, s]) =>
        '<span' +
        (name === 'Mob' ? ' class="mobBonus"' : '') +
        '>' +
        name +
        (name === 'Mob' ? ' +' + s.length : '') +
        ' ' +
        poolView(s) +
        '</span>'
    ) +
    '</div>'
  )
}
function animatedPool(r,context='') {
  return (
    sources(r.src) +
    '<div class="rolls">' +
    list(r.dice, (d) => {
      const start = 'BRG'.indexOf(d.col) * 6
      const val = { h: 'Heart', p: 'Potion', hp: 'Heart + potion' }[d.drop] || d.value + ' ★'
      return (
        '<div title="' +
        val +
        (d.discard ? ' · Discarded' : '') +
        '" aria-label="' +
        val +
        '" data-roll="' + context + '" class="cubeBox ' +
        (d.discard ? 'discard' : '') +
        '"><div class="cube">' +
        list([0, 1, 2, 3, 4, 5], (j) => art('d' + (start + ((j + d.face) % 6)), 'face')) +
        '</div></div>'
      )
    }) +
    (r.staticStars || !r.dice.length ? '<b class="static">' + r.staticStars + ' ★ fixed</b>' : '') +
    '<strong>' +
    r.total +
    ' ★</strong></div>' +
    lossNote(r)
  )
}
function hoverRule(e) {
  const box = $('guideTip'),
    target = ruleTarget(e.target)
  if (!target) {
    box.hidden = true
    return
  }
  const host = target.closest('dialog[open]') || (modal.open ? modal : document.body)
  if (box.parentElement !== host) host.append(box)
  box.setAttribute('role','tooltip')
  paintReference(box, target)
  positionHelp(box, target.getBoundingClientRect())
}
// A redraw under a stationary pointer must not open a new tooltip.
let lastReference
function inspectPointer(e) {
  if (e.pointerType==='touch'||e.buttons||e.target===canvas) return
  const current=ruleTarget(e.target)
  if (current===lastReference && !$('guideTip').hidden) return
  lastReference=current
  hoverRule(e)
}
document.addEventListener('pointermove',inspectPointer)
document.addEventListener('pointerover',e=>{if(e.pointerType==='pen')inspectPointer(e)})
let keyboardReference = false
document.addEventListener('keydown',e=>{keyboardReference=e.key==='Tab'})
document.addEventListener('pointerdown',()=>{keyboardReference=false;$('guideTip').hidden=true},true)
document.addEventListener('focusin', (e) => {
  if (keyboardReference && e.target.matches(':focus-visible')) hoverRule(e)
})
document.addEventListener('pointerout', (e) => {
  if (e.pointerType !== 'touch' && (!e.relatedTarget || !ruleTarget(e.relatedTarget)))
    $('guideTip').hidden = true
})
document.addEventListener(
  'scroll',
  () => {
    $('guideTip').hidden = true
  },
  true
)
document.addEventListener('keydown', (e) => {
  if (!$('fight').hidden && e.key === 'Escape') dismissFight()
})
try {
  const state = JSON.parse(localStorage.getItem(saveKey))
  if (state?.setup) {
    g = state
    if(g.setup.conversions==null) g.setup.conversions=false
    // Older saves could retain Rage and its final unused strike on a spent hero.
    for (const a of g.units) if (!isRaging(a)) endRage(a)
    buildBoard()
    liveSave = true
  }
} catch {
  g = null
}
if (!g) newGame({ ...defaultSetup(), layout: true, draft: true, role: 'H' })
quick = !!g.setup.fast
homeScreen()
sizeBoard()
// Direct links from the offline miniature index open the same read-only studio.
function openGalleryLink(){
  if(!homeOpen)return
  const id=/^#mini-([a-z0-9_-]+)$/.exec(location.hash)?.[1]
  if(id&&newModels.includes(id)){
    shelf='New'; modelQuery=''
    openModel(collection.indexOf(galleryModel(id)))
  }
}
window.addEventListener('hashchange',openGalleryLink)
openGalleryLink()
