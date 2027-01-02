function note(msg, atk, def, shot) {
  g.log.unshift({ round: g.round, msg, atk, def, shot })
  if (g.log.length > 100) g.log.length = 100
}
// One unbiased six-sided draw. Reject the four byte values beyond 42 complete sets.
function randomDieIndex() {
  if (typeof window === 'undefined' || !window.crypto?.getRandomValues) return Math.floor(Math.random() * 6)
  const b = new Uint8Array(1)
  do {
    window.crypto.getRandomValues(b)
  } while (b[0] >= 252)
  return b[0] % 6
}
// A guided example supplies printed faces only for its synchronous demonstration.
let practiceFace = null
function roll(pool, weak = false) {
  let dice = [],
    staticStars = 0
  for (let col of pool) {
    if (!faces[col]) {
      staticStars += Number(col) || 0
      continue
    }
    let face = practiceFace ? practiceFace(col) : randomDieIndex(),
      v = faces[col][face]
    dice.push({ col, face, value: Number(v) || 0, drop: typeof v === 'string' ? v : '' })
  }
  if (weak && dice.length) nearest(dice, (d) => -d.value).discard = true
  const valid = dice.filter((d) => !d.discard)
  return {
    total: staticStars + valid.reduce((n, d) => n + d.value, 0),
    dice,
    staticStars,
    drops: valid.map((d) => d.drop).join('')
  }
}
// Mob is target-specific. A spent ally still supports attacks and Reach counts.
function mobDice(a, target) {
  if (!a.mob || !target || !target.hp || !hostile(a, target) || !focusSquare(a, 'strike', target)) return ''
  const support = live().filter(
    (m) =>
      m.id !== a.id &&
      m.side === a.side &&
      m.mob &&
      range(m, target) <= (m.reach || 1) &&
      focusSquare(m, 'strike', target)
  )
  return 'B'.repeat(Math.min(3, support.length))
}
function diceSources(a, stat, extra = '', target, label = 'Skill', offense) {
  const rage = stat === 'ARM' && isRaging(a)
  const src = [[rage ? 'Rage' : stat, rage ? 'BB' : a[stat] || '']]
  function plus(name, value = 'B') {
    if (value) src.push([name, value])
  }
  for (const c of effects(a)) plus(c.name, (c.stat === stat ? c.die : c.extra?.[stat]) || '')
  if(offense!=null&&kingRules(g.setup)&&a.side==='C'&&ordinaryMonster(a)){
    const n=!offense?Math.ceil(Math.min(4,g.mighty||0)/2):Math.floor(Math.min(4,g.mighty||0)/2)
    if(n)plus('Mighty Monsters',String(n))
  }
  if(offense&&g.roomCards?.[roomOf(a)]?.some(c=>c.id==='cackle'&&c.enabled))plus('Cackling Laughter','B')
  if(stat==='ARM'&&a.pet?.fx==='snorts'&&livePet(a))plus('Miss G. Snorts','1')
  for(const [fx,k] of [['citrine','ATT'],['ruby','WILL'],['emerald','DEX'],['sapphire','ARM']])
    if(stat===k&&hasFx(a,fx)&&Object.keys(a.gear).length>=4)plus('Crystal','G')
  plus(label, extra)
  // Pass the role only for a contested action. Stat checks and initiative
  // cannot gain attack or defense stars even if they roll the same dice.
  if (offense != null) {
    if (nearBlessing(a, offense ? 'C' : 'T')) plus(offense ? 'Champion' : 'Sentinel', '1')
    if (g.roomCards && exploreStars(a,offense)) plus(offense ? 'Gypsy Princess' : 'Lost Unicorn', '1')
  }
  const buff = (name, v = 'B') => {
    if (a.buff.includes(name)) plus(name, v)
  }
  if(stat==='ARM'){
    buff('Magic Armor','R')
    if(aura(a,'Hightower',3))plus('Guard','2')
    if(aura(a,'Shield Wall',2))plus('Shield Wall','1')
  }
  if(stat==='DEX')buff('Fizzy Beverage','R')
  if(label&&aura(a,'Jaunty Tune',2))plus('Jaunty Tune')
  if(a.type!=='twilight'&&label&&g.units.some(u=>u.hp&&u.buff.includes('Gloom Shatter')&&range(a,u)<=2))plus('Gloom Shatter','')
  buff('Secret Ingredient','G')
  if (stat === 'ATT') {
    if(a.crystal==='Ruby')plus('Fueled by Fire','R'.repeat(live().filter(t=>hostile(a,t)&&has(t,'Fire')).length))
    if(['sprout','mook','turnip','wisp','kingsprout'].includes(a.type)&&aura(a,'Rampant Growth',3))plus('Rampant Growth')
    if(a.undead && aura(a,'Ghastly Vigor',3))plus('Ghastly Vigor')
    if(a.lycan)plus('Lycanthropy','R')
    if (a.form === 'fireform') plus('Fire Form', 'G')
    if (isKobold(a) && aura(a, 'Dragon Rage', 3)) plus('Dragon Rage')
    buff('Maiden’s Favor')
    buff('Dragon’s Blood', 'R')
    plus('Mob', mobDice(a, target))
    buff('Fire Water')
  }
  if (stat === 'WILL') {
    buff('Elixir of Light · Classic')
    buff('Wizard Wings')
    buff('Maiden’s Token')
  }
  if (stat === 'DEX') buff('Pixie Dust')
  if (stat === 'ARM') {
    if (a.side === 'H' && heroes().some((h) => coversHalo(h, a))) plus('Iron Halo')
    if (aura(a, 'Shieldwall', 1)) plus('Shieldwall')
    if(aura(a,'Halo Extract',usesConversions(g.setup)?3:1))plus('Halo Extract','1')
    buff('Fury’s Blood')
    if (a.form === 'rockform') plus('Rock Form', 'G')
    buff('Burning Chitin', 'R')
    buff('Shell', '2')
  }
  return src
}
const combine = (src) => src.map((e) => e[1]).join('')
function pool(a, stat, extra = '', target, offense) {
  return combine(diceSources(a, stat, extra, target, undefined, offense))
}
function test(a, stat, extra = '', target, label, vulnerable, offense) {
  const src = diceSources(a, stat, extra, target, label, offense)
  if(a.buff.includes('Secret Ingredient')) a.buff=a.buff.filter(b=>b!=='Secret Ingredient')
  const condition = { ATT: 'Weak', DEX: 'Cold', WILL: 'Stun', ARM: 'Fragile' }[stat]
  const penalty = vulnerable || (offense===false&&hasFx(a,'talismanFK')?'Cursed Talisman':offense===true&&hasFx(a,'possessedFK')?'Possessed Cloak':'') || (offense===true && has(a,'Hex')?'Hex':offense===false && has(a,'Bane')?'Bane':'') || (stat==='ATT'&&hasFx(a,'talisman')?'Cursed Talisman':'') || (stat === 'WILL' && hasFx(a, 'gold') ? 'Fool’s Gold' : has(a, condition) ? condition : '')
  return { ...roll(combine(src), !!penalty), src, penalty, owner: a.name, stat }
}
// Rage only applies during the Barbarian's own activation. Other buffs keep their own duration.
function isRaging(a) {
  return a.id === g.active && a.hp > 0 && a.buff.includes('Rage')
}
function endRage(a) {
  if (!a || (!a.fury && !a.buff.includes('Rage'))) return
  a.fury = false
  a.buff = a.buff.filter((name) => name !== 'Rage')
}
function outcome() {
  if (g.winner) return
  if (!heroes().length || g.units.some((a) => (a.final || a.id === g.boss) && a.hp <= 0)) {
    delete g.controls
    g.winner = heroes().length ? 'Heroes' : 'Consul'
    g.phase = 'over'
    g.pending = []
    g.incoming = null
    endRage(actor())
    g.active = null
    g.relocate = null
    delete g.timeoutPick
    delete g.classicPlace
    g.held = []
    delete g.repick
    delete g.bossNotice
    delete g.upgradeNotices
    if (g.winner === 'Heroes') {
      g.units = g.units.filter((t) => t.side !== 'C' || t.site || !t.hp)
      viewCache.clear()
    }
    note(g.winner + ' win in round ' + g.round + '.')
  }
}
const bossThreshold = () => g.setup.team.length === 2 ? 15 : 31
const powerLimit = () => g.boss||g.power>bossThreshold() ? 31 : bossThreshold()
function hurt(b, a) {
  if (g.winner || b.hp <= 0) return
  b.hp--
  if(b.type==='fk'&&!g.winner)reward(recycleDeck(g.deck).pop(),'King’s Riches')
  if (!kingRules(g.setup)) {
    if(has(b,'Immobile')){
      b.immobileGuard=true
      b.bad=b.bad.filter(s=>s!=='Immobile')
    }
    if (a && g.power < 31 && !['gel','skullbat'].includes(b.type)) {
      g.power++
      if (marks.includes(g.power)) g.nextSkulls++
      if (g.power === 15 && !g.overcharge) note('16-Bit reached.')
      if (g.power === 31 && g.setup.team.length === 5 && !g.overcharge) {
        g.overcharge = true
        g.power = 0
        note('Overcharge! The second Power Gauge begins.')
        consulLoot(true)
      } else if (g.power === bossThreshold() && !g.boss) note('The boss arrives next round.')
    }
    if (b.side === 'C' && g.meter < 15 && ++g.meter % 3 === 0) reward(g.deck.pop())
  }
  // The first dungeon boss timeout restores half health even on a lethal blow (v1.5, p.29).
  // Finish any remaining attacks in the current effect before resolving it.
  if(!b.hp&&kingRules(g.setup)&&b.id===g.boss&&!g.timeout){b.hp=Math.ceil(b.max/2);return}
  if (!b.hp && adventure() && b.id===g.boss && !g.timeout) {
    b.hp = Math.floor(b.max/2)
    return
  }
  if (!b.hp) {
    endRage(b)
    note(b.name + ' was defeated.')
    if(b.bones){(g.bones??=[]).push({x:b.x,y:b.y});note('A Bone Pile remains. Stomp it for 2 Speed.')}
    if(b.site&&adventure()==='drakk')hiddenLever(b)
    if (b.type === 'burning')
      for (let i = 0; i < 2; i++) {
        const p = squares(cards.gel).find((p) => range(b, { ...p, n: cards.gel.n }) === 1)
        if (p) add('gel', p.x, p.y)
      }
    if(kingRules(g.setup))classicDefeat(b)
    if (b.tier) g.fallen.push(b.type)
    if (b.cloud) viewCache.clear()
    delete b.smokeAllies
    for(const u of live())if(u.smokeAllies)u.smokeAllies=u.smokeAllies.filter(id=>id!==b.id)
    if (b.type === 'boo' || (b.tag === 'Mini-Boss' && !b.final && !(g.roomCards && exploreMiniDown(b)))) treasure(b)
    if (!kingRules(g.setup)&&b.site && !sites().length && !g.boss) note('All spawning points destroyed. Boss next round.')
    outcome()
  }
}
function timeout() {
  if (!kingRules(g.setup) && !adventure()) return
  if (currentControl() && !g.winner) return
  const b = $id(g.boss)
  if (!b || b.hp <= 0 || b.hp > Math.floor(b.max / 2) || g.timeout || g.winner || g.phase === 'over') return
  g.timeout = true
  b.bad = []
  const prev = { x: b.x, y: b.y, n: b.n }
  // Transfixing Gaze and the summons resolve at the old base, before relocation.
  if(kingRules(g.setup)){
    b.hp=Math.max(b.hp,Math.ceil(b.max/2))
    timeoutEvent(b,prev)
    prev.event={type:b.type,text:'',...g.bossNotice,from:roomOf(b)+1,rows:classicSummon(b)}
    delete g.bossNotice
  } else {
    b.hp = Math.floor(b.max/2)
    timeoutEvent(b,prev)
    prev.event = g.bossNotice
    delete g.bossNotice
  }
  if (g.setup.human && (g.timeoutPick||bossSquares(b).length)) {
    g.relocate = prev
    return
  }
  moveBoss(b, prev, bossSpot(b))
}
function moveBoss(b, prev, pos) {
  if (!b?.hp || g.winner || b.id !== g.boss || g.timeoutDone) return
  g.timeoutDone = true
  g.relocate = null
  const moved = pos && (pos.x !== b.x || pos.y !== b.y)
  g.bossMoved = !!moved
  if (moved) {
    b.x = pos.x
    b.y = pos.y
  }
  note(
    'Timeout! ' +
      b.name +
      ' cleared all status effects.' +
      (moved ? ' Moved to room ' + (roomOf(b) + 1) + '.' : ' No other legal square.')
  )
  if (prev.event) g.bossNotice = {...prev.event, room: roomOf(b)+1}
  else if(!kingRules(g.setup))timeoutEvent(b, prev)
}
function choosingForm(a) {
  return !!(a?.hp && a.type === 'roxor' && a.id === g.active && !a.chosenForm)
}
// Keep the numeric counter for saves from older versions. A single attack may
// earn more than one strike, each with its own printed source.
function grantMelee(a, source) {
  a.followSources ??= []
  while (a.followSources.length < (a.followUp || 0)) a.followSources.push('Free strike')
  a.followSources.push(source)
  a.followUp = a.followSources.length
}
function clearMelee(a) {
  a.followUp = 0
  delete a.followSources
}
function lineup(a) {
  if (choosingForm(a)) return ['rockform', 'fireform']
  if (has(a, 'Knockdown')) return ['stand']
  if (a.buff.includes('Shell')) return []
  let v = ['strike', ...(a.abilities || [])]
  if(a.type==='chunin'&&v.includes('element')&&controlledByPlayer(a)) {
    v.splice(v.indexOf('element'),1,...affinities.filter(v=>v!==a.element).map(v=>'attune'+v))
  }
  manorLineup(a,v)
  if (['barbarian','nocturne','berserker','boris'].includes(a.type) && !a.berserk && !isRaging(a)) v.push('berserk')
  if (isRaging(a) && a.fury) v.push('fury')
  if (a.followUp && targets(a, 'again').length) v.unshift('again')
  if (a.burrow && a.move === a.pace && a.move) v.push('burrow')
  if (a.type === 'roxor' && !a.chosenForm) v.push('rockform', 'fireform')
  if (a.gear.R?.skill) v.push(a.gear.R.skill)
  if (a.side === 'H' && live().some((b) => b.type === 'chest' && range(a, b) === 1 && sight(a, b)))
    v.push('open')
  if (!a.ran && a.left === a.allowance && !has(a, 'Immobile')) v.push('run')
  if(a.tactical)return v.filter(k=>['strike','magic','missile','rubyMagic'].includes(k))
  return kingRules(g.setup)?classicLineup(a,v):v
}
const hostile = (a, b) => a.side !== b.side && b.side !== 'N'
function defendInShell(t) {
  if (!t?.turtle || t.buff.includes('Shell') || !g.incoming?.tgt.includes(t.id)) return
  t.buff.push('Shell')
  cleanup(t)
  note(t.name + ' used Turtle before rolling defense.')
}
function missileBlocked(a, k) {
  return (
    kingRules(g.setup) &&
    (mods[k]?.missile || ['missile', 'sparkle', 'solar', 'wibble'].includes(k)) &&
    live().some((b) => hostile(a, b) && range(a, b) === 1 && sight(a, b))
  )
}
function legal(a, k) {
  if (a.ran && !kingRules(g.setup)) return false
  if (k === 'rockform' || k === 'fireform') return choosingForm(a)
  if (choosingForm(a)||!manorLegal(a,k)||g.roomCards&&!exploreLegal(a,k)) return false
  const [, cost, stat] = actions[k]
  const m = mods[k]
  if (has(a,'Ice')&&!exploreBasic.has(k)&&!m?.ordinary)return false
  if (cost > a.left || (k === 'rage' && a.berserk) || (m?.buff && a.buff.includes(m.buff))) return false
  if(k==='bladeswind'&&(!a.move||a.move!==a.pace||a.ran))return false
  if(k==='vending' && (!a.pot||!heroes().some(h=>h.id!==a.id&&h.pot<h.cap&&range(a,h)<=6&&sight(a,h))))return false
  if (m && !m.ordinary && has(a, stat ? 'Pacify' : 'Bind')) return false
  if (missileBlocked(a, k)) return false
  if (has(a, 'Knockdown')) return k === 'stand'
  if (has(a, 'Bind') && ['herbal', 'halo', 'storm', 'soothe', 'flicker'].includes(k)) return false
  if (
    has(a, 'Pacify') &&
    [
      'smite',
      'wave',
      'magma',
      'sparkle',
      'spray',
      'coup',
      'tremor',
      'blast',
      'breath',
      'solar',
      'wibble',
      'splash'
    ].includes(k)
  )
    return false
  if (k === 'shift' && !shiftSpots(a).length) return false
  if (k === 'halo' && a.buff.includes('Iron Halo')) return false

  if (k === 'run') return !a.ran && a.left === a.allowance && a.left > 0 && !has(a, 'Immobile')
  return true
}
function targets(a, k) {
  if (!legal(a, k)) return []
  if (k === 'curse') return area(a, k, a).length ? [a] : []
  if (k === 'bandage') return live().filter(t=>t.side===a.side&&t.hp<t.max&&range(a,t)<=1&&sight(a,t))
  if(k==='vending')return heroes().filter(h=>h.id!==a.id&&h.pot<h.cap&&range(a,h)<=6&&sight(a,h))
  if (mods[k]?.self) return [a]
  if (['stand', 'run', 'halo', 'storm', 'flicker'].includes(k)) return [a]
  const limit = reach(a, k)
  return live().filter((b) => {
    if(k==='smooch')return a!==b&&b.side===a.side&&b.toadForm&&range(a,b)===1&&sight(a,b)&&shiftSpots(b).length>0
    if(k==='transmogrify'&&b.toadForm)return false
    if(b.site&&['sticky','juxtapose','crack'].includes(k))return false
    if(b.small&&b.type!=='gel'&&actions[k][2]&&!meleeAttack(a,k))return false
    if (k === 'boomerang'||k==='boomFK') return b.type === 'chest' && range(a, b) <= 6
    if (k === 'thwack') return b !== a && b.buff.includes('Shell') && range(a, b) === 1 && sight(a, b)
    if (!kingRules(g.setup) && b.type === 'boo' && actions[k][2] && !meleeAttack(a, k)) return false
    if (
      mods[k]?.friend || ['herbal', 'soothe'].includes(k) || (k==='smoke'&&!kingRules(g.setup))
        ? b.side !== a.side
        : ['open','unlock','picklock'].includes(k)
          ? b.type !== 'chest'
          : !hostile(a, b)
    )
      return false
    const d = range(a, b)
    if(d>limit||!focusSquare(a,k,b))return false
    if(actions[k][2]&&guardedByDefender(b))return false
    return !mods[k]?.pounce||!!pounceLanding(a,b)
  })
}
const burst = ['sparkle', 'splash', 'solar'],
  waves = ['wave', 'tremor', 'blast', 'storm']
function reach(a,k) {
  const r=printedReach(a,k)
  return g.roomCards?exploreRange(a,r):r
}
function printedReach(a, k) {
  if(mods[k]?.pounce)return 5
  if (waves.includes(k)) return effectRadius(k)
  if(manorDusk(a,k))return 1
  if (mods[k]?.cross || mods[k]?.sweep) return mods[k].cross || mods[k].sweep
  if (a.buff.includes('Burning Bloom') && ['strike', 'magic', 'missile', 'rubyMagic'].includes(k)) return 8
  return actions[k][3] === 1 && actions[k][2] === 'ATT' ? a.reach || 1 : actions[k][3]
}
function meleeAttack(a, k) {
  if(mods[k]?.pounce||k==='devour')return true
  if(k==='lifesap')return false
  if(k==='shag'||k==='judgement'||manorDusk(a,k))return true
  return (
    actions[k][2] === 'ATT' && actions[k][3] === 1 && reach(a, k) <= 2 && !waves.includes(k) && !directional(k)
  )
}
function dangerous(k) {
  return !!mods[k]?.danger || ['blast', 'storm', 'breath'].includes(k)
}
// pp. 23–24. The same square must be inside the template and visible.
// A Burst has a second origin for its radius. It cannot relay sight around walls.
const effectRadius = (k) => mods[k]?.wave || mods[k]?.burst || (
  ['screech','hither'].includes(k)?3:['tide','renew','confuse'].includes(k)?2:
  k === 'storm' || k === 'bam' || k === 'cannon' || k === 'shock'
    ? 2
    : ['volcano', 'quake', 'curse'].includes(k)
      ? 3
      : 1)
function inEffect(a, k, origin, p) {
  return range(origin, p) <= (g.roomCards?exploreRange(a,effectRadius(k)):effectRadius(k)) && sight(a, p) && (origin === a || sight(origin, p))
}
// Build the same footprint for the aiming overlay and persistent smoke.
// The latter must be captured before it starts blocking its own sight lines.
function templateCells(a, k, point) {
  const ray = directional(k)||manorDusk(a,k),
    local = waves.includes(k) || k === 'curse' || k === 'bam'
  if (!point && !local && !mods[k]?.cross) return []
  if (!ray && !local && !centeredBurst(k)) return point ? [point] : []
  const origin = ray || local ? a : point
  const r = ray ? reach(a, k) : effectRadius(k),
    n = origin.n || 1
  const inside = ray ? pattern(a, k, point || a) : null
  const cells = []
  for (let y = origin.y - r; y < origin.y + n + r; y++)
    for (let x = origin.x - r; x < origin.x + n + r; x++) {
      if (!targetFloor(x, y)) continue
      const p = { x, y }
      if (inside ? inside(p) && sight(a, p) : inEffect(a, k, origin, p)) cells.push(p)
    }
  return cells
}
function attackSquare(a, k, t, focus) {
  if (burst.includes(k) || waves.includes(k) || k === 'curse') {
    const origin = burst.includes(k) ? focus : a
    return origin && footprint(t).find((p) => inEffect(a, k, origin, p))
  }
  if (directional(k)||manorDusk(a,k)) {
    if (!focus) return
    const within = pattern(a, k, focus)
    return footprint(t).find((p) => within(p) && sight(a, p))
  }
  return focusSquare(a, k, t)
}
function area(a, k, b, hit) {
  if (k === 'curse') return enemies().filter((t) => attackSquare(a, k, t))
  const special = specialArea(a, k, b, hit)
  if (special) return special
  if (waves.includes(k) || burst.includes(k)) {
    const p = burst.includes(k) ? focusSquare(a, k, b, hit) : a
    if (!p) return []
    return live().filter((t) => t.side !== 'N' && (dangerous(k) || hostile(a, t)) && attackSquare(a, k, t, p))
  }
  return [b]
}
function hasBacklash(a) {
  return !!(
    a.backlash ||
    hasFx(a, 'backlash') ||
    a.buff.some((s) => ['Backlash', 'Fury’s Blood', 'Burning Chitin', 'Spirit Burn'].includes(s))
  )
}
function applyBacklash(a, b, attack, defense) {
  if (!a.hp || defense.total <= attack.total || !hasBacklash(b) || g.winner) return
  hurt(a, null)
  defense.resolved.backlash = 1
  defense.resolved.attackerDefeated = !a.hp
  note(b.name + ' · Backlash dealt 1 wound to ' + a.name + (!a.hp ? ' · Defeated' : '') + ' · No Power.')
}
function coversHalo(source, target) {
  return source.buff.includes('Iron Halo') && range(target, source) <= 3 && sight(target, source)
}
function flickerSpots(a) {
  return squares(a).filter((p) => range(a, p) > 0 && range(a, p) <= (g.roomCards?exploreRange(a,10):10) && (!g.roomCards||!exploreLocked(a,p)) && sight(a, p))
}
function teleport(a, p) {
  if (!p || !legal(a, 'flicker') || !lineup(a).includes('flicker')) return
  delete g.repick
  a.x = p.x
  a.y = p.y
  a.left--
  enterTile(a, p)
  note(a.name + ' used Flicker.')
}
function attackBonus(a, k, b) {
  if(k==='backstrike'&&g.previousHero!==b.id)return 'B'
  return k === 'smite'
    ? 'R'
    : k === 'magma' || k === 'cannon'
      ? 'BBB'
      : k === 'swarm' && has(b, 'Knockdown')
        ? 'R'
        : k === 'quake'
          ? 'B'.repeat(enemies().filter((m) => m.buff.includes('Shell') && range(a, m) <= 3).length)
          : mods[k]?.extra || ''
}
function act(a, k, b, spot) {
  if (
    !a ||
    a.hp <= 0 ||
    g.phase !== 'play' ||
    a !== actor() ||
    !lineup(a).includes(k) ||
    !targets(a, k).includes(b) ||
    currentControl() ||
    g.pending.length ||
    g.incoming
  )
    return false
  if (k === 'shift') {
    const options = shiftSpots(a)
    spot = spot ? options.find((p) => p.x === spot.x && p.y === spot.y) : options[0]
    if (!spot) return false
  }
  if(k==='mend'||k==='ghost'){
    const opts=k==='mend'?boneSpots(a,6):flickerSpots(a)
    spot=opts.find(p=>p.x===spot?.x&&p.y===spot?.y)
    if(!spot)return false
  }
  if(k==='second'){
    spot=fallenForRing().find(t=>t===spot)||(!spot&&fallenForRing()[0])
    if(!spot)return false
  }
  if(mods[k]?.oil)waterOwner().pot--
  if(k==='bloomFK')bloomOwner().pot--
  if(k==='bladeswind')a.move=0
  if(mods[k]?.pounce) {
    const landing=pounceLanding(a,b),old=footprint(a)
    if(!landing)return false
    a.x=landing.x
    a.y=landing.y
    enterTile(a,landing,old)
    if(!a.hp||g.winner)return true
  }
  if (directional(k) || centeredBurst(k) || manorDusk(a,k)) spot = focusSquare(a, k, b, spot)
  delete g.repick
  const [name, cost, stat] = actions[k]
  if (k === 'again') {
    a.followUp--
    a.followSources?.shift()
  } else clearMelee(a)
  a.left -= cost
  if(k==='tax')reward(recycleDeck(g.deck).pop(),'Tax Collector')
  if (k === 'berserk') a.berserk = true
  if (k === 'fury') a.fury = false
  if(k==='lifesap'){
    hurt(b,a)
    a.hp=Math.min(a.max,a.hp+1)
    note('Lifesap · '+b.name+' took one wound. Death Spectre healed one.')
    timeout()
    return true
  }
  if (mods[k]?.oneUse) {
    const item=Object.entries(a.gear).find(([,c])=>c.skill===k)
    if(item){delete a.gear[item[0]];discardClassic(item[1]);recalc(a)}
  }
  if (stat) {
    if (hidden(b) && !shrineStealth(b) && reach(a, k) > 2 && !waves.includes(k)) {
      const dodge = test(b, 'DEX'),
        missed = range(a, spot || b) > reach(a, k) - dodge.total
      note(b.name + ' · Stealth ' + (missed ? 'evaded the attack.' : 'was insufficient.'), dodge)
      if (missed) {
        if (typeof stealthRoll === 'function') stealthRoll(a, b, dodge)
        return true
      }
    }
    let list = area(a, k, b, spot).sort((x, y) => (y === b) - (x === b))
    const extra = attackBonus(a, k, b)
    const attack = test(a, stat, extra, reach(a, k) <= 2 ? b : null, name,undefined,true)
    holyRoll(a,k,list,attack)
    g.incoming = {
      src: a.id,
      tgt: list.map((t) => t.id),
      attack,
      k,
      focus: spot && { x: spot.x, y: spot.y, ...(spot.sweepSide && {sweepSide:spot.sweepSide}) },
      checked: true
    }
    if (list.some((t) => t.turtle && !t.buff.includes('Shell'))) {
      if (g.setup.human) return true
      for (const t of list) if (t.turtle && attack.total) defendInShell(t)
    }
    // Keep the original attack roll pending until the party can react, at any HP.
    if (list.some((t) => t.side === 'H') && canReactWithPotion()) return true
    resolveAttack()
  } else {
    applySkill(a, k, b, spot)
    if (k === 'stand') a.bad = a.bad.filter((s) => s !== 'Knockdown')
    if (k === 'run') {
      a.left = 0
      a.ran = true
      a.move += a.pace
    }
    if (k === 'halo') a.buff.push('Iron Halo')
    if (k === 'soothe') g.pending.push({ kind: 'h', target: b.id })
    if (k === 'herbal') b.bad = []
    if(kingRules(g.setup))classicAction(a,k,b)
    else if (k === 'open') {
      b.hp = 0
      treasure(b, a.type === 'rogue'||a.lucky||hasFx(a,'batKey'))
    }
    if (k === 'storm') for (const t of area(a, k, b)) addCondition(t, 'Fire')
    note(a.name + ' used ' + name + '.')
  }
  return true
}
// Rulebook p. 22 and p. 31. Magic and Missile replace only the attacking stat.
function defenseStat(t, k) {
  if(k==='sticky')return 'DEX'
  if (k === 'curse') return 'WILL'
  const score = (s) => [...pool(t, s)].reduce((n, c) => n + ({ B: 4, R: 7, G: 12 }[c] || 6 * +c), 0)
  return t.dodge &&
    !t.bad.some((s) => ['Knockdown', 'Slow', 'Immobile'].includes(s)) &&
    score('DEX') >= score('ARM')
    ? 'DEX'
    : 'ARM'
}
function resolveAttack() {
  const { src, tgt, attack, k, focus, redirected, checked, predator, resumeWalk } = g.incoming
  g.incoming = null
  let a = $id(src),
    hits = 0
  if(k==='transmogrify'){transformToad(a,$id(tgt[0]));return}
  const effectsNow = effects(a)
    .map((c) => c.fx)
    .filter((s) => s && afflict[s])
  if(a.ninja&&aura(a,'Poisoned Weapons',3))effectsNow.push('Poison')
  if (mods[k]?.fx) effectsNow.push(...mods[k].fx.split(' '))
  if(g.mighty===5&&ordinaryMonster(a))effectsNow.push(g.mightyEffect||'Fire')
  if(a.pet&&livePet(a)&&a.pet.fx==='gruff')effectsNow.push('Knockdown')
  if(a.pet&&livePet(a)&&a.pet.fx==='chompers')effectsNow.push('Fire')
  if (a.inflict) effectsNow.push(a.inflict)
  if(hasFx(a,'bewitched'))effectsNow.push('Cold')
  if(manorDusk(a,k))effectsNow.push('Fire')
  if (
    a.form === 'fireform' ||
    (g.boss && adventure() === 'star' && ['Minion', 'Denizen'].includes(a.tag)) ||
    (a.buff.includes('Burning Bloom') && ['strike', 'magic', 'missile', 'rubyMagic'].includes(k)) ||
    ['splash', 'breath'].includes(k) ||
    a.burn ||
    k === 'smite' ||
    k === 'spray' ||
    a.buff.includes('Fire Water') ||
    a.buff.includes('Spirit Burn') ||
    a.buff.includes('Dragon’s Blood')
  )
    effectsNow.push('Fire')
  if (k === 'coup') delete a.gear.R
  if (k === 'wibble') effectsNow.push('Stun')
  if (k === 'smite') effectsNow.push('Knockdown')
  // Re-check after a reaction. Hero’s Balm explicitly replaces the recipient.
  const shots = new Map()
  const rolls = tgt
    .map($id)
    .filter((b) => {
      if (!b?.hp) return false
      if (redirected || !checked) return true
      const square = attackSquare(a, k, b, focus)
      if (!square) return false
      if (reach(a, k) > 1) {
        const { x, y, X, Y } = sightLine(a, square)
        shots.set(b.id, { x, y, X, Y, focus: burst.includes(k) ? focus : undefined })
      }
      return true
    })
    .map((b) => {
      let defense=test(b, defenseStat(b, k),'',null,undefined,weakDefense(b,k,a,effectsNow),false)
      if(a.crystal==='Amethyst')defense=darkRadiance(defense)
      if(feintRoll(a,b,b.crystal==='Amethyst'?darkRadiance(attack):attack,defense))defense.feint=true
      return [b, defense]
    })
  if (typeof recordClash === 'function' && rolls.length) {
    const onlyGolem=rolls.length===1&&rolls[0][0].crystal==='Amethyst'
    recordClash(a,k,onlyGolem?darkRadiance(attack):attack,rolls)
  }
  const sharedAttack=attack
  for (const [b, d] of rolls) {
    // An area effect still has one roll. Dark Radiance affects only this target.
    const attack=b.crystal==='Amethyst'?darkRadiance(sharedAttack):sharedAttack
    let win = attack.total > d.total && (b.type !== 'boo' || kingRules(g.setup) || meleeAttack(a, k))
    const exposure = !!(b.cold && effectsNow.includes('Cold'))
    const wounds = Math.min(
      b.hp,
      (win ? (k === 'coup' ? attack.total : k==='dragonslay' ? attack.total-d.total : mods[k]?.massive || a.massive || hasFx(a,'massive') ? 2 : 1) : 0) + (exposure ? 1 : 0)
    )
    d.resolved = { win, wounds, exposure }
    note(
      a.name +
        ' · ' +
        (predator ? 'Predator' : actions[k][0]) +
        ' → ' +
        b.name +
        (d.feint ? ' · Feint' : '') +
        (b.crystal==='Amethyst'||a.crystal==='Amethyst' ? ' · Dark Radiance' : '') +
        ' · ' +
        (wounds
          ? wounds + (wounds === 1 ? ' wound' : ' wounds') + (exposure ? ' including Cold vulnerability' : '')
          : 'blocked'),
      attack,
      d,
      shots.get(b.id)
    )
    if (wounds) {
      if (win && hostile(a, b)) hits++
      if (win && k === 'alluring' && a.hp < a.max) {
        a.hp++
        note('Alluring · Vandella healed 1 wound.')
      }
      // In Classic, Insignificant affects activation and Loot only.
      if (!kingRules(g.setup) && ['gel','skullbat'].includes(b.type) && a.side === 'H' && meleeAttack(a, k))
        grantMelee(a,b.name)
      for (let i = 0; i < wounds; i++) hurt(b, a)
      if(!b.hp&&k==='harvestFK'&&a.hp)a.hp=Math.min(a.max,a.hp+1)
      if (g.winner) return
      if (!win) {
        applyBacklash(a, b, attack, d)
        if (g.winner) return
        continue
      }
      // Track the result per target. Immunity to one effect does not block the rest.
      if (b.hp && k==='grind') classicGrind(b)
      if (b.hp && effectsNow.length) {
        const added = (d.resolved.added = []),
          resisted = (d.resolved.resisted = [])
        for (const s of new Set(effectsNow)) {
          if (has(b, s)) continue
          addCondition(b, s)
          if (has(b, s)) added.push(s)
          else if (b.site || immune(b, s)) resisted.push(s)
        }
      }
      if (
        a !== b &&
        (k === 'blast' || mods[k]?.push) &&
        offerControl(a, b, mods[k]?.push) &&
        controlledByPlayer(a)
      )
        d.resolved.push = true
      if(k==='shag'&&b.hp&&!b.site){
        b.lycan=a.id
        addCondition(b,'Vulnerable-Magic')
      }
      forestHit(a,b,k)
      if (k === 'feast') a.hp = Math.min(a.max, a.hp + 1)
    } else {
      applyBacklash(a, b, attack, d)
      if (g.winner) return
    }
  }
  for(const [b,d] of rolls)if(b.hp&&b.sidestep&&d.total>sharedAttack.total){
    const job={id:b.id,src:b.id,count:1,sign:0,kind:'Sidestep'}
    if(controlledByPlayer(b)&&controlSpots(job).length)(g.controls??=[]).push(job)
  }
  if(k==='nomFK'&&!hits&&a.hp)hurt(a,null)
  if(k==='swordtoss'&&a.crystal==='Emerald')chargeThrough(a,focus)
  if (!a.hp && a === actor()) finish()
  const heal = a.healer || hasFx(a, 'healer') || a.buff.includes('Healer')
  if(a.blood && hits)for(const c of attack.drops)if(c==='h')a.hp=Math.min(a.max,a.hp+1)
  if(k==='sticky'&&hits)g.pending.push({kind:'h',luck:true})
  if (a.side === 'H' && hits)
    g.pending.unshift(
      ...[...attack.drops].flatMap((v) =>
        v === 'h' && heal
          ? [
              { kind: v, healer: true },
              { kind: v, healer: true }
            ]
          : [{ kind: v, luck: a.type === 'rogue'||a.lucky||hasFx(a,'batKey') }]
      )
    )
  timeout()
  if(resumeWalk)resumePredatorWalk(resumeWalk)
}
function newGame(setup) {
  // Older saves and the teaching scenario have their own fixed lineups.
  if (setup.boxes && !validBoxChoices(setup, setup.team.length)) throw Error('Invalid box selection')
  if(setup.boxes)setup.conversions=usesConversions(setup)
  g = {
    setup,
    round: 0,
    seq: 0,
    units: [],
    log: [],
    power: 0,
    meter: 0,
    nextSkulls: 0,
    side: 'H',
    active: null,
    phase: 'layout',
    pending: [],
    held: [],
    ...setupDecks(setup)
  }
  prepGame()
  buildBoard()
  deploy()
  if (!setup.layout) roundStart()
}
function roundStart() {
  if (g.winner) return
  g.round++
  delete g.hostSource
  g.hostCredit=false
  g.aiPressure = {}
  g.trade = false
  g.meter = 0
  g.phase = 'revive'
  g.side = 'H'
  g.active = null
  g.lastRoll = null
  g.skulls = g.nextSkulls
  g.nextSkulls = 0
  g.units = g.units.filter((a) => a.hp > 0 || a.side === 'H')
  g.units.forEach((a) => {
    a.uses = 0
    a.skipped = false
  })
  note('Round ' + g.round + ' begins.')
  if(kingRules(g.setup))return classicStart()
  continueRound()
}
function deployBoss(type, p) {
  if (!p || g.winner || g.boss) return
  const boss = add(type, p.x, p.y, { final: true, tag: 'Dungeon Boss' })
  g.boss = boss.id
  g.budget = {}
  note(boss.name + ' entered the dungeon.')
  bossEvent(boss)
}
function skullCures(){
  return !kingRules(g.setup)&&g.skulls>0 ? enemies().flatMap(t=>t.bad.map(s=>({t,s}))) : []
}
function spendSkull(t,s){
  if(g.phase!=='spawn'||!skullCures().some(c=>c.t===t&&c.s===s))return false
  g.skulls--
  t.bad=t.bad.filter(v=>v!==s)
  note(t.name+' · Spent a skull to remove '+s+'.')
  return true
}
function finishDeployment(){
  g.phase='spawn'
  if(g.setup.human&&(!g.boss||skullCures().length))return
  for(const {t,s} of skullCures()) {
    if(!g.skulls)break
    if(g.boss||t.tier||['Fire','Knockdown','Immobile'].includes(s))spendSkull(t,s)
  }
  if(!g.boss)fill()
  startInit()
}
function continueRound() {
  if (g.winner) return
  if (g.setup.role === 'C') {
    for (const owner of heroes().filter((a) => charmSlot(a))) {
      while (charmSlot(owner)) {
        const target = g.units.find((a) => a.side === 'H' && !a.hp && resurrectionSpot(a))
        if (!target || !resurrect(owner, target)) {
          owner.skipped = true
          break
        }
      }
    }
  }
  if (heroes().some((a) => charmSlot(a) && !a.skipped) && g.units.some((a) => a.side === 'H' && !a.hp)) return
  if (!g.boss && (!sites().length || g.power >= bossThreshold())) {
    const type = g.setup.team.length > 2 ? g.setup.boss : g.setup.minis[0],
      p = bossSpot(cards[type])
    if (p && g.setup.human) {
      g.phase = 'bossPlace'
      return
    }
    if (p) deployBoss(type, p)
  }
  if (!g.boss) {
    g.budget = Object.fromEntries(sites().map((s) => [s.id, 4]))
  }
  finishDeployment()
}
function startInit() {
  if (g.winner) return
  g.skulls = 0
  g.phase = 'initiative'
  delete g.initChoice
  if (!enemies().length && !sites().length) first('H')
}
const bestWill = () =>
  nearest(
    enemies().concat(sites()),
    (a) => -[...pool(a, 'WILL')].reduce((s, d) => s + ({ R: 7, B: 4, G: 12 }[d] || +d * 6), 0)
  )
function initiative(hero, foe) {
  const opp = foe || bestWill()
  let h = test(hero, 'WILL'),
    c = opp ? test(opp, 'WILL') : roll('')
  g.lastRoll = {
    heroId: hero.id,
    foeId: opp?.id,
    hero: hero.name,
    foe: opp?.name || 'Consul',
    h,
    c,
    win: h.total >= c.total ? 'H' : 'C'
  }
  g.phase = 'order'
  note(hero.name + ' vs ' + g.lastRoll.foe + ' · initiative', h, c)
}
// A boss can still have another activation even after it has already acted.
function activationLimit(a) {
  return !kingRules(g.setup)&&a.final && sites().length ? 2 : 1
}
function available(side = g.side) {
  const party=side==='H'&&g.roomCards?live().filter(a=>a.side==='H'&&!a.master):null
  return (side === 'H' ? party||heroes() : enemies()).filter(
    (a) => a.uses < activationLimit(a) && (side === 'H' || (kingRules(g.setup)?classicCost(a):a.cost)<=g.points || (a.host&&g.hostCredit))
  )
}
function first(side) {
  g.side = side
  g.points = 4
  g.phase = 'play'
  if (!available().length) advance()
}
function activationAP(a) {
  const ap = a.ap + (a.nextAP || 0) + (g.roomCards?exploreTurbo(a):0) + sumBonus(a, 'AP')
  const minimum = kingRules(g.setup) && ap > 0 ? 1 : 0
  return Math.max(minimum, ap - (has(a, 'Poison') ? 1 : 0))
}
function refreshAllowance(a) {
  a.pace = has(a,'Immobile') ? 0 : Math.ceil((a.speed+sumBonus(a,'SPD')+(a.turbo||0))/(has(a,'Slow')?2:1))
  a.move = a.pace + (a.stampede ? 3 : 0)
  a.left = a.allowance = activationAP(a)
  a.nextAP = 0
  delete a.stampede
}
function activate(a) {
  if (g.active || g.phase !== 'play' || !available().includes(a)) return
  delete a.immobileGuard
  delete a.smokeAllies
  delete g.repick
  g.active = a.id
  if(a.side==='H'&&!a.master)g.previousHero=a.id
  if (a.side === 'C'){
    if(kingRules(g.setup)){
      g.points-=classicCost(a);g.acted++
      if(superMonster(a))g.freeUsed=true
    }else if(a.host&&g.hostCredit)g.hostCredit=false
    else{g.points-=a.cost;if(a.host)g.hostCredit=true}
  }
  for(const t of live())if(t.lycan===a.id){delete t.lycan;t.bad=t.bad.filter(s=>s!=='Vulnerable-Magic')}
  a.petDone=a.tactical=false
  a.shiftAI=false
  a.uses++
  if(g.explore)exploreEnterTurn(a)
  a.aiAttacks = 0
  clearMelee(a)
  a.buff = []
  a.fury = a.berserk = a.chosenForm = false
  if (a.cloud) {
    delete a.cloud
    viewCache.clear()
  }
  if (a.tough && a.hp < a.max) a.hp++
  refreshAllowance(a)
  if(a.type==='candy'){
    const result=roll('B')
    a.pot=Math.min(a.cap,a.pot+result.total)
    note('Cola · Candy now has '+a.pot+' potions.',result)
  }
  a.ran = false
  a.marched = false
  if (has(a, 'Fire')) {
    note(a.name + ' took a wound from Fire.')
    hurt(a, null)
    timeout()
    if (!a.hp && !g.winner) finish()
  }
}
function finish() {
  if (
    (currentControl() && actor()?.hp) ||
    choosingForm(actor()) ||
    g.phase !== 'play' ||
    g.incoming ||
    (g.pending.length && actor()?.hp)
  )
    return
  delete g.repick
  if (g.explore && actor()) {
    const unit=actor()
    exploreFinish(unit)
    if(g.winner||actor()!==unit||(g.pending.length&&unit.hp))return
    if(unit.tag==='Creep'&&g.side==='H'){g.active=null;return}
  }
  if (actor()?.hp && hasFx(actor(), 'gold')) {
    const source = actor().name + '’s Fool’s Gold'
    note(source + (g.deck.length ? ' drew one Loot at the end of activation.' : ' · Loot deck empty.'))
    reward(recycleDeck(g.deck).pop(), source + ' · End of activation')
  }
  endRage(actor())
  goddessRest(actor())
  if(kingRules(g.setup)&&actor()?.hp&&!actor().petDone&&petAttack(actor()))return
  g.active = null
  if (g.side === 'H' || !available().length) advance()
}
function advance() {
  if(kingRules(g.setup))return classicAdvance()
  g.hostCredit=false
  g.points = 4
  let other = g.side === 'H' ? 'C' : 'H'
  if (available(other).length) g.side = other
  else if (!available().length) {
    g.phase = 'end'
    g.pending.push(...g.held)
    g.held = []
  }
}
function endRound() {
  if (g.winner) return
  while (g.level) {
    g.level--
    consulLoot()
    if (g.offer) return
  }
  roundStart()
}
