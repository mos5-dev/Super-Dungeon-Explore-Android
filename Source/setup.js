// Printed setup order, pp. 6–10. The two sides make their decisions separately.
const dirs = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1]
]
const owned = (s, side) => s.role === 'both' || s.role === side
const namesOf = (keys) => keys.map((k) => [k, profiles[k].name])
let stage4, offer4
function startSide(v) {
  if (!['H', 'C', 'both'].includes(v)) return
  if (v !== setup.role) {
    setup.allHeroes=false
    setup.guests=[]
    setup.team = []
    setup.difficulty = 'Medium'
  }
  setup.role = v
  setup.human = v !== 'H'
  stage4 = v === 'C' ? 'consul' : 'party'
  adventureSize()
}
function settings() {
  if (stage4 === 'party') return chooseParty()
  const start = setup.role === 'C',
    pool = forcePool(setup),
    mini = namesOf(availableMinis(pool))
  const length = btn(
    'adventureSize',
    (kingRules(setup)?'Classic':{ 2: '8-Bit', 3: '16-Bit', 5: 'Super!' }[size]) + ' · ' + size + ' heroes &nbsp; ‹ Change size',
    'sizeTag'
  )
  const label = (s) =>
    [...new Set(s)].map((k) => s.filter((x) => x === k).length + ' × ' + profiles[k].name).join('  ·  ')
  const choose = (id, opts, v) =>
    '<label class="commander">' + art('figure-' + v) + '<span>' + id + '</span>' + select(id, opts, v) + '</label>'
  const consul =
    '<div class="row wrap">' +
    (size > 2 ? choose('Boss', namesOf(pool.bosses), setup.boss) : '') +
    choose('Mini-boss', mini, setup.minis[0]) +
    list(setup.minis.slice(1),(k,i)=>choose(['Second mini-boss','Third mini-boss','Fourth mini-boss'][i],namesOf(availableMinis(pool,setup.minis.slice(0,i+1))),k)) +
    (kingRules(setup)&&size>3?select('miniCount',Array.from({length:size-2},(_,i)=>[i+2,(i+2)+' mini-bosses']),setup.minis.length):'') +
    '</div><h3>Spawning points</h3>' +
    select(
      'packs',
      armies(size, setup.boxes).map((s) => [s.join(','), label(s)]),
      setup.sites.join(',')
    ) +
    clanPicker([...(setup.sites.includes('shrine')?['brown']:[]),...(setup.sites.filter(k=>k==='shrine').length>2?['jade']:[]),...(setup.minis.includes('oni')?['oni']:[]),...(setup.minis.filter(k=>k==='oni').length>1?['oni2']:[]),...(setup.minis.includes('golem')?['golem']:[])])+
    spawnPreview(setup.sites) +
    deckPreview(setup) +
    '<p class="forceHint">Each pair of ' +
    Object.keys(pool.groups).filter(k=>packPoints[k]===2).map(k=>profiles[k].name+'s').join(' or ') + ' shares one monster supply.'+(pool.groups.grave?' Rattle Bones enter only through Raise.':'')+'</p>'
  show(
    'Choose the Consul’s forces',
    '<div class="split wrap">' +
      (start ? length : '<b>Local game · ' + size + ' heroes</b>') +
      btn('changeTeam', 'Change side') +
      '</div>' +
      boxSummary(setup.boxes) +
      consul +
      '<div class="split wrap">' +
      check('speed', 'Fast computer turns', quick) +
      '<small>Preparing the adventure &nbsp; · &nbsp; pp. 6–9</small></div><div class="buttons startButtons">' +
      btn('backParty', start ? 'Change size' : 'Change party') +
      btn(
        'new',
        'Choose dungeon tiles →',
        'primary',
        setup.team.length !== size
      ) +
      '</div>',
    true
  )
  modal.classList.add('forcePicker')
  modal.onchange = (e) => {
    const { id, value, checked } = e.target
    if (id === 'packs') setup.sites = value.split(',')
    else if (id === 'Boss') setup.boss = value
    else if (id === 'Mini-boss') setup.minis[0] = value
    else if (id === 'Second mini-boss') setup.minis[1] = value
    else if (id === 'Third mini-boss') setup.minis[2] = value
    else if (id === 'Fourth mini-boss') setup.minis[3] = value
    else if (id === 'miniCount') setup.miniCount=+value
    else if (id === 'speed') quick = checked
    const position = modal.scrollTop
    fitBoxChoices(setup, size)
    settings()
    modal.scrollTop = position
    $(id)?.focus({ preventScroll: true })
  }
}
function draftStart() {
  if (!validBoxChoices(setup, size)) return settings()
  draftHistory.length = 0
  if (stage4 === 'party' && setup.role === 'both') {
    stage4 = 'consul'
    settings()
    return
  }
  setup.rooms = []
  delete setup.modelTreasure
  if (setup.role === 'H') computerForces(setup, size)
  draftTurn()
}
function freeEdges(map) {
  if (!map.length) return [{ col: 0, row: 0 }]
  const spots = new Map()
  for (const t of map)
    for (const [x, y] of dirs) {
      const col = t.col + x,
        row = t.row + y
      if (!map.some((o) => o.col === col && o.row === row)) spots.set(col + ',' + row, { col, row })
    }
  return [...spots.values()]
}
// Same physical tile, opposite faces in the ten reference photos.
const tilePairs = [
  [3308, 3313],
  [3320, 3325],
  [3331, 3336],
  [3347, 3351],
  [3357, 3402], ...woodPairs
]
const physical = (id) => tilePairs.findIndex((pair) => pair.includes(id))
// First edition has one shared supply. Prefer matching faces, never add a
// second physical copy or count a later edition's tiles as part of this set.
function tileScore(id, box) {
  const terrain = rooms[id].join('')
  if (box === releases.S013) return terrain.includes('*') ? 2 : terrain.includes('~') ? 1 : 0
  if (box === releases.S018) return /[~*]/.test(terrain) ? 0 : 1
  return 0
}
function remaining() {
  const box = featuredBox(setup.boxes)
  return tileSupply(setup.boxes).filter(id => !setup.rooms.some(t => physical(t.id) === physical(id)))
    .sort((a,b) => tileScore(b, box) - tileScore(a, box))
}
function autoTile() {
  const faces = remaining(), box = featuredBox(setup.boxes)
  return pickOne(faces.filter(id => tileScore(id, box) === tileScore(faces[0], box)))
}
function draftTurn() {
  const map = setup.rooms
  while (map.length < size && !owned(setup, map.length % 2 ? 'H' : 'C')) {
    const sites = freeEdges(map),
      id = autoTile()
    map.push({ id, r: Math.floor(Math.random() * 4), ...pickOne(sites) })
  }
  offer4 = { id: remaining()[0], r: 0, ...freeEdges(map)[0] }
  draftView()
}
function draftView() {
  const map = setup.rooms,
    done = map.length === size,
    side = map.length % 2 ? 'Heroes' : 'Consul',
    edges = done ? [] : freeEdges(map),
    all = map.concat(edges)
  const bounds = (k) => [Math.min(...all.map((t) => t[k])), Math.max(...all.map((t) => t[k]))],
    [l, r] = bounds('col'),
    [t, b] = bounds('row'),
    w = r - l + 1,
    h = b - t + 1
  const isHere = (o) => o.col === offer4.col && o.row === offer4.row
  const img = (o) => '<div style="transform:rotate(' + o.r * 90 + 'deg)">' + art(o.id) + '</div>'
  const slots = list(all, (o, i) => {
    const set = i < map.length,
      active = !set && isHere(o),
      cls = set ? 'set' : active ? 'chosen' : 'empty'
    return (
      '<div style="grid-column:' +
      (o.col - l + 1) +
      ';grid-row:' +
      (o.row - t + 1) +
      '" class="socket ' +
      cls +
      '">' +
      (set
        ? img(o) +
          '<b class="' +
          (i % 2 ? 'blue' : 'red') +
          '">' +
          (i + 1) +
          ' · ' +
          (i % 2 ? 'Heroes' : 'Consul') +
          '</b>'
        : btn('edge ' + o.col + ' ' + o.row, active ? img(offer4) + '<b>Place here</b>' : '+')) +
      '</div>'
    )
  })
  const tray = done
    ? ''
    : '<div class="stock">' +
      list(remaining(), (id) =>
        btn('tile ' + id, art(id) + '<small>' + tileName(id) + '</small>', offer4.id === id ? 'active' : '')
      ) +
      '</div>'
  const info = done
    ? setup.role === 'H'
      ? 'The computer Consul will place one spawning point in each room. You choose where the party enters.'
      : 'Place one spawning point in each room. The heroes choose where to enter.'
    : map.length
      ? 'Choose a tile side and a space. Rotate before placing. Both sides leave the supply together.'
      : 'Choose the first tile and rotate it into position. The Heroes place the next tile.'
  show(
    done ? 'Dungeon map complete' : side + ' · Place tile ' + (map.length + 1) + ' of ' + size,
    '<div class="draft ' +
      (done ? 'done' : '') +
      '"><div><p class="tilePrompt">' +
      info +
      '</p>' +
      tray +
      '</div><div class="draftGrid" style="--w:' +
      w +
      ';--h:' +
      h +
      '">' +
      slots +
      '</div></div>' +
      (done ? deckPreview(setup) + treasurePicker(setup) : '') +
      '<div class="split wrap">' +
      btn('draftBack', 'Back to models','cutGem') +
      '<div class="row">' +
      (done
        ? btn('begin', setup.role === 'H' ? 'Choose START →' : 'Place spawning points →', 'primary')
        : btn('turnTile', '↻ Rotate','cutGem') + btn('commit', 'Place ' + tileName(offer4.id), 'primary')) +
      '</div></div>',
    true
  )
  modal.classList.add('court','mapPicker')
  if(done&&kingRules(setup))paintTreasureChoice()
}
function beginAdventure() {
  if (setup.rooms.length !== size || !validBoxChoices(setup, size)) return settings()
  returnedFromBoard = false
  draftHistory.length = 0
  appLayers.length = 0
  const rooms = setup.rooms,
    min = (k) => Math.min(...rooms.map((o) => o[k])),
    x = min('col'),
    y = min('row')
  setup.rooms = rooms.map((o) => ({ ...o, col: o.col - x, row: o.row - y }))
  setup.fast = quick
  steps.clear()
  selected = foe = undo = skill = spawnType = null
  newGame(copy(setup))
  liveSave = true
  homeOpen = paused = false
  fitAll()
  shut()
  framePlacement()
}
const stageSide = () => (['start', 'heroes'].includes(g.place) ? 'H' : 'C')
function beginPlacement() {
  g.place = 'sites'
  g.queue = g.spawners.slice()
  const box = featuredBox(g.setup.boxes)
  if (box) g.queue.sort((a,b) => (box.groups[b] || 0) - (box.groups[a] || 0))
  else if (g.setup.boxes?.length > 2) shuffle(g.queue)
  g.put = 0
  runPlacement()
}
// Keep only placements that leave enough room for every remaining footprint.
// Testing larger bases first bounds the search even when five heroes enter.
function partySpots(start,queue,index=0,checkOnly=false){
  const groups={}
  function places(k){
    const c=cards[k],n=c.n||1
    if(!groups[n]){
      groups[n]=[]
      for(let y=start.y-n;y<=start.y+1;y++)for(let x=start.x-n;x<=start.x+1;x++){
        const p={x,y,n}
        if(vacant(c,x,y)&&adjacentStart(c,p,start))groups[n].push(p)
      }
    }
    return groups[n]
  }
  const keys=queue.slice().sort((a,b)=>cards[b].n-cards[a].n)
  if(!checkOnly)keys.unshift(keys.splice(keys.indexOf(queue[index]),1)[0])
  const used=[]
  function room(i){
    if(i===keys.length)return true
    const open=places(keys[i]).filter(p=>!used.some(q=>!range(q,p)))
    if((cards[keys[i]].n||1)===1)return open.length>=keys.length-i
    return open.some(p=>{used.push(p);const ok=room(i+1);used.pop();return ok})
  }
  if(checkOnly)return room(0)
  return places(keys[0]).filter(p=>{used.push(p);const ok=room(1);used.pop();return ok})
}
function entryOptions() {
  const result = new Map()
  layoutRooms().forEach((o, i) => {
    const { col, row } = roomPos(i)
    for (const [dx, dy] of dirs) {
      if (roomIndex((col + dx) * 12, (row + dy) * 12) >= 0) continue
      const todo = [5, 6].map((n) => ({
          x: col * 12 + (dx ? (dx > 0 ? 11 : 0) : n),
          y: row * 12 + (dy ? (dy > 0 ? 11 : 0) : n),
          d: 1
        })),
        seen = new Set()
      for (const p of todo) {
        const k = key(p.x, p.y)
        if (seen.has(k) || !floor(p.x, p.y)) continue
        seen.add(k)
        if (!at(p.x, p.y) && (!result.has(k) || p.d < result.get(k).d)) {
          if ((!kingRules(g.setup)||sites().every(s=>range(s,p)>2)) && partySpots(p,g.setup.team,0,true))
            result.set(k, { ...p, entry: [...(p.entry || []), { x: p.x, y: p.y }] })
        }
        if (p.d < 4)
          for (const q of next({ n: 1 }, p.x, p.y))
            todo.push({ ...q, d: p.d + 1, entry: [...(p.entry || []), { x: p.x, y: p.y }] })
      }
    }
  })
  return [...result.values()]
}
function placementOptions() {
  if(g.muster)return musterOptions()
  if (g.place === 'ready') return []
  if (g.place === 'start') return entryOptions()
  const c = cards[g.queue[g.put]]
  if (g.place === 'heroes')
    return partySpots(g.start,g.queue,g.put)
  const used = new Set((g.place === 'sites' ? sites() : live().filter((a) => a.type === 'chest')).map(roomOf))
  return squares(c).filter((p) => !used.has(roomOf(p)) && (!g.start || range(g.start, p) > 0))
}
function putPiece(p) {
  if(g.muster)return musterDrop(p)
  if (g.place === 'start') {
    g.start = { x: p.x, y: p.y }
    g.place = 'heroes'
    g.queue = g.setup.team.slice()
    g.put = 0
    return
  }
  const k = g.queue.splice(g.put, 1)[0]
  add(k, p.x, p.y)
  g.put = 0
  if (g.queue.length) return
  if(kingRules(g.setup)){
    if(g.place==='sites'){g.place='chests';g.queue=Array(g.setup.team.length).fill('chest')}
    else if(g.place==='chests'){g.place='start';classicPopulate(owned(g.setup,'C'))}
    else g.place='ready'
    return
  }
  if (g.place === 'sites') g.place = 'start'
  else if (g.place === 'heroes') {
    g.place = 'chests'
    g.queue = Array(g.setup.team.length).fill('chest')
  } else g.place = 'ready'
}
function runPlacement() {
  while (g.place !== 'ready' && !owned(g.setup, stageSide())) {
    const opts = placementOptions()
    const penalty = (p) => (tileAt(p.x, p.y) === '*' ? 20 : 0)
    const positions = opts.map((p) => ({
      p,
      score:
        penalty(p) +
        Math.random() +
        (g.place === 'sites'
          ? Math.hypot((p.x % 12) - 6, (p.y % 12) - 5)
          : g.place === 'start'
            ? -Math.min(...sites().map((a) => range(a, p))) + p.d * 0.33
            : g.place === 'chests'
              ? Math.hypot((p.x % 12) - 3, (p.y % 12) - 8)
              : range(g.start, p))
    }))
    putPiece(positions.sort((a, b) => a.score - b.score)[0].p)
  }
}
function placeClick(p) {
  if (!p || g.place === 'ready') return
  g.placeUndo ??= []
  g.placeUndo.push(
    copy({ units: g.units, seq: g.seq, muster:g.muster||null, place: g.place, queue: g.queue, put: g.put, start: g.start || null })
  )
  const beforeStep=g.place, beforeGroup=g.muster?.pack
  putPiece(p)
  runPlacement()
  render()
  if(beforeStep!==g.place || beforeGroup!==g.muster?.pack || g.place!=='heroes' && !g.muster) framePlacement()
}
function undoPlacement() {
  const before = g.placeUndo?.pop()
  if (!before) return
  Object.assign(g, before)
  viewCache.clear()
  render()
  framePlacement()
}
function placementText(){
  if(g.muster)return 'Choose a highlighted square in the spawning group.'
  if(g.place==='sites')return 'One spawning point per room, outside hallways.'
  if(g.place==='chests')return 'One chest per room on an empty square.'
  if(g.place==='heroes')return kingRules(g.setup)?'On or beside START.':'Beside START.'
  return 'Select a highlighted square.'
}
function placementName() {
  return cards[g.muster?.type || (g.phase==='spawn'?spawnType:g.queue?.[g.put])]?.name || ''
}
function deploymentPanel() {
  const step = g.place
  const desc = {
    sites: placementText(),
    start: 'Pinch to zoom. Hold to trace the path. Choose a blue square within four steps of an open hallway.',
    heroes: placementText(),
    chests: placementText(),
    ready: kingRules(g.setup)?'The heroes take the first turn. Choose one to activate.':'The Consul spawns monsters, then both sides roll WILL.'
  }
  const queue =
    step === 'start' || step === 'ready'
      ? ''
      : list(g.queue, (k, i) =>
          btn(
            'put ' + i,
            art('figure-'+k, 'avatar') +
              '<div><b>' +
              cards[k].name +
              '</b><small>' +
              (i === g.put ? '◆ Selected' : 'Choose') + (g.queue.filter(t=>t===k).length>1?' · '+(i+1):'') +
              '</small></div>',
            'person ' + (g.put === i ? 'active' : '')
          )
        )
  return (
    deploymentHeading(step) +
    '<p class="centerText">' +
    desc[step] +
    '</p>' +
    (step === 'ready'
      ? btn('deploy', kingRules(g.setup)?'Enter dungeon →':g.setup.human ? 'Spawn monsters →' : 'Begin round one →', 'primary')
      : '') +
    '<div class="mapControls">'+btn('fit', 'Full map') +
    (g.start ? btn('findStart','Center on START') : '') +
    (g.placeUndo?.length ? btn('setupUndo', 'Undo') : '')+'</div>'+queue
  )
}
