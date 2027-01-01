function potionText(name) {
  const [use, desc, span] = brewNote(name,g.setup)
  return [
    use,
    g.incoming ? desc : desc.replace(' Stealth can help against later ranged attacks.', ''),
    span || 'Until the recipient’s next activation begins'
  ]
}
function potionPortrait(a, i, u, all) {
  const bad = visibleConditions(u)
  const lock = choked(u) ? 'Choked' : all ? '' : unavailable(a, i, u)
  const tags = bad.map((s) => '<span>' + art('status-' + s, 'brewIcon') + s + '</span>').join('')
  const tag = all ? 'div' : 'button'
  return (
    '<' +
    tag +
    ' class="brewHero' +
    (turnState(u) === 'spent' ? ' turnDone' : '') +
    '"' +
    (all ? '' : ' data-do="pickPotion ' + u.id + '" aria-pressed="false"' + (lock ? ' disabled' : '')) +
    '>' +
    art('figure-' + miniatureFor(u), 'brewPortrait') +
    '<b>' +
    u.name +
    '</b>' +
    '<span class="brewHealth"><span aria-hidden="true">♥</span> ' +
    u.hp +
    ' / ' +
    u.max +
    ' HP</span>' +
    '<span class="brewBad">' +
    (tags || '<span class="brewClear">No ailments</span>') +
    '</span>' +
    (lock ? '<em>' + lock + '</em>' : '') +
    '</' +
    tag +
    '>'
  )
}
function previewPotion(t) {
  const grid = $('brewTargets')
  if (!grid || !modal.open || !heroes().includes(t)) return
  const a = $id(grid.dataset.owner),
    i = +grid.dataset.index,
    [name] = recipes(a)[i],
    all = name === 'Nourishing Berries'
  const why = unavailable(a, i, t),
    span = potionText(name)[2]
  grid.dataset.target = t.id
  for (const el of grid.querySelectorAll('button'))
    el.setAttribute('aria-pressed', String(el.dataset.do === 'pickPotion ' + t.id))
  let hint = span
  if (name === 'Elixir')
    hint =
      t.hp +
      ' → ' +
      Math.min(t.max, t.hp + 3) +
      ' HP' +
      (t.bad.length ? ' · Clears ' + t.bad.join(', ') : t.hp === t.max ? ' · Already at full health' : '')
  if (name === 'White Mage')
    hint =
      'Heals now · ' +
      (heroes()
        .filter((u) => u.hp < u.max && range(t, u) <= 5 && sight(t, u) && !choked(u))
        .map((u) => u.name + ' +1')
        .join(', ') || 'No wounded heroes in sight')
  if (name === 'Dragon’s Blood') hint = t.hp + ' → ' + (t.hp - 1) + ' HP · ' + span
  if (name === 'Hero’s Balm' && g.incoming)
    hint = g.incoming.tgt.map((id) => $id(id).name).join(', ') + ' → ' + t.name
  if (all) hint = 'Healer lasts until each eligible hero’s next activation.'
  $('brewPreview').textContent = (all ? '' : t.name + ' · ') + (why || hint)
  modal.querySelector('[data-do^="drink "]').disabled = !!why
}
function potions(owner, index, chosen) {
  const a = $id(owner),
    i = +index
  if (!mayBrew(a) || !recipes(a)[i]) return
  const [name, c] = recipes(a)[i],
    all = name === 'Nourishing Berries',
    party = heroes()
  if(name==='Dress-up Draught'){
    const trades=outfitTrades()
    show(name,'<p>Choose one piece from each hero. Each hero must have a free slot for the item they receive.</p>'+
      (trades.length?list(trades,({h,t,l,r})=>btn('swapOutfit '+a.id+' '+l+' '+r,h.name+' · '+h.gear[l.split('-')[1]].name+' ⇄ '+t.name+' · '+t.gear[r.split('-')[1]].name)):'<p>No two heroes can exchange gear yet.</p>')+btn('close','Cancel'))
    return
  }
  const def = chosen || g.incoming?.tgt.find((id) => $id(id)?.side === 'H') || heroid()
  const t = all
    ? a
    : party.find((u) => u.id === +def && !unavailable(a, i, u)) || party.find((u) => !unavailable(a, i, u)) || a
  const [use, desc] = potionText(name),
    source = name === 'Dragon’s Blood' ? 'Starfire · The Red Stuff' : use
  const grid =
    '<div class="brewList"><h3 id="brewLabel">' +
    (all ? 'Whole party' : 'Choose a hero') +
    '</h3>' +
    '<div id="brewTargets" data-owner="' +
    a.id +
    '" data-index="' +
    i +
    '" role="group" aria-labelledby="brewLabel" style="--party:' +
    party.length +
    '">' +
    list(party, (u) => potionPortrait(a, i, u, all)) +
    '</div></div>'
  const from =
    '<div class="brewFrom">' +
    art('figure-' + miniatureFor(a), 'brewOwner') +
    '<div><small>' +
    source +
    ' · No AP</small><h3>' +
    a.name +
    '</h3><span>Potions ' +
    a.pot +
    ' → ' +
    Math.max(0, a.pot - c) +
    ' / ' +
    a.cap +
    '</span></div></div>'
  const end =
    '<div class="brewEnd"><p id="brewPreview" aria-live="polite"></p><div class="buttons">' +
    btn('close', 'Cancel') +
    btn('drink ' + a.id + ' ' + i, 'Use ' + name, 'primary', true) +
    '</div></div>'
  show(name, '<div class="brewIntro">' + from + '<p>' + desc + '</p></div>' + grid + end)
  modal.classList.add('bottlePrompt')
  previewPotion(t)
}
function mountedGear(a, links = true) {
  return list(Object.entries(a.gear), ([pos, c]) => {
    const label =
      '<span class="gearIcon">' +
      art(c.img) +
      jewel(pos[0]) +
      '</span><span><b>' +
      c.name +
      '</b><small>' +
      slotWord(pos[0]) +
      (pos.length > 1 ? ' 2' : '') +
      '</small><span class="bonusText">' +
      gearLine(c) +
      '</span></span>'
    return links ? btn(gearCommand(a, pos), label, 'attached') : '<div class="attached">' + label + '</div>'
  })
}
function showSupply() {
  const packsNow = Object.keys(packs).filter((k) => packCount(k))
  const panel = (k) => {
    const count = g.spawners.filter((t) => t === k).length,
      standing = sites().filter((a) => a.type === k).length
    return (
      '<section class="reserve"><div class="supplyHead">' +
      art(k) +
      '<h3>' +
      count +
      ' × ' +
      cards[k].name +
      '</h3><b>' +
      standing +
      ' standing</b></div>' +
      list(Object.keys(packs[k]), (t) =>
        btn(
          'photo ' + t + 'card',
          art(t) + '<span>' + cards[t].name + '</span><b>' + supplyLeft(t) + ' / ' + reserveSize(t) + '</b>',
          'stockUnit'
        )
      ) +
      '</section>'
    )
  }
  const minis = g.setup.minis.slice(0, tileCount() === 5 ? 2 : 1)
  show(
    'Monster supply',
    upgradeList() +
      '<p class="leaf">The selected cards set the number of each monster. The Consul can use any surviving spawning point for any eligible monster. Defeated monsters return to the shared supply. <b>Pages 7 & 10</b></p><div class="split"><h3>Available / total</h3><b>' +
      sites().length +
      ' active spawning point' +
      (sites().length === 1 ? '' : 's') +
      '</b></div><div class="recipeGrid">' +
      list(packsNow, panel) +
      '</div><p>' +
      (tileCount() === 2
        ? bossName() + ' is the dungeon boss.'
        : '16-Bit · ' +
          cards[minis[0]].name +
          (minis.length > 1 ? ' &nbsp; / &nbsp; Overcharge · ' + cards[minis[1]].name : '')) +
      '</p><p class="tiny">Each point supplies 4 skulls a round. Skull tokens add capacity. Fire Gels appear through Splurt.</p>',
    true
  )
}
function originNote(a) {
  if (a.timeoutBoss) return '<p>Summoned during ' + bossName() + '’s Timeout.</p>'
  const s = $id(a.summonedBy)
  return (
    (s
      ? '<p>Spawned at ' +
        s.name +
        ' in room ' +
        (roomOf(s) + 1) +
        (a.origin === 'mini' ? ' · Mini-boss' : ' · Supplied by ' + cards[a.origin].name) +
        '</p>'
      : '') + (a.site || s ? btn('supply', 'Inspect the shared monster supply ›') : '')
  )
}

function safetyHint(a, k) {
  return a.burn && actions[k][2] ? '\nFire · A wound causes Fire, which deals a wound at activation.' : ''
}
// Only warn about heroes actually exposed by the resolved footprint and sight lines.
function heroesAtRisk(a, k, pack) {
  return a.side === 'H' && dangerous(k)
    ? pack.filter(t => t.side === 'H' && !t.master && t.tag !== 'Creep' &&
      (k !== 'storm' || (!immune(t,'Fire') && !has(t,'Fire'))))
    : []
}
function aimEffect(k) {
  return actions[k][4]
    .replace(/(?:[•·]\s*)?Dangerous(?:\s*[·•.,]\s*)?/ig,' ')
    .replace(/Includes yourself and allies\.|Hits allies too\.|, including yourself and allies/ig,'')
    .trim()
}
function attackNotice(a, k, pack) {
  const friends = heroesAtRisk(a,k,pack)
  return (
    '<div class="leaf ' +
    (friends.length ? 'dangerZone' : '') +
    '">' +
    (friends.length ? '<b>Dangerous · Also hits ' + friends.map(x => x.name).join(', ') + '</b><br>' : '') +
    aimEffect(k) +
    (k === 'curse'
      ? ' After defense, choose a closer square for each successful pull or leave that model in place.'
      : k === 'blast' || mods[k]?.push
        ? ' After defense, choose where each surviving target is pushed.'
        : '') +
    (a.burn ? ' Fire deals 1 wound at the start of the affected model’s activation.' : '') +
    '</div>'
  )
}
function strikeFace(t, title, detail) {
  return (
    '<div class="strikeFace ' +
    t.side +
    '"><small>' +
    title +
    '</small>' +
    art('figure-' + miniatureFor(t)) +
    '<h3>' +
    t.name +
    '</h3><span>♥ ' +
    t.hp +
    ' / ' +
    t.max +
    ' HP</span><div>' +
    detail +
    '</div>' +
    tags(t) +
    '</div>'
  )
}
function confirmStrike(a, k, b, hit) {
  if (k === 'thwack') {
    staged = { a, k, b, hit }
    return show(
      'Confirm Thwack!',
      targetLabel(b, 'Push ' + b.name + ' up to 6 squares.') +
        '<p>If the shell reaches a hero, roll one blue die per square moved against the hero’s defense.</p>' +
        btn('close', 'Cancel') +
        btn('confirmHit', 'Push shell', 'primary')
    )
  }
  const areaTargets = area(a, k, b, hit),
    target = areaTargets.find((x) => x === b && x !== a) || areaTargets.find((x) => x !== a) || b
  const pack = [target, ...areaTargets.filter((x) => x !== target)]
  const [name, cost, attr] = actions[k],
    stat = attr || 'ATT',
    multiple = pack.length > 1
  staged = { a, k, b, hit }
  const exposed = heroesAtRisk(a,k,pack)
  const def = (t) => {
    const s = defenseStat(t, k)
    return s + ' ' + poolView(pool(t, s, '', null, false))
  }
  const dice = diceSources(a, stat, attackBonus(a, k, b), reach(a, k) <= 2 ? b : null, name, true)
  const faces = multiple
    ? '<div class="supplyHead">' +
      art('figure-' + miniatureFor(a)) +
      '<h3>' +
      a.name +
      '</h3><b>' +
      pack.length +
      ' targets</b></div>' +
      sources(dice) +
      '<p>One attack roll. Each target defends separately.</p><div class="previewPack">' +
      list(
        pack,
        (u, i) =>
          '<div class="row ' +
          (exposed.includes(u) ? 'allyWarn' : '') +
          '">' +
          art('figure-' + miniatureFor(u), 'avatar') +
          '<div><small>' +
          (exposed.includes(u) ? 'Friendly fire' : !i && burst.includes(k) ? 'Center' : 'Target ' + (i + 1)) +
          '</small><h3>' +
          u.name +
          '</h3>' +
          def(u) +
          '</div><b>' +
          u.hp +
          ' HP</b></div>'
      ) +
      '</div>'
    : '<div class="showdown">' +
      strikeFace(a, 'Attack', sources(dice)) +
      '<strong>VS</strong>' +
      strikeFace(target, 'Defense', def(target)) +
      '</div>'
  show(
    'Confirm ' + name,
    '<div class="attackScroll">' +
      faces +
      goldWarning(a, stat) +
      attackNotice(a, k, pack) +
      '</div><div class="split"><b>' +
      cost +
      ' AP · ' +
      ((a.left ?? a.ap) - cost) +
      ' AP left after this</b><span>Defense wins ties</span></div><div class="buttons">' +
      btn('close', planned ? 'Adjust aim' : 'Cancel') +
      btn('confirmHit', multiple ? 'Attack all ' + pack.length : 'Attack ' + target.name, 'primary') +
      '</div>',
    multiple
  )
  modal.classList.add('reviewStrike')
}

// All paintings are local and ship in the self-contained file.

for (const k of ['mat', 'cave'])
  document.documentElement.style.setProperty('--' + k, 'url("' + ART['paint-' + k] + '")')

// Printed fleck and embossed spiral patterns are rendered once.
function printedPaper() {
  const c = canvasOf(220),
    p = c.getContext('2d'),
    d = p.createImageData(220, 220)
  let seed = 2001
  for (let i = 0; i < d.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    d.data[i] = d.data[i + 1] = d.data[i + 2] = seed % 2 ? 255 : 0
    d.data[i + 3] = (seed >>> 18) % 11
  }
  p.putImageData(d, 0, 0)
  document.documentElement.style.setProperty('--grain', 'url(' + c.toDataURL() + ')')
  p.clearRect(0, 0, 220, 220)
  for (const [x, y, r] of [
    [209, 199, 92],
    [112, 210, 36],
    [201, 98, 40],
    [52, 231, 30]
  ])
    for (let pass = 0; pass < 2; pass++) {
      p.beginPath()
      p.lineWidth = 0.92
      p.strokeStyle = pass ? '#08133254' : '#83cfff40'
      for (let j = 1; j < 240; j++) {
        const theta = j / 16,
          d = (r * j) / 240
        p.lineTo(x + d * Math.sin(theta), y + d * Math.cos(theta) - pass)
      }
      p.stroke()
    }
  document.documentElement.style.setProperty('--spiral', 'url(' + c.toDataURL() + ')')
}
printedPaper()
