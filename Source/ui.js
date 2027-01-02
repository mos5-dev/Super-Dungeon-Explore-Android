const modal = $('popup'),
  saveKey = 'SDE.table.android9',
  copy = (o) => JSON.parse(JSON.stringify(o))
let homeOpen = false,
  liveSave = false,
  follow = false,
  staged = null
let saved = false,
  paused = false,
  groupName = 'Heroes',
  filter = '',
  galleryOffset = 0,
  prevPhase = '',
  setup,
  viewing,
  quick = false
const btn = (cmd, label, cl = '', disabled = false, title = '') =>
  `<button data-do="${cmd}" class="${cl}" ${disabled ? 'disabled' : ''} title="${title}">${label}</button>`
const art = (id, cl = '', name = '') => `<img data-art="${id}" class="${cl}" alt="${name}">`
// Each choice keeps a single click target, with the same model as the party rail.
// The adjacent text already supplies the accessible name.
function targetPortrait(u) {
  const spent = u.id > 0 && turnState(u) === 'spent'
  return art('figure-' + miniatureFor(u), 'targetPortrait' + (spent ? ' spent' : ''))
}
function targetLabel(u, content = u.name) {
  return '<span class="targetLabel">' + targetPortrait(u) + '<span>' + content + '</span></span>'
}
const list = (arr, fn) => arr.map(fn).join('')
const select = (id, opts, v) =>
  `<select aria-label="${id}" id="${id}">${list(opts, ([val, name]) => `<option value="${val}" ${v == val ? 'selected' : ''}>${name}</option>`)}</select>`
const headline = (what, title, desc = '') =>
  `<div class="eyebrow">${what}</div><h1>${title}</h1>${desc ? '<p>' + desc + '</p>' : ''}`
const hydrate = (el) =>
  el.querySelectorAll('img[data-art]').forEach((i) => {
    if (!i.src && ART[i.dataset.art]) i.src = ART[i.dataset.art]
  })
const poolView = (s) =>
  `<span class="dice">${list([...s], (d) => (faces[d] ? `<i class="die ${d}" role="img" aria-label="${{ B: 'Blue', R: 'Red', G: 'Green' }[d]} die"></i>` : d + '★'))}</span>`
const rollView = (r) =>
  !r
    ? ''
    : `<span class="dice">${list(r.dice, (d) => art('d' + ('BRG'.indexOf(d.col) * 6 + d.face), d.discard ? 'discard' : '', d.col + ' ' + (d.drop || d.value)))} ${r.staticStars ? ' +' + r.staticStars : ''} <b class="gold">${r.total}★</b></span>`
const squad = () => g.units.filter((a) => a.side === 'H')
const autoSide = () =>
  g.phase === 'play' && (g.setup.role === 'C' ? g.side === 'H' : !g.setup.human && g.side === 'C')
const bossName = () => cards[tileCount() === 2 ? g.setup.minis[0] : g.setup.boss].name
function person(a, cmd = 'info ' + a.id, extra = '', cl = '') {
  return btn(
    cmd,
    art('figure-' + miniatureFor(a), '', a.name) +
      `<div><b>${a.name}</b><span>${a.side === 'N' ? 'Chest' : `<span class="hp">♥ ${a.hp}/${a.max}</span> &nbsp; ${a.side === 'H' ? a.pot + '/' + a.cap + ' potions' : a.tag}`}</span>${counterIcons(a)}</div><em>${extra}</em>`,
    'person ' + cl + (a.id > 0 && turnState(a) === 'spent' ? ' spent' : '')
  )
}
// The attack stores its actual sight ray before movement, knockback or death.
function shotDiagram(shot) {
  if (!shot) return ''
  const { x, y, X, Y, focus } = shot
  const left = Math.max(0, Math.floor(Math.min(x, X, focus?.x ?? x)) - 1),
    top = Math.max(0, Math.floor(Math.min(y, Y, focus?.y ?? y)) - 1)
  const right = Math.min(width(), Math.ceil(Math.max(x, X, focus ? focus.x + 1 : x)) + 1),
    bottom = Math.min(height(), Math.ceil(Math.max(y, Y, focus ? focus.y + 1 : y)) + 1)
  const rect = (i, j, w, h, color) =>
    '<rect x="' + i + '" y="' + j + '" width="' + w + '" height="' + h + '" fill="' + color + '"/>'
  let grid = ''
  for (let i = left; i < right; i++)
    for (let j = top; j < bottom; j++) {
      grid += rect(
        i + 0.02,
        j + 0.02,
        0.96,
        0.96,
        !floor(i, j) ? '#996652' : tileAt(i, j) === '*' ? '#793b25' : '#263a54'
      )
      if (i && !edge(i - 1, j, i, j)) grid += rect(i - 0.06, j, 0.12, 1, '#e69867')
      if (j && !edge(i, j - 1, i, j)) grid += rect(i, j - 0.06, 1, 0.12, '#e69867')
    }
  const mark = (x, y, c) => rect(Math.floor(x) + 0.055, Math.floor(y) + 0.055, 0.89, 0.89, c)
  const separate = focus && (focus.x !== Math.floor(X) || focus.y !== Math.floor(Y))
  if (separate) grid += mark(focus.x, focus.y, '#ae5e12')
  grid += mark(x, y, '#176eac') + mark(X, Y, '#a93150')
  const path =
    '<path d="M' +
    x +
    ' ' +
    y +
    'L' +
    X +
    ' ' +
    Y +
    '" stroke-linecap="round" stroke-width=".09" stroke="#fff4aa"/>'
  const dot = (u, v) =>
    '<circle cx="' + u + '" cy="' + v + '" r=".092" fill="#ffffe9" stroke="#221823" stroke-width=".035"/>'
  return (
    '<details class="shotPath"><summary>Shot path · ' +
    Math.max(Math.abs(Math.floor(X) - Math.floor(x)), Math.abs(Math.floor(Y) - Math.floor(y))) +
    ' squares</summary>' +
    '<svg role="img" aria-label="Line of sight at the time of the attack" viewBox="' +
    [left, top, right - left, bottom - top].join(' ') +
    '">' +
    grid +
    path +
    dot(x, y) +
    dot(X, Y) +
    '</svg>' +
    '<small><b>Blue</b> attacker · <b>Red</b> defender · Brown walls' +
    (separate ? ' · Orange burst center' : '') +
    '<br>The line joins visible points in the two squares (p. 23).</small></details>'
  )
}
function logLine(l) {
  return l
    ? `<div class="row wrap"><small class="wideonly">Round ${l.round}</small> <b>${l.msg}</b>${l.atk?.stat && l.def?.stat ? '<small class="matchup">' + l.atk.stat + ' vs ' + l.def.stat + '</small>' : ''}${mobLabel(l.atk)} ${rollView(l.atk)}${lossNote(l.atk)}${l.def ? ' vs ' + rollView(l.def) + lossNote(l.def) : ''}</div>`
    : '<b>Set up your dungeon</b>'
}
function header() {
  tableHeader()
  showDraw()
}
function getOwner() {
  return heroes().find((a) => charmSlot(a) && !a.skipped)
}
// Charm timing is printed on the Loot card. The quick reference supplies the roll.
const gearCommand = (a, slot) =>
  a.gear[slot].stat === 'revive' ? 'charm ' + a.id + ' ' + slot : 'photo ' + a.gear[slot].img
const fallenHeroes = () => squad().filter((t) => !t.hp)
const canUseCharm = (a, slot) =>
  g.phase === 'revive' &&
  g.setup.role !== 'C' &&
  a?.hp > 0 &&
  !a.skipped &&
  a.gear[slot]?.stat === 'revive' &&
  fallenHeroes().length > 0
function charmShortcut(a) {
  if (g.setup.role === 'C' || g.phase === 'over' || a.side !== 'H') return ''
  const owner = a.hp ? a : getOwner() || heroes().find((h) => charmSlot(h)) || (charmSlot(a) && a)
  if (!owner || !charmSlot(owner)) return ''
  const slot = charmSlot(owner),
    ready = canUseCharm(owner, slot)
  const when = !owner.hp
    ? 'Holder fallen'
    : !fallenHeroes().length
      ? 'Details'
      : ready
        ? 'Activate'
        : 'Round ' + (g.round + 1)
  return btn(
    gearCommand(owner, slot),
    art(owner.gear[slot].img) + '<b>Resurrection Charm</b><span>' + when + ' ›</span>',
    'charmLink'
  )
}
function charmPanel() {
  const owner = getOwner()
  return (
    '<div class="eyebrow">Start of round ' +
    g.round +
    ' · ' +
    owner.name +
    '</div>' +
    charmShortcut(owner) +
    btn('charmSelect ' + owner.id + ' ' + charmSlot(owner), 'Activate Resurrection Charm', 'primary') +
    btn('skip ' + owner.id, 'Save for later')
  )
}
let charmPrompt
function promptCharm() {
  if (g.phase !== 'revive' || modal.open || homeOpen) return false
  const owner = getOwner()
  if (
    !owner ||
    (charmPrompt?.owner === owner && charmPrompt.round === g.round && charmPrompt.slot === charmSlot(owner))
  )
    return false
  charmPrompt = { owner, slot: charmSlot(owner), round: g.round }
  openCharm(owner, charmSlot(owner))
  return true
}
function openCharm(owner, slot) {
  const c = owner?.gear[slot]
  if (c?.stat !== 'revive') return
  const ready = canUseCharm(owner, slot),
    targets = fallenHeroes(),
    anySpace = ready && targets.some(resurrectionSpot)
  const why =
    g.phase === 'over'
      ? 'The adventure has ended.'
      : !owner.hp
        ? 'The holder has fallen and cannot use the charm.'
        : g.setup.role === 'C'
          ? 'The computer controls this hero and uses the charm at round start.'
          : !targets.length
            ? 'No heroes have fallen. Keep the charm equipped.'
            : ready
              ? anySpace
                ? 'Choose a fallen hero and roll for their return.'
                : 'No open space fits a fallen hero next to START. Keep the charm for another round.'
              : 'Available at the start of round ' +
                (g.round + 1) +
                '. Keep it equipped and the game will prompt you before spawning.'
  const controls = ready
    ? btn('charmSelect ' + owner.id + ' ' + slot, 'Activate', 'primary', !anySpace) +
      btn('skip ' + owner.id, 'Save for later')
    : btn('close', 'Back', 'primary')
  show(
    'Resurrection Charm',
    '<div class="charmBody"><div class="charmIntro">' +
      art(c.img) +
      '<div><small>' +
      owner.name +
      ' · Item</small><h3>' +
      (ready ? 'Round ' + g.round + ' · Round start' : 'Start of round only') +
      '</h3><p>' +
      why +
      '</p></div></div>' +
      '<p>Roll one blue die per printed heart. Each star restores 1 HP. The hero returns next to START with their gear and potions. Rolling no stars leaves them fallen.</p><p class="charmCost">The roll spends the charm, even on a miss.</p>' +
      controls +
      '</div>'
  )
}
function selectRevival(owner, slot) {
  if (!canUseCharm(owner, slot)) return
  const opts = fallenHeroes()
    .map((t) => {
      const blocked = !resurrectionSpot(t)
      const choice = person(
        t,
        'revive ' + t.id + ' ' + owner.id + ' ' + slot,
        blocked ? 'No space' : cards[t.type].hp + ' blue dice<br>Roll ›'
      )
      return blocked ? choice.replace('<button ', '<button disabled ') : choice
    })
    .join('')
  show(
    'Choose a fallen hero',
    '<div class="charmBody"><p>' +
      owner.name +
      ' · Resurrection Charm</p><p class="charmCost">Tap a hero to roll and spend the charm.</p>' +
      opts +
      btn('close', 'Go back') +
      '</div>'
  )
}
function useCharm(owner, slot, target) {
  if (!canUseCharm(owner, slot)) return
  const r = resurrect(owner, target, slot)
  if (!r) return
  appLayers.length = 0
  underlay = null
  undo = null
  continueRound()
  const body =
    '<div class="charmBody"><div class="charmIntro">' +
    art('figure-' + miniatureFor(target)) +
    '<div><h3>' +
    target.name +
    '</h3><p>' +
    (target.hp
      ? 'Returned next to START with ' + target.hp + ' / ' + target.max + ' HP.'
      : 'No stars rolled. This hero remains fallen.') +
    '</p></div></div>' +
    rollView(r) +
    '<p>' +
    owner.name +
    ' spent the Resurrection Charm.</p>' +
    btn('close', 'Continue', 'primary') +
    '</div>'
  show(target.hp ? 'Hero resurrected' : 'Resurrection failed', body)
  render()
}
function keepCharm(owner) {
  if (!owner || !canUseCharm(owner, charmSlot(owner))) return
  owner.skipped = true
  note(owner.name + ' kept the Resurrection Charm for a later round.')
  continueRound()
  shut()
}
const bossTurn = () => g.phase === 'bossPlace' || !!g.relocate || !!g.classicPlace
const bossPiece = () => (g.timeoutPick?cards[g.timeoutPick.type]:g.relocate ? $id(g.boss) : g.classicPlace?cards[g.classicPlace.type]:cards[tileCount() === 2 ? g.setup.minis[0] : g.setup.boss])
function placeBoss(p) {
  if (!p || !bossTurn() || g.winner) return
  const b = bossPiece()
  if(g.timeoutPick)timeoutCommand(null,p)
  else if (g.relocate) moveBoss(b, g.relocate, p)
  else if(g.classicPlace)classicPlaceBoss(p)
  else {
    deployBoss(tileCount() === 2 ? g.setup.minis[0] : g.setup.boss, p)
    finishDeployment()
  }
  render()
}
const choice = () => g.muster || g.levers?.length || currentControl() || g.pending.length || g.incoming || g.warp || bossTurn()
// Show the result after the final dice replay, including on saves from earlier builds.
function showResult() {
  if (!g.winner || homeOpen) return false
  if (modal.open && modal.classList.contains('finale')) return true
  const heroesWon = g.winner === 'Heroes',
    won = g.setup.role === 'both' || heroesWon === (g.setup.role !== 'C')
  const boss = $id(g.boss)
  const crew = heroesWon
    ? squad().map((a) => a.type)
    : [boss?.type || (tileCount() === 2 ? g.setup.minis[0] : g.setup.boss)]
  const winner = heroesWon ? 'Heroes win' : 'Consul wins'
  const result = heroesWon ? (boss?.name || bossName()) + ' defeated' : 'The party has fallen'
  const title = won ? 'Victory' : 'Defeat'
  const crest =
    '<svg aria-hidden="true" viewBox="0 0 140 84" fill="currentColor"><path d="M30 56 20 19 49 39 70 6 91 39 120 19 110 56Q70 46 30 56ZM30 62Q70 52 110 62L108 71Q70 62 32 71Z"/><path d="M70 24 79 37 70 49 61 37Z" fill="#b12246"/><path d="m8 42 3 8 7 3-7 3-3 8-3-8-5-3 5-3zm124 0 3 8 5 3-5 3-3 8-3-8-7-3 7-3z"/></svg>'
  appLayers.length = 0
  underlay = null
  show(
    title,
    '<div class="endScene">' +
      '<div class="endCrest">' +
      (won ? crest : '◆') +
      '</div><h1 id="resultTitle">' +
      title +
      '</h1>' +
      '<div class="endRibbon">' +
      winner +
      ' · Round ' +
      g.round +
      '</div>' +
      '<div class="endParty" style="--count:' +
      crew.length +
      '">' +
      list(crew, (k) => art('figure-' + k, '', cards[k].name)) +
      '</div>' +
      '<p>' +
      result +
      '</p>' +
      btn('homeMenu', 'Back to main menu', 'primary') +
      '</div>'
  )
  modal.className = 'finale' + (won ? '' : ' loss')
  modal.querySelector('.title').remove()
  modal.setAttribute('aria-labelledby', 'resultTitle')
  modal.querySelector('button').focus({ preventScroll: true })
  return true
}
function showBossEvent() {
  const event = g.bossNotice
  if (!event || modal.open || homeOpen || g.winner) return false
  delete g.bossNotice
  const { type, room, text, rows, from } = event,
    star = type === 'star',
    boss = $id(g.boss)
  const bodies = rows
    ? '<h3>Summons · Room ' +
      from +
      (kingRules(g.setup)?'</h3><p>Up to six skulls from the spawning pool, within two squares of the boss.</p>':boss.blood
        ? '</h3><p>Beside the previous base or as close as possible. Figures from the reserve come first.</p>'
        : '</h3><p>On or beside the previous base. Copies already on the board move here.</p>') +
      list(
        rows,
        (r) =>
          '<div class="bossWave">' +
          art('figure-' + r.type) +
          '<b>' +
          r.placed +
          ' × ' +
          cards[r.type].name +
          '</b><span>' +
          [
            r.moved ? r.moved + ' in play' : '',
            r.placed > r.moved ? r.placed - r.moved + ' new' : '',
            r.placed < r.count ? r.count - r.placed + ' blocked' : ''
          ]
            .filter(Boolean)
            .join(' · ') +
          '</span></div>'
      )
    : '<p>Spawning points stop producing monsters.' +
      (sites().length ? ' The boss can activate twice per round while any point stands.' : '') +
      '</p><p>Timeout at ' +
      Math.ceil(boss.max/2) +
      ' wounds. '+(kingRules(g.setup)?'The Consul can summon up to six skulls of monsters.':(boss.blood?'Eight':'Six')+' creatures will be summoned.')+'</p>'
  const intro =
    '<div class="bossReport">' +
    art('figure-' + type) +
    '<div><b>' +
    boss.hp +
    ' / ' +
    boss.max +
    ' HP left · Room ' +
    room +
    '</b><p>' +
    (rows
      ? 'The boss cleared all status counters and ' + (g.bossMoved ? 'moved. ' : 'stayed in place. ')
      : '') +
    text +
    '</p></div></div>'
  show(
    cards[type].name + (rows ? ' · Timeout' : ' arrives'),
    intro +
      bodies +
      '<div class="buttons">' +
      (rows ? btn('summonRoom ' + from, 'Show summons') + btn('summonRoom ' + room, 'Find ' + boss.name) : '') +
      btn('close', 'Continue', 'primary') +
      '</div>'
  )
  return true
}
// Precious Metals. Only unequipped Loot may be traded. Keep all other rewards in order.
function tradeOptions() {
  if (adventure() !== 'roxor' || g.trade || !g.deck.length || g.setup.role === 'C' || g.phase === 'over')
    return []
  return [...g.pending, ...g.held].filter((o) => o.kind === 'card' && o.c.slot !== 'R')
}
function chooseTrade() {
  const opts = tradeOptions()
  if (opts.length < 2) return
  show(
    'Precious Metals',
    '<p>Choose two unequipped Loot cards to discard. Draw one new card. Once per round.</p>' +
      list(
        opts,
        (o, i) =>
          '<label class="metal">' +
          art(o.c.img, 'avatar') +
          '<input type="checkbox" name="metal" value="' +
          i +
          '"><b>' +
          o.c.name +
          '</b></label>'
      ) +
      '<div class="buttons">' +
      btn('close', 'Cancel') +
      btn('tradeNow', 'Trade two', 'primary', true) +
      '</div>'
  )
  modal.onchange = () =>
    (modal.querySelector('[data-do="tradeNow"]').disabled =
      modal.querySelectorAll('input[name=metal]:checked').length !== 2)
}
function tradeLoot(pair) {
  const valid = tradeOptions()
  if (pair.length !== 2 || new Set(pair).size !== 2 || !pair.every((o) => valid.includes(o))) return false
  delete g.repick
  undo = null
  g.trade = true
  g.held = g.held.filter((o) => !pair.includes(o))
  g.pending = g.pending.filter((o) => !pair.includes(o))
  const c = g.deck.pop()
  g.pending.unshift({ kind: 'card', c, reason: 'Precious Metals · ' + pair.map((o) => o.c.name).join(' + ') })
  note('Precious Metals · Drew ' + c.name + '.')
  return true
}
function highlights() {
  const a = turnPiece()
  options = []
  aims = []
  if (g.levers?.length)return
  if(g.muster) options=musterOptions()
  else if (currentControl()) options = controlSpots(currentControl())
  else if (bossTurn()) options = bossSquares(bossPiece())
  else if (g.pending[0]?.kind === 'h' || g.pending[0]?.kind === 'p')
    aims = heroes().filter((t) => canUseSymbol(g.pending[0], t))
  else if (g.warp) options = flickerSpots($id(g.warp))
  else if (!choice()) {
    if (g.phase === 'layout') options = placementOptions()
    if (g.phase === 'spawn') {
      options = g.hostSource ? hostSpots() : spawnType ? spawns(spawnType) : []
      if (!g.hostSource && !options.length) spawnType = null
    }
    if (g.phase === 'play' && a && !autoSide()) {
      if (skill === 'shift') options = shiftSpots(a)
      else if(skill==='mend')options=boneSpots(a,6)
      else if (skill === 'flicker'||skill==='ghost') options = flickerSpots(a)
      else if (skill === 'burrow') options = squares(a).filter((p) => range(a, p) <= 6 && range(a, p) > 0)
      else if (skill) aims = targets(a, skill)
      else if (!choosingForm(a) && !a.buff.includes('Shell'))
        options = [...paths(a, isRaging(a) ? Math.min(1, a.move) : a.move).values()]
    }
  }
  moving = new Map(options.map((p) => [key(p.x, p.y), p]))
  clearHover()
}
function controlPanel() {
  const job = currentControl(),
    target = $id(job.id)
  const dir = job.sign === 1 ? 'farther from' : job.sign === -1 ? 'closer to' : 'in any direction from'
  const button = (j, i) => btn('controlTarget ' + i, targetLabel($id(j.id)), i === 0 ? 'active' : '')
  return (
    '<div class="split"><h3>' +
    job.kind +
    ' ' +
    job.count +
    ' · ' +
    target.name +
    '</h3>' +
    btn('skipControl', 'Stay here') +
    '</div>' +
    '<p>' +
    (options.length
      ? 'Choose a blue square up to ' +
        job.count +
        ' spaces away, ' +
        dir +
        ' ' +
        $id(job.src).name +
        '.' +
        (target.n === 2 ? ' Pick the upper-left corner of its base.' : '')
      : 'No legal destination. Leave this model in place or move another first.') +
    '</p>' +
    (g.controls.length > 1 ? '<div class="grid">' + list(g.controls, button) + '</div>' : '')
  )
}
function moveControlled(p) {
  chooseControl(p)
  if (currentControl()) frameUnit($id(currentControl().id))
  render()
}
function activationPrice(b){
  const n=kingRules(g.setup)?classicCost(b):g.hostCredit&&b.host?0:b.cost
  return n===0?'Free ›':n+' skull'+(n===1?'':'s')+' ›'
}
function gamePanel() {
  if(g.muster)return musterPanel()
  if (g.phase === 'offer')
    return (
      headline('Consul loot', 'Choose one upgrade', 'Every monster except the dungeon boss gains this card.') +
      list(g.offer, (c, i) =>
        btn('offer ' + i, art(c.img, 'thumbnail') + ' ' + c.name + ' · ' + gearLine(c), 'row')
      )
    )
  if(g.levers?.length)return headline('Hidden Lever','Rotate room '+(g.levers[0]+1),'Heroes choose a quarter turn. Everything on the tile turns with it.')+
    '<div class="buttons">'+btn('lever -1','↶ Counterclockwise')+btn('lever 1','↷ Clockwise','primary')+'</div>'
  if(g.phase==='spawn'&&g.hostSource)return headline('Host','Free Skullbat','Place a second Skullbat on a highlighted adjacent square.')+btn('skipHost','Skip free spawn')
  if (currentControl()) return controlPanel()
  const a = turnPiece(),
    phase = g.phase
  if(g.timeoutPick){
    const {type,opts,points}=g.timeoutPick
    return headline('Timeout · '+points+' skulls left','Place '+cards[type].name,'Choose a highlighted space within two squares of the boss.')+
      '<div class="grid">'+list(opts,k=>btn('timeoutPick '+k,cards[k].name+' · '+cards[k].cost,k===type?'primary':''))+'</div>'+
      btn('timeoutPick auto','Fill automatically','primary')+btn('timeoutPick skip','Move on to relocation')
  }
  if(g.classicPlace&&!g.relocate){
    const {type,p,opts}=g.classicPlace
    return headline(p.last?'Dungeon boss':'Mini-boss','Place '+cards[type].name,'Choose a highlighted square in room '+(roomOf(p)+1)+'.')+
      list(opts.filter(k=>k!==type),k=>btn('classicArrival '+k,'Choose '+cards[k].name))+
      btn('bossAuto','Choose automatically','primary')+btn('room '+roomOf(p),'Show room')+
      (p.last?'':btn('classicArrival skip','Skip mini-boss'))
  }
  if (bossTurn())
    return (
      headline(
        g.relocate ? 'Timeout' : 'Dungeon boss',
        'Place ' + bossPiece().name,
        kingRules(g.setup)?'Stay or choose a highlighted square within 10 spaces.':options[0]?.d >= 10
          ? 'Choose a blue square at least 10 spaces from every hero.'
          : 'Choose a highlighted square as far from the heroes as possible.'
      ) +
      btn('bossAuto', 'Choose automatically', 'primary') +
      btn('fit', 'See all rooms')
    )
  if (g.warp)
    return (
      headline('Potion', 'Teleport ' + $id(g.warp).name, 'Choose a highlighted square within ten spaces.') +
      btn('cancelwarp', 'Stay here')
    )
  if (g.pending.length) return rewardPanel()
  if (g.incoming) return reactionPanel(g.incoming)
  if (phase === 'over') return ''
  if (phase === 'layout') return deploymentPanel()
  if (phase === 'spawn') {
    const cures = list(skullCures(),({t,s})=>btn('skullCure '+t.id+' '+t.bad.indexOf(s),
      '1 ☠ · Remove '+s+' from '+t.name+' · Room '+(roomOf(t)+1),'row'))
    if(g.boss)return lettering('SKULLS')+'<p class="centerText">'+g.skulls+' bonus skulls left</p>'+cures+
      btn('init','Continue to initiative','primary')
    const choices = spawnOrder(g.setup.boxes, Object.keys(supply)).filter(
      (t) => !cards[t].risen && supplyLeft(t) > 0 && (!cards[t].tier || g.power >= 15 || g.overcharge)
    )
    return (
      lettering('MONSTERS') +
      '<p class="centerText">'+(spawnType?'Place '+placementName()+' on a highlighted square.':'Select a monster to see legal spawn squares.')+'</p>' +
      btn('supply', 'Shared monster supply ›') +
      cures +
      `<p>${sites()
        .map((a) => a.name + ' · Room '+(roomOf(a)+1)+' · ' + g.budget[a.id]+' ☠')
        .join(
          ' · '
        )} · Bonus ${g.skulls}</p><div class="grid spawnChoices">${list(choices, (t) => btn('spawn ' + t, targetPortrait({ type: t }) + '<div>' + cards[t].name + '<span>' + cards[t].cost + ' ☠ · ' + supplyLeft(t) + ' left</span></div>', spawnType === t ? 'active' : '', !spawns(t).length))}</div>` +
      btn('fill', 'Auto-fill remaining skulls') +
      btn('init', 'Finish spawning', 'primary')
    )
  }
  if (phase === 'revive') return charmPanel()
  if (onInitiative()) return ''
  if (phase === 'end')
    return (
      lettering('REGROUP') +
      '<p class="centerText">' +
      (g.level ? 'The Consul will select an upgrade.' : 'Loot resets next round.') +
      '</p>' +
      btn('next', 'Begin round ' + (g.round + 1), 'primary')
    )
  const pc = g.side === 'H',
    msg = pc ? 'Heroes’ turn' : 'Consul · ' + g.points + ' skulls left'
  if (autoSide())
    return (
      lettering(pc ? 'HEROES' : 'CONSUL') +
      '<div class="split"><small>' +
      (paused ? 'Paused' : a ? 'Room ' + (roomOf(a) + 1) : pc ? 'Choosing a hero' : g.points + ' skulls left') +
      '</small>' +
      btn('pause', paused ? 'Resume' : 'Pause') +
      '</div>' +
      (a ? tags(a) + cardRack(a) + btn('locate', 'Find on board') : '')
    )
  if (!a) {
    const can = available()
    if (pc) return ''
    return (
      lettering('CONSUL') +
      (kingRules(g.setup)?list(classicGroups(),group=>btn('spawnGroup '+group[0].id,'Spawn · '+group[0].name+' · Room '+group.map(u=>roomOf(u)+1).join(' & '),'primary')):'')+
      '<strong class="skullBudget">'+g.points+' skull'+(g.points===1?'':'s')+' left</strong>' +
      list(
        can,
        (b) =>
          '<div class="unitChoice">' +
          person(b,'activate '+b.id,activationPrice(b)) +
          rangeButton(b, true) +
          '</div>'
      ) +
      ((kingRules(g.setup)||available('H').length) ? btn('pass', 'End Consul turn') : '')
    )
  }
  const coins = readyHero && g.coins ? list(g.units.filter(t=>t.side==='H'&&!t.master&&(t.hp<t.max||t.bad.length)),
    t=>btn('coin '+t.id,'Princess coin · '+(!t.hp?'Revive ':'Restore ')+t.name,'gold')) : ''
  return planned ? aimPanel(planned) : coins + liveCardPanel(a, msg)
}
let lastControlStamp = ''
function saveTable() {
  if (!liveSave || homeOpen) return
  try {
    localStorage.setItem(saveKey, JSON.stringify(g))
    saved = true
  } catch {
    saved = false
  }
}
function render() {
  clearTimeout(defenseTimer)
  clearTimeout(aiTimer)
  if (homeOpen) return
  $('guideTip').hidden = $('tip').hidden = true
  if (g.winner){delete g.controls;delete g.levers}
  while(g.levers?.length && g.setup.role==='C')turnManor(1)
  if (!currentControl()) {
    while (g.pending.length && g.setup.role === 'C' && !consulDecisions.includes(g.pending[0].kind)) autoReward()
    cleanSymbols()
    if(g.afterClassic&&!g.pending.length&&!g.classicPlace&&!g.winner)classicAdvance()
  }
  if (g.phase === 'initiative') prepareRollers()
  else selected = foe = null
  suggestHero()
  if (g.phase !== 'play' || !turnPiece() || autoSide()) {
    skill = null
    undo = null
  }
  if (g.phase !== 'spawn') spawnType = null
  preview = null
  highlights()
  syncAim()
  header()
  const duel = onInitiative()
  const scroll = $('side').querySelector('.stack')?.scrollTop || 0
  $('side').innerHTML =
    `<div class="stack">${backpackStrip()}${gamePanel()}${g.held.length && !duel ? btn('held', g.held.length + ' held for end of round', 'plain gold') : ''}</div>`
  const stamp = [
    g.round,
    g.phase,
    g.side,
    g.active,
    readyHero?.id,
    g.pending[0]?.kind,
    g.place,
    g.incoming?.k,
    g.warp,
    currentControl()?.id
  ].join()
  const end = $('side').querySelector('.endTurn'),
    runButton = $('side').querySelector('.runButton')
  if (end || runButton) {
    const panel = $('side').firstElementChild,
      buttons = document.createElement('div')
    buttons.className = 'buttons turnTools'
    if (canUndoActivation())
      buttons.insertAdjacentHTML(
        'beforeend',
        btn('unpick', 'Undo activation', 'unpick', false, 'Choose a different model before moving or acting.')
      )
    if (runButton) buttons.append(runButton)
    if (end) buttons.append(end)
    $('side').append(buttons)
    if (stamp === prevPhase) panel.scrollTop = scroll
  }
  if (stamp !== prevPhase) $('side').scrollTop = 0
  if (!duel) mobileTable(stamp)
  showInitiative(duel)
  prevPhase = stamp
  hydrate(document)
  paint()
  saveTable()
  if (presentClash()) return
  if (currentControl()) {
    if (stamp !== lastControlStamp) frameUnit($id(currentControl().id))
    lastControlStamp = stamp
    return
  }
  lastControlStamp = ''
  if (showChestFind() || showResult() || showBossEvent() || showUpgrade() || promptCharm()) return
  startDefense()
  if (autoSide() && !paused && !choice() && !modal.open)
    aiTimer = setTimeout(
      () => {
        if (!modal.open) {
          if (g.side === 'H') heroComputer()
          else computer()
          if (follow && actor()) frameUnit(actor())
          render()
        }
      },
      quick ? 140 : 730
    )
}

function classicDecisionPanel(e){
  const title={
    mighty:['Consul','Mighty Monsters','Choose a status effect for successful minion and elite attacks.'],
    failedPick:['Consul','Pick Lock failed','Choose a Boo Booty or leave the chest in place.'],
    grind:['Grind It',$id(e.who)?.name,'Discard one piece of equipment.'],
    chestLuck:['Luck','Treasure chest','Choose one card to shuffle back. Any remaining Boo Booty will replace the chest.']
  }[e.kind]
  return headline(...title)+list(e.opts,(c,i)=>btn('classicChoice '+i,typeof c==='string'?c+' · '+afflict[c]:c.name,'primary'))+
    (e.kind==='failedPick'?btn('classicChoice skip','Leave the chest'):'')
}
function discardChoice(c) {
  return '<button data-do="drop discard" class="discardCard"' +
    markup('Discard ' + c.name + '\nThe card leaves play. No hero gains a benefit.') +
    '><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v8m4-8v8"/></svg>Discard · no benefit</button>'
}
function rewardPanel() {
  if(classicDecisions.includes(g.pending[0].kind))return classicDecisionPanel(g.pending[0])
  const { kind, c, target, luck } = g.pending[0],
    all = target ? [$id(target)] : heroes(),
    ruby = heroes().find((h) => h.type === 'ruby' && h.pot && !has(h, 'Choke'))
  if(kind==='explore'){
    const e=g.pending[0],opts=exploreChoices(e)||[]
    return lettering('EXPLORE')+'<h2>'+c.name+'</h2>'+btn('photo '+c.img,'View printed card')+'<p>'+e.reason+'</p>'+(opts.length?list(opts,([code,label])=>btn('exploreCard '+code,label,'primary')):btn('exploreCard ok','Continue','primary'))
  }
  if (kind === 'h' || kind === 'p') return symbolsPanel()
  if (kind === 'lucky')
    return (
      headline('Treasure', 'Luck', 'Keep one Treasure and discard the other.') +
      '<div class="grid">' +
      list(g.pending[0].pair, (item, i) => btn('luck ' + i, detailCard(item.img))) +
      '</div>'
    )
  let h = headline('Reward', 'Treasure')
  if (c)
    h =
      lettering(c.img.startsWith('relic') ? 'TREASURE' : 'LOOT') +
      '<h1 class="prizeTitle">' +
      c.name +
      '</h1>' +
      (g.pending.length > 1 ? '<small>' + g.pending.length + ' left to resolve</small>' : '')
  const held = c && g.phase === 'end' && kind !== 'boo'
  const topDiscard = held && c.fx !== 'talisman'
  if (held) h = (topDiscard ? discardChoice(c) : '') +
    (g.pending.length > 1 ? '<small>' + g.pending.length + ' left to resolve</small>' : '')
  if(c?.set==='Wonders')return h+art('figure-'+c.fx,'avatar')+'<p>Choose a master. Each hero may have one pet.</p>'+list(all,t=>btn('drop equip '+t.id+' P',t.name+(t.pet?' · Replace '+t.pet.name:'')))+(topDiscard?'':discardChoice(c))
  if (kind === 'boo')
    return (
      h +
      (kingRules(g.setup)?'<p>A monster replaced the chest. Defeat it to draw one Treasure.</p>':'<p>The chest is now a monster. Defeat it in melee for another Treasure draw.</p>') +
      btn('drop pass', 'Continue', 'primary')
    )
  if (c) {
    if (!held && g.pending[0].reason) h += '<div class="drawSource">' + g.pending[0].reason + '</div>'
    for (const t of all) {
      if(c.slot==='R'&&hasFx(t,'talisman'))continue
      const two = hasFx(t, 'greed') && c.slot !== 'R',
        keys =
          two && t.gear[c.slot] ? (t.gear[c.slot + '2'] ? [c.slot, c.slot + '2'] : [c.slot + '2']) : [c.slot]
      for (const k of keys) h += btn('drop equip ' + t.id + ' ' + k, gearPreview(t, c, k), 'previewGear')
    }
    if (c.fx==='talisman')return h+'<p>Choose a hero now. The talisman cannot be discarded.</p>'
    if (g.phase !== 'end'&&!kingRules(g.setup)) h += btn('drop hold', 'Hold until end of round', 'primary')
    if (ruby && !choked(ruby) && (c.slot === 'R' ? g.treasure : g.deck).length)
      h += btn('redraw', 'Happily Ever After · 1 potion')
    if (tradeOptions().length >= 2) h += btn('trade', 'Precious Metals · Trade two Loot')
    if(kingRules(g.setup)&&!isTreasure(c))return h+(topDiscard?'':discardChoice(c))
  }
  let choices = ''
  for (const a of all) {
    if (kind !== 'p' || luck) {
      if (a.hp < a.max)
        choices += btn(
          'drop heal ' + a.id,
          targetLabel(a, a.name + ' · Heal 1') + '<b class="healthNow">♥ ' + a.hp + '/' + a.max + '</b>',
          'targetChoice'
        )
      for (const s of a.bad) choices += clearButton(a, s, false)
    }
    if ((kind === 'p' || (!kingRules(g.setup)&&c?.slot === 'R') || luck) && a.pot < a.cap)
      choices += btn('drop potion ' + a.id, targetLabel(a, a.name + ' · +1 potion'), 'targetChoice')
  }
  return h + choices + (c ? (topDiscard ? '' : discardChoice(c)) : btn('drop discard', 'Pass', 'plain dim'))
}
function show(title, body, wide = false) {
  rememberBoard()
  clearTimeout(defenseTimer)
  Studio.close()
  $('guideTip').hidden = $('tip').hidden = true
  modal.onchange = null
  clearTimeout(aiTimer)
  modal.removeAttribute('aria-labelledby')
  modal.removeAttribute('aria-label')
  modal.className = wide ? 'wide' : ''
  if ($('guideTip').parentElement === modal) document.body.append($('guideTip'))
  modal.innerHTML = `<div class="title"><h2>${title}</h2>${btn('close', '×', '', '', 'Close')}</div><div class="stack">${body}</div>`
  if(['Choose your adventure','Choose the Consul’s forces','Box contents'].includes(title))modal.classList.add('court')
  hydrate(modal)
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function shut() {
  appLayers.length = 0
  underlay = null
  if (homeOpen) {
    homeScreen()
    return
  }
  Studio.close()
  modal.close()
  render()
}
modal.oncancel = (e) => {
  e.preventDefault()
  window.dungeonBack()
}
modal.onclick = (e) => {
  if (e.target === modal) {
    const b = modal.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) closeLayer()
  }
}
const allCards = {
  Heroes: roster.concat('bear','wilder','toad').map((k) => [profiles[k].name, k + 'card', k + 'back']),
  Consul: sourceEnemies.map((k) => [profiles[k.replace(/2$/, '')].name, k + 'card', k + 'back']),
  Pets:petKeys.map(k=>[profiles[k].name,k+'card',k+'back']),
  Explore:exploreGallery.map(([name,id])=>[name,id]),
  Arcade:['Hack & Slash','Rush','Lag','Gauntlet','Combo','Griefer','Recover','Exploit','Hardcore','Turbo','Grind','Respawn'].map((name,i)=>[name,'atlas-'+(59+Math.floor(i/6))+'-'+i%6]),
  Loot: loot.map((c) => [c.name, c.img, 'loot']),
  Treasure: relics.map((c) => [c.name, c.img, 'treasure']),
  Terrain: [
    ['Lava', 'lava', 'terrain'],
    ['Difficult Terrain', 'difficult', 'terrain'],
    ...['Brambles','Champion','Chasm','Difficult Terrain','Fresh Grave','Goddess','Secret Passage','Sentinel','Spawn Location','Structure'].map((name,i)=>[name,'atlas-'+(61+Math.floor(i/5))+'-'+i%5])
  ],
  Adventure: [
    ['Forgotten King · Boss Fight','atlas-24-0','atlas-24-1'],['Ninja · Affinities','atlas-n35'],
    ['Starfire · Adventure Effects', 'starfxback', 'starfxcard'],
    ['Roxor · Adventure Effects', 'roxorfxback', 'roxorfxcard'],
    ['Von Drakk · Adventure Effects','drakkfxback','drakkfxcard']
  ],
  Tiles: tiles.map((t) => [tileName(t), t])
}
function copyName(cards, i) {
  const name = cards[i][0],
    copies = cards.filter((c) => c[0] === name)
  return name + (copies.length > 1 ? ' · ' + (copies.indexOf(cards[i]) + 1) + ' of ' + copies.length : '')
}
function gallery(group, back = false, scope = 'table') {
  if (!back) {
    filter = ''
    galleryOffset = 0
    deckScope = scope
  }
  groupName = group
  const cards = galleryCards(group)
  const tab = k => {
    const n = (group === k ? cards : galleryCards(k, 'table')).length
    return btn('deck ' + k, k + ' ' + n, group === k ? 'active' : '')
  }
  const tile = ([name, id], i) => btn('view ' + i,
    art((['Loot', 'Treasure', 'Tiles'].includes(group)||String(id).startsWith('atlas-')) ? id : 'figure-' + sculptFor(id), '', name) +
    '<span>' + copyName(cards, i) + '</span>')
  const help = isRewardDeck(group)
    ? deckScope === 'table' ? 'Starting deck, including drawn cards. Draw order stays hidden.' : 'All copies in this collection, grouped by release.'
    : group === 'Consul' ? 'All copies are shown. Spawning cards set monster limits.' : 'Choose a card to inspect it.'
  show('Card collection',
    '<div class="tabs">' + list(Object.keys(allCards), tab) + '</div>' +
    deckToolbar(group) + '<input type="search" id="search" placeholder="Find a card by name" aria-label="Search cards">' +
    '<p>' + help + '</p>' + cardGrid(group, cards, tile) +
    '<p id="noCards" hidden>No matching cards.</p>', true)
  if ($('deckScope')) $('deckScope').onchange = e => gallery(group, false, e.target.value)
  $('search').value = filter
  $('search').oninput = () => {
    filter = $('search').value
    let matches = 0
    for (const button of modal.querySelectorAll('.gallery button')) {
      const match = button.textContent.toLowerCase().includes(filter.trim().toLowerCase())
      button.style.display = match ? '' : 'none'
      if (match) matches++
    }
    for (const section of modal.querySelectorAll('.deckGroup'))
      section.hidden = ![...section.querySelectorAll('button')].some(b => !b.style.display)
    $('noCards').hidden = matches > 0
  }
  $('search').oninput()
  modal.scrollTop = galleryOffset
}
function manorPrint(i,back){
  return '<div class="manorPrint">'+art('manor-'+i+(back?'b':'f'),'','First edition printed card')+'</div>'
}
function printedManor(c,flip){
  const model=sculptFor(c[1])
  if(model==='vandella'||model==='perfume')return manorPrint(model+'-',flip)
  const n=manorTypes.indexOf(model)
  if(n>=0&&!c[1].includes('fx'))return manorPrint(n,flip)
  const treasure=relics.findIndex(t=>t.img===c[1])
  if(treasure>=31&&treasure<=36){
    const ability = relics[treasure].skill
    return flip ? manorPrint(18,true) : manorPrint(treasure-13,false) + (ability ? grantedSkill(ability) : '')
  }
  return ''
}
function see(i, flip = false) {
  const cards = galleryCards(groupName),
    c = cards[i]
  viewing = i
  show(
    copyName(cards, i),
    (printedManor(c,flip)||detailCard(c[flip ? 2 : 1])) +
      `<div class="buttons">${btn('view ' + ((i + cards.length - 1) % cards.length), 'Previous')}${c[2] ? btn(flip ? 'front' : 'back', 'Flip Card') : ''}${btn('view ' + ((i + 1) % cards.length), 'Next')}</div>${modelButton(c[1])}${btn('return', 'Back to ' + groupName + ' · ' + (i + 1) + ' / ' + cards.length, 'plain sky')}`
  )
}
function info(a, flip = false) {
  show(
    a.name,
    (a.side === 'H' && !a.master && a !== actor() ? heroVitals(a) : '') + rangeButton(a) +
      (a.site ? '<p class="spawnInfo">Fixed spawning point · Cannot move or activate</p>' : '') +
      charmShortcut(a) +
      cardRack(a, false, flip, true) +
      '<div class="buttons">' +
      btn('info ' + a.id + ' ' + (flip ? 'front' : 'back'), 'Flip Card') +
      modelButton(a.type) +
      '</div>' +
      tags(a) +
      originNote(a) +
      btn('focus ' + a.id, 'Show in room ' + (roomOf(a) + 1), 'primary'),
    !!(a.gear?.A || a.gear?.W)
  )
}
const heroid = () => (actor()?.side === 'H' ? actor().id : heroes()[0]?.id)
function rules() {
  show(
    'How to play',
    `${rulebook.button()}<div class="row wrap">${btn('keys', 'Touch controls')}${btn('deck Heroes', 'Card collection')}${btn('tracker', 'Tracker')}${btn('deck Terrain', 'Terrain')}${btn('deck Adventure', 'Adventure Effects')}${btn('photo dice', 'Dice')}</div>
 <h3>Defeat ${bossName()}</h3><p>Destroy every spawning point or fill the Power Gauge to summon the boss next round. A surviving spawning point lets the boss activate twice. Defeating the boss immediately wins the game, even if monsters remain. The Consul wins if every hero falls.</p>
 <details><summary>Boss arrival and Timeout · pp. 28–29</summary><p>In a two-hero Delve the mini-boss enters at 15 Power or after the last site falls. It has no Timeout. In a Siege, the first full gauge starts Overcharge and the Consul picks one shared Loot upgrade from one draw per surviving hero.</p><p>Starfire inflicts Fire on arrival. At 4 wounds, Starfire summons 2 Wyrmlings, 2 Whelps and 2 Hatchlings. Roxor enters in Rock Form and inflicts Slow. At 5 wounds he summons 1 Blaze Beetle, 2 Ember Hounds and 3 Burning Gels.</p><p>At Timeout, restore half health even after a lethal hit, clear the boss’s status counters and resolve its card. Summon reserve figures first, then move and heal any additional figures needed. Relocate the boss and resume the current activation.</p></details>
 <h3>Playing a round</h3><p>Each spawning point supplies up to four skulls. Both sides roll WILL, with ties going to the heroes. The winner chooses which side goes first. Alternate one hero with up to four skulls of monsters until all models have activated.</p>
 <p>The first ready hero is highlighted. Tap any ready hero to switch before you move, confirm an action or end their activation. During an activation, tap another portrait to see health and potions. Blue squares show movement. Tap a square to move, then select an action and a highlighted target. You can split movement around actions. Drag to explore. Pinch or use the mouse wheel to zoom. Menu includes Fit map and the adventure tracker. Hold a card ability for its rules. Instant skills show their effect and cost before use. Cancel to keep your AP. For attacks, select a target and confirm. Gold arrows mark crossings between rooms.</p>
 <p>More stars than the defender deals one wound, unless a card changes the damage. Ties block. On a successful hero attack, allocate rolled hearts and potions to the party. Every third wound on a monster earns Loot, up to five draws each round.</p>
 <details><summary>Party potions · p. 20</summary><p>Use Potions to choose a living hero’s bottle, even if they have already acted. Give it to a hero anywhere in the dungeon. The owner pays the cost and neither hero needs to activate. ${kingRules(g.setup)?'Choke prevents giving or receiving a potion.':'A hero with Choke may share their bottle but cannot drink.'} Finish collecting rewards first.</p><p>When a hero is attacked and a potion is available, the attack roll waits for you. Use Potions or Roll defense. Auto on gives you two seconds instead. Opening Potions pauses the timer.</p></details>
 <details><summary>Attack and defense rolls</summary><p>Melee uses ATT, Magic uses WILL and Missile uses DEX. All three normally face ARM. A tie goes to the defender. Dwarven Curse rolls ATT against WILL. Dodge allows a DEX defense unless the hero has Knockdown, Immobile or Slow. Initiative compares WILL on both sides and heroes win ties (pp. 10, 22, 31).</p>
 <p>Mob adds a blue ATT die per other Mob model in melee with the target, up to three. Reach counts. Open the Battle log to see the dice bonus and check ranged shot paths.</p></details>
 <details><summary>Resurrection Charm</summary><p>Equip the charm on a living hero. At the start of a round, tap Activate and choose a fallen hero. The roll spends the charm even if there are no stars. Save for later keeps it equipped. Tap a fallen portrait or the equipped item to check the timing.</p></details>
 <details><summary>Terrain, range and equipment</summary><p>Diagonals count as one square. Friendly and enemy models and counters let you draw sight through them. Walls and wall corners block sight (p. 23). ${kingRules(g.setup)?'A shooter next to an enemy cannot use Missile.':'A hero may use Missile even next to an enemy (p. 31).'} Select a ranged attack and hover over any square to see the ruler. Both striped terrain and lava cost two Speed to enter. Lava also inflicts Fire. Fly ignores tile effects and can pass through enemies. Open a chest for 1 AP next to it. Equip or sacrifice a reward immediately or hold it until the end of the round. Equipping over a card destroys it.</p></details>
 <details><summary>Monster supply, Fire and Dangerous</summary><p>Spawning cards set the shared reserve. Any eligible monster can emerge from any point (p. 10). Open Supply for counts. Fire causes a wound at activation. Dangerous actions also affect allies in their area, including the user when hit (pp. 22–24). The Ember Mage’s Fire Wave and Magma Strike only attack enemies.</p></details>
 <details class="conditionKey"><summary>Status effects · p. 30</summary><p>Different effects can apply together. Keep one counter of each type. Spending one heart removes one counter of your choice. Effects from an aura last while you are in it.</p>${list(Object.keys(afflict), (s, i) => '<p class="row">' + art('status-' + s, 'avatar', s) + '<b>' + s + '</b> ' + afflict[s] + '</p>')}</details>
 <details><summary>Table settings and limitations</summary><p>${saved ? 'The current game saves automatically on this device.' : 'Local storage unavailable. Leave this tab open to keep playing.'} The game renders the map and miniatures in 3D. Choose a side, place your pieces, spawn monsters and roll initiative. The Consul places the first tile. Alternate placing tiles on open sides. The Consul places one spawning point per tile, the heroes choose an entrance, then the Consul places one chest per tile. Heroes start beside START, including diagonals, with one potion each. The Consul chooses forces to match the game size.</p>
 <p>Some tabletop choices are automated. Area templates, smoke, forced movement, multi-square bases, reactive powers and simultaneous effects are approximations. The computer prioritizes attacks and does not use every support ability. The battle log records the last 100 events.</p></details>`,
    true
  )
}

let size
const check = (id, name, v) => `<label><input id="${id}" type="checkbox" ${v ? 'checked' : ''}>${name}</label>`
function take(a, k, t, hit, instant = false) {
  if (k === 'run') {
    const spent = a.pace - a.move
    staged = { a, k, b: t, hit }
    show(
      'Run with ' + a.name + '?',
      '<div class="eyebrow">Page 17 · Sprint</div><p>Spend all ' +
        a.left +
        ' AP to double Speed from ' +
        a.pace +
        ' to ' +
        2 * a.pace +
        ' this activation.</p>' +
        (spent ? '<p>You already spent ' + spent + ' movement.</p>' : '') +
        '<div class="runPreview"><b>' +
        a.left +
        ' → 0 AP</b><b>' +
        a.move +
        ' → ' +
        (a.move + a.pace) +
        ' SPD left</b></div>' +
        '<div class="buttons">' +
        btn('close', 'Cancel') +
        btn('confirmHit', 'Run', 'primary') +
        '</div>'
    )
    return
  }
  if(k==='lifesap')return confirmSkill(a,k,t,hit)
  if (actions[k][2] || ['curse', 'thwack'].includes(k)) return confirmStrike(a, k, t, hit)
  if (instant || k === 'open') return confirmSkill(a, k, t, hit)
  if (commitSkill(a, k, t, hit)) {
    skill = null
    undo = null
    render()
  } else render()
}
const pileHelp = 'A fallen undead model left these bones. The Consul can raise a Rattle Bone here while the square is empty.'
const stompHelp = 'Move onto the pile with at least 2 Speed left, then use Stomp. It costs 2 Speed and 0 AP.'
function inspectablePile(hit) {
  return hit && !skill && !scouting && !choice() && !autoSide() &&
    ['play','end'].includes(g.phase) && g.bones?.some(t=>t.x===hit.x && t.y===hit.y)
}
function inspectPile(b,p) {
  const a = turnPiece()
  const move = !b && a && p?.path && g.phase==='play'
    ? btn('pileMove '+p.x+' '+p.y+' '+a.id, 'Move here · '+p.cost+' Speed','primary') : ''
  show('Bone Pile','<p>'+pileHelp+'</p><p><b>Stomp</b> · 2 Speed · 0 AP</p>'+
    '<p>To clear the pile, move onto it with at least 2 Speed left and choose Stomp.</p>' +
    move + (b ? btn('info '+b.id,'Inspect '+b.name) : '') + btn('close','Back to board'))
  modal.classList.add('bonePile')
}
function tap(b, p, hit, passBone = false) {
  if (!passBone && inspectablePile(hit)) return inspectPile(b,p)
  if(g.muster) {
    if(g.muster.initial)return placeClick(p)
    if(musterDrop(p))render()
    return
  }
  if (currentControl()) {
    if (p) moveControlled(p)
    return
  }
  if (scouting) {
    if (b) info(b)
    return
  }
  if (bossTurn()) return placeBoss(p && moving.get(key(p.x, p.y)))
  let a = turnPiece()
  if (g.warp) {
    if (p) {
      const t = $id(g.warp)
      t.x = p.x
      t.y = p.y
      enterTile(t, p)
      const q = g.incoming
      if (q && q.tgt.includes(t.id) && !attackSquare($id(q.src), q.k, t, q.focus)) {
        q.tgt = q.tgt.filter((id) => id !== t.id)
        note(t.name + ' teleported clear of the attack.')
        if (!q.tgt.length) g.incoming = null
      }
      g.warp = null
      render()
    }
    return
  }
  if (b && canUseSymbol(g.pending[0], b)) {
    spendSymbol(b)
    return
  }
  if (choice() || autoSide()) {
    if (b) info(b)
    return
  }
  if (g.phase === 'layout') {
    if(g.place==='start')return askStart(p)
    return placeClick(p)
  }
  if (g.phase === 'spawn' && p) {
    if(g.hostSource)hostPlace(p)
    else spawn(p)
    render()
    if (isPocket() && options.length && !options.some(q=>roomOf(q)===roomOf(p))) roomView(roomOf(options[0]))
    return
  }
  if (g.phase === 'initiative' && b?.side === 'H' && g.setup.role !== 'C') {
    selected = b.id
    render()
    return
  }
  if (g.phase === 'initiative' && b?.side === 'C' && g.setup.human) {
    foe = b.id
    render()
    return
  }
  if (g.phase === 'play') {
    if (a && !skill && b?.type === 'chest') {
      if (targets(a, 'open').includes(b) && a.side === 'H') return take(a, 'open', b)
      return show(
        'Treasure Chest',
        art('figure-' + miniatureFor(b), 'card') + '<p>' + chestHint(a, b) + '</p>' + btn('close', 'Return to board')
      )
    }
    if (planned) return selectAim(hit)
    if (a && skill && aims.includes(b)) {
      take(a, skill, b, b.n === 2 && hostile(a, b) ? focusSquare(a, skill, b, hit) : hit)
      return
    }
    if (a && skill && b && hostile(a, b) && canAim(a, skill)) {
      inspectShot(a, b, hit)
      return
    }
    if (!skill && choosingHero() && available().includes(b)) return selectTurnHero(b)
    if (!a && available().includes(b)) return askActivation(b)
    if (a && p) {
      if (a === readyHero) {
        a = commitPiece(a)
        if (!a) return render()
        if (!skill) {
          p = paths(a).get(key(p.x,p.y))
          if (!p) return render()
        }
      }
      if (['ghost','mend','shift'].includes(skill)) {
        if (act(a, skill, a, p)) {
          skill = undo = null
          frameUnit(a)
        }
        render()
        return
      }
      if (skill === 'flicker') {
        teleport(a, p)
        undo = null
        skill = null
      } else if (skill === 'burrow') {
        delete g.repick
        a.bad = []
        a.move = 0
        Object.assign(a, p)
        enterTile(a, a)
        undo = skill = null
      } else {
        undo = copy(g)
        moveUnit(a, p)
      }
      frameUnit(a)
      render()
      return
    }
  }
  if (b) info(b)
}

// Transient map selection is never part of a save.
let startCandidate=null
function askStart(p) {
  if(!p||g.place!=='start'||!moving.has(key(p.x,p.y)))return
  startCandidate=hover=p
  const y=canvas.getBoundingClientRect().top+offY+center(p)[1]*scale
  paint()
  show('Start here?', '<div class="startSite">Room '+(roomOf(p)+1)+' · '+p.d+(p.d===1?' step':' steps')+' from the hall</div>'+
    '<div class="buttons">'+btn('close','Cancel')+btn('confirmStart','Confirm','primary')+'</div>')
  modal.classList.add('startAsk',y>innerHeight/2?'askAbove':'askBelow')
}
function confirmStart() {
  const selectedPoint=startCandidate
  if(!selectedPoint||g.phase!=='layout'||g.place!=='start')return closeLayer()
  const valid=entryOptions().find(t=>t.x===selectedPoint.x&&t.y===selectedPoint.y)
  if(!valid)return closeLayer()
  startCandidate=hover=underlay=null
  modal.close()
  placeClick(valid)
}
function musterPanel(){
  const m=g.muster,group=musterGroup(m.pack)
  const cue=group[0].type==='shrine'?'Hidden · Any free space on a shrine tile.':
    'Tap a blue square within two spaces of '+(group.length>1?'either point.':'the point.')
  return '<section class="musterTray"><div class="musterTitle"><b>'+(m.initial?'8-Bit deployment':'Spawn Monsters')+'</b>'+
    (m.initial?btn('setupUndo','↶ Undo'):m.count?'':btn('stopMuster','Cancel'))+'</div>'+
    '<p>'+cue+' '+(m.initial?'No wounds.':'Each point takes one wound at the end.')+'</p>'+
    list(m.pools,(pool,i)=>{
      if(!pool.types.length)return ''
      const gs=musterGroup(pool.pack)
      return '<strong>'+gs[0].name+' · Room '+gs.map(s=>roomOf(s)+1).join(' & ')+'</strong><div>'+
        list([...new Set(pool.types)],t=>btn('muster '+i+' '+t,art('figure-'+t)+
          '<span>'+cards[t].name+' ×'+pool.types.filter(k=>k===t).length+'</span>',m.pack===pool.pack&&m.type===t?'recruit chosen':'recruit'))+'</div>'
    })+'</section>'
}
function chestAwards(){
  return (g.backpack||[]).filter(e=>e.c&&e.reason==='Treasure chest')
}
function backpackStrip(){
  const found=chestAwards()
  return found.length?'<aside class="sackStrip">'+list(found,({c})=>btn('photo '+c.img,art(c.img)+
    '<span>'+c.name+'<small>Backpack · Equip at Power-Up</small></span>','sackItem'))+'</aside>':''
}
function showChestFind(){
  if(modal.open||g.setup.role==='C'||g.winner||tutorial.active)return false
  const found=chestAwards().filter(e=>!e.announced)
  if(!found.length)return false
  found.forEach(e=>e.announced=true)
  show('Treasure found', '<div class="chestFind">'+list(found,({c})=>btn('photo '+c.img,
    art(c.img)+'<span>'+c.name+'</span>','chestPicture'))+'</div>'+
    '<p>Added to the party Backpack. Equip during Power-Up after this turn.</p>'+btn('close','Continue','primary'))
  modal.classList.add('chestAsk')
  return true
}
