// pp. 26–27. The endpoint determines direction. Intervening models and
// movement penalties never block control, but walls and the final base do.
const currentControl = () => g.controls?.[0]
function controlledByPlayer(a) {
  return g.setup.role === 'both' || (a.side === 'H' ? g.setup.role !== 'C' : !!g.setup.human)
}
function controlSpots(job) {
  const a = $id(job.src),
    b = $id(job.id)
  if (!a || !b?.hp || b.site) return []
  if(job.points)return job.points.filter(p=>vacant(b,p.x,p.y)).map(p=>({...p,path:[p]}))
  const start = range(a, b),
    seen = new Set([key(b.x, b.y)])
  const queue = [{ x: b.x, y: b.y, path: [] }],
    land = []
  for (const p of queue) {
    if (p.path.length >= job.count) continue
    for (const q of next(b, p.x, p.y)) {
      const id = key(q.x, q.y)
      if (seen.has(id)) continue
      seen.add(id)
      const base = { ...q, n: b.n }
      const hit = job.shell && heroes().find((t) => range(base, t) === 1 && sight(base, t))
      const spot = { ...q, path: [...p.path, q], hit: hit?.id }
      if (!hit) queue.push(spot)
      const change = range(a, base) - start
      if(job.wind&&b!==a&&range(a,base)>3)continue
      if ((!job.sign || job.sign * change > 0) && vacant(b, q.x, q.y)) land.push(spot)
    }
  }
  return land
}
function applyControl(job, spot) {
  const a = $id(job.src),
    b = $id(job.id)
  if (!spot) {
    note(b.name + ' stayed in place.')
    return
  }
  if (typeof setCourse === 'function') setCourse(b, spot.path)
  for (const p of spot.path) {
    const old = footprint(b)
    b.x = p.x
    b.y = p.y
    if(!job.wind)enterTile(b, p, old)
  }
  note(
    job.kind +
      ' · ' +
      b.name +
      ' moved ' +
      spot.path.length +
      ' square' +
      (spot.path.length === 1 ? '' : 's') +
      '.'
  )
  if (spot.hit) {
    const t = $id(spot.hit),
      r = roll('B'.repeat(spot.path.length)),
      d = test(t, defenseStat(t, 'thwack'))
    const win = r.total > d.total
    d.resolved = { win, wounds: win ? 1 : 0 }
    note('Thwack! → ' + t.name, r, d)
    if (typeof recordClash === 'function') recordClash(a, 'thwack', r, [[t, d]])
    if (win) hurt(t, a)
    else applyBacklash(a, t, r, d)
    if (!a.hp && a === actor() && !g.winner) finish()
  }
}
function offerControl(a, b, count = 2, sign = 1, shell = false) {
  if (!b.hp || b.site || g.winner) return false
  const job = {
    src: a.id,
    id: b.id,
    count,
    sign,
    shell,
    kind: sign === 1 ? 'Push' : sign === -1 ? 'Pull' : 'Compel'
  }
  if (controlledByPlayer(a)) {
    // Recompute legal endpoints after every choice. A prior move can open a square.
    if (sign < 0 && range(a, b) <= 1) return false
    if (!currentControl() && !controlSpots(job).length && sign !== -1) return false
    ;(g.controls ??= []).push(job)
    return true
  }
  const best = nearest(controlSpots(job), (p) => {
    const hazard = p.path.some((q) => onLava(b, q)) && !immune(b, 'Fire')
    // Keep a compelled target in Magic range and separate it from support.
    let pull = 0
    if (!sign && a.type === 'vandella') {
      const end = { ...p, n: b.n }
      const isolation = Math.min(4, ...heroes().filter(t => t !== b).map(t => range(t, end)))
      pull = (range(a, end) > 4 || !sight(a, end) ? 60 : 0) - isolation * 6
    }
    return (
      pull + (p.hit ? -1000 : 0) +
      (hazard ? (b.side === a.side ? 200 : -200) : 0) -
      100 * sign * range(a, { ...p, n: b.n }) +
      p.path.length * 2
    )
  })
  if (best) applyControl(job, best)
  return !!best
}
function chooseControl(spot) {
  const job = currentControl()
  if (!job) return
  const dest = spot && controlSpots(job).find((p) => p.x === spot.x && p.y === spot.y)
  if (spot && !dest) return
  g.controls.shift()
  applyControl(job, dest)
  if (!currentControl()) {
    delete g.controls
    timeout()
  }
}
