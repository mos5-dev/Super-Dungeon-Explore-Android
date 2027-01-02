// PC edition 7 — contextual cards and a live Consul roster
function poolWords(s) {
  const parts = ['B', 'R', 'G']
    .map((k, i) => {
      const n = [...(s || '')].filter((c) => c === k).length
      return n ? n + ' ' + ['blue', 'red', 'green'][i] : ''
    })
    .filter(Boolean)
  const fixed = [...(s || '')].filter((k) => !faces[k]).reduce((n, k) => n + (+k || 0), 0)
  if (fixed) parts.push(fixed + ' ★ fixed')
  return parts.join(' + ') || '0'
}
function lossNote(r) {
  if (!r?.penalty) return ''
  const discarded = r.dice.find((d) => d.discard)
  if (!discarded) return ''
  const value = { p: 'potion', h: 'heart', hp: 'heart + potion' }[discarded.drop] || discarded.value + ' ★'
  return (
    '<small class="lossNote">' +
    r.owner +
    '’s ' +
    r.penalty +
    ' · Highest ' +
    r.stat +
    ' die discarded (' +
    value +
    ')</small>'
  )
}
function goldWarning(a, stat) {
  return stat === 'WILL' && hasFx(a, 'gold')
    ? '<div class="drawSource">' + a.name + '’s Fool’s Gold discards the highest WILL die on this roll.</div>'
    : ''
}

// Keep the recipe with the model that supplies it, including a borrowed potion.
function mayBrew(a) {
  return (
    !currentControl() &&
    !scouting &&
    a?.side === 'H' && recipes(a).length>0 &&
    a.hp > 0 &&
    a.id > 0 &&
    g.setup.role !== 'C' &&
    !g.warp &&
    !bossTurn() &&
    !g.pending.length &&
    ['initiative', 'play', 'end', 'spawn', 'order', 'offer', 'revive'].includes(g.phase)
  )
}
function recipeLine(a, name, c, i, active) {
  const [, desc, span] = potionText(name),
    why = active ? unavailable(a, i) : ''
  const tag = active ? 'button' : 'span'
  const cmd = active ? ' data-do="potions ' + a.id + ' ' + i + '"' + (why ? ' disabled' : '') : ''
  const label =
    why === 'No potions left' ? 'Empty' : why === 'Owner is Choked' ? 'Choke' : why ? 'Situational' : 'Potion'
  const source = name === 'Dragon’s Blood' ? 'Starfire · The Red Stuff' : ''
  const descText =
    (source ? source + ' · ' : '') +
    name +
    '\n' +
    desc +
    '\n' +
    span +
    (why ? '\n' + why : active ? '\n' + a.name + ' spends ' + c + ' bottle · No AP.' : '')
  return (
    '<' +
    tag +
    cmd +
    ' class="ability potion"' +
    markup(descText) +
    '><i>✦</i><b>' +
    name +
    (source ? '<small class="granted">' + source + '</small>' : '') +
    '</b><span>' +
    label +
    '</span></' +
    tag +
    '>'
  )
}
function upgradeList() {
  const none = '<div class="consulPerks"><h3>No Consul equipment</h3><p>' + upgradeProgress() + '</p></div>'
  return g.enemyCards.length
    ? '<div class="consulPerks"><h3>Monsters except dungeon bosses</h3>' +
        list(g.enemyCards, (c) =>
          btn('photo ' + c.img, art(c.img, 'avatar') + '<b>' + c.name + '</b> ' + gearLine(c), 'row')
        ) +
        '</div>'
    : none
}
function showUpgrade() {
  if (!g.upgradeNotices?.length || modal.open || homeOpen) return false
  const c = g.upgradeNotices.shift()
  show(
    'Consul gained Loot',
    '<div class="lootAward">' +
      gearBadge(c) +
      '<div><h3>' +
      c.name +
      '</h3><p>Every monster including mini-bosses and reinforcements gains this card. Dungeon bosses and spawning points gain no bonus.</p><p class="gold">' +
      gearLine(c) +
      '</p>' +
      btn('close', 'Continue', 'primary') +
      '</div></div>',
    true
  )
  modal.classList.add('enemyAward')
  return true
}
function rosterTypes() {
  const k = tileCount() === 2 ? g.setup.minis[0] : g.setup.boss
  const packsHere = Object.keys(packs)
    .filter((t) => packCount(t))
    .flatMap((t) => Object.keys(packs[t]))
  if (packsHere.includes('burning')) packsHere.push('gel')
  return [
    ...new Set([
      ...enemies().map((a) => a.type),
      k,
      ...g.setup.minis.slice(0, tileCount() === 5 ? 2 : 1),
      ...packsHere
    ])
  ].filter((t) => cards[t])
}
function troopCopies(t) {
  return enemies().filter((a) => a.type === t)
}
function troopCount(t, n) {
  const size = reserveSize(t)
  return (
    n +
    ' on board' +
    (size
      ? ' · ' + supplyLeft(t) + ' in reserve'
      : t === 'gel'
        ? ' · Appears through Splurt'
        : ' · ' + cards[t].tag)
  )
}
function inspectTroop(t) {
  const units = troopCopies(t)
  if (!units.length)
    return show(cards[t].name, detailCard(t + 'card') + modelButton(t) + btn('supply', 'View monster supply'))
  if (units.length === 1) return info(units[0])
  show(
    cards[t].name + ' · ' + units.length + ' on board',
    '<p>' +
      troopCount(t, units.length) +
      '</p>' +
      list(units, (u, i) =>
        person(
          u,
          'info ' + u.id,
          '#' + (i + 1) + ' · Room ' + (roomOf(u) + 1) + '<br>' + turnText(u),
          turnState(u)
        )
      ) +
      btn('supply', 'Monster supply')
  )
}
function itemWords(c) {
  const skill = c.skill ? ' · ' + actions[c.skill][0] + ' · ' + abilityCost(c.skill) + ' · ' + abilityText(c.skill) : ''
  return (gearPassive(c) + skill)
    .replace(/<i class="die ([BRG])"[^>]*><\/i>/g, (_, k) => ' ' + poolWords(k))
    .replace(/<[^>]+>/g, '')
}
function mountConsul() {
  if (g.phase === 'layout' || g.winner === 'Heroes') return
  const mission = $('mission')
  const figures = list(rosterTypes(), (k) => {
    const copies = troopCopies(k),
      n = copies.length,
      q = cards[k],
      u = copies[0]
    const stats = ['ATT', 'ARM', 'WILL', 'DEX']
      .filter((s) => q[s])
      .map((s) => s + ' ' + poolWords(u ? pool(u, s) : q[s]))
    const done = copies.filter((a) => turnState(a) === 'spent').length
    const active = copies.some((a) => turnState(a) === 'acting')
    const state = !n ? 'reserveOnly' : active ? 'acting' : done === n ? 'spent' : 'ready'
    const status = !n
      ? ''
      : n === 1
        ? turnText(u)
        : [active ? 'One active now' : '', done + ' of ' + n + ' finished'].filter(Boolean).join(' · ')
    const count = done && done < n ? n - done + '/' + n : n
    const body = [
      q.name,
      troopCount(k, n),
      status,
      equipmentHint(q),
      stats.slice(0, 2).join(' · '),
      stats.slice(2).join(' · '),
      (q.abilities || []).map((s) => actions[s][0]).join(' · '),
      n ? 'Inspect on board' : 'Inspect card'
    ]
      .filter(Boolean)
      .join('\n')
    return (
      '<button class="troop ' +
      state +
      '" data-do="legion ' +
      k +
      '" aria-label="' +
      q.name +
      ' · ' +
      troopCount(k, n) +
      (status ? ' · ' + status : '') +
      '"' +
      markup(body) +
      '>' +
      art('figure-' + k) +
      (n ? turnMark(state) + '<b>' + count + '</b>' : '') +
      '</button>'
    )
  })
  mission.innerHTML =
    '<nav id="consulRail" aria-label="Consul forces">' +
    '<button data-do="supply" class="bannerLabel"' +
    markup(
      'Consul\nGray with a check means all copies have finished. A fraction shows copies left to finish out of those on the board. Faded portraits without a number are in reserve.\nOpen the shared monster supply.'
    ) +
    '>Consul</button>' +
    '<div class="enemyLine">' +
    figures +
    '</div>' +
    tableMenuButton() +
    '</nav>'
  const line = mission.querySelector('.enemyLine')
  line.onwheel = (e) => {
    if (line.scrollWidth > line.clientWidth) {
      line.scrollLeft += e.deltaY
      e.preventDefault()
    }
  }
}

// Only the two current markers and the three cards have help on the mat.
function annotateTracker(root) {
  const effect =
    adventure() === 'star'
      ? 'Born of Fire · Heroes entering a square next to a spawning point suffer Fire.\nDragon’s Blood · Trade 1 wound for a red ATT die and Fire.'
      : adventure() === 'roxor'
        ? 'Jagged Earth · Squares next to spawning points are difficult terrain for heroes.\nPrecious Metals · Once a round, trade two unequipped Loot for one draw.'
        : adventure()==='drakk'?'Shadows & Fog · −2 range against spawning points. Hidden Lever · Rotate the room when a spawn point falls. Halloween · Raise Bone Piles on arrival. Transfixing Gaze · Stun within 3 on timeout.'
        : 'The mini-boss leads this two-hero adventure. Inspect the boss card for its attacks.'
  const bossEffect =
    g.boss && adventure() === 'star'
      ? '\nBurning Blades · Minions and denizens gain Fire.'
      : g.boss && adventure() === 'roxor'
        ? '\nMolten Core · Rock Form grants armor and status immunity. Fire Form grants attack and Fire.'
        : ''
  const help = [
    [
      '.trackStep.here:not(.goldStep)',
      'Power · ' +
        g.power +
        ' / '+powerLimit()+'\n' +
        nextMilestone() +
        '\nWounds from both sides advance Power. Fire damage and Backlash are exceptions.\n' +
        g.nextSkulls +
        ' bonus skulls banked.'
    ],
    [
      '.trackStep.here.goldStep',
      'Loot meter · ' +
        g.meter +
        ' / 15\n' +
        untilLoot() +
        '. Every third wound dealt by heroes earns a draw. The meter resets each round.'
    ],
    [
      '.lootTab',
      'Loot · ' +
        g.deck.length +
        ' cards left\nDraw from this deck as heroes deal wounds. Equip the card, hold it until round end or sacrifice it for a benefit.'
    ],
    [
      '.treasureTab',
      'Treasure · ' +
        g.treasure.length +
        ' cards left\nSpend 1 AP beside a chest to open it. Defeating a mini-boss or Boo Booty also earns a draw.'
    ],
    [
      '.dragonTab',
      bossName() + (adventure() ? ' · Adventure Effects' : ' · Dungeon boss') + '\n' + effect + bossEffect
    ]
  ]
  for (const [selector, value] of help) {
    const el = root.querySelector(selector)
    if (!el) continue
    el.dataset.help = value
    el.removeAttribute('title')
    if (root === modal && el.classList.contains('here')) el.tabIndex = 0
  }
}
function hoverTracker(e) {
  const pad = 3
  const target = [...$('trackerTile').querySelectorAll('[data-help]')].find((el) => {
    const r = el.getBoundingClientRect()
    return (
      e.clientX >= r.left - pad &&
      e.clientX <= r.right + pad &&
      e.clientY >= r.top - pad &&
      e.clientY <= r.bottom + pad
    )
  })
  if (!target) return mapTip(e,'Adventure tracker · '+nextMilestone(),'earth')
  const box = $('tip')
  displayHelp(box, target)
  positionMapTip(box, e)
}

// Use hard line breaks as paragraph boundaries, never as raw HTML.
function cardHelp(box, title, lines, theme, badge = '') {
  const stamp = JSON.stringify([title, lines, theme, badge])
  if (box.dataset.stamp !== stamp || !box.firstElementChild) {
    const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    const edge =
      '<svg class="illumination" viewBox="0 0 48 14" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M1 7h33l6-5 6 5-6 5-6-5M8 7q22-10 22 0t-9 2q0-4 4-3"/><path fill="currentColor" d="m38 7 2-2 2 2-2 2z"/></svg>'
    box.dataset.stamp = stamp
    box.dataset.tint = theme
    box.innerHTML =
      '<div class="inkHead">' +
      edge +
      '<b>' +
      esc(title) +
      '</b>' +
      (badge ? '<em>' + esc(badge) + '</em>' : '') +
      '</div>' +
      (lines.length
        ? '<div class="paperNote">' +
          list(lines, (line) => {
            const parts = line.split(' — ')
            return (
              '<p>' +
              (parts.length > 1 ? '<strong>' + esc(parts.shift()) + '</strong> ' : '') +
              esc(parts.join(' — ')) +
              '</p>'
            )
          }) +
          '</div>'
        : '')
  }
  box.hidden = false
}
function displayHelp(box, target) {
  const lines = target.dataset.help.split('\n').filter(Boolean),
    potion = target.matches('.potion')
  let title,
    badge = '',
    theme = target.closest('.enemyCard,#consulRail,.dragonTab')
      ? 'enemy'
      : target.closest('.adventureMat')
        ? 'earth'
        : 'hero'
  if (potion) {
    theme = 'potion'
    title = lines.shift()
    badge = 'Potion'
  } else if (target.matches('.ability,.grantedSkill')) {
    title = target.querySelector('b')?.firstChild?.textContent || target.textContent.trim()
    badge = target.dataset.cost || (target.querySelector('i')?.textContent || '') + ' AP'
  } else if (target.closest('.traits')) {
    title = target.textContent.trim()
    badge = 'Trait'
  } else if (target.matches('.attr,.countIcon,.cardName span')) {
    const first = lines.shift().split(' · ')
    title = first.shift()
    if (first.length) lines.unshift(first.join(' · '))
    if (target.matches('.attr')) badge = target.firstChild.textContent
  } else {
    title = lines.shift()
    if (target.matches('.troop')) badge = 'Consul'
    if (target.matches('.consulLoot')) {
      badge = 'Loot'
      theme = 'earth'
    }
    if (target.dataset.do === 'drop discard') theme = 'earth'
  }
  cardHelp(box, title, lines, theme, badge)
}
function positionHelp(box, r) {
  const w = box.offsetWidth,
    h = box.offsetHeight,
    pad = 10
  const above = r.top - h - pad,
    below = r.bottom + pad
  let x = r.left + (r.width - w) / 2,
    y = below
  if (r.right + pad + w < innerWidth - pad) {
    x = r.right + pad
    y = r.top - 8
  } else if (r.left - pad - w >= pad) {
    x = r.left - pad - w
    y = r.top - 8
  } else if (below + h > innerHeight - pad && above >= pad) y = above
  box.style.left = Math.min(innerWidth - w - pad, Math.max(pad, x)) + 'px'
  box.style.top = Math.min(innerHeight - h - pad, Math.max(pad, y)) + 'px'
}
function positionMapTip(box, e) {
  const s = $('stage').getBoundingClientRect(),
    x = e.clientX - s.left,
    y = e.clientY - s.top
  const w = box.offsetWidth,
    h = box.offsetHeight
  let left = x + 16,
    top = y - h - 11
  if (left + w > s.width - 5) left = x - w - 16
  if (top < 6) top = y + 17
  box.style.left = Math.max(5, Math.min(s.width - w - 5, left)) + 'px'
  box.style.top = Math.max(5, Math.min(s.height - h - 6, top)) + 'px'
}
function mapTip(e, value, theme) {
  const box = $('tip'),
    parts = value.split(' · '),
    name = parts.shift()
  cardHelp(box, name, parts.length ? [parts.join(' · ')] : [], theme)
  positionMapTip(box, e)
}
window.addEventListener('resize', () => {
  $('guideTip').hidden = $('tip').hidden = true
})
document.addEventListener('focusout', () => {
  $('guideTip').hidden = true
})
