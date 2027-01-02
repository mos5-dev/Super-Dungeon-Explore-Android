// A plan is local to the human controller. Nothing enters the save, consumes AP,
// or rolls dice until the existing confirmation is accepted.
let planned = null
function mapSkill(a, k) {
  return !!(
    k &&
    (waves.includes(k) ||
      directional(k) ||
      centeredBurst(k) ||
      k === 'curse' ||
      k === 'bam' ||
      (a.gear.R?.skill === k && !['flicker','second','drop'].includes(k)))
  )
}
function aimShape(k) {
  const m = mods[k] || {}
  if (centeredBurst(k)) return 'Burst ' + effectRadius(k)
  if (m.sweep) return 'Sweep ' + m.sweep
  if (m.lance) return 'Lance ' + m.lance
  if (m.cross) return 'Cross ' + m.cross
  if (directional(k)) return 'Spray ' + actions[k][3]
  if (waves.includes(k) || k === 'curse' || k === 'bam') return 'Wave ' + effectRadius(k)
  return 'Single target'
}
function fixedAim(k) {
  return waves.includes(k) || k === 'curse' || k === 'bam' || !!mods[k]?.cross
}
function selfAim(k) {
  return k === 'storm' || k === 'curse' || k === 'bam'||!!mods[k]?.self
}

// Generate the overlay from the same template, base size and sight checks as combat.
// Prefer the exact square. A legal large target can also be picked by its far edge.
function aimPlan(a, k, p, eligible) {
  const fixed = fixedAim(k),
    self = selfAim(k),
    cloud = k === 'bam' || k === 'smoke'
  if (self) p = { x: a.x, y: a.y }
  // A Sweep can be aimed from an empty adjacent square. Select a
  // real opponent in that lane for defense, never a phantom target.
  if (mods[k]?.sweep && p) {
    const facing = sweepSide(a,p)
    const direct = !p.sweepSide && at(p.x,p.y)
    const valid = p.sweepSide || (floor(p.x,p.y) && canFocusSquare(a,k,p))
    if (valid || (direct?.n===2 && eligible.includes(direct))) {
      const options=sweepChoices(a,k,eligible)
      const aimed=valid && eligible.includes(direct) && sweepFocus(a,k,direct,facing)
      const choice=options.find(([,u,hit])=>hit.sweepSide===facing)
      const hit=aimed || choice?.[2] || (direct?.n===2 && eligible.includes(direct) && focusSquare(a,k,direct,p))
      if (hit || valid) {
        const target=hit ? at(hit.x,hit.y) : null
        const point=hit || {...p,sweepSide:facing}
        const cells=templateCells(a,k,point)
        const units=target ? area(a,k,target,point) : []
        return {a,k,p,point,target,cells,units,danger:heroesAtRisk(a,k,units),note:target?'':'No target on this side'}
      }
    }
  }
  const b = self ? a : p && at(p.x, p.y)
  if (b?.n === 2 && !self && eligible.includes(b) && (hostile(a,b)||cloud)) {
    p = focusSquare(a, k, b, p) || p
  }
  const point = p && floor(p.x, p.y) && (self || focusSquare(a, k, p, p)) ? p : null
  const target = point && eligible.includes(b) ? b : null
  const cells = templateCells(a, k, point),
    units = []
  if (cells.length) {
    if (cloud) {
      units.push(...smokeRecipients(a,cells))
    } else if (k === 'shock') {
      for (const t of live())
        if (t.side === 'C' && t.turtle && cells.some((q) => !range(t, q)))
          units.push(t)
    } else if (fixed || directional(k) || centeredBurst(k)) {
      // An empty floor tile can show the template, never authorize a cast (p. 24).
      const focus = target || (fixed ? eligible[0] : point)
      if (focus) units.push(...area(a, k, focus, point))
    } else if (target) units.push(target)
  }
  const danger = heroesAtRisk(a,k,units)
  let note = ''
  if (!target) {
    if (p && !point)
      note = !floor(p.x, p.y)
        ? 'Wall'
        : targetReach(a,k,p)<reach(a,k) && range(a,p)>targetReach(a,k,p) ? 'Shadows & Fog' : range(a, p) > reach(a, k)
          ? 'Out of range'
          : !sight(a, p)
            ? 'Sight blocked'
            : 'Outside pattern'
    else if (p) note = b ? 'Invalid target' : 'Empty square'
  }
  return { a, k, p, point, target, cells, units, danger, note }
}
function syncAim() {
  const a = turnPiece()
  if (!a || !mapSkill(a, skill) || choice() || autoSide() || scouting) {
    planned = null
    return
  }
  const p = planned?.a.id === a.id && planned.k === skill ? planned.p : null
  planned = aimPlan(a, skill, p, aims)
}
function selectAim(p) {
  if (!planned || !p || selfAim(skill)) return
  planned = aimPlan(turnPiece(), skill, p, aims)
  preview = ruler = null
  if (aiming() && !fixedAim(skill) && !planned.point) inspectShot(turnPiece(), p, p)
  const panel = $('side').querySelector('.aimPanel')
  if (panel) {
    panel.outerHTML = aimPanel(planned)
    hydrate($('side'))
  }
  $('tip').hidden = true
  paint()
}
function reviewAim() {
  const a = turnPiece()
  if (
    modal.open ||
    !planned ||
    planned.a !== a ||
    planned.k !== skill ||
    choice() ||
    autoSide() ||
    !lineup(a).includes(skill)
  )
    return
  const fresh = aimPlan(a, skill, planned.p, targets(a, skill))
  if (!fresh.target || planned.target !== fresh.target) return render()
  return take(a, skill, fresh.target, fresh.point, true)
}
function chooseSweepFace(side) {
  if (!planned || !mods[skill]?.sweep || !sweepSides.includes(side)) return
  const {x,y,n}=planned.a
  selectAim({x:x+(side==='E'?n:side==='W'?-1:0),y:y+(side==='S'?n:side==='N'?-1:0),sweepSide:side})
}
function sweepControls(plan) {
  if (!mods[plan.k]?.sweep) return ''
  const {a,k,point}=plan, choices=sweepChoices(a,k,aims)
  return '<div class="faceSelect" aria-label="Sweep direction">'+list(sweepSides,(side,i)=>{
    const option=choices.find(([,,p])=>p.sweepSide===side)
    const n=option?area(a,...option).length:0
    const chosen=point && sweepSide(a,point)===side
    const title=['North','East','South','West'][i]+' · '+n+' target'+(n===1?'':'s')
    return '<button class="'+(chosen?'active':'')+'" data-do="sweepFace '+side+'" aria-pressed="'+!!chosen+'" aria-label="'+title+'"'+markup(title+'\n'+(a.n+2)+' squares wide, '+reach(a,k)+' deep. Preview this side.')+'>'+['↑','→','↓','←'][i]+' <small>'+n+'</small></button>'
  })+'</div>'
}
function aimPanel(plan) {
  const { a, k, p, target, units, danger, note } = plan
  const [name, cost, stat] = actions[k],
    attack = stat || k === 'curse'
  const verb = isPocket() ? 'Tap' : 'Click',
    fixed = fixedAim(k)
  const hint = selfAim(k)
    ? 'Centered on you'
    : target
      ? targetPortrait(target) + target.name
      : (note ? note + ' · ' : '') + (aims.length ? verb + ' a highlighted model' : 'No legal target in sight')
  const count = units.length
  const summary = k==='tide' ? Math.min(boneSpots(a,2).length,supplyLeft('rattle'))+' to raise' : attack ? count + ' ' + (count === 1 ? 'target' : 'targets') : count + ' in area'
  const warns = danger.map(
    (t) => '<span class="aimAlly">' + targetPortrait(t) + (t.id === a.id ? 'you' : t.name) + '</span>'
  )
  const risk = warns.length ? 'Dangerous · Friendly fire · ' + warns.join(', ') : ''
  const detail =
    target && !selfAim(k) ? verb + ' another tile to adjust' : !fixed && !p ? 'Pick a tile to preview' : ''
  const shape = aimShape(k) + (fixed && !selfAim(k) ? ' · Centered on you' : '')
  return (
    '<section class="aimPanel" aria-label="Aim ' +
    name +
    '">' +
    '<div class="aimName"><h3>' +
    name +
    '</h3><b>' +
    shape +
    ' · ' +
    (mods[k]?.oil ? '1 potion' : cost+' AP') +
    '</b></div>' +
    sweepControls(plan) +
    '<div class="aimReadout" aria-live="polite"><div class="aimFocus"><b>' +
    hint +
    '</b>' +
    (count || k==='tide' ? '<span>' + summary + '</span>' : '') +
    '</div>' +
    '<div class="aimNote">' +
    (!risk && k==='bam' ? 'Stealth · '+units.map(u=>u.name).join(', ') :
      !risk && mods[k]?.sweep ? (a.n+2)+' wide × '+reach(a,k)+' deep' : detail && !risk ? detail : '') +
    (risk ? '<strong class="' + (warns.length ? 'aimRisk' : '') + '">' + risk + '</strong>' : '') +
    '</div></div>' +
    '<div class="aimButtons">' +
    btn('move', 'Cancel') +
    btn('reviewAim', attack ? 'Review attack' : 'Review skill', 'primary', !target) +
    '</div>' +
    '<div class="aimExplain"><b>' +
    a.name +
    ' · ' +
    a.left +
    ' AP</b><p>' +
    aimEffect(k) +
    '</p></div></section>'
  )
}
function syncAimWarning(plan) {
  const slot = $('side').querySelector('.aimNote')
  if (!slot || !dangerous(plan.k)) return
  if (!slot.dataset.original) slot.dataset.original = slot.innerHTML || ' '
  slot.innerHTML = plan.danger.length
    ? '<strong class="aimRisk">Dangerous · ' + plan.danger.map(t => t.name).join(', ') + '</strong>'
    : slot.dataset.original
}
function hoverAim(p) {
  const tip = $('tip')
  canvas.style.cursor = 'crosshair'
  if (planned.p || !p) {
    if (preview) {
      preview = ruler = null
      syncAimWarning(planned)
      paint()
    }
    tip.hidden = true
    return
  }
  if (preview?.p?.x === p.x && preview.p.y === p.y) return
  preview = aimPlan(turnPiece(), skill, p, aims)
  syncAimWarning(preview)
  if (aiming() && !fixedAim(skill)) inspectShot(turnPiece(), preview.target || p, preview.point || p)
  paint()
}
function paintAim(c, plan) {
  const { cells, danger } = plan
  c.save()
  const filled = new Set(cells.map((p) => key(p.x, p.y)))
  for (const p of cells) {
    const [x, y] = center(p),
      risk = danger.some((t) => range(t, p) === 0)
    c.fillStyle = risk ? '#ff104d4a' : at(p.x, p.y) ? '#ffad1f2e' : '#ffad1f66'
    c.fillRect(x - 0.49, y - 0.49, 0.98, 0.98)
    c.strokeStyle = risk ? '#ff7195' : '#ffdc78'
    c.lineWidth = 0.032
    c.strokeRect(x - 0.474, y - 0.474, 0.948, 0.948)
    c.beginPath()
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      if (!risk && filled.has(key(p.x + dx, p.y + dy)) && roomIndex(p.x + dx, p.y + dy) === roomIndex(p.x, p.y))
        continue
      c.moveTo(x + (dx - dy) * 0.474, y + (dy + dx) * 0.474)
      c.lineTo(x + (dx + dy) * 0.474, y + (dy - dx) * 0.474)
    }
    c.strokeStyle = '#391827'
    c.lineWidth = 0.115
    c.stroke()
    c.strokeStyle = risk ? '#ff3869' : '#ffe57b'
    c.lineWidth = 0.073
    c.stroke()
  }
  c.restore()
}
function paintAimMarkers(c, plan) {
  c.save()
  for (const t of plan.danger) {
    const [x, y] = center(t),
      d = t.n === 2 ? 0.76 : 0.35
    c.beginPath()
    c.arc(x - d, y - d, 0.218, 0, Math.PI * 2)
    c.fillStyle = '#bc0030'
    c.fill()
    c.lineWidth = 0.038
    c.strokeStyle = '#fff4d2'
    c.stroke()
    c.font = 'bold .34px sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#fff'
    c.fillText('!', x - d, y - d + 0.013)
  }
  c.restore()
}
function paintAimTile(c, plan) {
  c.save()
  if (plan.p && !selfAim(plan.k)) {
    const [x, y] = center(plan.p)
    c.beginPath()
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        c.moveTo(x + i * 0.21, y + j * 0.49)
        c.lineTo(x + i * 0.49, y + j * 0.49)
        c.lineTo(x + i * 0.49, y + j * 0.21)
      }
    c.lineJoin = 'round'
    c.strokeStyle = '#09142f'
    c.lineWidth = 0.17
    c.stroke()
    c.strokeStyle = plan.target ? '#fff' : '#ff8594'
    c.lineWidth = 0.093
    c.stroke()
  }
  c.restore()
}
