const $ = (id) => document.getElementById(id),
  canvas = $('board'),
  ctx = canvas.getContext('2d')
const images = {},
  camera = { x: 0, y: 0, z: 1 },
  finger = new Map()
let W,
  H,
  scale,
  offX,
  offY,
  queued,
  drag,
  hover,
  selected,
  foe,
  skill,
  spawnType,
  undo,
  preview,
  options = [],
  aims = [],
  moving = new Map(),
  aiTimer
// The board needs only the in-play figures and rooms. Delay image decoding
// until a tile is visible or this client needs the 2D fallback.
function boardImage(k){
  if(!images[k]&&ART[k]){
    const im=images[k]=new Image()
    im.onload=paint
    im.src=ART[k]
  }
  return images[k]
}
function paint() {
  if (!queued)
    queued = requestAnimationFrame(() => {
      queued = null
      if (g && W) draw()
    })
}
const worldX = (x) => x + Math.floor(x / 12) + 1,
  worldY = (y) => y + Math.floor(y / 12) + 1
function center(p, n = p.n || 1) {
  return [(worldX(p.x) + worldX(p.x + n - 1)) * 0.5, (worldY(p.y) + worldY(p.y + n - 1)) * 0.5]
}
function cameraTo(x, y, z) {
  camera.focusRoom = null
  camera.x = x
  camera.y = y
  camera.z = z
  paint()
}
const tileCount = () => g.setup.team.length
// Extend the art under the portraits, but frame rooms and models in the unobstructed area.
const boardHeight = () => Math.max(1, H - $('rail').offsetHeight)
function roomView(i = 0) {
  const z = Math.min((boardHeight() - 18) / 13, (W - 16) / 13)
  const { col, row } = roomPos(i)
  cameraTo(col * 13 + 6.5, row * 13 + 6.5, z)
  camera.focusRoom = i
}
const mapW = () => (width() * 13) / 12,
  mapH = () => (height() * 13) / 12
function fitAll() {
  const { w, h } = tableBounds()
  cameraTo(w / 2, h / 2, Math.min((W - 16) / w, (boardHeight() - 16) / h))
}
let startPulseUntil = 0
function focusStart(pulse = true) {
  if (!g.start) return
  const [x,y] = center(g.start)
  cameraTo(x,y,Math.max(1,Math.min(W,boardHeight()) / 8.5))
  startPulseUntil = pulse ? performance.now() + 1500 : 0
}
function framePlacement() {
  if (!isPocket() || tutorial.active || g.phase !== 'layout') return
  startPulseUntil = 0
  if (!g.muster && g.start && ['heroes','ready'].includes(g.place)) return focusStart(false)
  const legal = placementOptions()
  if (!legal.length) return
  const current = legal.find(p => roomOf(p) === camera.focusRoom)
  roomView(roomOf(current || legal[0]))
}
function frameUnit(a) {
  if(!a || !W || !boardHeight()) return
  const [x, y] = center(a)
  const phone = isPocket() && !tutorial.active
  const z = Math.min(W-16,boardHeight()-16) / (phone ? 10 : 13)
  if (phone && (camera.z < z || camera.focusRoom != null) ||
      x * scale + offX < scale || x * scale + offX > W - scale ||
      y * scale + offY < scale || y * scale + offY > boardHeight() - scale)
    cameraTo(x, y, Math.max(camera.z,z))
}
function sizeBoard() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const was = !!W && (Math.abs(W - canvas.clientWidth) > 40 || Math.abs(H - canvas.clientHeight) > 35)
  const whole =
    scale && Math.abs(camera.z - Math.min((W - 16) / tableBounds().w, (boardHeight() - 16) / tableBounds().h)) < 0.05
  W = canvas.clientWidth
  H = canvas.clientHeight
  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (!scale || camera.z === 1) fitAll()
  else if (was && camera.focusRoom != null && isPocket() && W > 40 && H > 40) roomView(camera.focusRoom)
  else if (was && whole) fitAll()
  if (tutorial.active) tutorial.frame()
  paint()
}
function zoom(z, x = W / 2, y = boardHeight() / 2) {
  const ns = Math.min(160, Math.max(Math.min(W / tableBounds().w, boardHeight() / tableBounds().h) * 0.93, z))
  cameraTo(camera.x + (x - W / 2) * (1 / scale - 1 / ns), camera.y + (y - boardHeight() / 2) * (1 / scale - 1 / ns), ns)
}
// Cache gray sprites for the flat board. Some tablet canvases ignore context.filter.
const graySprites = new WeakMap()
function flatPiece(pic, spent) {
  if (!spent) return pic
  if (!graySprites.has(pic)) {
    const cv = canvasOf(pic.naturalWidth, pic.naturalHeight),
      p = cv.getContext('2d')
    p.drawImage(pic, 0, 0)
    const pixels = p.getImageData(0, 0, cv.width, cv.height),
      d = pixels.data
    for (let i = 0; i < d.length; i += 4)
      d[i] = d[i + 1] = d[i + 2] = 0.86 * (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722)
    p.putImageData(pixels, 0, 0)
    graySprites.set(pic, cv)
  }
  return graySprites.get(pic)
}
// Common to the 3D board and the low-power, flat fallback.
function spawnMarker(c, target) {
  c.save()
  c.lineJoin = 'round'
  c.strokeStyle = '#301322'
  c.lineWidth = 0.1
  c.strokeRect(-0.446, -0.446, 0.892, 0.892)
  c.strokeStyle = target ? '#ff7052' : '#ffce56'
  c.lineWidth = Math.max(0.04, 1.3 / scale)
  c.strokeRect(-0.446, -0.446, 0.892, 0.892)
  if (scale < 18) {
    c.fillStyle = '#371832'
    c.fillRect(-0.412, -0.412, 0.824, 0.824)
  } else {
    c.translate(-0.29, -0.285)
    c.scale(Math.max(0.42, Math.min(0.67, 16 / scale)), Math.max(0.42, Math.min(0.67, 16 / scale)))
  }
  c.beginPath()
  c.moveTo(0, -0.49)
  c.lineTo(0.47, -0.4)
  c.lineTo(0.47, 0.24)
  c.lineTo(0, 0.5)
  c.lineTo(-0.47, 0.24)
  c.lineTo(-0.47, -0.4)
  c.closePath()
  c.fillStyle = '#ffcf55'
  c.fill()
  c.strokeStyle = '#38132a'
  c.lineWidth = 0.07
  c.stroke()
  c.fillStyle = '#38142a'
  c.beginPath()
  for (const [x, y] of [
    [-0.34, -0.295],
    [-0.18, -0.295],
    [-0.18, -0.16],
    [-0.075, -0.16],
    [-0.075, -0.295],
    [0.075, -0.295],
    [0.075, -0.16],
    [0.18, -0.16],
    [0.18, -0.295],
    [0.34, -0.295],
    [0.34, -0.065],
    [0.235, 0.008],
    [0.29, 0.272],
    [0.065, 0.272],
    [0.065, 0.09],
    [-0.065, 0.09],
    [-0.065, 0.272],
    [-0.29, 0.272],
    [-0.235, 0.008],
    [-0.34, -0.065]
  ])
    c.lineTo(x, y)
  c.closePath()
  c.fill()
  c.restore()
}
function boardCircle(c, x, y, r) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
}
function draw() {
  if (homeOpen && !tutorial.active) return
  scale = camera.z
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  const xlimit = W / scale / 2,
    ylimit = boardHeight() / scale / 2,
    { w, h, col, row } = tableBounds()
  camera.x = clamp(camera.x, Math.min(w / 2, xlimit - 0.2), w - Math.min(w / 2, xlimit - 0.2))
  camera.y = clamp(camera.y, Math.min(h / 2, ylimit - 0.2), h - Math.min(h / 2, ylimit - 0.2))
  offX = W / 2 - camera.x * scale
  offY = (ylimit - camera.y) * scale
  moveTracker(col, row)
  if (!rangeView && mouse4 && aiming() && !modal.open && $('fight').hidden) {
    const id = [mouse4.clientX, mouse4.clientY, offX, offY, scale, skill, turnPiece().id].join()
    if (id !== mouse4Key) {
      mouse4Key = id
      pick(mouse4)
    }
  } else mouse4Key = ''
  // Ground paint goes through the floor camera. Only labels go on top of the figures.
  const c = boardFallback ? ctx : groundInk()
  c.clearRect(0, 0, W, H)
  c.save()
  c.translate(offX, offY)
  c.scale(scale, scale)
  if (boardFallback)
    for (let i = 0; i < tileCount(); i++) {
      const { id, r } = g.setup.rooms[i]
      if (!boardImage(id)?.naturalWidth) continue
      c.save()
      c.translate(roomPos(i).col * 13 + 6.5, roomPos(i).row * 13 + 6.5)
      c.rotate((r * Math.PI) / 2)
      c.fillStyle = '#02091c'
      c.shadowBlur = 22
      c.shadowColor = '#000'
      c.fillRect(-6.5, -6.5, 13, 13)
      c.shadowBlur = 0
      c.drawImage(images[id], -6.5, -6.5, 13, 13)
      c.fillStyle = 'rgba(0,8,21,.1)'
      c.fillRect(-6.5, -6.5, 13, 13)
      c.lineWidth = 1 / scale
      c.strokeStyle = '#ebc578aa'
      c.strokeRect(-6.5, -6.5, 13, 13)
      c.restore()
    }
  exits(c)
  drawStart(c)
  drawDanger(c)
  for(const trap of g.traps||[])for(const p of trap.cells){
    const [x,y]=center(p,1)
    c.save();c.fillStyle='#ee382358';c.fillRect(x-.49,y-.49,.98,.98);c.restore()
  }
  for(const pair of g.passages||[])for(const p of pair){
    const [x,y]=center(p,1)
    c.save();c.fillStyle='#49f3ff';c.textAlign='center';c.font='bold .65px sans-serif';c.fillText('◆',x,y+.21);c.restore()
  }
  for(const p of g.tokens||[]){
    const [x,y]=center(p,1)
    c.save()
    c.translate(x-.19,y-.21)
    c.fillStyle='#341641';c.strokeStyle=p.type==='coin'?'#ffd761':'#91dcff';c.lineWidth=.045
    c.beginPath();c.arc(0,0,.31,0,Math.PI*2);c.fill();c.stroke()
    c.fillStyle=c.strokeStyle
    c.font='bold 0.4px sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillText(({coin:'♛',skull:'☠',potion:'✦',key:'⚿'})[p.type]||'◆',0,.012)
    c.restore()
  }
  for(const p of g.bones||[]){
    const [x,y]=center(p,1)
    c.save()
    c.translate(x,y)
    c.fillStyle='#341c4e'
    c.strokeStyle='#cab2ff'
    c.lineWidth=.038
    c.beginPath();c.arc(0,0,.39,0,Math.PI*2);c.fill();c.stroke()
    c.lineCap='round';c.strokeStyle='#fff3cc';c.lineWidth=.093
    for(const d of [1,-1]){
      c.beginPath();c.moveTo(-.18,-.19*d);c.lineTo(.18,.19*d);c.stroke()
      for(const s of [-1,1]){
        c.beginPath();c.moveTo(s*.148,s*.237*d);c.lineTo(s*.23,s*.147*d);c.stroke()
      }
    }
    c.restore()
  }
  if (boardFallback) {
    c.fillStyle = 'rgba(70,154,255,.18)'
    for (const [x, y] of haloSquares()) c.fillRect(x - 0.49, y - 0.49, 0.98, 0.98)
  }
  if (!rangeView)
    for (const p of options) {
      const [x, y] = center(p, 1),
        is = hover === p,
        flame = tileAt(p.x, p.y) === '*'
      const placing = g.phase==='layout'||g.phase==='spawn'||g.muster
      c.fillStyle = is ? '#fbcd58aa' : placing ? '#00dfff58' : flame ? '#ff7a333d' : '#1ccaff38'
      c.strokeStyle = is ? '#ffe798' : placing ? '#87eeff' : flame ? '#ffa035' : '#6ae7ffba'
      c.lineWidth = placing ? .055 : .035
      c.fillRect(x - 0.45, y - 0.45, 0.9, 0.9)
      c.strokeRect(x - 0.45, y - 0.45, 0.9, 0.9)
    }
  if (currentControl()) {
    const b = $id(currentControl().id),
      [x, y] = center(b)
    c.strokeStyle = '#ffcf6b'
    c.lineWidth = 0.067
    boardCircle(c, x, y, b.n * 0.5)
    c.stroke()
  }
  startRoute(c)
  const baseWidth = g.muster ? cards[g.muster.type].n : currentControl()
    ? $id(currentControl().id).n
    : bossTurn()
      ? bossPiece().n
      : skill === 'shift'
        ? cards[shiftTarget(turnPiece())].n
        : g.phase === 'spawn'
          ? cards[spawnType]?.n
          : g.phase === 'layout'
            ? cards[g.queue?.[g.put]]?.n
            : g.warp
              ? $id(g.warp)?.n
              : turnPiece()?.n
  if (hover && (baseWidth === 2 || skill === 'shift')) {
    c.fillStyle = '#ffe49066'
    c.strokeStyle = '#fff1ac'
    c.lineWidth = 0.055
    for (const p of footprint({ x: hover.x, y: hover.y, n: baseWidth })) {
      const [x, y] = center(p)
      c.fillRect(x - 0.493, y - 0.493, 0.986, 0.986)
      c.strokeRect(x - 0.473, y - 0.473, 0.946, 0.946)
    }
  }
  const mover = currentControl() ? $id(currentControl().id) : turnPiece()
  if (hover?.path && mover) {
    c.beginPath()
    c.moveTo(...center(mover))
    for (const p of hover.path) c.lineTo(...center(p, mover.n))
    c.strokeStyle = '#fff0a7'
    c.lineWidth = 0.073
    c.lineJoin = 'round'
    c.stroke()
  }
  if (rangeView) paintRange(c, rangeView)
  else if (planned) paintAim(c, preview || planned)
  const pair = scouting && g.phase === 'order' ? g.lastRoll : null
  const active = pinnedHero || turnPiece()?.id,
    avail = g.phase === 'play' && !active && !autoSide() ? available() : []
  const figures = []
  for (const a of live()) {
    const [x, y] = center(a),
      target = !rangeView && aims.includes(a),
      chosen = rangeView
        ? rangeView.u === a
        : active === a.id ||
          (!active && (a.id === (pair?.heroId ?? selected) || a.id === (pair?.foeId ?? foe)))
    const rim = a.site ? '#ff9f56' : a.side === 'C' ? '#fd6668' : a.side === 'H' ? '#74e7ff' : '#fbe09a',
      r = a.n === 2 ? 0.9 : 0.452
    if (
      x * scale + offX < -scale ||
      x * scale + offX > W + scale ||
      y * scale + offY < -scale ||
      y * scale + offY > H + 3 * scale
    )
      continue
    figures.push({ a, x, y, r, rim, spent: turnState(a) === 'spent' })
    c.save()
    c.translate(x, y)
    const glow = rangeView
      ? null
      : target
        ? a.side === turnPiece()?.side
          ? '#93ffb6'
          : '#ff5942'
        : chosen
          ? '#ffd15d'
          : avail.includes(a)
            ? rim
            : null
    if (glow) {
      c.shadowColor = glow
      c.shadowBlur = 11
      boardCircle(c, 0, 0, a.n === 2 ? 0.995 : r + 0.062)
      c.strokeStyle = glow
      c.lineWidth = chosen || target ? 0.055 : 0.033
      c.stroke()
      c.shadowBlur = 0
      if ((target || chosen) && boardFallback) {
        c.beginPath()
        c.moveTo(-0.14, -r - 0.29)
        c.lineTo(0.14, -r - 0.29)
        c.lineTo(0, -r - 0.11)
        c.closePath()
        c.fillStyle = glow
        c.fill()
      }
    }
    if (boardFallback) {
      boardCircle(c, 0, 0, r)
      c.fillStyle = '#061326'
      c.shadowColor = '#000'
      c.shadowBlur = 4
      c.fill()
      c.shadowBlur = 0
      c.lineWidth = 0.047
      c.strokeStyle = chosen ? '#ffe99e' : rim
      c.stroke()
    } else if (!a.site && a.n === 1 && !chosen && !target) {
      c.beginPath()
      c.ellipse(0, r * 0.7, r * 0.85, r * 0.32, 0, 0, Math.PI)
      c.lineWidth = 0.049
      c.strokeStyle = rim
      c.stroke()
    }
    if (moving.has(key(a.x, a.y)) || a.n === 2) {
      for (const p of footprint(a)) {
        if (!moving.has(key(p.x, p.y))) continue
        const [u, v] = center(p)
        boardCircle(c, u - x, v - y, 0.098)
        c.fillStyle = '#a3fcff'
        c.fill()
      }
    }
    if (a.site) spawnMarker(c, target)
    c.restore()
  }
  if (tutorial.active) tutorial.paintFloor(c)
  if (rangeView) markRange(c, rangeView)
  else if (planned) paintAimTile(c, preview || planned)
  if (boardFallback) {
    // Blit sprites in depth order after every ring, including towers and range.
    figures.sort((u, v) => u.y - v.y)
    for (const { a, x, y, r, spent } of figures) {
      c.save()
      c.translate(x, y)
      const mini = boardImage('figure-' + miniatureFor(a))
      if (mini?.naturalWidth) {
        c.save()
        c.shadowColor = '#000'
        c.shadowBlur = 4
        c.drawImage(
          flatPiece(mini, spent),
          -r * 1.091,
          -r * (a.site ? 1.65 : 1.26),
          r * 2.182,
          r * (a.site ? 2.55 : 2.182)
        )
        c.restore()
      } else {
        const im = boardImage(a.type)
        c.save()
        boardCircle(c, 0, 0, r - 0.045)
        c.clip()
        if (im?.naturalWidth) c.drawImage(flatPiece(im, spent), 0.05 - r, 0.05 - r, r * 2 - 0.1, r * 2 - 0.1)
        c.restore()
      }
      c.restore()
    }
  }
  c.restore()
  if (!boardFallback) {
    updateWorld(c.canvas)
    if (boardFallback) return paint()
    ctx.clearRect(0, 0, W, H)
  }
  drawLabels(ctx, figures)
}
// Keep the normal lower-right badge unless it would cover another face.
// Evaluate in board units so panning doesn't change the preferred corner.
function healthAnchor(a, x, y, r, q, spent, figures, used) {
  const d = r * 0.68,
    side = r * 0.96
  const spots = [
    [d, d],
    [-d, d],
    [side, 0],
    [-side, 0],
    [-side, -d],
    [side, -d]
  ]
  let best = spots[0],
    cost = Infinity
  for (const spot of spots) {
    const [dx, dy] = spot,
      u = x + dx,
      v = y + dy
    let penalty = 0
    if (spent && Math.hypot(dx - d, dy + d) < q * 2.05) penalty += 8
    if (dx < 0 && a.bad.length) penalty += 5
    if (a.site && dx < 0 && dy < 0) penalty += 5
    if (used.some(([px, py, radius]) => Math.hypot(u - px, v - py) < radius + q)) penalty += 8
    for (const f of figures) {
      if (f.a === a || f.a.side === 'N' || Math.abs(f.x - u) > 1.4 || Math.abs(f.y - v) > 2.4) continue
      const large = f.a.n === 2
      const headY = f.y - (boardFallback ? 0.13 * f.a.n : large ? 1 : f.a.site ? 0.47 : 0.37)
      const radius = large ? 0.79 : 0.32
      penalty += Math.max(0, radius + q - Math.hypot(u - f.x, v - headY)) * 20
    }
    if (penalty < cost) {
      best = spot
      cost = penalty
    }
    if (!cost) break
  }
  return best
}
// Keep hit areas in board coordinates alongside the exact shapes painted
// this frame, including health badges moved to avoid neighboring labels.
const labelHits = []
function labelNote(e) {
  if (!labelHits.length) return
  const rect=canvas.getBoundingClientRect()
  const x=(e.clientX-rect.left-offX)/scale, y=(e.clientY-rect.top-offY)/scale
  const hit=labelHits.findLast(b=>Math.abs(x-b.x)<=b.r && Math.abs(y-b.y)<=b.r)
  if(!hit)return
  const u=hit.unit
  if (hit.effect) return hit.effect+' · '+(afflict[hit.effect]||boonText[hit.effect]||u.name)
  return u.name+' · '+turnText(u)+' · '+u.hp+'/'+u.max+' HP'+(u.side==='H'?' · '+u.pot+'/'+u.cap+' potions':'')
}
function drawLabels(c, figures) {
  labelHits.length=0
  c.save()
  c.translate(offX, offY)
  c.scale(scale, scale)
  if (g.start && startPulseUntil>performance.now()) {
    const [x,y] = center(g.start)
    const t = (startPulseUntil-performance.now())/1500
    c.save()
    c.strokeStyle='#ffe274'
    c.shadowBlur=4
    c.shadowColor='#260d22'
    c.lineWidth=.095
    boardCircle(c,x,y,.68+.42*((1-t)*3%1))
    c.stroke()
    c.restore()
    paint()
  }
  if(startCandidate) {
    const [x,y]=center(startCandidate)
    c.save()
    c.fillStyle='#ffd44999'
    c.fillRect(x-.5,y-.5,1,1)
    c.strokeStyle='#39203c'
    c.lineWidth=.16
    c.strokeRect(x-.48,y-.48,.96,.96)
    c.strokeStyle='#fff4a2'
    c.lineWidth=.085
    c.strokeRect(x-.48,y-.48,.96,.96)
    c.translate(x,y)
    c.strokeStyle='#fff9a9'
    c.lineWidth=Math.max(.08,2/scale)
    const radius=Math.max(.86,19/scale)
    for(let i=0;i<4;i++){
      c.beginPath()
      c.moveTo(-radius,-radius+.41*radius)
      c.lineTo(-radius,-radius)
      c.lineTo(-radius+.41*radius,-radius)
      c.stroke()
      c.rotate(Math.PI/2)
    }
    c.restore()
  }
  const used = []
  for (const { a, x, y, r, rim, spent } of figures) {
    c.save()
    c.translate(x, y)
    const conditions = visibleConditions(a),
      q = Math.min(conditions.length > 4 ? 0.215 : 0.3, Math.max(0.173, 7 / scale))
    if (a.side !== 'N' && scale >= (a.site ? 18 : 15)) {
      const [hx, hy] = healthAnchor(a, x, y, r, q, spent, figures, used)
      used.push([x + hx, y + hy, q])
      labelHits.push({x:x+hx,y:y+hy,r:q,unit:a})
      if(spent)labelHits.push({x:x+r*.68,y:y-r*.68,r:q,unit:a})
      boardCircle(c, hx, hy, q)
      c.fillStyle = a.side === 'H' ? '#0e3a61' : '#681d31'
      c.fill()
      c.strokeStyle = rim
      c.lineWidth = 0.023
      c.stroke()
      c.fillStyle = '#fff'
      c.font = 'bold ' + q * 1.53 + 'px Arial'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(a.hp, hx, hy + q * 0.05)

      if (spent) {
        c.save()
        c.translate(r * 0.68, -r * 0.68)
        boardCircle(c, 0, 0, q)
        c.fillStyle = '#262f42'
        c.fill()
        c.strokeStyle = '#e3edff'
        c.lineWidth = 0.025
        c.stroke()
        c.beginPath()
        c.moveTo(-q * 0.53, 0)
        c.lineTo(-q * 0.12, q * 0.4)
        c.lineTo(q * 0.55, -q * 0.41)
        c.strokeStyle = '#fff'
        c.lineWidth = q * 0.32
        c.lineJoin = c.lineCap = 'round'
        c.stroke()
        c.restore()
      }
    }
    if (conditions.length) {
      for(const item of counterLayout(a,q,conditions)) {
        const r=item.size/2
        labelHits.push({x:x+item.x+r,y:y+item.y+r,r,unit:a,effect:item.s})
      }
      drawCounters(c, a, q, conditions)
    }
    c.restore()
  }
  if (ruler) drawSight(c)
  if (!rangeView && planned) paintAimMarkers(c, preview || planned)
  c.restore()
}
function tilePoint(e) {
  const rect = canvas.getBoundingClientRect(),
    x = (e.clientX - rect.left - offX) / scale,
    y = (e.clientY - rect.top - offY) / scale
  const tx = Math.floor(x / 13),
    ty = Math.floor(y / 13),
    X = tx * 12 + Math.floor(x - tx * 13 - 0.5),
    Y = ty * 12 + Math.floor(y - ty * 13 - 0.5)
  const gapX = x % 13 < 0.5 || x % 13 >= 12.5,
    gapY = y % 13 < 0.5 || y % 13 >= 12.5
  if (!gapX && !gapY) return { x: X, y: Y, valid: roomIndex(X, Y) >= 0 }

  // A 2×2 base can straddle the one-square visual gap between rooms.
  // Only its circular base bridges the gap. Return a real occupied square
  // so the normal targeting rules still check range, cover and line of sight.
  if (gapX !== gapY) {
    for (const model of g.units) {
      if (model.hp <= 0 || model.n !== 2 || (gapX ? model.x : model.y) % 12 !== 11) continue
      const [cx, cy] = center(model)
      if (Math.hypot(x - cx, y - cy) > 1) continue
      const col = model.x + Number(x >= cx), row = model.y + Number(y >= cy)
      return { x: col, y: row, valid: roomIndex(col, row) >= 0 }
    }
  }
  return { x: X, y: Y, valid: false }
}
let mouse4,
  mouse4Key = ''
function aiming() {
  return skill && turnPiece() && canAim(turnPiece(), skill)
}
function placementBlock(x,y) {
  if (g.muster) return 'Outside this monster’s legal spawn squares'
  if (g.place==='sites' && sites().some(u=>roomOf(u)===roomIndex(x,y))) return 'This room already has a spawning point'
  if (g.place==='chests' && live().some(u=>u.type==='chest' && roomOf(u)===roomIndex(x,y))) return 'This room already has a chest'
  if (!floor(x,y)) return 'Blocked terrain'
  if (at(x,y)) return 'Occupied square'
  if (g.place==='start') return 'Outside the available entrance area'
  return placementText()
}
function pick(e, click = false) {
  if (tutorial.active) {
    if (click) return tutorial.pick(tilePoint(e))
  }
  if (rangeView) {
    const { x, y, valid } = tilePoint(e)
    canvas.style.cursor = valid ? 'crosshair' : 'grab'
    if (click && valid) checkRangeSquare({ x, y })
    else if (valid) mapTip(e, (at(x,y)?.name||rangeView.u.name)+' · '+rangeHint(rangeView,{x,y}), 'hero')
    else $('tip').hidden=true
    return
  }
  const mat = $('trackerTile').getBoundingClientRect()
  if (e.clientX >= mat.left && e.clientY >= mat.top && e.clientX < mat.right && e.clientY < mat.bottom) {
    clearHover()
    canvas.style.cursor = 'zoom-in'
    if (click) tracker()
    else hoverTracker(e)
    return
  }
  const { x, y, valid } = tilePoint(e),
    a = valid ? at(x, y) : null,
    p = valid && moving.get(key(x, y))
  if (click) {
    if (valid) tap(a, p, { x, y })
    return
  }
  mouse4 = e
  if (planned) {
    hoverAim(valid ? { x, y } : null)
    if (!valid) return
    const plan = preview || planned
    const inside = plan.cells.some(p=>p.x===x && p.y===y)
    const note = a ? a.name+' · '+a.hp+'/'+a.max+' HP' : (floor(x,y)?'Floor':'Wall')
    return mapTip(e, note+' · '+actions[planned.k][0]+' · '+(inside?'In area':ruler?.caption||'Outside area'),inside?'earth':'hero')
  }
  if (aiming() && valid) inspectShot(turnPiece(), a || { x, y }, { x, y })
  else if (ruler) {
    ruler = null
    paint()
  }
  if (hover !== p) {
    hover = p
    paint()
  }
  canvas.style.cursor = aiming() ? 'crosshair' : a || p ? 'pointer' : 'grab'
  if (valid && inspectablePile({x,y})) {
    canvas.style.cursor='pointer'
    return mapTip(e,'Bone Pile · '+pileHelp+' '+stompHelp,'earth')
  }
  const badge=labelNote(e)
  if(badge && !ruler) return mapTip(e,badge,a?.side==='C'?'enemy':'hero')
  const tip = $('tip'),
    danger = valid && dangerAt(x, y),
    terrain = valid && forestEffects[tileAt(x, y)]
  if (!valid) {tip.hidden=true;return}
  if (!ruler && !a && !p && !danger && !terrain && !['*','~'].includes(tileAt(x,y))) {
    const onStart = g.start && x===g.start.x && y===g.start.y
    const label = onStart ? 'START' : floor(x,y) ? 'Floor' : 'Wall · Blocks movement and sight'
    const blocked = g.phase==='layout' && g.place!=='ready' ? ' · '+placementBlock(x,y) : ''
    return mapTip(e,label+' · Room '+(roomIndex(x,y)+1)+blocked,'earth')
  }
  tip.textContent = ruler
    ? (a?.name || tileName(g.setup.rooms[roomIndex(x, y)].id)) + ' · ' + ruler.caption
    : a?.type === 'chest'
      ? 'Treasure · ' + chestHint(turnPiece(), a)
      : p && skill === 'shift'
        ? 'Shapeshift here'
        : a
          ? a.name +
            (a.site ? ' · Fixed spawning point' : '') +
            ' · ' +
            a.n +
            '×' +
            a.n +
            (a.side === 'N' ? '' : '  ·  ' + a.hp + '/' + a.max + ' HP') +
            (a.side==='H' ? ' · '+a.pot+'/'+a.cap+' potions' : '') +
            (a.bad.length ? '  ·  ' + a.bad.join(', ') : '')
          : !p
            ? tileAt(x, y) === '*'
              ? 'Lava · 2 Speed · Fire'
              : terrain?.[0] || 'Difficult terrain · 2 Speed'
            : p.cost
              ? (flying(turnPiece()) ? 'Fly ' : 'Move ') +
                p.cost +
                (p.path.some((t) => onLava(turnPiece(), t)) ? ' • Lava' : '') +
                (crossesBramble(turnPiece(), p.path) ? ' • Poison' : '')
              : g.place === 'start' && g.phase === 'layout'
                ? 'START · ' + p.d + ' from hallway'
                : 'Place '+(placementName()||'here')+' · Room '+(roomIndex(x,y)+1)
  if (danger && !ruler) {
    const base = a || p || terrain || ['*', '~'].includes(tileAt(x, y)) ? tip.textContent + ' · ' : ''
    tip.textContent =
      base +
      (danger === 'star'
        ? 'Born of Fire · Heroes catch Fire on entry'
        : 'Jagged Earth · Difficult terrain for heroes') +
      (turnPiece()?.side === 'H' && (flying(turnPiece()) || (danger === 'star' && immune(turnPiece(), 'Fire')))
        ? ' · Immune'
        : '')
  }
  mapTip(e, tip.textContent, a?.side === 'C' ? 'enemy' : danger ? 'earth' : 'hero')
}
function clearHover() {
  canvas.style.cursor = aiming() ? 'crosshair' : 'grab'
  ruler = null
  preview = null
  $('tip').hidden = true
  hover = null
  paint()
}
const span = () => {
  const [a, b] = [...finger.values()]
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0) return
  canvas.setPointerCapture(e.pointerId)
  finger.set(e.pointerId, { x: e.clientX, y: e.clientY })
  drag = {
    x: e.clientX,
    y: e.clientY,
    cx: camera.x,
    cy: camera.y,
    dist: span(),
    z: scale,
    moved: finger.size > 1
  }
  if (!aiming()) clearHover()
}
canvas.onpointermove = (e) => {
  if (!finger.has(e.pointerId) || !drag) {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') pick(e)
    return
  }
  finger.set(e.pointerId, { x: e.clientX, y: e.clientY })
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (finger.size === 2 && drag.dist) {
    zoom((drag.z * span()) / drag.dist)
    return
  }
  if (Math.hypot(dx, dy) > 4 || drag.moved) {
    drag.moved = true
    cameraTo(drag.cx - dx / scale, drag.cy - dy / scale, scale)
    mouse4 = e
  }
}
canvas.onpointerup = (e) => {
  finger.delete(e.pointerId)
  if (drag && !drag.moved) pick(e, true)
  drag = null
}
// The board acts on pointerup. On touchscreens the following compatibility
// click can land on a control that just opened under the finger. Cancel
// only the board's touch event so the next deliberate tap works immediately.
canvas.addEventListener(
  'touchend',
  (e) => {
    if (e.cancelable) e.preventDefault()
  },
  { passive: false }
)
canvas.onpointercancel = (e) => {
  finger.delete(e.pointerId)
  drag = null
}
canvas.onpointerleave = () => {
  mouse4 = null
  clearHover()
}
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    mouse4 = e
    if (!aiming()) clearHover()
    zoom(scale * Math.exp(-e.deltaY * 0.0014), e.offsetX, e.offsetY)
  },
  { passive: false }
)
// Size the backing bitmap outside layout, especially when rotating the iPad.
let boardResizeFrame
new ResizeObserver(() => {
  if (boardResizeFrame) return
  boardResizeFrame = requestAnimationFrame(() => {
    boardResizeFrame = null
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (
      W !== canvas.clientWidth ||
      H !== canvas.clientHeight ||
      canvas.width !== Math.round(W * dpr) ||
      canvas.height !== Math.round(H * dpr)
    )
      sizeBoard()
  })
}).observe(canvas)
