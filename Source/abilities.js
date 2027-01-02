// First edition profiles. The qualifiers below drive targeting, rolls and effects.
Object.assign(potionInfo, {
  druid: [['Nourishing Berries', 1, 'All Heroes gain Healer.']],
  fighter: [['Hero’s Balm', 1, 'Redirect the incoming attack to a hero.']],
  barbarian: [['Fury’s Blood', 1, 'Gain a blue ARM die and Backlash.']],
  hex: [['Wizard Wings', 1, 'Gain a blue WILL die and Fly.']],
  rogue: [['Dimensional Draught', 1, 'Teleport the recipient within 10 and line of sight.']],
  ruby: [['Happily Ever After', 1, 'Redraw one newly drawn Loot or Relic card.']],
  sapper: [['Burning Bloom', 1, 'Ordinary attacks gain Range 8 and Fire.']],
  bear: [['Nourishing Berries', 1, 'All Heroes gain Healer.']],
  scout: [['Sprite Syrup', 1, 'Gain one action point.']]
})
const mods = {}
function skillDef(k, name, cost, stat, dist, desc, opt = {}) {
  actions[k] = [name, cost, stat, dist, desc]
  mods[k] = opt
}
function special(k, name, cost, desc, extra = {}) {
  skillDef(k, name, cost, null, 0, desc, { self: true, ...extra })
}
function melee(k, name, cost, desc, opt = {}) {
  skillDef(k, name, cost, 'ATT', 1, desc, opt)
}
function spell(k, name, fx) {
  skillDef(k, name, 1, 'WILL', 8, 'Magic 8 • +1 blue WILL • ' + fx, { extra: 'B', fx })
}
function boon(k, name, dist, desc) {
  skillDef(k, name, 1, null, dist, desc, { friend: true })
}
skillDef('thorn', 'Stranglethorn', 2, 'WILL', 6, 'Magic 6 • Burst 1 • Slow.', { fx: 'Slow' })
special('briar', 'Briar Armor', 1, 'Gain Backlash.', { buff: 'Backlash' })
special(
  'shift',
  'Shapeshift',
  1,
  'Choose a highlighted anchor for the new base. At least one square must overlap.'
)
melee('charge', 'Bear Charge', 2, '+1 red ATT • Knockdown.', { extra: 'R', fx: 'Knockdown' })
melee('hug', 'Bear Hug', 2, 'Immobile and Weak.', { fx: 'Immobile Weak' })
skillDef('curse', 'Dwarven Curse', 2, null, 3, 'Wave 3 • Pull 3 on ATT vs WILL.', { self: true })
melee('cleave', 'Cleave', 1, 'Sweep 1 • Dangerous.', { sweep: 1, danger: true })
special(
  'rage',
  'Rage',
  3,
  'Until this activation ends, move one square at a time and strike after each step. Base ARM drops to two blue dice.'
)
melee('berserk', 'Berserk', 0, 'One free melee attack each activation.')
melee('again', 'Free melee', 0, 'Strike an enemy in melee for free before moving or taking another action.', {
  ordinary: true
})
melee('fury', 'Rage strike', 0, 'One melee attack after this step.')
spell('frozen', 'Frozen Feet', 'Cold')
spell('hobbled', 'Hobbled Hands', 'Weak')
spell('broken', 'Broken Bones', 'Fragile')
special('bam', 'Bamf!', 1, 'Wave 2 • Smoke. Grant Stealth to allies in the area.')
melee('stab', 'Backstab', 3, 'Massive Damage • +1 green ATT.', { extra: 'G', massive: true })
skillDef('rubyMagic', 'Magic', 1, 'WILL', 6, 'Magic 6.', { ordinary: true })
boon('favor', 'Maiden’s Favor', 6, 'Range 6 • Add a blue ATT die.')
boon('token', 'Maiden’s Token', 6, 'Range 6 • Add a blue WILL die.')
boon('kiss', 'Maiden’s Kiss', 2, 'Range 2 • Heal 1.')
melee('hammer', 'Astral Hammer', 2, 'Cross 2 • Knockdown.', { cross: 2, fx: 'Knockdown' })
melee('pow', 'POW!', 2, '+1 red ATT • Massive Damage.', { extra: 'R', massive: true })
special('shine', 'Star Shine', 1, 'Immunity to all status effects.', { buff: 'Star Shine' })
skillDef('boomerang', 'Boomerang', 1, null, 6, 'Hookshot • Bring a chest within 6 to an adjacent empty square.')
skillDef('bow', 'Bow', 1, 'DEX', 8, 'Missile 8.', { missile: true })
skillDef('acorn', 'Acorn Grenade', 2, 'ATT', 6, 'Range 6 • Burst 1 • Knockdown • Dangerous.', {
  fx: 'Knockdown',
  danger: true
})
skillDef('sling', 'Missile', 1, 'DEX', 6, 'Missile 6.', { ordinary: true, missile: true })
skillDef('hot', 'Hot Pot', 1, 'DEX', 6, 'Missile 6 • Fire • +1 blue DEX.', {
  extra: 'B',
  fx: 'Fire',
  missile: true
})
skillDef('smoke', 'Smoke Pot', 1, null, 6, 'Burst 1 • Smoke.', {})
special('wall', 'Shieldwall', 1, 'Aura 1 • +1 blue ARM.', { buff: 'Shieldwall' })
special('dragonrage', 'Dragon Rage', 1, 'Aura 3 • Kobolds gain a blue ATT die.', { buff: 'Dragon Rage' })
special('shadow', 'Shadow Breath', 2, 'Aura 5 • Kobolds gain Stealth.', { buff: 'Shadow Breath' })
melee('swarm', 'Swarm', 1, '+1 red ATT against models with Knockdown.')
melee('dive', 'Dive Bomb', 2, 'Pacify.', { fx: 'Pacify' })
melee('smash', 'Rex Smash', 3, '+1 green ATT • Massive Damage.', { extra: 'G', massive: true })
melee('cuddle', 'Rex Cuddle', 2, 'Immobile and Weak.', { fx: 'Immobile Weak' })
melee('thwomp', 'Thwomp', 1, 'Push 5.', { push: 5 })
melee('tail', 'Tail Sweep', 2, 'Sweep 2 • Knockdown.', { sweep: 2, fx: 'Knockdown' })
skillDef('javelin', 'Javelin', 1, 'DEX', 6, 'Missile 6 • Fire.', { fx: 'Fire', missile: true })
melee('bash', 'Shield Bash', 2, '+1 star ATT • Massive Damage.', { extra: '1', massive: true })
melee('feast', 'Feast', 2, '+1 red ATT • Heal one wound on a hit.', { extra: 'R' })
skillDef('bite', 'Burning Bile', 2, 'ATT', 6, 'Lance 6.', { lance: 6 })
special('magmaform', 'Magma', 1, 'Gain Backlash.', { buff: 'Backlash' })
skillDef('riddle', 'Riddle of Steel', 2, 'ATT', 6, 'Range 6 • Weak.', { fx: 'Weak' })
skillDef('volcano', 'Volcano', 2, 'ATT', 3, 'Wave 3.')
special('shell', 'Turtle Power', 1, 'Enter Shell form.', { buff: 'Shell' })
skillDef('shock', 'Shell Shock', 1, null, 10, 'Range 10 • Burst 2 • Rocktops enter Shell form.', {
  friend: true
})
skillDef('cannon', 'Turtle Cannon', 1, 'ATT', 10, 'Burst 2 • +3 blue ATT.', { extra: 'BBB' })
skillDef('thwack', 'Thwack!', 1, null, 1, 'Push an adjacent Shell up to six squares.')
skillDef('quake', 'Turtle Tremor', 2, 'ATT', 3, 'Wave 3 • +1 blue ATT for each nearby Shell.')
special('thick', 'Thick Shell', 1, 'Immunity to status effects.', { buff: 'Star Shine' })
special('chitin', 'Burning Chitin', 1, '+1 red ARM • Backlash.', { buff: 'Burning Chitin' })
melee('vent', 'Furnace Vent', 3, 'Cross 3 • Fire.', { cross: 3, fx: 'Fire' })
special('ash', 'Ash Cloud', 1, 'Aura 1 • Choke.', { buff: 'Ash Cloud' })
skillDef('splish', 'Splash', 2, 'ATT', 6, 'Burst 1 • +1 red ATT.', { extra: 'R' })
special('burrow', 'Burrow', 0, 'Replace movement. Remove all status and place within 6.')
special('rockform', 'Rock Form', 0, '+1 green ARM and immunity to status effects.')
special('fireform', 'Fire Form', 0, '+1 green ATT and Fire.')
burst.push('thorn', 'splish', 'acorn', 'cannon')
waves.push('volcano', 'quake')
const isKobold = (a) => a.mob && !['rex','rattle'].includes(a.type)
const aura = (a, name, d) =>
  live().some((b) => b.side === a.side && b.buff.includes(name) && range(a, b) <= d && sight(a, b))
// First edition errata p. 46. Smoke grants Stealth to the friendly figures
// hit by the Augment. Its recipients follow the cast, not the template.
const smokeRecipients=(source,cells)=>live().filter(t=>
  t.side!=='N' && (kingRules(g.setup)||t.side===source.side) && cells.some(q=>!range(t,q)))
const hidden = (a) =>
  a.stealth || aura(a,'Squid',2) ||
  a.buff.includes('Pixie Dust') ||
  hasFx(a, 'stealth') ||
  (isKobold(a) && aura(a, 'Shadow Breath', 5)) ||
  live().some((b) => b.smokeAllies?.includes(a.id) || (b.cloud && footprint(a).some((p) => smokeAt(p, b.cloud))))
const inRange = (a, p) => sites().some((s) => range(s, { ...p, n: a.n }) === 1)
const adventure = () => (g.setup.team.length === 2 ? '' : g.setup.boss)
const surefooted = a => a.sure || a.surefoot || a.buff?.includes('Hunter’s Rations')
function difficult(a, p) {
  if(surefooted(a))return false
  return (g.traps && exploreSlow(p.x,p.y)) || ['*', '~', 'B'].includes(tileAt(p.x, p.y)) || (a.side === 'H' && adventure() === 'roxor' && inRange(a, p))
}
function enterTile(a, p, old = []) {
  if (g.explore) exploreStep(a)
  if (!a.hp) return
  if (a.fly || a.buff.includes('Wizard Wings')) return
  const entered = footprint(a, p.x, p.y).filter((q) => !old.some((t) => t.x === q.x && t.y === q.y))
  if (!surefooted(a) && !has(a, 'Poison') && entered.some(q => tileAt(q.x, q.y) === 'B')) {
    addCondition(a, 'Poison')
    if (has(a, 'Poison')) note(a.name + ' gained Poison from brambles.')
  }
  if (
    entered.some(
      (q) => tileAt(q.x, q.y) === '*' || (a.side === 'H' && adventure() === 'star' && inRange({ n: 1 }, q))
    ) &&
    !has(a, 'Fire') &&
    !immune(a, 'Fire')
  ) {
    addCondition(a, 'Fire')
    note(a.name + ' gained Fire from ' + (onLava(a, p) ? 'lava.' : 'Born of Fire.'))
  }
}
function applySkill(a, k, b, spot) {
  const m = mods[k] || {}
  if (m.buff) {
    a.buff.push(m.buff)
    cleanup(a)
  }
  if (k === 'shift') applyForm(a,shiftTarget(a),spot)
  manorAction(a,k,b,spot)
  forestAction(a,k,b)
  if(k==='bileFK')for(const t of area(a,k,a))addCondition(t,'Bane')
  if(k==='dropFK')b.hp=Math.min(b.max,b.hp+1)
  if(k==='unlifeFK')forestDrink(a,'Troll Heart')
  if(k==='kissFK')forestDrink(b,'Troll Heart')
  if(k==='cleanFK')for(const t of area(a,k,a))t.hp=Math.min(t.max,t.hp+1)
  if(k==='waterFK')addCondition(b,'Bane')
  if (k === 'rage') {
    a.buff.push('Rage')
    a.fury = false
  }
  if (k === 'kiss') g.pending.push({ kind: 'h', target: b.id })
  if (k === 'favor' || k === 'token') b.buff.push(actions[k][0])
  if (k === 'boomerang'||k==='boomFK') {
    const p = nearest(
      squares(b).filter((t) => range(a, t) === 1),
      (t) => range(t, b)
    )
    if (p) Object.assign(b, p)
  }
  if (k === 'curse') {
    const r = test(a, 'ATT', '', null, undefined, undefined, true),
      rolls = area(a, k, a).map((e) => [e, test(e, defenseStat(e, k), '', null, undefined, undefined, false)])
    for (const [e, d] of rolls) {
      d.resolved = { win: r.total > d.total, wounds: 0 }
      if (!d.resolved.win) applyBacklash(a, e, r, d)
      const moved = d.resolved.win && offerControl(a, e, 3, -1)
      d.resolved.effect = moved
        ? controlledByPlayer(a)
          ? 'Choose pull after combat'
          : 'Pulled'
        : d.resolved.win
          ? 'No legal pull'
          : 'Blocked'
      note('Dwarven Curse → ' + e.name + ' · ' + d.resolved.effect, r, d)
    }
    if (typeof recordClash === 'function' && rolls.length) recordClash(a, k, r, rolls)
    if (!a.hp && !g.winner) finish()
  }
  if (k === 'shock')
    for (const t of enemies().filter((t) => t.turtle && footprint(t).some((p) => inEffect(a, k, spot || b, p))))
      if (!t.buff.includes('Shell')) {
        t.buff.push('Shell')
        cleanup(t)
      }
  if (k === 'thwack') offerControl(a, b, 6, 1, true)
  if (k === 'bam' || k === 'smoke') {
    const { x, y } = spot || b
    const cells = templateCells(a, k, { x, y })
    if(!kingRules(g.setup)){
      const ids = smokeRecipients(a,cells).map(t=>t.id)
      a.smokeAllies = [...new Set([...(a.smokeAllies||[]),...ids])]
    }else{
      const offsets = cells.map((p) => key(p.x - x, p.y - y))
      a.cloud = { x, y, radius: effectRadius(k), offsets }
      viewCache.clear()
    }
  }
  if (k === 'rockform' || k === 'fireform') {
    const poisoned = has(a, 'Poison')
    a.form = k
    a.chosenForm = true
    cleanup(a)
    if (k === 'rockform') {
      if (poisoned) a.left = a.allowance = a.allowance + 1
      a.move = a.pace = a.speed
    }
  }
}
// Pages 24–26. Measure lanes from the edge of the caster's full base.
// Classic p. 27 and v1.5 p. 26. A Sweep projects X rows outwards,
// one square wider on each side of the base. Corners can lie in two lanes.
// Preserve an explicit facing through preview, confirmation and reactions.
const sweepSides = ['N','E','S','W']
function sweepSide(a, point) {
  if (sweepSides.includes(point.sweepSide)) return point.sweepSide
  const mid = ((a.n || 1) - 1) / 2
  const x = point.x - a.x - mid, y = point.y - a.y - mid
  return Math.abs(x) >= Math.abs(y) ? (x < 0 ? 'W' : 'E') : (y < 0 ? 'N' : 'S')
}
function sweepFocus(a,k,b,side) {
  for (const {x,y} of footprint(b)) {
    const hit = {x,y,sweepSide:side}
    if (canFocusSquare(a,k,hit)) return hit
  }
}
function sweepChoices(a,k,eligible) {
  const options=[]
  for (const side of sweepSides) {
    for (const target of eligible) {
      const hit=sweepFocus(a,k,target,side)
      if (hit) { options.push([k,target,hit]); break }
    }
  }
  return options
}
const centeredBurst = (k) => burst.includes(k) || k === 'shock' || k === 'smoke'
const directional = (k) => mods[k]?.cross || mods[k]?.sweep || mods[k]?.lance || mods[k]?.spray || k === 'spray' || k === 'breath'
function pattern(a, k, point) {
  const m = manorDusk(a,k) ? {...mods[k],cross:mods[k]?.cross||1} : mods[k]||{}
  return lanePattern(a,m,point,actions[k][3],v=>g.roomCards?exploreRange(a,v):v)
}
// Pure geometry, shared by practice diagrams and attacks on the live board.
function lanePattern(a,m,point,depth,distance=v=>v){
  const n=a.n||1
  const dx = point.x - a.x - (n - 1) / 2,
    dy = point.y - a.y - (n - 1) / 2,
    side = m.sweep && sweepSide(a,point),
    h = side ? side === 'E' || side === 'W' : Math.abs(dx) >= Math.abs(dy),
    sign = side ? (side === 'E' || side === 'S' ? 1 : -1) : Math.sign(h ? dx : dy) || 1
  return (p) => {
    const x = p.x - a.x,
      y = p.y - a.y,
      f = sign * (h ? x : y) - (sign > 0 ? n - 1 : 0),
      off = h ? y : x
    const lateral = Math.max(0, -off, off - n + 1)
    if (m.cross) return range(a,p)<=distance(m.cross||1) && ((x >= 0 && x < n) || (y >= 0 && y < n))
    if (m.lance) return f > 0 && f <= distance(m.lance) && lateral === 0
    if (m.sweep) return f >= 1 && f <= distance(m.sweep) && lateral <= 1
    return f >= 1 && f <= distance(depth) && lateral < f
  }
}
function targetReach(a,k,p) {
  const full=reach(a,k)
  const fog = adventure()==='drakk' && at(p.x,p.y)?.site && !meleeAttack(a,k) && (full>1 || k==='lifesap')
  const reachNow=fog ? Math.max(0,full-2) : full
  if(reachNow>1&&!waves.includes(k)&&shrineStealth(at(p.x,p.y)))return Math.max(1,reachNow-3)
  return reachNow
}
function canFocusSquare(a, k, p) {
  return range(a,p)<=targetReach(a,k,p) && (!(directional(k)||manorDusk(a,k)) || pattern(a,k,p)(p)) && (mods[k]?.hook || sight(a,p))
}
function focusSquare(a, k, b, hit) {
  const allowed = (p) => canFocusSquare(a, k, p)
  if (hit && range(b, hit) === 0 && allowed(hit)) return hit
  return nearest(footprint(b).filter(allowed), (p) => range(a, p))
}
function specialArea(a, k, b, hit) {
  if(k==='tide')return []
  if(k==='purify'||k==='cleanFK')return heroes().filter(t=>t.id===a.id || attackSquare(a,k,t,a))
  if(k==='renew')return enemies().filter(t=>attackSquare(a,k,t,a))
  if (!directional(k)&&!manorDusk(a,k)) return
  const origin = focusSquare(a, k, b, hit)
  if (!origin) return []
  return live().filter(
    (t) => t.id !== a.id && t.side !== 'N' && (dangerous(k) || hostile(a, t)) && attackSquare(a, k, t, origin)
  )
}
// P. 29. A summon must stand on or next to the boss's previous footprint.
// Test complete layouts before placing anything. Four large bases need room
// for the rest of each base to extend out from an adjacent square.
const bossSummons = { star: { wyrm: 2, whelp: 2, hatch: 2 }, roxor: { beetle: 1, hound: 2, burning: 3 } }
function summons(p, types) {
  const jobs = []
  const first = !kingRules(g.setup)
  for (const [type, count] of Object.entries(types)) {
    const present = enemies().filter((a) => a.type === type)
    const stock=types===drakkWave ? packs.grave[type] : (packs.egg[type]||packs.whirl[type]||count)
    const reserve=first ? Math.max(0,Math.max(stock,reserveSize(type))-present.length) :
      types===drakkWave ? Math.max(0,packs.grave[type]-present.length) : 0
    for (let i = 0; i < count; i++) jobs.push({ type, unit: present[i-reserve], n: cards[type].n })
  }
  jobs.sort((a, b) => b.n - a.n || (first ? -1 : 1)*(Number(!!b.unit) - Number(!!a.unit)))
  const old = footprint(p),
    spots = new Map()
  for (const n of new Set(jobs.map((j) => j.n))) {
    const area = []
    for (let y = p.y - n; y < p.y + p.n + 1; y++)
      for (let x = p.x - n; x < p.x + p.n + 1; x++) {
        const base = { x, y, n }
        if (!fits(base, x, y)) continue
        const cells = footprint(base)
        if (!cells.some((c) => old.some((o) => range(o, c) <= 1 && edge(o.x, o.y, c.x, c.y)))) continue
        area.push({ ...base, cells: cells.map((c) => key(c.x, c.y)), distance: range(base, p) })
      }
    if (first||types===drakkWave) {
      // An obstructed ring spills into the nearest legal bases (v1.5, p.29).
      for(const cell of squares({n})) {
        const base={...cell,n}, distance=range(base,p)
        if(distance>1)area.push({...base,cells:footprint(base).map(c=>key(c.x,c.y)),distance})
      }
    }
    spots.set(
      n,
      area.sort((a, b) => a.distance - b.distance)
    )
  }
  // Try the full wave, then the largest legal subset if terrain or other models block them.
  // First edition draws from reserve before fully restoring models in play.
  const sets = Array.from({ length: 2 ** jobs.length }, (_, mask) => jobs.filter((_, i) => mask & (1 << i)))
  const existing = (set) => set.filter((j) => j.unit).length
  sets.sort((a, b) => b.length - a.length || (first ? -1 : 1)*(existing(b) - existing(a)))
  const occupied = live().map((t) => [t, footprint(t).map((c) => key(c.x, c.y))])
  const result = Object.entries(types).map(([type, count]) => ({ type, count, placed: 0, moved: 0 }))
  for (const set of sets) {
    const moving = new Set(set.map((j) => j.unit).filter(Boolean))
    const used = new Set(occupied.filter(([t]) => !moving.has(t)).flatMap(([, cells]) => cells))
    const chosen = []
    function plan(i, start) {
      if (i === set.length) return true
      const n = set[i].n,
        options = spots.get(n)
      for (let j = start; j < options.length; j++) {
        const spot = options[j]
        if (spot.cells.some((k) => used.has(k))) continue
        spot.cells.forEach((k) => used.add(k))
        chosen[i] = spot
        if (plan(i + 1, set[i + 1]?.n === n ? j + 1 : 0)) return true
        spot.cells.forEach((k) => used.delete(k))
        if (n === 1) break
      }
      return false
    }
    if (!plan(0, 0)) continue
    set.forEach(({ unit, type }, i) => {
      const { x, y } = chosen[i],
        r = result.find((o) => o.type === type)
      const t = unit || add(type, x, y)
      if (unit) r.moved++
      if (first&&unit) {t.hp=t.max;t.bad=[]}
      t.x = x
      t.y = y
      t.timeoutBoss = g.boss
      if (t.cloud) {
        t.cloud.x = x
        t.cloud.y = y
      }
      r.placed++
    })
    viewCache.clear()
    break
  }
  return result
}
function prepGame() {
  const size = g.setup.team.length
  if (g.setup.sites) {
    g.spawners = g.setup.sites.slice()
  } else {
    g.spawners = [g.setup.pair, g.setup.pair]
    if (size > 2) g.spawners.push(g.setup.single)
    if (size === 5) g.spawners.push(g.setup.pair2 || 'pile', g.setup.pair2 || 'pile')
  }
  g.fallen = []
  g.enemyCards = []
}
function bossEvent(b) {
  if(b.type==='fk'){
    g.bossNotice={type:'fk',text:'King’s Riches · Draw a Loot card each time the King takes a wound.',room:roomOf(b)+1}
    return
  }
  if (!bossSummons[b.type]) return
  if(b.type==='drakk'){
    let n=0
    for(const p of boneSpots())if(raisePile(p))n++
    const text='Halloween · '+n+' Rattle Bone'+(n===1?'':'s')+' raised from available Bone Piles.'
    g.bossNotice={type:b.type,text,room:roomOf(b)+1}
    note(b.name+' · '+text)
    return
  }
  const star = b.type === 'star'
  if (!star) b.form = 'rockform'
  for (const h of heroes()) addCondition(h, star ? 'Fire' : 'Slow')
  const text = star
    ? 'Inferno · All heroes suffer Fire. Burning Blades · Minions and denizens gain Fire.'
    : 'Tremors · All heroes suffer Slow. Molten Core · Roxor enters in Rock Form.'
  g.bossNotice = { type: b.type, text, room: roomOf(b) + 1 }
  note(b.name + ' · ' + text)
}
function timeoutEvent(b, p) {
  if(b.type==='fk'){
    g.lastStand=true
    g.bossNotice={type:'fk',text:'Last Stand · The King, elites and minions resist all status effects.',room:roomOf(b)+1}
    for(const u of enemies())cleanup(u)
    return
  }
  if (!bossSummons[b.type]) return
  const star = b.type === 'star'
  const vampire=!!b.blood
  if(vampire){
    for(const h of heroes())if(range(b,h)<=3)addCondition(h,'Stun')
  } else if (star) {
    for (const t of live()) if (t !== b && t.side !== 'N' && range(t, b) === 1) addCondition(t, 'Fire')
  } else for (const a of heroes()) addCondition(a, 'Knockdown')
  const rows = kingRules(g.setup)?[]:summons(p, bossSummons[b.type])
  const text = vampire ? 'Transfixing Gaze · Heroes within 3 suffer Stun.' : star
    ? 'Fiery Escape · All models adjacent to Starfire suffer Fire.'
    : 'Earthquake · All heroes suffer Knockdown.'
  g.bossNotice = { type: b.type, rows, text, room: roomOf(b) + 1, from: roomOf(p) + 1 }
  if(kingRules(g.setup)){note(b.name+' · '+text);return}
  note(
    b.name +
      ' · ' +
      text +
      ' Summons in room ' +
      (roomOf(p) + 1) +
      ' · ' +
      rows.map((r) => r.placed + ' of ' + r.count + ' × ' + cards[r.type].name).join(', ')
  )
}
