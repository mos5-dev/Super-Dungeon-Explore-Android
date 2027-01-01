// PC table, sixth playtest build. Letterforms drawn on a 10 x 14 unit grid.
const blockCuts = {
  1: 'M0 3 5 0H8V11H10V14H0V11H4V5L1 6Z',
  6: 'M10 0V3H4V5H8L10 7V12L8 14H2L0 12V3L3 0ZM4 8V11H6V8Z',
  8: 'M2 0H8L10 2V5L8 7 10 9V12L8 14H2L0 12V9L2 7 0 5V2ZM4 3V5H6V3ZM4 9V11H6V9Z',
  A: 'M0 14 2 0H8L10 14H6L5.8 11H4.2L4 14ZM4 8H6L5 3Z',
  B: 'M0 0H8L10 2V5L8 7 10 9V12L8 14H0ZM4 3V5.5H6V3ZM4 8.5V11H6V8.5Z',
  C: 'M10 0V4L4 3.5V10.5L10 10V14H3L0 11V3L3 0Z',
  D: 'M0 0H7L10 3V11L7 14H0ZM4 3V11L6 10V4Z',
  E: 'M0 0H10L9.5 3.5H4V5.5H9V8.5H4V10.5H10V14H0Z',
  F: 'M0 0H10L9.5 3.5H4V6H9V9H4V14H0Z',
  G: 'M10 0V3.5H4V11H6V8.5H5V6H10V14H2L0 12V3L3 0Z',
  H: 'M0 0H4V5H6V0H10V14H6V9H4V14H0Z',
  I: 'M1 0H9V3H7V11H9V14H1V11H3V3H1Z',
  L: 'M0 0H4V10H10L9 14H0Z',
  M: 'M0 14V0H3L5 5 7 0H10V14H7V7L5 11 3 7V14Z',
  N: 'M0 14V0H3L6.5 6V0H10V14H7L3.5 8V14Z',
  O: 'M2 0H8L10 2V12L8 14H2L0 12V2ZM4 3V11H6V3Z',
  P: 'M0 14V0H8L10 2V8L8 10H4V14ZM4 3V7H6V3Z',
  R: 'M0 0H8L10 2V7L8 9 11 14H6.5L4 9V14H0ZM4 3V6H6V3Z',
  S: 'M10 0 9.5 3.5H4V5L8 6 10 8V12L8 14H0L.5 10.5H6V9L2 8 0 6V2L2 0Z',
  T: 'M0 0H10V4H7V14H3V4H0Z',
  U: 'M0 0H4V10.5H6V0H10V12L8 14H2L0 12Z',
  V: 'M0 0H4L5 9 6 0H10L8 14H2Z',
  W: 'M0 0H3V8L5 4 7 8V0H10V14H7L5 10 3 14H0Z',
  Y: 'M0 0H4L5 5 6 0H10L7 9V14H3V9Z',
  '!': 'M3 0H9L7 9H4ZM4 10H8V14H4Z'
}
function brushWord(word, x, y, width, height, fill = '#fff3c7', lean = -3) {
  const ink = [...word]
    .map((l, i) =>
      blockCuts[l]
        ? '<path transform="translate(' + i * 11 + ' ' + (i % 2 ? 0.32 : 0) + ')" d="' + blockCuts[l] + '"/>'
        : ''
    )
    .join('')
  const stamp = (dy, inkColor, stroke, sw) =>
    '<g transform="translate(0 ' +
    dy +
    ')" fill="' +
    inkColor +
    '" stroke="' +
    stroke +
    '" stroke-width="' +
    sw +
    '" fill-rule="evenodd" stroke-linejoin="round" paint-order="stroke">' +
    ink +
    '</g>'
  return (
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') scale(' +
    width / (word.length * 11) +
    ' ' +
    height / 14 +
    ') skewX(' +
    lean +
    ')">' +
    stamp(1.15, '#412539', '#180f23', 2.2) +
    stamp(0.4, '#af683c', '#24192b', 1.5) +
    stamp(0, fill, '#291a29', 0.69) +
    '</g>'
  )
}
function modeArt(num) {
  const superMode = num === 5
  const ribbons =
    '<path d="M20 26L7 15 27 17 31 8 58 17 93 10 158 14 169 5 180 17 215 15 205 28 220 43 211 89 219 100 208 110 220 129 177 120 135 128 110 123 73 130 21 124 6 133 15 109 3 98 13 61 4 48Z" fill="url(#scroll)" stroke="#231425" stroke-width="5" stroke-linejoin="round"/><path d="M19 29L28 21 46 25 95 18 163 22 175 16 195 23M14 93L27 114 97 120M191 107L202 95" stroke="#fff8bf" stroke-width="3" fill="none"/>'
  return svg(
    226,
    146,
    '<defs><linearGradient id="scroll" x2=".2" y2="1"><stop stop-color="#fff2a0"/><stop offset=".43" stop-color="#e8a73d"/><stop offset=".8" stop-color="#f5c459"/><stop offset="1" stop-color="#b16428"/></linearGradient></defs>' +
      ribbons +
      (superMode
        ? '<g transform="rotate(-9 110 72)">' + brushWord('SUPER!', 13, 36, 202, 72, '#fff7bc', 4) + '</g>'
        : brushWord(num === 2 ? '8' : '16', num === 2 ? 79 : 50, 18, num === 2 ? 76 : 136, 62) +
          brushWord('BIT', 43, 83, 150, 34))
  )
}
function packBack(rare) {
  const line = '#352136',
    gold = '#dda45a',
    paper = '#fcdf99',
    base = rare ? '#843436' : '#204475'
  const coin = (x, y) =>
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ')"><path d="M-21 0V7C-21 17 21 17 21 7V0" fill="' +
    gold +
    '"/><ellipse rx="21" ry="7" fill="' +
    paper +
    '"/><path d="M-9 0H9" stroke="#bc8045"/></g>'
  const emblem = rare
    ? '<g transform="rotate(-6 100 134)"><path fill="#7e3937" d="M35 119Q33 74 65 74H137Q168 74 165 119V176H35Z"/><path fill="' +
      gold +
      '" d="M29 118H171V132H29ZM32 162H168V180H32ZM40 132H53V162H40ZM147 132H160V162H147ZM44 118Q44 75 68 73H83Q60 81 61 118ZM156 118Q156 75 132 73H117Q140 81 139 118Z"/><path fill="' +
      paper +
      '" d="M80 114H120V141L100 154 80 141Z"/><path d="M96 137L99 129A4 4 0 1 1 101 129L104 137Z" fill="' +
      line +
      '"/></g>'
    : Array.from({ length: 6 }, (_, i) => coin(77, 159 - i * 12)).join('') +
      Array.from({ length: 3 }, (_, i) => coin(119, 165 - i * 12)).join('') +
      '<g transform="rotate(17 130 125)"><circle cx="132" cy="115" r="29" fill="' +
      gold +
      '"/><circle cx="132" cy="115" r="23" fill="' +
      paper +
      '" stroke="#bc8045"/><path fill="#ae6c3e" stroke="none" d="M132 98 142 115 132 132 122 115Z"/></g>'
  return svg(
    200,
    284,
    '<rect x="3" y="3" width="194" height="278" rx="13" fill="' +
      base +
      '" stroke="#392338" stroke-width="6"/><g fill="none" stroke="#e8bf79" stroke-width="2"><path d="M28 13H172Q172 28 187 28V256Q172 256 172 271H28Q28 256 13 256V28Q28 28 28 13Z"/><path opacity=".28" d="M100 25 181 125 100 225 19 125ZM100 34 174 125 100 216 26 125Z"/></g><path fill="' +
      paper +
      '" d="M100 18L104 26 100 34 96 26ZM45 75L48 87 58 90 48 93 45 105 42 93 32 90 42 87ZM150 54L153 64 161 66 153 69 150 79 147 69 139 66 147 64Z"/><g stroke="' +
      line +
      '" stroke-width="3" stroke-linejoin="round">' +
      emblem +
      '</g>' +
      brushWord(rare ? 'TREASURE' : 'LOOT', rare ? 24 : 42, 222, rare ? 156 : 122, 28)
  )
}
ART.loot = packBack(false)
ART.treasure = packBack(true)
for (const n of [2, 3, 5]) ART['size' + n] = modeArt(n)
function adventureSize() {
  const pane = (n, k, label, duration, boss) =>
    btn(
      'size6 ' + n,
      art('size' + n, 'modeLogo', label) +
        '<div class="modeCast">' +
        art('figure-' + k) +
        '</div><strong>' +
        n +
        ' heroes · ' +
        n +
        ' tiles</strong><span>' +
        boss +
        '</span><small>' +
        duration +
        '</small>',
      'mode mode' + n
    )
  if(kingRules(setup)){
    show('Choose your adventure',difficultyMenu()+'<div class="modes">'+list([3,4,5],(n,i)=>
      btn('size6 '+n,'<div class="modeCast">'+art('figure-'+['emerald','quest','fk'][i])+'</div><strong>'+n+' heroes · '+n+' tiles</strong><span>'+(i?'2–'+(n-1):'2')+' mini-bosses</span><small>Classic</small>','mode mode'+n))+
      '</div>'+btn('changeTeam','‹ Change side','cutGem'),true)
    modal.classList.add('adventures','court','classicSize')
    modal.classList.toggle('solo',setup.role!=='both')
    return
  }
  show(
    'Choose your adventure',
    difficultyMenu() +
      '<div class="modes">' +
      pane(2, 'rex', '8-Bit', 'About 30 minutes', 'Mini-boss finale') +
      pane(3, 'star', '16-Bit', '1 to 1½ hours', 'Mini-boss & dungeon boss') +
      pane(5, featuredBox(setup.boxes)?.bosses[0] || boxPool(setup.boxes).bosses[1] || 'bear', 'Super!', '2 to 2½ hours', 'Two mini-bosses & dungeon boss') +
      '</div><div class="split">' +
      btn('changeTeam', '‹ Change side') +
      '<span class="backNote">Choose a size to continue</span>' +
      '</div>',
    true
  )
  modal.classList.add('adventures')
  modal.classList.toggle('solo', setup.role !== 'both')
}
function chooseSize(n) {
  if (!gameSizes(setup).includes(n)) return
  if (setup.role === 'C' && setup.team.length !== n)
    setup.team = computerParty(setup.boxes, n)
  if (size !== n) defaultForces(setup, n)
  else fitBoxChoices(setup, n)
  size = n
  settings()
}
function toggleScreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else
    document.documentElement
      .requestFullscreen()
      .catch(() => show('Full screen', 'Press F11 to use the whole display.'))
}

// Tracker lives outside the rules grid, even when its artwork touches an open door.
function tableBounds() {
  if (tutorial.active) return {col:0,row:0,w:mapW(),h:mapH()}
  const rooms = layoutRooms().map((_, i) => roomPos(i)),
    cols = mapW() / 13,
    rows = mapH() / 13
  const has = (x, y) => rooms.some((t) => t.col === x && t.row === y)
  let best
  for (const r of rooms)
    for (const [dx, dy] of dirs) {
      const col = r.col + dx,
        row = r.row + dy
      if (col < 0 || row < 0 || has(col, row)) continue
      const w = 13 * Math.max(cols, col + 1),
        h = 13 * Math.max(rows, row + 1)
      const score =
        (col < cols && row < rows ? 100 : 0) +
        dirs.filter(([u, v]) => has(col + u, row + v)).length * 10 -
        Math.max(w, h) / 13 -
        Math.abs(col - cols / 2 + 0.5) * 0.1 -
        Math.abs(row - rows / 2 + 0.5) * 0.1
      if (!best || best.score < score) best = { score, col, row, w, h }
    }
  return best || { col: cols, row: 0, w: mapW() + 13, h: mapH() }
}
function moveTracker(col, row) {
  const mat = $('trackerTile'),
    d = 13 * scale
  mat.style.width = mat.style.height = d + 'px'
  mat.style.transform = 'translate3d(' + (offX + col * d) + 'px,' + (offY + row * d) + 'px,0)'
}
function startRoute(c) {
  if (g.phase !== 'layout' || g.place !== 'start' || !hover?.entry) return
  c.save()
  c.strokeStyle = '#b4fff4'
  c.lineWidth = 0.12
  c.shadowColor = '#00314d'
  c.shadowBlur = 3
  c.beginPath()
  for (const p of hover.entry) c.lineTo(...center(p))
  c.stroke()
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.font = 'bold .53px Arial'
  hover.entry.forEach((p, i) => {
    const [x, y] = center(p)
    c.beginPath()
    c.arc(x, y, 0.348, 0, Math.PI * 2)
    c.fillStyle = i === hover.d - 1 ? '#f3c456' : '#103858'
    c.fill()
    c.lineWidth = 0.045
    c.stroke()
    c.fillStyle = i === hover.d - 1 ? '#301633' : '#fffde4'
    c.fillText(String(i + 1), x, y + 0.02)
  })
  c.restore()
}
const dangerAt = (x, y) => (['star','roxor'].includes(adventure()) && floor(x, y) && inRange({ n: 1 }, { x, y }) ? adventure() : '')
// Use a single textured ground plane per affected square in the 3D world.
function dangerSquares() {
  if (!adventure()) return []
  const seen = new Set(),
    cells = []
  for (const s of sites())
    for (let j = s.y - 1; j <= s.y + s.n; j++)
      for (let i = s.x - 1; i <= s.x + s.n; i++) {
        const k = key(i, j)
        if (seen.has(k) || !dangerAt(i, j)) continue
        seen.add(k)
        cells.push(center({ x: i, y: j }))
      }
  return cells
}
const dangerSheets = {}
function dangerSheet() {
  const kind = adventure()
  if (!kind) return null
  if (dangerSheets[kind]) return dangerSheets[kind]
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 160
  const c = sheet.getContext('2d')
  c.translate(80, 80)
  c.scale(160, 160)
  drawFloorMark(c, kind === 'star')
  return (dangerSheets[kind] = sheet)
}
function drawFloorMark(c, fire) {
  c.save()
  // Stain the stone beneath movement markers. Leave all four edges unoutlined.
  c.fillStyle = fire ? '#c827213e' : '#94322943'
  c.fillRect(-0.5, -0.5, 1, 1)
  c.translate(0.31, 0.3)
  c.scale(0.56, 0.56)
  c.globalAlpha = 0.86
  c.lineJoin = 'round'
  c.lineWidth = 0.045
  c.strokeStyle = '#4d1b22'
  if (fire) {
    c.beginPath()
    c.moveTo(0, 0.19)
    c.bezierCurveTo(-0.29, 0.15, -0.13, -0.07, -0.16, -0.13)
    c.lineTo(-0.08, -0.075)
    c.quadraticCurveTo(0.02, -0.18, -0.04, -0.31)
    c.quadraticCurveTo(0.11, -0.22, 0.11, -0.046)
    c.lineTo(0.165, -0.13)
    c.quadraticCurveTo(0.29, 0.135, 0, 0.19)
    c.fillStyle = '#ff691d'
    c.fill()
    c.stroke()
    c.beginPath()
    c.moveTo(0, 0.16)
    c.quadraticCurveTo(-0.14, 0.09, 0.022, -0.105)
    c.quadraticCurveTo(0.14, 0.14, 0, 0.16)
    c.fillStyle = '#fff7a6'
    c.fill()
  } else {
    c.beginPath()
    c.moveTo(-0.26, 0.15)
    c.lineTo(-0.13, -0.11)
    c.lineTo(-0.03, -0.02)
    c.lineTo(0.08, -0.24)
    c.lineTo(0.23, 0.15)
    c.closePath()
    c.fillStyle = '#ebc481'
    c.fill()
    c.stroke()
  }
  c.restore()
}
function drawDanger(c) {
  if (!boardFallback) return
  for (const [x, y] of dangerSquares()) c.drawImage(dangerSheet(), x - 0.5, y - 0.5, 1, 1)
}

// Table controls and cut lettering. SVGs are cached across turns.
function lettering(label) {
  const word = label.toUpperCase(),
    k = 'chapter' + word
  if (!ART[k])
    ART[k] = svg(
      350,
      64,
      '<path fill="#bc8c51" d="M0 34L25 30 36 33 25 36ZM350 34L325 30 314 33 325 36Z"/><path fill="#ffe5a4" d="M27 33 35 26 43 33 35 40ZM323 33 315 26 307 33 315 40Z"/>' +
        brushWord(word, 175 - Math.min(125, word.length * 18), 9, Math.min(250, word.length * 36), 42)
    )
  return art(k, 'lettering', label)
}
function tableMenuButton() {
  return btn('phoneMenu','<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M1 3H15M1 8H15M1 13H15" stroke="currentColor" stroke-width="2"/></svg>Menu','tableMenu')
}
function tableHeader() {
  const gauges = (n, max, name, cl) =>
    '<span class="counter ' +
    cl +
    '"><b>' +
    name +
    '</b><i style="--fill:' +
    Math.min(100, (100 * n) / max) +
    '%"></i>' +
    n +
    ' / ' +
    max +
    '</span>'
  const tool = (cmd, d, label) =>
    btn(
      cmd,
      '<svg viewBox="0 0 32 32" width="23" height="23" aria-label="' +
        label +
        '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
        d +
        '"/></svg>',
      'ornament',
      false,
      label
    )
  $('hud').innerHTML =
    btn(
      'tracker',
      kingRules(g.setup)?gauges(g.mighty||0,5,'Mighty','')+gauges(g.meter,3,'Loot','lootMeter'):gauges(g.power, powerLimit(), 'Power', '') + gauges(g.meter, 15, 'Loot', 'lootMeter'),
      'tally',
      false,
      'Adventure Tracker · ' + nextMilestone()
    ) +
    btn('deck Loot', art('loot', '', 'Loot') + g.deck.length, 'deckSeal', false, 'Loot deck') +
    btn(
      'deck Treasure',
      art('treasure', '', 'Treasure') + g.treasure.length,
      'deckSeal',
      false,
      'Treasure deck'
    ) +
    '<div class="toolbox">' +
    tool('supply', 'M5 25V11L10 15 16 4 22 15 27 11V25ZM5 21H27', 'Monster supply') +
    tool('shelf New', 'M12 4H20L22 8 19 13 22 21H10L13 13 10 8ZM7 23H25L27 28H5Z', 'Miniatures') +
    tool('deck Heroes', 'M10 6H26V28H10ZM7 22 3 6 16 2M18 11 22 16 18 21 14 16Z', 'Card library') +
    tool(
      'log',
      'M9 11Q4 11 4 7T9 3H25Q22 5 22 9V24Q22 29 17 29H7Q3 29 3 24H17Q17 28 20 28M9 4V23M13 11H18M13 16H18',
      'Battle log'
    ) +
    tool('rulebook', 'M16 8Q10 3 3 6V25Q9 22 16 27 22 22 29 25V6Q22 3 16 8V26', 'Rulebook') +
    tool('keys', 'M3 8H29V24H3ZM8 13H9M13 13H14M18 13H19M23 13H24M10 19H22', 'PC controls') +
    tool('full', 'M5 13V5H13M19 5H27V13M27 19V27H19M13 27H5V19', 'Full screen') +
    '</div>'
  $('mission').innerHTML = ''
  const compact = g.phase !== 'layout' && g.winner !== 'Heroes'
  if (!compact) $('hud').insertAdjacentHTML('beforeend', tableMenuButton())
  $('trackerTile').innerHTML = tracker(true)
  annotateTracker($('trackerTile'))
  mountConsul()
  buildRail()
}
function cardRack(a, enabled = false, flip = false, review = false) {
  const body = cardBody(a, flip, enabled, !review && mayBrew(a), false, review)
  if (a.side !== 'H') return body + enemyEquipment(a) + gearSlots(a)
  const bay = (k) => {
    const stack = [k, k + '2'].filter((s) => a.gear[s])
    if (!stack.length) return ''
    return (
      '<div class="bay bay' +
      k +
      '">' +
      list(stack, (s) =>
        btn(
          gearCommand(a, s),
          gearBadge(a.gear[s]),
          'onHero attachedCard',
          false,
          a.gear[s].name + ' · ' + slotWord(k)
        )
      ) +
      '</div>'
    )
  }
  return (
    '<div class="cardRack">' +
    bay('R') +
    bay('W') +
    '<div class="heroFace">' +
    body +
    '</div>' +
    bay('A') +
    bay('I') +
    '</div>'
  )
}
let pinnedHero, defenseTimer, readyHero = null, readySource = null
const turnPiece = () => actor() || (readySource && $id(readySource.id)===readySource && choosingHero() ? readyHero : null)
function suggestHero(preferred = readySource) {
  const roster = choosingHero() && !g.winner ? available() : []
  const hero = roster.includes(preferred) ? preferred : roster[0]
  if (hero !== readySource) {
    skill = null
    planned = null
    if (hero) frameUnit(hero)
  }
  readySource = hero
  readyHero = null
  if (!hero) return
  const model = {...hero, buff:[], bad:[...hero.bad], ran:false, marched:false, berserk:false, fury:false,
    chosenForm:false, petDone:false, tactical:false, followUp:0, followSources:[], aiAttacks:0}
  if (g.explore) exploreEnterTurn(model)
  refreshAllowance(model)
  readyHero = model
}
function selectTurnHero(b) {
  if (!choosingHero() || !available().includes(b)) return
  hidePeek()
  suggestHero(b)
  frameUnit(b)
  render()
}
function heroVitals(b) {
  return '<div class="heroVitals"><span>' + badge('HP',b.hp,b.max,'Health') + '<b>' +
    b.hp + '/' + b.max + ' HP</b></span><span>' + badge('POT',b.pot||0,b.cap||0,'Potions') +
    '<b>' + (b.pot||0) + '/' + (b.cap||0) + ' potions</b></span></div>'
}

const choosingHero = () => g.phase === 'play' && g.side === 'H' && !autoSide() && !choice() && !actor()
// Movement, AP, selection and the Consul's current skull budget don't determine
// whether a model has completed its activations for the round.
function turnState(a) {
  if (!a.hp) return 'fallen'
  if (a.id === g.active) return 'acting'
  return a.uses >= activationLimit(a) ? 'spent' : 'ready'
}
function turnText(a) {
  const state = turnState(a)
  if (state === 'ready' && a.uses > 0) return 'One activation left'
  return { ready: 'Ready', acting: 'Active now', spent: 'Activated this round', fallen: 'Fallen' }[state]
}
function turnMark(state) {
  if (state === 'ready') return ''
  const icon = { acting: 'M6 3L16 10L6 17Z', spent: 'M4 10L8 14L16 5', fallen: 'M5 5L15 15M5 15L15 5' }[state]
  return (
    '<span class="turnMark" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="' +
    icon +
    '" fill="' +
    (state === 'acting' ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/></svg></span>'
  )
}
function buildRail() {
  pinnedHero = null
  const rail = $('rail'),
    actors = squad()
  const current = g.incoming?.tgt[0] || turnPiece()?.id || selected
  rail.hidden = !actors.length || g.phase === 'layout'
  rail.innerHTML = rail.hidden
    ? ''
    : list(actors, (b) => {
        const state = turnState(b),
          label = b.name + ' · ' + turnText(b) + (b.hp && b.bad.length ? ' · ' + b.bad.join(', ') : '')
        const classes = 'portrait ' + state + (current === b.id ? ' current' : '')
        return (
          '<button data-do="rail ' +
          b.id +
          '" class="' +
          classes +
          '" aria-label="' +
          label +
          '" title="' +
          label +
          '">' +
          art('figure-' + miniatureFor(b)) +
          '<b>' +
          b.name +
          '</b>' +
          turnMark(state) +
          counterIcons(b) +
          '</button>'
        )
      })
}
function hidePeek() {
  pinnedHero = null
  $('peek')?.remove()
  for (const el of $('side').children) el.inert = false
  $('rail')
    .querySelectorAll('.pinned')
    .forEach((e) => e.classList.remove('pinned'))
}
function peekHero(b) {
  if (!b || modal.open || !$('fight').hidden) return
  let pane = $('peek')
  if (!pane) {
    pane = document.createElement('div')
    pane.id = 'peek'
    $('side').prepend(pane)
    for (const el of $('side').children) if (el !== pane) el.inert = true
  }
  pane.style.setProperty('--railSpace', $('rail').offsetHeight + 'px')
  pane.dataset.hero = b.id
  pane.innerHTML =
    '<div class="split peekTitle">' +
    '<b>' + b.name + '</b>' +
    btn('review ' + b.id, 'Expand', 'plain gold') +
    btn('release', 'Back to turn ×', 'plain sky') +
    '</div>' +
    heroVitals(b) +
    heroActions(b) +
    rangeButton(b) +
    charmShortcut(b) +
    (g.phase === 'initiative' && g.setup.role !== 'C' && b.hp
        ? btn('select ' + b.id, 'Choose for initiative', 'primary')
        : '')
  hydrate(pane)
  pane.scrollTop = 0
}
function pinHero(b) {
  if (!b || modal.open || !$('fight').hidden) return
  if (choosingHero() && available().includes(b)) return selectTurnHero(b)
  if (pinnedHero === b.id) return
  if (b === actor() && !choice()) {
    hidePeek()
    render()
    return
  }
  if (g.phase === 'initiative' && g.setup.role !== 'C' && b.hp) {
    selected = b.id
    render()
    return
  }
  hidePeek()
  clearTimeout(defenseTimer)
  clearTimeout(aiTimer)
  pinnedHero = b.id
  $('rail')
    .querySelector('[data-do="rail ' + b.id + '"]')
    ?.classList.add('pinned')
  peekHero(b)
  paint()
}
$('rail').onpointermove = (e) => {
  if (rangeView) return
  if (choosingHero() || pinnedHero || isPocket() || e.pointerType === 'touch') return
  const target = e.target.closest('[data-do]')
  if (!target) return
  const id = target.dataset.do.split(' ')[1]
  if ($('peek')?.dataset.hero === id) return
  if (
    !pinnedHero &&
    ((g.phase === 'initiative' && selected === +id) ||
      (actor()?.id === +id && !choice()) ||
      g.incoming?.tgt[0] === +id)
  )
    return hidePeek()
  peekHero($id(id))
}
$('rail').onpointerleave = (e) => {
  if (rangeView || e.pointerType === 'touch') return
  if (!pinnedHero) hidePeek()
  else if ($('peek')?.dataset.hero !== String(pinnedHero)) peekHero($id(pinnedHero))
}
function showDraw() {
  $('won')?.remove()
  const draw = g.pending[0],
    c = draw?.c
  if (!c || currentControl() || g.warp || bossTurn() || g.incoming) return
  const win = document.createElement('div')
  win.id = 'won'
  win.innerHTML = btn('photo ' + c.img, gearBadge(c), 'award', false, 'Inspect ' + c.name)
  $('stage').append(win)
}
const guardsFor = (q) => q.tgt.map($id).filter((t) => t.turtle && !t.buff.includes('Shell'))
const autoGuard = (q) => q && q.k!=='transmogrify' && g.setup.role === 'H' && $id(q.src)?.side === 'C' && !guardsFor(q).length
function reactionPanel(q) {
  if(q.k==='transmogrify')return headline('Witch potion','Transmogrify',$id(q.tgt[0]).name+' will become a Miserable Toad. Teleport out of melee to escape.')+
    partyButton('defPotions')+btn('defend','Resolve potion','primary defendNow')
  const src = $id(q.src),
    targets = q.tgt.map($id),
    t = targets.find((a) => a.side === 'H') || targets[0],
    auto = autoGuard(q),
    on = auto && g.setup.timedDefense === true
  const stat = defenseStat(t, q.k)
  return (
    lettering('DEFENSE') +
    '<div class="attacker">' +
    art('figure-' + miniatureFor(src), 'avatar') +
    '<div><b>' +
    src.name +
    '</b><small>' +
    actions[q.k][0] +
    ' · ' +
    (q.attack.stat || actions[q.k][2]) +
    ' vs ' +
    stat +
    mobLabel(q.attack) +
    '</small></div>' +
    rollView(q.attack) +
    '</div>' +
    '<div class="defControls">' +
    partyButton('defPotions') +
    (auto
      ? '<button data-do="autoDef" class="' +
        (on ? 'active' : '') +
        '"' +
        markup(
          'Auto defense\n' +
            (on
              ? 'Auto rolls in two seconds. Open Potions to pause.'
              : 'Wait for Roll defense. Turn Auto on for a two-second timer.')
        ) +
        '>' +
        (on ? 'Auto on' : 'Auto off') +
        '</button>'
      : '') +
    btn('defend', on ? 'Roll now' : 'Roll defense', 'primary defendNow') +
    '</div>' +
    (on ? '<div class="countDown" aria-label="Automatic defense in two seconds"><i></i></div>' : '') +
    list(guardsFor(q), (b) =>
      btn('turtle ' + b.id, targetLabel(b, b.name + ' · Turtle for +2 ARM'), 'targetChoice')
    ) +
    (targets.length > 1
      ? '<div class="group wrap">' +
        list(targets, (b) => btn('info ' + b.id, targetLabel(b), 'plain sky targetChoice')) +
        '</div>'
      : '') +
    cardRack(t) +
    tags(t) +
    '<div class="guardStat">' +
    stat +
    ' ' +
    poolView(pool(t, stat, '', null, false)) +
    '</div>'
  )
}
function startDefense() {
  clearTimeout(defenseTimer)
  const q = g.incoming
  if (
    pinnedHero ||
    !autoGuard(q) ||
    !g.setup.timedDefense ||
    modal.open ||
    g.warp ||
    g.pending.length ||
    homeOpen ||
    paused ||
    document.hidden
  )
    return
  defenseTimer = setTimeout(() => {
    if (
      q !== g.incoming ||
      homeOpen ||
      document.hidden ||
      g.warp ||
      modal.open ||
      !$('fight').hidden ||
      !autoGuard(q) ||
      !g.setup.timedDefense ||
      g.pending.length ||
      paused
    )
      return
    resolveAttack()
    render()
  }, 2000)
}
document.addEventListener('visibilitychange', () => {
  if (!g?.incoming || homeOpen || modal.open || !$('fight').hidden) return
  if (document.hidden) clearTimeout(defenseTimer)
  else render()
})

function deploymentHeading(step) {
  const title = { start: 'START', ready: 'ROUND ONE', heroes: 'DEPLOY', sites: 'SPAWN', chests: 'TREASURE' }[
    step
  ]
  let picture = ''
  if (step === 'start') {
    if (!ART.entryPath)
      ART.entryPath = svg(
        346,
        148,
        '<g transform="translate(9 12)"><g stroke="#8994ab" stroke-width="2" fill="#233356">' +
          Array.from(
            { length: 12 },
            (_, i) =>
              '<rect x="' +
              (42 + (i % 5) * 56) +
              '" y="' +
              Math.floor(i / 5) * 42 +
              '" width="53" height="39" rx="3"/>'
          ).join('') +
          '</g><path d="M0 49H22V41L36 62 22 83V75H0Z" fill="#88f9de"/><path d="M33 41V83M35 62H127L183 20H238" stroke="#9bf4db" stroke-width="6" fill="none"/>' +
          [
            [69, 62],
            [125, 62],
            [181, 20],
            [237, 20]
          ]
            .map(
              ([x, y], i) =>
                '<circle cx="' +
                x +
                '" cy="' +
                y +
                '" r="17" fill="' +
                (i === 3 ? '#edb557' : '#132342') +
                '" stroke="#ffedb6" stroke-width="2"/>' +
                inkText(x, y + 7, 20, i + 1, i === 3 ? '#121221' : '#fff4d8')
            )
            .join('') +
          '</g>'
      )
    picture = art('entryPath', 'doorExample', 'Start up to four squares from an open hallway')
  }
  if (step === 'ready') picture = '<div class="firstLook">' + list(heroes(), (a) => art('figure-' + miniatureFor(a))) + '</div>'
  return lettering(title) + picture
}
