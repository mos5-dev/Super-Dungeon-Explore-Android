// The computer uses the same legal destinations, action points and dice as a human.
// Easy gives the player breathing room. All attacks still pass legal(), targets() and act().
const aiDifficulty = () => g.setup.difficulty || 'Hard'
function attacksLeft(a) {
  const limit = aiDifficulty() === 'Easy' ? 1 : aiDifficulty() === 'Medium' ? 2 : Infinity
  return (a.aiAttacks || 0) < limit
}
// Easier opponents choose to leave some attacks and movement unused.
// Record attempts, including misses and every model in an area, across AI activations.
function pressure(t) {
  return g.aiPressure?.[t.id] || 0
}
function willingToHit(a, targets) {
  const max = aiDifficulty() === 'Easy' ? 1 : aiDifficulty() === 'Medium' ? 2 : Infinity
  return targets.every((t) => !hostile(a, t) || pressure(t) < max)
}
function advanceOptions(a) {
  if (aiDifficulty() === 'Hard') return [...paths(a).values()]
  const fraction = aiDifficulty() === 'Easy' ? 0.45 : 0.7
  return [...paths(a, Math.min(a.move, Math.max(2, Math.floor(a.pace * fraction)))).values()]
}
function useOffense(a, decision) {
  if (!decision || !attacksLeft(a)) return false
  const targetsNow = area(a, ...decision)
  if (!willingToHit(a, targetsNow) || !act(a, ...decision)) return false
  if (aiDifficulty() !== 'Hard') {
    g.aiPressure ??= {}
    for (const t of targetsNow) if (hostile(a, t)) g.aiPressure[t.id] = pressure(t) + 1
  }
  a.aiAttacks = (a.aiAttacks || 0) + 1
  return true
}
// Evaluate both faces at a shared corner, including friendly fire and
// per-target difficulty limits. Execute exactly the facing we scored.
function offenseOptions(a,k) {
  const eligible=targets(a,k)
  return mods[k]?.sweep ? sweepChoices(a,k,eligible) : eligible.map(t=>[k,t])
}
function readyMove(a) {
  if (!attacksLeft(a)) return
  if (aiDifficulty() !== 'Hard') {
    const easy = aiDifficulty() === 'Easy'
    const options = []
    for (const k of lineup(a)) {
      if (!actions[k]?.[2] || mods[k]?.danger || !legal(a, k)) continue
      for (const move of offenseOptions(a,k)) {
        const b=move[1]
        if (!hostile(a, b)) continue
        const affected = area(a, ...move)
        if (!willingToHit(a, affected)) continue
        const count = affected.length
        // Prefer simple attacks and healthy targets on Easy. Medium uses nearby groups.
        const score = easy
          ? (k === 'strike' ? 16 : 0) + b.hp * 2 - count - range(a, b) * 0.1
          : (k==='alluring' && a.hp<a.max ? 4 : 0) - pressure(b) * 12 + b.hp * 0.4 - Math.max(0, count - 1) * 0.65 - range(a, b) * 0.35
        options.push({ move, score })
      }
    }
    return nearest(options, (o) => -o.score)?.move
  }

  const sweeps=lineup(a).filter(k=>mods[k]?.sweep).flatMap(k=>offenseOptions(a,k))
    .filter(move=>area(a,...move).every(t=>hostile(a,t)))
  const sweep=nearest(sweeps,move=>-area(a,...move).length)
  if(sweep && area(a,...sweep).length>1)return sweep
  for (let k of [
    'lifesap','berserk','bolt','screech','cursed','enervate','alluring','batmagic',
    'bladeswind','precision','forestwind','backstrike','knife3',...(a.type==='yajiri'?['sling']:[]),
    'disaster','devour','swordtoss','hardhit','rubyMagic',
    'spray',
    'volcano',
    'smash',
    'feast',
    'bash',
    'cannon',
    'splish',
    'riddle',
    'vent',
    'bite',
    'hot',
    'magic',
    'javelin',
    'dive',
    'swarm',
    ...(sweep?[sweep[0]]:[]),
    'strike'
  ]) {
    if (!lineup(a).includes(k)) continue
    if(sweep && sweep[0]===k)return sweep
    const list = targets(a, k)
    if (list.length) return [k, nearest(list, (b) => b.hp - area(a, k, b).length * 5)]
  }
}
function costMap(a, goals = heroes()) {
  const todo = [],
    distance = new Map(),
    done = new Set()
  for (let y = 0; y < height(); y++)
    for (let x = 0; x < width(); x++)
      if (
        fits(a, x, y) &&
        goals.some((h) => range(h, hereWithSize({ x, y }, a)) === 1 && sight(h, hereWithSize({ x, y }, a)))
      ) {
        todo.push({ x, y, cost: 0 })
        distance.set(key(x, y), 0)
      }
  while (todo.length) {
    let p = todo.shift(),
      k = key(p.x, p.y)
    if (done.has(k)) continue
    done.add(k)
    for (let b of next(a, p.x, p.y)) {
      const id = key(b.x, b.y)
      if (distance.has(id)) continue
      distance.set(id, p.cost + 1)
      todo.push({ ...b, cost: p.cost + 1 })
    }
  }
  return distance
}
function plan(a) {
  if (!a.move || has(a, 'Knockdown') || a.buff.includes('Shell')) return
  const positions = advanceOptions(a)
  if (!positions.length) return
  const goals = heroes().filter((h) => willingToHit(a, [h]))
  if (!goals.length) return
  const dist = costMap(a, goals)
  const scores = new Map(),
    score = (p) => {
      if (scores.has(p)) return scores.get(p)
      const tryAt = { ...a, x: p.x, y: p.y }
      const d = dist.get(key(p.x, p.y)) ?? 50
      const attack = !a.ran && a.left ? readyMove(tryAt) : null
      const val =
        (attack ? -60 : d * 4) +
        (p.cost || 0) * 0.12 +
        (p.path?.some((q) => onLava(a, q)) && !immune(a, 'Fire') ? 2 : 0) +
        Math.min(...goals.map((t) => range(t, tryAt))) * 0.05
      scores.set(p, val)
      return val
    }
  const best = nearest(positions, score)
  return score(best) < score(a) ? best : null
}
function computer() {
  if(!actor()&&autoGroup())return
  if (!actor()) {
    let a = nearest(
      available(),
      (b) =>
        Math.min(...heroes().map((h) => range(b, h))) + (aiDifficulty() === 'Easy' ? b.cost : -b.cost * 0.9)
    )
    if (a) activate(a)
    else advance()
    return
  }
  let a = actor()
  if (choosingForm(a)) {
    act(a, a.bad.length || a.hp <= 3 ? 'rockform' : 'fireform', a)
    return
  }
  if (has(a, 'Knockdown')) {
    if (a.left) act(a, 'stand', a)
    else finish()
    return
  }
  if(manorAI(a))return
  if (a.left || (a.type==='nocturne'&&!a.berserk)) {
    let attack = readyMove(a)
    if (attack) {
      if (!useOffense(a, attack)) finish()
      return
    }
  }
  if (a.move && !a.marched && attacksLeft(a)) {
    let p = plan(a)
    if (p) {
      if (aiDifficulty() === 'Hard' && !a.ran && legal(a, 'run') && !readyMove({ ...a, x: p.x, y: p.y })) {
        act(a, 'run', a)
        return
      }
      moveUnit(a, p)
      a.marched = true
      return
    }
  }
  finish()
}
// In solo Consul games the party plays by the same movement, line of sight and AP rules.
function heroGoal(a) {
  const boss = $id(g.boss)
  if (boss?.hp) return [boss]
  return sites().length ? sites() : enemies()
}
function heroOffense(a) {
  if (!attacksLeft(a)) return
  let pick,
    best = -Infinity
  for (const k of lineup(a)) {
    if (!actions[k][2] || !legal(a, k) || mods[k]?.danger) continue
    for (const move of offenseOptions(a,k)) {
      const b=move[1]
      const affected = area(a,...move)
      if (!willingToHit(a, affected)) continue
      const strength = pool(a, actions[k][2])
        .split('')
        .reduce((v, c) => v + ({ B: 0.67, R: 1.17, G: 2 }[c] || +c), 0)
      const bonus = mods[k]?.massive ? 1 : k === 'magma' ? 1.1 : mods[k]?.extra?.length || 0
      const score =
        aiDifficulty() === 'Easy'
          ? (k === 'strike' ? 3 : 0) + b.hp * 0.08 - range(a, b) * 0.6
          : aiDifficulty() === 'Medium'
            ? strength + bonus + (b.site || b.final ? 2 : 0) - pressure(b) * 4 - range(a, b) * 0.2
            : ((strength + bonus) * (1 + (affected.length - 1) * 0.8)) / (actions[k][1] || 0.35) +
              (b.final ? 8 : b.site ? 6 : 0) -
              b.hp * 0.07
      if (score > best) {
        best = score
        pick = move
      }
    }
  }
  return pick
}
function heroComputer() {
  const a = actor()
  if (!a) {
    const next = nearest(available(), (u) => Math.min(...heroGoal(u).map((t) => range(t, u))))
    if (next) activate(next)
    else advance()
    return
  }
  if(kingRules(g.setup)&&nearbyTokens(a).length&&act(a,'scavenge',a))return
  if(g.roomCards&&g.keys&&lineup(a).includes('openDoors')&&act(a,'openDoors',a))return
  if (a.hp <= 2 && a.pot && a.type === 'pal' && !choked(a)) drink(a, 0, a)
  if (has(a, 'Knockdown')) {
    if (a.left) act(a, 'stand', a)
    else finish()
    return
  }
  if (a.gear.R?.skill === 'second' && legal(a, 'second') && act(a,'second',a)) return
  if (a.move>=2 && boneUnder(a) && act(a,'stomp',a)) return
  if (lineup(a).includes('smooch')) {
    const friend=targets(a,'smooch')[0]
    if (friend && act(a,'smooch',friend)) return
  }
  if (a.type==='sister' && legal(a,'purify') &&
      area(a,'purify',a).some(t=>t.hp<=2 || t.bad.length) &&
      act(a,'purify',a)) return
  const attack = heroOffense(a)
  if (attack && (attack[1].site || attack[1].final || range(a, attack[1]) <= 1 || a.marched || !a.move)) {
    if (!useOffense(a, attack)) finish()
    return
  }
  if (lineup(a).includes('open') && targets(a, 'open').length) {
    if(!act(a,kingRules(g.setup)&&g.keys?'unlock':'open',targets(a,'open')[0]))finish()
    return
  }
  if (!a.marched && a.move && attacksLeft(a)) {
    const distance = costMap(a, heroGoal(a))
    const score = (p) =>
      (distance.get(key(p.x, p.y)) ?? 999) +
      (p.cost || 0) * 0.015 +
      (p.path?.some((q) => onLava(a, q)) && !immune(a, 'Fire') ? 1.2 : 0)
    const best = nearest(advanceOptions(a), score)
    if (best && score(best) < score(a)) {
      if (
        aiDifficulty() === 'Hard' &&
        legal(a, 'run') &&
        !attack &&
        score(best) > 2 &&
        !heroOffense({ ...a, ...best })
      ) {
        act(a, 'run', a)
        return
      }
      a.marched = true
      moveUnit(a, best)
      return
    }
  }
  if (attack && useOffense(a, attack)) return
  finish()
}
function autoReward() {
  const { kind, c, p, pair, target, luck } = g.pending[0],
    party = target ? [$id(target)] : heroes()
  if (kind === 'explore') {
    const e=g.pending.shift()
    takeExploreChoice(e.disarm?.[0]?.id??'ok',e)
    return
  }
  if (kind==='grind'||kind==='chestLuck')return classicChoose(0)
  if (kind==='boo'&&kingRules(g.setup))return resolveDrop('pass')
  if (kind === 'lucky') {
    g.pending.shift()
    g.treasure.push(pair[0])
    treasure(p)
    return
  }
  if (kind === 'card' && c) {
    const recipient = nearest(party.filter(a=>c.slot!=='R'||!hasFx(a,'talisman')), (a) => (a.gear[c.slot] ? 10 : 0) - ((a[c.stat] || '').length || 0))
    if (recipient) {
      resolveDrop('equip', recipient)
      return
    }
  }
  if (kind === 'h' || luck) {
    const hurt = nearest(party, (a) => a.hp - a.max)
    if (hurt && hurt.hp < hurt.max) {
      resolveDrop('heal', hurt)
      return
    }
    const bad = party.find((a) => a.bad.length)
    if (bad) {
      resolveDrop('clear', bad, bad.bad[0])
      return
    }
  }
  if (kind === 'p' || luck) {
    const thirsty = party.find((a) => a.pot < a.cap)
    if (thirsty) {
      resolveDrop('potion', thirsty)
      return
    }
  }
  resolveDrop('discard')
}
