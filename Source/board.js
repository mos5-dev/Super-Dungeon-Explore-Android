let g,
  field,
  cards,
  viewCache = new Map()
const $id = (id) => g.units.find((a) => a.id === +id)
const actor = () => $id(g.active),
  live = () => g.units.filter((a) => a.hp > 0)
const heroes = () => live().filter((a) => a.side === 'H' && !a.master && a.tag !== 'Creep'),
  sites = () => live().filter((a) => a.site)
const enemies = () => live().filter((a) => a.side === 'C' && !a.site)
const has = (a, s) => a.bad.includes(s)
const range = (a, b) =>
  Math.max(
    0,
    a.x - b.x - (b.n || 1) + 1,
    b.x - a.x - (a.n || 1) + 1,
    a.y - b.y - (b.n || 1) + 1,
    b.y - a.y - (a.n || 1) + 1
  )
function footprint(a, x = a.x, y = a.y) {
  return a.n === 2
    ? [
        { x, y },
        { x: x + 1, y },
        { x, y: y + 1 },
        { x: x + 1, y: y + 1 }
      ]
    : [{ x, y }]
}
const at = (x, y) => g.units.find((a) => a.hp > 0 && x >= a.x && x < a.x + a.n && y >= a.y && y < a.y + a.n)
// Older saved clouds have a radius only.
function smokeAt(p, cloud) {
  return (
    range(p, cloud) <= cloud.radius &&
    (!cloud.offsets || cloud.offsets.includes(key(p.x - cloud.x, p.y - cloud.y)))
  )
}
const tileAt = (x, y) => field[y]?.[x] || '#'
const floor = (x, y, above = false) => {
  const cell = tileAt(x, y)
  if(g?.traps?.some(t=>t.kind==='stoneWall'&&t.cells.some(p=>p.x===x&&p.y===y)))return false
  if(cell!=='#'&&(above||!'SCGT'.includes(cell)))return true
  return !!g?.roomCards&&roomIndex(x,y)>=0&&x%12>0&&x%12<11&&y%12>0&&y%12<11&&exploreRoom(roomIndex(x,y),'ghost')
}
const layoutRooms = () => g.setup.rooms.slice(0, g.setup.team.length)
function roomPos(i) {
  const t = g.setup.rooms[i]
  return { col: t?.col ?? i, row: t?.row ?? 0 }
}
function roomIndex(x, y) {
  return layoutRooms().findIndex(
    (t, i) => (t.col ?? i) === Math.floor(x / 12) && (t.row ?? 0) === Math.floor(y / 12)
  )
}
const roomOf = (p) => roomIndex(p.x, p.y),
  height = () => field.length
const flying = (a) => a.fly || a.buff?.includes('Wizard Wings')
function buildBoard() {
  viewCache.clear()
  cards = JSON.parse(JSON.stringify(profiles))
  if(usesConversions(g.setup)) for(const k in classicPrints)Object.assign(cards[k],classicPrints[k])

  for (let [k, v] of Object.entries(g.setup.changes)) Object.assign(cards[k], v)
  const map = layoutRooms()
  laySeams(map)
  const max = (axis) => Math.max(...map.map((t, i) => roomPos(i)[axis])) + 1
  field = Array.from({ length: 12 * max('row') }, () => Array(12 * max('col')).fill('#'))
  map.forEach(({ id, r }, k) => {
    const { row, col } = roomPos(k)
    let a = rooms[id].map((l) => [...l])
    for (let i = 0; i < r; i++) a = a.map((row, y) => row.map((_, x) => a[11 - x][y]))
    a.forEach((line, y) => field[y + row * 12].splice(col * 12, 12, ...line))
  })
}
const width = () => field[0].length
// A two-wide corridor connects only the printed exit squares across a join.
const lane = (n) => n % 12 === 5 || n % 12 === 6
function edge(x, y, X, Y) {
  if (seam(x,y,X,Y)) return false
  return (
    (Math.floor(x / 12) === Math.floor(X / 12) || (lane(y) && lane(Y))) &&
    (Math.floor(y / 12) === Math.floor(Y / 12) || (lane(x) && lane(X)))
  )
}
function fits(a, x, y) {
  if (a.n===2 && gates.size && !(g.roomCards&&explorePathing({x,y})) && (seam(x,y,x+1,y)||seam(x,y,x,y+1)||seam(x+1,y,x+1,y+1)||seam(x,y+1,x+1,y+1)))return false
  if (a.n === 2 && ((x % 12 === 11 && y % 12 !== 5) || (y % 12 === 11 && x % 12 !== 5))) return false
  return footprint(a, x, y).every((p) => floor(p.x, p.y, flying(a)))
}
function vacant(a, x, y) {
  return (
    fits(a, x, y) &&
    footprint(a, x, y).every((p) => {
      let b = at(p.x, p.y)
      return !b || a.id === b.id
    })
  )
}
// Pathing Error bypasses interior seams for movement alone. Sight and
// attacks still use edge(), and the room connectors are never bypassed.
function stepEdge(x,y,X,Y) {
  return edge(x,y,X,Y) || !!g.roomCards && roomIndex(x,y)===roomIndex(X,Y) && explorePathing({x,y})
}
function next(a, x, y) {
  let res = []
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++) {
      let X = x + dx,
        Y = y + dy
      if ((!dx && !dy) || !fits(a, X, Y) || !stepEdge(x, y, X, Y)) continue
      if (g.roomCards && exploreLocked(a,{x:X,y:Y},{x,y})) continue
      if(dx&&dy&&a.side==='H'&&g.roomCards&&exploreRoom(roomIndex(x,y),'pixel'))continue
      if (dx && dy && !fits(a, x, Y) && !fits(a, X, y)) continue
      let spaces = footprint(a, X, Y)
      if (!spaces.every((p, i) => stepEdge(p.x - dx, p.y - dy, p.x, p.y))) continue
      res.push({ x: X, y: Y })
    }
  if(a.side==='H')for(const link of g.passages||[]){
    const i=link.findIndex(p=>p.x===x&&p.y===y)
    if(i>=0&&fits(a,link[1-i].x,link[1-i].y))res.push({...link[1-i]})
  }
  return res
}
const key = (x, y) => x + y * 72
function paths(a, limit = a.move) {
  if (a.webbed||has(a, 'Knockdown') || has(a, 'Immobile') || !limit) return new Map()
  let todo = [{ x: a.x, y: a.y, cost: 0, path: [] }],
    seen = new Map([[key(a.x, a.y), 0]]),
    result = new Map()
  while (todo.length) {
    todo.sort((a, b) => b.cost - a.cost)
    const here = todo.pop()
    for (let p of next(a, here.x, here.y)) {
      const { x, y } = p,
        k = key(x, y),
        enter = footprint(a, x, y).filter((t) => range(t, hereWithSize(here, a)) > 0)
      const cost = here.cost + (!flying(a) && !a.sure && enter.some((t) => difficult(a, t)) ? 2 : 1)
      if (cost > limit || (seen.get(k) ?? Infinity) <= cost) continue
      const occupants = footprint(a, x, y)
        .map((t) => at(t.x, t.y))
        .filter((b) => b && b.id !== a.id)
      if (!flying(a)) {
        const blocked = (t) => t && t.id !== a.id && t.side !== a.side
        if (occupants.some(blocked)) continue
        if (Math.abs(here.x-x)===1&&Math.abs(here.y-y)===1) {
          const free = (X, Y) => fits(a, X, Y) && footprint(a, X, Y).every((t) => !blocked(at(t.x, t.y)))
          if (!free(here.x, y) && !free(x, here.y)) continue
        }
      }
      let spot = { x, y, cost, path: here.path.concat(p) }
      seen.set(k, cost)
      // Resolve exploration at the first legal stopping point. Recompute
      // paths afterwards because doors and terrain may have changed.
      const discover = !occupants.length && g.visited && exploreHero(a) &&
        footprint(a,x,y).some(t=>!g.visited.includes(roomOf(t)))
      if (!discover) todo.push(spot)
      if (!occupants.length) result.set(k, spot)
    }
  }
  return result
}
function hereWithSize(p, a) {
  return { x: p.x, y: p.y, n: a.n }
}
function onLava(a, p) {
  return !flying(a) && footprint(a, p.x, p.y).some((t) => tileAt(t.x, t.y) === '*')
}
function moveUnit(a, p) {
  if (g.incoming || choosingForm(a) || !p || p.cost > a.move || !vacant(a, p.x, p.y)) return false
  delete g.repick
  clearMelee(a)
  a.move -= p.cost
  if (isRaging(a)) a.fury = true
  walkRoute(a,p.path)
  return true
}
function walkRoute(a,path,reacted=[]) {
  const walked=[]
  const sentries=live().filter(u=>(u.element==='Void'||u.predator)&&!u.site&&hostile(u,a))
  for (const step of path) {
    if(sentries.length&&predatorStrike(sentries,a,step,reacted)) {
      if(g.incoming)g.incoming.resumeWalk={id:a.id,x:a.x,y:a.y,path:path.slice(walked.length),reacted}
      else if(!a.hp&&actor()===a&&!g.winner)finish()
      break
    }
    const old = footprint(a)
    a.x = step.x
    a.y = step.y
    enterTile(a, step, old)
    if (!a.hp || g.winner) break
    walked.push(step)
    if(a.webbed)break
    reacted=[]
  }
  if (typeof setCourse === 'function') setCourse(a, walked)
}
// Traverse crossed grid lines exactly. A ray touching the corner of a wall fails.
function ray(x, y, X, Y, trace, above = false) {
  const stop = (reason, t) => {
    if (trace) trace.stop = { x: x + t * dx, y: y + t * dy, reason }
    return false
  }
  let dx = X - x,
    dy = Y - y,
    sx = Math.sign(dx),
    sy = Math.sign(dy),
    i = Math.floor(x),
    j = Math.floor(y)
  let tx = sx ? (i + (sx > 0 ? 1 : 0) - x) / dx : Infinity,
    ty = sy ? (j + (sy > 0 ? 1 : 0) - y) / dy : Infinity
  while (Math.min(tx, ty) < 1) {
    let xx = i,
      yy = j
    if (Math.abs(tx - ty) < 1e-8 && (!floor(i + sx, j, above) || !floor(i, j + sy, above) || !edge(i, j, i + sx, j + sy)))
      return stop('Wall corner', Math.min(tx, ty))
    if (tx <= ty + 1e-8) xx += sx
    if (ty <= tx + 1e-8) yy += sy
    if (
      g.units.some((u) => u.hp && u.cloud && smokeAt({ x: xx, y: yy }, u.cloud)) &&
      !(xx === Math.floor(X) && yy === Math.floor(Y))
    )
      return stop('Smoke', Math.min(tx, ty))
    if (!floor(xx, yy, above)) return stop(tileAt(xx, yy) === '#' ? 'Wall' : 'Structure', Math.min(tx, ty))
    if (!edge(i, j, xx, yy)) return stop('Wall', Math.min(tx, ty))
    if (xx !== i) tx += 1 / Math.abs(dx)
    if (yy !== j) ty += 1 / Math.abs(dy)
    i = xx
    j = yy
  }
  return true
}
const aim = [
  [0.5, 0.5],
  [0.002, 0.002],
  [0.998, 0.002],
  [0.002, 0.998],
  [0.998, 0.998],
  [0.5, 0.002],
  [0.5, 0.998],
  [0.002, 0.5],
  [0.998, 0.5]
]
// A model with Fly can end a move on a structure and remains targetable.
function targetFloor(x,y) {
  if (floor(x,y)) return true
  const model = hasForest && floor(x,y,true) && at(x,y)
  return !!(model && flying(model))
}
function flyingEndpoint(p) {
  // Some callers pass just the target square for a large miniature.
  return flying(p) || (p.id == null && flying(at(p.x,p.y) || p))
}
// Keep the very same witness for the targeting ruler and the rules engine.
function sightLine(a, b) {
  if(a.gear&&hasFx(a,'minersHelm')||g.roomCards&&roomOf(a)===roomOf(b)&&exploreRoom(roomOf(a),'ghost'))
    return {x:a.x+.5,y:a.y+.5,X:b.x+.5,Y:b.y+.5,clear:true}
  const above = !!(hasForest && (flyingEndpoint(a) || flyingEndpoint(b)))
  const k = [a.x, a.y, a.n || 1, b.x, b.y, b.n || 1, above].join(',')
  if (viewCache.has(k)) return viewCache.get(k)
  const pairs = footprint(a)
    .flatMap((p) => footprint(b).map((q) => [p, q]))
    .sort(([a, b], [c, d]) => range(a, b) - range(c, d))
  let result
  for (const [p, q] of pairs) {
    const x = p.x + 0.5,
      y = p.y + 0.5,
      X = q.x + 0.5,
      Y = q.y + 0.5
    if (!result) result = { x, y, X, Y, clear: false }
    if (
      ray(
        x,
        y,
        X,
        Y,
        result.clear === false && x === result.x && y === result.y && X === result.X && Y === result.Y
          ? result
          : null,
        above
      )
    ) {
      result = { x, y, X, Y, clear: true }
      break
    }
  }
  if (!result.clear)
    search: for (const [p, q] of pairs) {
      for (let i = 1; i <= 16; i++)
        for (let j = Math.max(0, i - 8); j <= Math.min(8, i); j++) {
          const x = p.x + aim[j][0],
            y = p.y + aim[j][1],
            X = q.x + aim[i - j][0],
            Y = q.y + aim[i - j][1]
          if (ray(x, y, X, Y, null, above)) {
            result = { x, y, X, Y, clear: true }
            break search
          }
        }
    }
  if (!result.clear)
    for (const [p, q] of pairs) {
      const narrow = narrowSight(p, q, above)
      if (narrow) {
        result = narrow
        break
      }
    }
  viewCache.set(k, result)
  return result
}
// For a thin opening, sample each interval between slopes through grid vertices.
// In each interval, the ordering of obstacle edges stays fixed. Subtract their
// closed intercept ranges from the open range shared by the two squares.
function narrowSight(p, q, above) {
  const dx = Math.abs(p.x - q.x),
    dy = Math.abs(p.y - q.y)
  if ((dx <= 1 && dy <= 1) || !dx || !dy) return
  const flip = dy > dx,
    X = Math.max(dx, dy),
    Y = Math.min(dx, dy),
    sx = Math.sign(q.x - p.x),
    sy = Math.sign(q.y - p.y)
  const low = (Y - 1) / (X + 1),
    high = (Y + 1) / (X - 1),
    slopes = new Set([low, high]),
    walls = []
  for (let x = 1; x <= X + 1; x++)
    for (let y = 1; y <= Y + 1; y++) if (y / x > low && y / x < high) slopes.add(y / x)
  const points = [...slopes].sort((a, b) => a - b)
  const pos = (x, y) => [p.x + 0.5 + sx * (flip ? y : x), p.y + 0.5 + sy * (flip ? x : y)]
  const clouds = g.units.filter((u) => u.hp && u.cloud)
  for (let i = 0; i <= X; i++)
    for (let j = 0; j <= Y; j++) {
      if ((!i && !j) || (i === X && j === Y)) continue
      const [x, y] = pos(i, j)
      if (
        !floor(Math.floor(x), Math.floor(y), above) ||
        clouds.some((u) => smokeAt({ x: Math.floor(x), y: Math.floor(y) }, u.cloud))
      )
        walls.push([i, j])
    }
  for (let i = 1; i < points.length; i++) {
    const m = (points[i - 1] + points[i]) / 2,
      half = 0.5 * (1 + m),
      d = Y - m * X
    let lo = Math.max(0, d) - half,
      hi = Math.min(0, d) + half
    const blocks4 = []
    for (let axis = 0; axis < 2; axis++) {
      const across = axis ? 'y' : 'x',
        end = axis ? height() : width()
      for (let line = 12; line < end; line += 12)
        if (p[across] < line !== q[across] < line) {
          const spans = []
          for (let lane = 5; lane < (axis ? width() : height()); lane += 12) {
            if (
              !floor(...(axis ? [lane, line - 1] : [line - 1, lane]), above) ||
              !floor(...(axis ? [lane, line] : [line, lane]), above)
            )
              continue
            const ab = [lane, lane + 2].map((v) => {
              const h = ((axis ? v : line) - p.x - 0.5) * sx,
                w = ((axis ? line : v) - p.y - 0.5) * sy
              return flip ? h - m * w : w - m * h
            })
            spans.push([Math.min(...ab), Math.max(...ab)])
          }
          spans.sort((a, b) => a[0] - b[0])
          let last = lo
          for (const [l, r] of spans) {
            if (l > last) blocks4.push([last, l])
            last = Math.max(last, r)
          }
          if (last < hi) blocks4.push([last, hi])
        }
    }
    if (lo >= hi) continue
    const blocks = walls
      .map(([x, y]) => [y - m * x - half, y - m * x + half])
      .concat(blocks4)
      .sort((a, b) => a[0] - b[0])
    for (const [begin, end] of blocks) {
      if (begin > lo + 1e-7) {
        hi = Math.min(hi, begin)
        break
      }
      lo = Math.max(lo, end)
    }
    if (hi - lo < 1e-7) continue
    const c = (lo + hi) / 2
    const sample = (u, v) => {
      const x = (Math.max(u - 0.5, (v - 0.5 - c) / m) + Math.min(u + 0.5, (v + 0.5 - c) / m)) / 2
      return pos(x, m * x + c)
    }
    const [x, y] = sample(0, 0),
      [xx, yy] = sample(X, Y)
    if (ray(x, y, xx, yy, null, above)) return { x, y, X: xx, Y: yy, clear: true }
  }
}
function sight(a, b) {
  return sightLine(a, b).clear
}
// Cosmetic variants use placement order, independent of the treasure draw.
// A piece keeps its casting when others leave. Older saves can use the stable ID.
const castings = {
  chest: ['chest', 'chest2', 'chest3', 'chest2', 'chest'],
  slow: ['slow', 'slow2'],
  hound: ['hound', 'hound2']
}
function miniatureFor(a) {
  if (a.turtle && a.buff?.includes('Shell')) return 'shell'
  if(a.jade&&a.type!=='shrine')return a.type+'jade'
  const set = castings[a.type]
  if (!set || !(a.id > 0)) return figureKey(a.type)
  return set[a.casting ?? ((a.id - 1) % set.length)] || a.type
}
function add(type, x, y, props = {}) {
  const c = cards[type],
    a = {
      ...c,
      type,
      id: ++g.seq,
      x,
      y,
      max: c.hp,
      pot: type === 'witch' ? 1 : c.cap ? Math.min(c.cap, g.setup.potions) : 0,
      uses: 0,
      bad: [],
      gear: {},
      buff: [],
      ...props
    }
  a.hp += sumBonus(a, 'HP')
  a.max = a.hp
  const set = castings[type]
  if (set && a.casting == null) a.casting = g.units.filter((u) => u.type === type).length % set.length
  if(a.ninja||shrineParty.includes(type)||type==='oni'||type==='shrine')assignAffinity(a)
  if(type==='golem')crystalHeart(a)
  g.units.push(a)
  return a
}
function squares(a = {}, tile = -1) {
  const out = []
  for (let y = 0; y < height(); y++)
    for (let x = 0; x < width(); x++)
      if (
        (tile < 0 ||
          (roomIndex(x, y) === tile && roomIndex(x + (a.n || 1) - 1, y + (a.n || 1) - 1) === tile)) &&
        vacant(a, x, y)
      )
        out.push({ x, y })
  return out
}
function shiftTarget(a) {
  return a.toadForm || ({bear:'druid',druid:'bear',wilding:'wilder',wilder:'wilding',drakk:'nocturne',nocturne:'drakk'})[a.type]
}
function shiftSpots(a) {
  const n = cards[shiftTarget(a)].n,
    b = { id: a.id, n },
    spots = []
  for (let y = a.y - n + 1; y < a.y + a.n; y++)
    for (let x = a.x - n + 1; x < a.x + a.n; x++) if (vacant(b, x, y)) spots.push({ x, y, n })
  return spots
}
function nearest(options, score) {
  return options.slice().sort((a, b) => score(a) - score(b))[0]
}
function place(type, tile, x, y) {
  const ref = { x: 12 * roomPos(tile).col + x, y: 12 * roomPos(tile).row + y },
    spot = nearest(
      squares(cards[type], tile).filter((p) => !g.start || range({ ...p, n: cards[type].n }, g.start) > 0),
      (p) => Math.hypot(p.x - ref.x, p.y - ref.y) + (onLava(cards[type], p) ? 20 : 0)
    )
  return add(type, spot.x, spot.y)
}
function adjacentStart(u, p, start = g.start) {
  const d=range({...p,n:u.n},start)
  return (d===0&&kingRules(g.setup))||(d===1&&sight(start,{...p,n:u.n}))
}
function layoutSpots(u) {
  return squares(u, u.side === 'H' ? 0 : -1).filter((p) =>
    u.side === 'H' ? adjacentStart(u, p) : range({ ...p, n: u.n }, g.start) > 0
  )
}
function startParty() {
  // Place every complete base in Room 1, including custom large bases.
  const party = g.setup.team.map((k) => ({ ...cards[k], type: k }))
  const candidates = squares({}, 0).filter(
    (p) => p.x > 0 && p.x < 11 && p.y > 0 && p.y < 11 && tileAt(p.x, p.y) !== '*'
  )
  candidates.sort((p, q) => Math.hypot(p.x - 1, p.y - 5) - Math.hypot(q.x - 1, q.y - 5))
  const spots = [],
    order = party.map((_, i) => i).sort((a, b) => party[b].n - party[a].n)
  for (const start of candidates) {
    const sets = party.map((u) =>
      squares(u, 0)
        .filter((p) => adjacentStart(u, p, start))
        .map((p) => ({ ...p, n: u.n }))
        .sort(
          (p, q) =>
            (onLava(u, p) ? 30 : 0) - (onLava(u, q) ? 30 : 0) ||
            p.x - q.x ||
            Math.abs(p.y - start.y) - Math.abs(q.y - start.y)
        )
    )
    function assign(i) {
      if (i === party.length) return true
      let id = order[i]
      for (const p of sets[id])
        if (spots.every((t) => !t || range(t, p) > 0)) {
          spots[id] = p
          if (assign(i + 1)) return true
          delete spots[id]
        }
      return false
    }
    if (assign(0)) {
      g.start = start
      party.forEach((u, i) => add(u.type, spots[i].x, spots[i].y))
      return
    }
  }
  throw Error('No legal starting area for these bases')
}
function deploy() {
  if (g.setup.draft) return beginPlacement()
  startParty()
  for (let i = 0; i < g.setup.team.length; i++) {
    place(g.spawners[i], i, 8, i % 2 ? 8 : 3)
    place('chest', i, 3, i % 2 ? 2 : 9)
  }
}
// Setup determines a shared reserve. Pairs contribute one printed pack (pp. 7, 10).
function packCount(k) {
  const n = g.spawners.filter((t) => t === k).length
  return Math.floor(n / packPoints[k])
}
function reserveSize(type) {
  return Object.keys(packs).reduce((n, k) => n + packCount(k) * (spawnPool(k,g.setup)[type] || 0), 0)
}
function supplyLeft(type) {
  const count = enemies().filter((a) => a.type === type || (type==='sprout'&&a.type==='kingsprout')).length
  if (cards[type].tier) {
    if (
      g.setup.team.length === 2 ||
      !g.setup.minis.slice(0, miniSlots(g.setup.team.length,g.setup)).includes(type) ||
      enemies().filter((a) => a.tier).length >= (g.overcharge ? 2 : 1)
    )
      return 0
    return g.setup.minis.slice(0, g.overcharge ? 2 : 1).filter((x) => x === type).length - count
  }
  return Math.max(0, reserveSize(type) - count)
}
function spawnReach(c,s,b) {
  if(c.ninja&&s.type==='shrine')return roomOf(s)===roomOf(b)
  return range(s,b)===1&&sight(s,b)
}
function spawns(type) {
  if (g.boss || cards[type]?.risen || g.hostSource) return []
  let c = cards[type],
    list = []
  if (!Object.hasOwn(supply, type) || supplyLeft(type) <= 0 || (c.tier === 16 && g.power < 15 && !g.overcharge))
    return list
  for (let s of sites())
    if (g.budget[s.id] + g.skulls >= c.cost && shrineSupply(type,s)>0) {
      let opts = squares(c).filter((p) => spawnReach(c,s,{...p,n:c.n}))
      for (const p of opts) list.push({ ...p, site: s.id, type })
    }
  return list
}
function spawn(p) {
  if (!p || g.boss || cards[p.type]?.risen || g.hostSource) return false
  const { type, x, y, site } = p
  const s = $id(site),
    c = cards[type],
    b = { x, y, n: c?.n }
  if (
    !Object.hasOwn(supply, type) ||
    !s?.site ||
    !s.hp ||
    shrineSupply(type,s) <= 0 ||
    supplyLeft(type) <= 0 ||
    (c.tier === 16 && g.power < 15 && !g.overcharge) ||
    !(g.budget?.[site] + g.skulls >= c.cost) ||
    !vacant(c, x, y) ||
    !spawnReach(c,s,b)
  )
    return false
  let bill = cards[type].cost
  g.skulls -= Math.max(0, bill - g.budget[site])
  g.budget[site] = Math.max(0, g.budget[site] - bill)
  const origin = Object.keys(packs).find((k) => packs[k][type]) || 'mini'
  const placed = add(type, x, y, { summonedBy: site, origin })
  if (placed.host) {
    g.hostSource = placed.id
    const opts = hostSpots()
    if (!opts.length || !g.setup.human || g.filling) hostPlace(nearest(opts,p=>Math.min(...heroes().map(h=>range(h,p)))))
  }
  note(
    c.name +
      ' · ' +
      s.name +
      ' in room ' +
      (roomOf(s) + 1) +
      (origin === 'mini'
        ? ' · Mini-boss'
        : origin === s.type
          ? ''
          : ' · From the ' + cards[origin].name + ' supply')
  )
  return true
}
function deploymentOrder() {
  const boxes = selectedBoxes(g.setup.boxes)
  const box = featuredBox(boxes)
  if (boxes.length === 1) {
    // Preserve the original base, tutorial and pre-shelf deployment order.
    const sequence = 'necro spider knight witch skullbat dust bone knuckle iron flinger gouger priest hatch whelp wyrm beetle hound burning slow roller bomb crush'
    return g.setup.minis.concat(Array(6).fill(sequence.split(' ')).flat())
  }
  // Start with different miniatures before placing repeats. Reserve enough
  // space in each site's four skulls for the expensive pieces when possible.
  const casts = Object.keys(supply).filter(t => !cards[t].risen && !cards[t].tier && supplyLeft(t) > 0)
  const present = new Set(enemies().map(u => u.type))
  const order = []
  for (const preferred of (box ? [true, false] : [false])) {
    const matches = t => fromBox(box, t) === preferred
    order.push(...g.setup.minis.filter(matches))
    const group = casts.filter(matches)
    const rounds = Math.max(0, ...group.map(supplyLeft))
    for (let i = 0; i < rounds; i++) {
      const pass = shuffle(group.filter(t => supplyLeft(t) > i))
      if (preferred && !i) {
        // The full three-site roster costs 13. Rotate which piece waits
        // when a 12-point opening cannot include all seven sculpts.
        const total = g.skulls + Object.values(g.budget).reduce((n, v) => n + v, 0)
        const cost = pass.reduce((n, t) => n + cards[t].cost, 0)
        const last = cost === total + 1 && !present.size ? pass.pop() : null
        pass.sort((a, b) => Number(present.has(a)) - Number(present.has(b)) || cards[b].cost - cards[a].cost)
        if (last) pass.push(last)
      }
      order.push(...pass)
    }
  }
  return order
}
function fill() {
  if(g.hostSource)hostPlace(hostSpots()[0])
  g.filling=true
  const order = deploymentOrder()
  let count = 0
  for (let t of order) {
    if (!g.skulls && !Object.values(g.budget).some(Boolean)) break
    let opts = spawns(t)
    if (!opts.length) continue
    const p = nearest(
      opts,
      (o) =>
        (packs[$id(o.site).type]?.[t] ? -160 : 0) -
        g.budget[o.site] * 20 +
        (g.setup.role === 'H' && g.setup.difficulty === 'Easy' ? -1 : 1) *
          Math.min(...heroes().map((h) => range(o, h))) +
        (onLava(cards[t], o) ? 8 : 0) +
        Math.random() * 0.05
    )
    spawn(p)
    count++
  }
  delete g.filling
  note('The Consul deployed ' + count + ' monster' + (count === 1 ? '' : 's') + '.')
}
function bossSquares(a) {
  if(g.timeoutPick)return closeSpaces(cards[g.timeoutPick.type],[$id(g.boss)],2)
  if(g.classicPlace&&!g.relocate)return squares(a,roomOf(g.classicPlace.p))
  let options = squares(a).map((p) => ({
    ...p,
    d: Math.min(...heroes().map((h) => range(h, { ...p, n: a.n })))
  }))
  if(kingRules(g.setup)&&a.id)return options.filter(p=>range({...p,n:a.n},a)<=10)
  const far = options.filter((p) => p.d >= 10)
  if ((a.blood || !kingRules(g.setup)) && !far.length && options.length) {
    const furthest = Math.max(...options.map(p=>p.d))
    return options.filter(p=>p.d===furthest)
  }
  const legal = far.length
    ? far
    : options.filter((p) => heroes().every((h) => range(h, { ...p, n: a.n }) > (h.reach || 1)))
  const other = legal.filter((p) => a.id == null || a.x !== p.x || a.y !== p.y)
  return other.length ? other : legal
}
function bossSpot(a) {
  if(g.classicPlace&&!g.relocate)return nearest(bossSquares(a),p=>range(p,g.classicPlace.p))
  return nearest(bossSquares(a), (p) => (p.d >= 10 ? p.d + Math.abs(p.y - 5) * 0.1 : -p.d))
}
