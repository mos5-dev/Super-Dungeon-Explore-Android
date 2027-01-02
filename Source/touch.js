// One rules engine for desktop and phone. Difficulty changes only the computer's moves.
const strategies = {
  Easy: 'Moves slowly. Attempts at most one attack against each model per round.',
  Medium: 'Moves at a measured pace. Attempts at most two attacks against each model per round.',
  Hard: 'The original v7 challenge. Pursues weakened targets and presses the attack.'
}
function difficultyMenu() {
  if (setup.role === 'both') return ''
  return (
    '<section id="difficulty"><div class="aiCaption">' +
    (setup.role === 'C' ? 'Hero' : 'Consul') +
    ' AI</div><div role="group" aria-label="AI difficulty">' +
    list(
      Object.keys(strategies),
      (level) =>
        '<button data-do="difficulty ' +
        level +
        '" aria-pressed="' +
        (setup.difficulty === level) +
        '"><i>' +
        '◆'.repeat(Object.keys(strategies).indexOf(level) + 1) +
        '</i>' +
        level +
        '</button>'
    ) +
    '</div><p aria-live="polite">' +
    strategies[setup.difficulty] +
    '</p></section>'
  )
}
function chooseDifficulty(level) {
  if (!Object.hasOwn(strategies, level) || !$('difficulty')) return
  setup.difficulty = level
  for (const b of $('difficulty').querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(b.dataset.do === 'difficulty ' + level))
  $('difficulty').querySelector('p').textContent = strategies[level]
}
function upgradeProgress() {
  if(kingRules(g.setup))return 'Classic uses Mighty Monsters.'
  if(g.setup.team.length!==5)return 'Shared Loot is available during a five-hero Siege.'
  if(!g.overcharge&&!g.boss)return 'Overcharge grants one shared Loot card. '+(31-g.power)+' Power to go.'
  return 'No shared Loot is in play.'
}
const takesGear = (q) => kingRules(g.setup) ? q.tag==='Minion'||q.tag==='Denizen' : !q.site&&!q.final&&q.tag!=='Dungeon Boss'
function equipmentHint(q) {
  if (!takesGear(q)) return 'No shared gear for this model'
  return g.enemyCards.length
    ? 'Consul gear · ' + g.enemyCards.map((c) => c.name).join(', ')
    : 'No Consul equipment'
}
function enemyEquipment(a) {
  if (a.side !== 'C' || a.site || a.id < 0) return ''
  if (!takesGear(a) || !g.enemyCards.length) return '<p class="enemyGearEmpty">' + equipmentHint(a) + '</p>'
  return (
    '<div class="enemyGear">' +
    list(g.enemyCards, (c) =>
      btn(
        'photo ' + c.img,
        art(c.img, 'avatar') + '<span>' + c.name + '<br>' + gearLine(c) + '</span>',
        'row'
      )
    ) +
    '</div>'
  )
}
function askActivation(b) {
  if (b.side === 'H') return selectTurnHero(b)
  show(
    'Activate ' + b.name + '?',
    '<div class="buttons activateChoice">' +
      btn('close', 'Go back') +
      btn('activate ' + b.id, 'Activate monster', 'primary') +
      '</div>' +
      rangeButton(b) +
      btn('review ' + b.id, 'Expand') +
      (has(b, 'Fire') ? '<p class="drawSource">Fire deals one wound at activation.</p>' : '') +
      tags(b) +
      cardRack(b)
  )
  modal.classList.add('activateSheet')
}
function beginUnit(b, deferRender=false) {
  if (!b || g.phase !== 'play' || actor() || autoSide() || choice() || !available().includes(b)) return
  if (modal.open) modal.close()
  hidePeek()
  frameUnit(b)
  // Human picks only. Save the unit before automatic Fire, Tough, AP and buff changes.
  const pick = { unit: copy(b), points: g.points, log: g.log.slice(), round: g.round, phase: g.phase }
  const timeoutBefore = g.timeout
  activate(b)
  if (actor() === b && b.hp && g.phase === 'play' && !choice() && !g.winner && timeoutBefore === g.timeout)
    g.repick = pick
  if (!deferRender) render()
}
// Only a committed move or action starts a hero's turn.
// A start-of-activation effect can end the turn before the requested action.
function commitPiece(model) {
  if (model && model === actor()) return model
  if (!model || model !== readyHero || !choosingHero()) return null
  const source = readySource
  readyHero = readySource = null
  beginUnit(source,true)
  return actor() === source && source.hp && !choice() && !g.winner ? source : null
}
function commitSkill(model,k,target,hit) {
  const unit = commitPiece(model)
  if (!unit) { skill = undo = null; return false }
  return act(unit,k,target === model ? unit : target,hit)
}
function canUndoActivation() {
  const p = g?.repick,
    a = g && actor()
  return !!(
    p &&
    a?.hp &&
    a.id === p.unit.id &&
    g.round === p.round &&
    g.phase === 'play' &&
    g.side === a.side &&
    !homeOpen &&
    !choice() &&
    !autoSide() &&
    !g.winner &&
    a.left === a.allowance &&
    a.move === a.pace &&
    !a.ran
  )
}
function undoActivation() {
  if (!canUndoActivation()) return false
  const { unit, points, log } = g.repick
  g.units[g.units.indexOf(actor())] = unit
  g.points = points
  g.log = log
  g.active = null
  delete g.repick
  hidePeek()
  clearHover()
  viewCache.clear()
  undo = skill = staged = preview = null
  render()
  return true
}

// The twelve counters follow the subjects and colors on page 30.
const counterArt = {}
function makeCounters() {
  for (const key of Object.keys(afflict)) {
    const pic = new Image()
    pic.onload = () => {
      if (!homeOpen) paint()
    }
    pic.src = ART['status-' + key]
    counterArt[key] = pic
  }
}
function visibleConditions(a) {
  if (!a?.hp || a.id < 0) return []
  // Ash Cloud is temporary. Show Choke without creating a permanent, removable counter.
  return a.side === 'H' && !has(a, 'Choke') && choked(a) ? [...a.bad, 'Choke'] : a.bad
}
function counterIcons(a) {
  const bad = visibleConditions(a)
  if (!bad.length) return ''
  const rows = Math.min(bad.length, bad.length === 4 ? 2 : 3)
  return (
    '<span class="counterIcons" style="--rows:' +
    rows +
    ';--cols:' +
    Math.ceil(bad.length / rows) +
    '" title="' +
    bad.join(', ') +
    '">' +
    list(bad, counterIcon) +
    '</span>'
  )
}
makeCounters()
function statusTag(s) {
  return (
    '<button class="tag harm" data-do="condition ' +
    s +
    '"' +
    markup(s + '\n' + afflict[s]) +
    '><img src="' +
    counterArt[s].src +
    '" alt="">' +
    s +
    '</button>'
  )
}
// Keep every symbol within this model's footprint, with HP and the turn check on the right.
function counterLayout(a, q, bad = visibleConditions(a)) {
  const span = a.n - 0.04,
    count = bad.length
  const rows = Math.min(count, count <= 2 ? 2 : count <= 3 || count === 5 || count === 6 ? 3 : 4)
  const cols = Math.ceil(count / rows)
  const size = Math.min(
    a.n === 2 ? 0.48 : 0.41,
    Math.max(0.25, 17 / scale),
    span / rows,
    (span - 2 * q) / cols
  )
  return bad.map((s, i) => {
    const col = Math.floor(i / rows),
      n = Math.min(rows, count - col * rows)
    const x = -span / 2 + col * size,
      y = (n / 2 - 1 - (i % rows)) * size
    return { s, x, y, size }
  })
}
function drawCounters(c, a, q, bad) {
  c.save()
  for (const { s, x, y, size } of counterLayout(a, q, bad)) {
    const pic = counterArt[s]
    if (!pic?.naturalWidth) continue
    c.fillStyle = '#100e22'
    c.fillRect(x, y, size, size)
    c.fillStyle = '#ffe5aa'
    c.fillRect(x + size * 0.035, y + size * 0.035, size * 0.93, size * 0.93)
    c.drawImage(pic, x + size * 0.07, y + size * 0.07, size * 0.86, size * 0.86)
  }
  c.restore()
}

const handView = matchMedia('(max-width:799px), (pointer:coarse) and (max-width:1400px)')
const isPocket = () => handView.matches
function adjustPhone() {
  document.documentElement.classList.toggle('phone', isPocket())
  document.documentElement.classList.toggle('sideways', isPocket() && innerWidth > innerHeight)
}
adjustPhone()
window.addEventListener('resize', () => {
  const change = document.documentElement.classList.contains('phone') !== isPocket()
  adjustPhone()
  if (change && !homeOpen && g && !modal.open && !rangeView) render()
})
function phoneMenu() {
  show(
    'Table menu',
    partyButton('tablePotions') +
      rulebook.button() +
      (g.setup.boxes ? btn('boxContents', 'Box contents · ' + selectedBoxes(g.setup.boxes).map(id => releases[id]?.name).filter(Boolean).join(' + ')) : '') +
      '<div class="grid">' +
      [
        ['tracker', 'Adventure tracker'],
        ['fit', 'Fit map'],
        ['follow', follow ? 'Follow AI · On' : 'Follow AI · Off'],
        ['log', 'Battle log'],
        ['supply', 'Monster supply'],
        ['deck Heroes', 'Card library'],
        ['shelf New', 'Miniatures'],
        ['help', 'How to play'],
        ['keys', isPocket() ? 'Touch controls' : 'PC controls'],
        ['homeMenu', 'Title screen']
      ]
        .map(([k, t]) => btn(k, t))
        .join('') +
      '</div>' +
      (isPocket()
        ? '<p class="leaf">Android Back returns one screen at a time. Select a portrait, then tap Expand to review the card. Hold an ability for details.</p>'
        : '') +
      '<p>' +
      (g.setup.role === 'both'
        ? 'Two local players'
        : aiDifficulty() + ' AI · ' + strategies[aiDifficulty()]) +
      '</p>' +
      '<small>' +
      (saved ? 'Saved on this device.' : 'Keep this screen open to continue.') +
      '</small>' +
      btn('close', onInitiative() ? 'Back to initiative' : 'Back to the board', 'primary')
  )
}
function expandHand(on) {
  const side = $('side')
  side.classList.toggle('spread', on)
  const control = $('sheetToggle')
  if (control) {
    control.textContent = on ? 'Show board ↓' : 'Expand ↑'
    control.setAttribute('aria-expanded', String(on))
  }
  side.querySelector(':scope>.stack')?.scrollTo(0, 0)
}
function mobileTable(stamp) {
  const side = $('side')
  side.classList.remove('spread', 'usingCard')
  if (!isPocket()) return

  let a = turnPiece()
  const playing = a && !choice() && !autoSide() && g.phase === 'play'
  const active = playing
    ? '<b>' + a.name + '</b> &nbsp; ' + a.left + ' AP · ' + a.move + ' SPD · ' + a.hp + ' HP'
    : null
  const hint = g.muster ? 'Place '+cards[g.muster.type].name : currentControl()
    ? currentControl().kind + ' · Choose destination'
    : skill
      ? '<b>' + actions[skill][0] + '</b> · Choose a target'
      : active ||
        (g.pending.length
          ? 'Resolve reward'
          : g.warp
            ? 'Teleport'
            : g.incoming
              ? 'Defense'
              : g.phase === 'layout'
                ? {
                    sites: 'Place '+placementName(),
                    start: 'Choose START',
                    heroes: 'Place '+placementName(),
                    chests: 'Place treasure',
                    ready: 'Ready'
                  }[g.place]
                : g.phase === 'revive'
                  ? 'Resurrection Charm'
                  : g.phase === 'initiative'
                    ? 'Choose your roller'
                    : g.phase === 'order'
                      ? 'Initiative'
                      : g.phase === 'spawn'
                        ? (spawnType?'Spawn '+placementName():'Spawn monsters')
                        : g.phase === 'over'
                          ? 'Adventure complete'
                          : g.phase === 'end'
                            ? 'End of round'
                            : autoSide() ? 'Computer · '+(g.side==='H'?'Heroes':'Consul')
                              : g.side === 'H' ? 'Heroes’ turn' : 'Consul · Your turn')
  const bar = document.createElement('div')
  bar.className = 'sheetTop'
  bar.innerHTML =
    (skill ? btn('move', actions[skill][0] + ' · Cancel ×', 'cancelAim') : '<span>' + hint + '</span>') +
    '<button id="sheetToggle" aria-expanded="false" data-do="expandHand">Expand ↑</button>'
  if (playing && !skill && canShowRange($id(a.id)))
    bar.querySelector('#sheetToggle').insertAdjacentHTML('beforebegin', rangeButton($id(a.id), true))
  side.prepend(bar)
  if (playing) side.classList.add('usingCard')
  if (stamp !== prevPhase || skill) side.querySelector(':scope>.stack').scrollTop = 0
  if (g.incoming) side.querySelector(':scope>.stack').scrollTop = 0
}
// Keep the game surface free of persistent touch hover states.
// A stationary hold inspects, while a second touch always belongs to pinch zoom.
let inspectFinger,
  holdTimer,
  holdActive = false,
  skipTapUntil = 0
function cancelHold() {
  clearTimeout(holdTimer)
  inspectFinger = null
  if (holdActive) {
    skipTapUntil = performance.now() + 480
    holdActive = false
  }
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType !== 'touch') return
    const second = !!inspectFinger
    cancelHold()
    skipTapUntil = 0
    $('guideTip').hidden = $('tip').hidden = true
    if (second || !e.isPrimary) return
    inspectFinger = e
    const hotspot = ruleTarget(e.target)
    if (!hotspot && e.target !== canvas) return
    holdTimer = setTimeout(() => {
      if (!inspectFinger || !e.target.isConnected) return
      holdActive = true
      if (e.target === canvas) {
        if (drag) drag.moved = true
        pick(e)
      } else {
        hoverRule(e)
        if ($('guideTip').hidden) {holdActive=false;return}
        const tip = $('guideTip'),
          r = hotspot.getBoundingClientRect()
        const top = r.top - tip.offsetHeight - 14
        tip.style.top =
          Math.max(6, Math.min(innerHeight - tip.offsetHeight - 6, top >= 8 ? top : r.bottom + 14)) + 'px'
      }
    }, 410)
  },
  true
)
document.addEventListener(
  'pointermove',
  (e) => {
    if (inspectFinger && Math.hypot(e.clientX - inspectFinger.clientX, e.clientY - inspectFinger.clientY) > 9) {
      $('guideTip').hidden = $('tip').hidden = true
      cancelHold()
    }
  },
  true
)
for (const event of ['pointerup', 'pointercancel'])
  document.addEventListener(
    event,
    (e) => {
      if (e.pointerType === 'touch') {
        if (holdActive && e.target === canvas) {
          const el = $('tip')
          if (!el.hidden) {
            const tip = $('guideTip')
            tip.innerHTML = el.innerHTML
            tip.dataset.tint = el.dataset.tint
            delete tip.dataset.stamp
            const r = el.getBoundingClientRect()
            tip.hidden = false
            tip.style.top = Math.max(5, Math.min(innerHeight - tip.offsetHeight - 5, r.top)) + 'px'
            tip.style.left = Math.max(5, Math.min(innerWidth - tip.offsetWidth - 5, r.left)) + 'px'
          }
        }
        cancelHold()
      }
    },
    true
  )
document.addEventListener(
  'click',
  (e) => {
    if (performance.now() < skipTapUntil && e.detail) {
      e.preventDefault()
      e.stopImmediatePropagation()
      skipTapUntil = 0
    }
  },
  true
)
document.addEventListener(
  'contextmenu',
  (e) => {
    if (isPocket() || inspectFinger) {
      e.preventDefault()
      e.stopPropagation()
    }
  },
  true
)
