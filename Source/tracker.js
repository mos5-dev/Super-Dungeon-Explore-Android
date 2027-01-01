let ruler = null
function canAim(a, k) {
  return !!actions[k][2] && reach(a, k) > 1 && !waves.includes(k) && !mods[k]?.self && legal(a, k)
}
function inspectShot(a, b, hit) {
  const point = (targetFloor(b.x, b.y) && focusSquare(a, skill, b, hit)) || b
  const wall = !targetFloor(point.x, point.y)
  const trace = wall
      ? {
          x: a.x + 0.5,
          y: a.y + 0.5,
          X: point.x + 0.5,
          Y: point.y + 0.5,
          stop: { x: point.x + 0.5, y: point.y + 0.5, reason: tileAt(point.x,point.y)==='#' ? 'Wall' : 'Structure' }
        }
      : sightLine(a, point),
    dist = range(a, point),
    limit = targetReach(a, skill, point),
    ok = aims.includes(b)
  const reason = dist > limit && limit < reach(a,skill)
    ? 'Shadows & Fog'
    : ok && mods[skill]?.hook && !trace.clear ? 'Hookshot' : !trace.clear
    ? trace.stop.reason + ' blocks sight'
    : dist > limit
      ? 'Out of range'
      : ok
        ? 'Clear shot'
        : !b.type
          ? 'Clear sight · empty'
          : !hostile(a, b)
            ? 'Clear sight · no target'
            : b.type === 'boo' && !kingRules(g.setup)
              ? 'Melee only'
              : 'Outside attack pattern'
  ruler = {
    ...trace,
    ok: ok || (!b.type && trace.clear && dist <= limit),
    caption: dist + ' / ' + limit + ' · ' + reason
  }
  paint()
}
function drawSight(c) {
  const r = ruler,
    color = r.ok ? '#96ffdc' : '#ff7367'
  const ux = (x) => x + Math.floor(x / 12) + 0.5
  const a = [ux(r.x), ux(r.y)],
    b = [ux(r.X), ux(r.Y)]
  const end = r.stop ? [ux(r.stop.x), ux(r.stop.y)] : b
  const line = (p, q, w, col) => {
    c.beginPath()
    c.moveTo(...p)
    c.lineTo(...q)
    c.lineWidth = w
    c.strokeStyle = col
    c.stroke()
  }
  c.save()
  c.lineCap = 'round'
  if (r.stop) {
    c.setLineDash([0.08, 0.155])
    line(end, b, 0.047, '#ffddc6')
    c.setLineDash([])
  }
  line(a, end, 0.119, '#030c21e6')
  line(a, end, 0.057, color)
  c.translate(...end)
  c.strokeStyle = '#0e0a19'
  c.fillStyle = color
  if (r.stop) {
    c.beginPath()
    c.arc(0, 0, 0.25, 0, 7)
    c.fill()
    c.lineWidth = 0.05
    c.stroke()
    for (let s of [1, -1]) line([-0.105, -s * 0.105], [0.105, s * 0.105], 0.058, '#25061a')
  } else {
    c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]))
    c.beginPath()
    c.moveTo(0.02, 0)
    c.lineTo(-0.33, 0.163)
    c.lineTo(-0.24, 0)
    c.lineTo(-0.33, -0.163)
    c.closePath()
    c.lineWidth = 0.035
    c.stroke()
    c.fill()
  }
  c.restore()
}
function drawStart(c) {
  if (!g.start || at(g.start.x, g.start.y)) return
  c.save()
  c.translate(...center(g.start))
  c.globalAlpha = g.phase === 'layout' ? 1 : 0.55
  c.beginPath()
  c.arc(0, 0, 0.442, 0, Math.PI * 2)
  c.fillStyle = '#113555'
  c.fill()
  c.strokeStyle = '#ffdc86'
  c.lineWidth = 0.048
  c.stroke()
  c.beginPath()
  c.arc(0, 0, 0.35, 0, Math.PI * 2)
  c.strokeStyle = '#58eaff'
  c.lineWidth = 0.027
  c.stroke()
  c.fillStyle = '#91edff'
  c.beginPath()
  c.moveTo(0, -0.39)
  c.lineTo(-0.11, -0.192)
  c.lineTo(0.11, -0.192)
  c.fill()
  c.fillStyle = '#fff'
  c.font = '900 .2px Arial'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('START', 0, 0.018)
  c.restore()
}
const untilLoot = () =>
  g.meter >= 15
    ? 'Loot limit reached'
    : 'Loot in ' + (3 - (g.meter % 3)) + ' wound' + (g.meter % 3 === 2 ? '' : 's')
const nextMilestone = () =>
  kingRules(g.setup)?(g.boss?'Boss fight':sites().length+' spawn points')+' · '+(g.coins||0)+' coins · '+(g.keys||0)+' keys':g.boss
    ? 'Boss fight'
    : !sites().length
      ? 'Boss next round'
      : g.power >= bossThreshold()
        ? 'Boss next round'
        : g.power < 15 && !g.overcharge
          ? '16-Bit in ' + (15 - g.power) + '  ·  ' + untilLoot()
          : (g.overcharge || tileCount() !== 5 ? 'Boss' : 'Overcharge') +
            ' in ' +
            (31 - g.power) +
            '  ·  ' +
            untilLoot()
function tracker(mounted = false) {
  if(kingRules(g.setup)&&!mounted){
    const explored=Object.entries(g.roomCards||{}).map(([i,cs])=>cs.map(c=>btn('photo '+c.img,'Room '+(+i+1)+' · '+c.name)).join('')).join('')
    const items=(g.tokens||[]).map(t=>'<span>'+t.type+' · Room '+(roomOf(t)+1)+' ('+(t.x%12+1)+', '+(t.y%12+1)+')</span>')
    show('Classic · Adventure tracker','<div class="centerText"><h2>'+nextMilestone()+'</h2>'+
      '<h3>Mighty Monsters · '+(g.mighty||0)+' / 5</h3><p>Defense +'+Math.ceil(Math.min(g.mighty||0,4)/2)+' · Offense +'+Math.floor(Math.min(g.mighty||0,4)/2)+(g.mighty===5?' · '+(g.mightyEffect||'Fire'):'')+'</p>'+
      '<p>One hero, then up to four skulls and one free Super monster, or spawn from one card.</p>'+
      '<p>'+(g.explore?.length||0)+' Explore cards · '+(g.visited?.length||0)+' rooms visited</p>'+items.join('<br>')+explored+
      btn('deck Loot','Loot · '+g.deck.length)+btn('deck Treasure','Treasure · '+g.treasure.length)+btn('supply','Monster supply')+'</div>')
    return
  }
  const big = tileCount() === 5,
    loop = big && !g.overcharge,
    power = g.power,
    count = g.meter
  const boss = tileCount() === 2 ? g.setup.minis[0] : g.setup.boss
  const key = adventure() ? boss + 'fxcard' : boss + 'card'
  const mark = marks.find((i) => i > power),
    summoned = !!g.boss
  // Coordinates are percentages of the painted square mat. Mirror the two
  // uprights and place the turn halfway round each arc, between the gold rims.
  function track(last, bend, { sideX, topY, endY, turnX, turnY, baseX, baseY }, isLoot = false) {
    return Array.from({ length: last + 1 }, (_, i) => {
      const j = Math.min(i, last - i),
        left = i === j
      const section = j === bend ? 'turn' : j < bend ? 'upright' : 'across'
      let x, y
      if (j < bend) {
        x = sideX
        y = topY + ((endY - topY) * j) / (bend - 1)
      } else if (j === bend) {
        x = turnX
        y = turnY
      } else {
        x = baseX + ((100 - 2 * baseX) * (j - bend - 1)) / (last - 2 * bend - 2)
        y = baseY
      }
      if (!left) x = 100 - x
      const n = isLoot ? count : power
      const icon = isLoot
        ? i % 3 === 0
          ? '◆'
          : ''
        : marks.includes(i)
          ? '☠'
          : i === 0
            ? '✦'
            : i === 31
              ? '♛'
              : ''
      return (
        '<span class="trackStep ' +
        section +
        (j === 0 ? ' endpoint' : '') +
        (j === bend && left ? ' leftTurn' : '') +
        (isLoot ? ' goldStep' : '') +
        (i < n ? ' lit' : '') +
        (i === n ? ' here' : '') +
        (icon ? ' prize' : '') +
        '" style="left:' +
        x +
        '%;top:' +
        y +
        '%"><b>' +
        i +
        '</b>' +
        (icon ? '<i>' + icon + '</i>' : '') +
        '</span>'
      )
    }).join('')
  }
  const powerRing = track(31, 10, {
    sideX: 8.05,
    topY: 8,
    endY: 81.25,
    turnX: 10.25,
    turnY: 88.55,
    baseX: 17.55,
    baseY: 90.35
  })
  const lootRing = track(
    15,
    3,
    { sideX: 18.5, topY: 56.5, endY: 70.65, turnX: 20.6, turnY: 77.45, baseX: 27, baseY: 79.35 },
    true
  )
  const card = (name, cmd, img, n, cl) =>
    btn(
      cmd,
      art(img) + (cl === 'dragonTab' ? '<strong>' + name + '</strong>' : '') + '<small>' + n + '</small>',
      cl
    )
  const milestone = (icon, name, desc) =>
    '<div class="milestone"><i>' + icon + '</i><div><b>' + name + '</b><p>' + desc + '</p></div></div>'
  const msg =
    g.winner === 'Heroes'
      ? 'Defeated'
      : summoned
        ? 'In play'
        : !sites().length || power >= bossThreshold()
          ? 'Arriving next round'
          : 'Destroy ' +
            sites().length +
            ' remaining site' +
            (sites().length === 1 ? '' : 's') +
            ' or earn ' +
            (bossThreshold() - power + (loop ? 31 : 0)) +
            ' more Power.'
  const mat =
    '<div class="adventureMat">' +
    powerRing +
    lootRing +
    card(
      adventure() ? 'Adventure Effects' : 'Dungeon boss',
      'photo ' + key,
      'figure-' + boss,
      bossName(),
      'dragonTab'
    ) +
    card('Loot', 'deck Loot', 'loot', g.deck.length + ' left', 'lootTab') +
    card('Treasure', 'deck Treasure', 'treasure', g.treasure.length + ' left', 'treasureTab') +
    '<div class="matText"><span>8-Bit</span><span>' +
    (loop ? 'Overcharge' : 'Super!') +
    '</span></div><b class="matCenter">16-Bit</b></div>'
  if (mounted) return mat.replaceAll('data-do=', 'data-ref=')
  show(
    'Adventure Tracker · Round ' + (g.round || 'setup'),
    '<div class="trackGrid">' +
      mat +
      '<div class="milestones"><div class="eyebrow">' +
      (g.overcharge ? 'Overcharge · Second pass' : 'Adventure progress') +
      '</div>' +
      milestone(
        '★',
        'Power · ' + power + ' / ' + powerLimit(),
        'Wounds from both sides count. Fire damage and Backlash add no Power.'
      ) +
      milestone(
        '☠',
        mark ? 'Next skull in ' + (mark - power) + ' Power' : 'Skull track complete',
        g.nextSkulls + ' banked. Each token adds one spawning skull or clears one monster status.'
      ) +
      milestone(
        '16',
        g.overcharge || power >= 15 ? '16-Bit unlocked' : '16-Bit in ' + (15 - power) + ' Power',
        tileCount() === 2
          ? 'At 15 the mini-boss arrives next round. Spawning stops.'
          : 'The Consul may spawn ' +
              (g.overcharge ? 'two mini-bosses.' : 'a mini-boss.')
      ) +
      (big
        ? milestone(
            '↻',
            loop ? 'Overcharge in ' + (31 - power) + ' Power' : 'Overcharge active',
            'The first full gauge resets to zero. Draw one Loot per surviving hero, keep one for all monsters except the dungeon boss and unlock a second mini-boss.'
          )
        : '') +
      milestone(
        '♛',
        bossName(),
        msg + (summoned && sites().length ? ' Two activations while sites remain.' : '')
      ) +
      milestone(
        '◆',
        'Loot · ' + count + ' / 15',
        untilLoot() + '. Every third wound on monsters awards a card. Resets each round.'
      ) +
      milestone(
        '▣',
        'Treasure · ' + g.treasure.length + ' left',
        'Open an adjacent chest for 1 AP. Defeat a mini-boss or Boo Booty for another draw.'
      ) +
      btn('supply', 'Inspect monster supply ›') +
      list(g.enemyCards, (c) => btn('photo ' + c.img, 'Consul · ' + c.name)) +
      '</div></div>',
    true
  )
  modal.classList.add('trackerPage')
  annotateTracker(modal)
}
