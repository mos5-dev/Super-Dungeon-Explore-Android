// Geometry and floor patterns use the same grid as the rules engine.
function canvasOf(w, h = w) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
function floorArt(id, r = 0, room = -1, total = 1) {
  const unit = room < 0 ? 36 : 92,
    cv = canvasOf(unit * 13),
    p = cv.getContext('2d')
  let seed = id * 937,
    random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  p.scale(unit, unit)
  p.fillStyle = '#101126'
  p.fillRect(0, 0, 13, 13)
  const fire = rooms[id].some((row) => row.includes('*')),
    palace = [3331, 3347, 3357].includes(id),
    vault = id === 3320
  const gems = ['#4dd2ff', '#aa6bff', '#50f789', '#ffdd3d', '#ff4061']
  p.fillStyle = fire ? '#291320' : '#131527'
  p.fillRect(0.12, 0.12, 12.76, 12.76)
  p.strokeStyle = '#a47d52'
  p.lineWidth = 0.033
  p.strokeRect(0.09, 0.09, 12.82, 12.82)
  const fill = (color, x, y, w, h) => {
    p.fillStyle = color
    p.fillRect(x, y, w, h)
  }
  const poly = (color, points) => {
    p.fillStyle = color
    p.beginPath()
    for (let pt of points) p.lineTo(...pt)
    p.closePath()
    p.fill()
  }
  const halo = (x, y, d, c) => {
    const light = p.createRadialGradient(x, y, 0, x, y, d)
    light.addColorStop(0, c)
    light.addColorStop(1, '#00000000')
    fill(light, x - d, y - d, d * 2, d * 2)
  }
  p.save()
  p.translate(6.5, 6.5)
  p.rotate((Math.PI * r) / 2)
  p.translate(-6.5, -6.5)
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 12; x++) {
      const ch = rooms[id][y][x]
      p.save()
      p.translate(x + 0.5, y + 0.5)
      const level = random() * 5 + ((x + y) % 2) * 2.75
      if (ch === '#') {
        const wall = (i, j) => rooms[id][j]?.[i] === '#'
        const hue = palace ? 16 : vault ? 22 : fire ? 350 : 222,
          face = palace || vault ? 18 : fire ? 12 : 11
        fill('#070915', 0, 0, 1, 1)
        for (let k = 0; k < 3; k++) {
          const yy = k / 3,
            cuts = (k + y) % 2 ? [0, 0.46 + random() * 0.1, 1] : [0, 1]
          for (let j = 1; j < cuts.length; j++) {
            const x0 = cuts[j - 1] + 0.012,
              w = cuts[j] - cuts[j - 1] - 0.024,
              r = random() * 5
            const col = (v) => 'hsl(' + hue + ' 25% ' + (face + v + r) + '%)'
            const grad = p.createLinearGradient(0, yy, 0, yy + 0.29)
            grad.addColorStop(0, col(11))
            grad.addColorStop(0.4, col(6))
            grad.addColorStop(1, col(-2))
            fill(grad, x0, yy + 0.018, w, 0.29)
            fill(col(23), x0 + 0.02, yy + 0.018, w - 0.04, 0.026)
            fill(col(12), x0, yy + 0.024, 0.025, 0.23)
            fill('#150e2870', x0 + w - 0.036, yy + 0.052, 0.03, 0.24)
            for (let z = 0; z < 10; z++)
              fill(
                col(random() * 8 - 3),
                x0 + 0.02 + random() * (w - 0.12),
                yy + 0.052 + random() * 0.21,
                0.028 + random() * 0.05,
                0.012
              )
          }
        }
        for (const [i, [dx, dy]] of [
          [0, [0, -1]],
          [1, [1, 0]],
          [2, [0, 1]],
          [3, [-1, 0]]
        ]) {
          if (wall(x + dx, y + dy)) continue
          p.save()
          p.translate(0.5, 0.5)
          p.rotate((i * Math.PI) / 2)
          p.translate(-0.5, -0.5)
          fill('#080613', 0, 0, 1, 0.17)
          fill(palace ? '#b27747' : fire ? '#8b4a35' : '#48587b', 0.006, 0.015, 0.988, 0.115)
          fill(palace ? '#ffcc77' : fire ? '#e78144' : '#8697b5', 0.015, 0.022, 0.97, 0.025)
          fill('#110c2059', 0.01, 0.096, 0.98, 0.038)
          p.restore()
        }
      } else {
        const top = palace ? 21 : vault ? 18 : fire ? 14 : 213 + tiles.indexOf(id) * 1.2
        const bright = palace ? 11 : vault ? 8 : fire ? 6 : 3
        const color = p.createLinearGradient(0, 0, 0.41, 1)
        color.addColorStop(0, 'hsl(' + top + ' 32% ' + (26 + bright + level) + '%)')
        color.addColorStop(1, 'hsl(' + top + ' 37% ' + (21 + bright + level) + '%)')
        fill('#0c0c19', 0, 0, 1, 1)
        fill(palace || fire ? '#efb68080' : '#91aad391', 0.006, 0.006, 0.988, 0.988)
        fill(color, 0.023, 0.026, 0.954, 0.948)
        if (palace) {
          p.strokeStyle = '#ffe2a622'
          p.lineWidth = 0.018
          p.strokeRect(0.08, 0.08, 0.84, 0.84)
        } else {
          for (let k = 0; k < 9; k++) {
            const x1 = random(),
              y1 = random()
            halo(x1, y1, 0.08 + random() * 0.32, k % 2 ? '#09052123' : '#bbd7ce18')
          }
        }
        for (let j = 0; j < 68; j++) {
          const x1 = 0.07 + random() * 0.83,
            y1 = 0.07 + random() * 0.81
          fill(j % 2 ? '#fff3e518' : '#02092127', x1, y1, 0.014 + random() * 0.042, 0.01 + random() * 0.012)
        }
        for (let j = 0; j < 3; j++) {
          p.save()
          p.translate(0.5, 0.5)
          p.rotate((Math.PI / 2) * Math.floor(random() * 4))
          p.translate(-0.5, -0.5)
          const cx = random() * 0.78 + 0.12,
            w = 0.08 + random() * 0.09
          poly('#10132380', [
            [cx - 0.027, 0.018],
            [cx + 0.036, 0.012],
            [cx + w * 0.2, w],
            [cx + w, w + 0.05],
            [cx + w * 1.4, w + 0.21],
            [cx + w * 0.85, w + 0.067],
            [cx, w]
          ])
          p.restore()
        }
        if (ch === '*') {
          fill('#ff9526', 0, 0, 1, 1)
          for (let k = 0; k < 9; k++)
            halo(random(), random(), 0.25 + random() * 0.28, k % 2 ? '#fff03b' : '#cc271b99')
        }
        if (ch === '~') {
          fill('#171b34', 0.015, 0.015, 0.97, 0.97)
          for (let k = 0; k < 3; k++)
            for (let l = 0; l < 4; l++) {
              let tx = 0.165 + k * 0.325 + (random() - 0.5) * 0.13,
                ty = 0.14 + l * 0.235 + (random() - 0.5) * 0.15
              const u = 0.07 + random() * 0.18
              p.save()
              p.translate(tx, ty)
              p.rotate(random() * 5)
              p.scale(u, u * 0.72)
              poly('#0b0f24', [
                [-0.92, -0.53],
                [0.48, -0.77],
                [1, 0.29],
                [0.25, 1.14],
                [-0.82, 0.71]
              ])
              poly(l % 2 ? '#4a4257' : '#525370', [
                [-1, -0.37],
                [-0.48, -1],
                [0.51, -0.79],
                [1, 0.12],
                [0.29, 0.63],
                [-0.82, 0.35]
              ])
              poly('#8e8aae', [
                [-1, -0.37],
                [-0.48, -1],
                [0.51, -0.79],
                [0.69, -0.51],
                [-0.35, -0.63]
              ])
              poly('#34334e', [
                [1, 0.12],
                [0.29, 0.63],
                [-0.82, 0.35],
                [0.17, 0.13]
              ])
              p.restore()
            }
          for (let j = 0; j < 4; j++) {
            p.save()
            p.translate(0.5, 0.5)
            p.rotate((j * Math.PI) / 2)
            p.translate(-0.5, -0.5)
            fill('#151426', 0, 0, 1, 0.077)
            for (let i = 0; i < 5; i++)
              poly('#d4def9', [
                [i * 0.2, 0.073],
                [i * 0.2 + 0.067, 0],
                [i * 0.2 + 0.168, 0],
                [i * 0.2 + 0.097, 0.073]
              ])
            p.restore()
          }
        }
      }
      p.restore()
    }
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 12; x++) {
      let f = rooms[id][y][x]
      if (f === '#') {
        fill('#06071238', x + 0.55, y + 0.62, 1.035, 1.04)
        fill('#0b091625', x + 0.5, y + 0.55, 1, 1.05)
      }
      if (f === '*') halo(x + 1, y + 1, 1.69, '#ff5800cd')
      if (f === '#' && !palace && !vault && !fire && random() > 0.78) {
        const c = gems[(x < 6 ? 0 : 1) + (y >= 6 ? 2 : 0) + (id === 3402 ? 1 : 0)]
        halo(x + 1, y + 1, 1.23, c + '4d')
        p.save()
        p.translate(x + 1, y + 1)
        p.rotate(random() * 5)
        p.beginPath()
        p.moveTo(-0.36, -0.31)
        p.lineTo(-0.19, -0.12)
        p.lineTo(-0.12, -0.13)
        p.lineTo(0.12, 0.14)
        p.lineTo(0.23, 0.32)
        p.lineTo(0.38, 0.36)
        p.strokeStyle = c + '88'
        p.lineWidth = 0.019
        p.stroke()
        p.restore()
      }
    }
  if (palace) {
    const horizontal = id !== 3357
    p.save()
    p.translate(6.5, 6.5)
    if (!horizontal) p.rotate(Math.PI / 2)
    halo(0, 0, 4.4, '#ffac3ba1')
    for (let j = 0; j < 12; j++) {
      for (let i = -1; i <= 0; i++) {
        const x = j - 6
        if (rooms[id][horizontal ? i + 6 : j][horizontal ? j : i + 6] === '#') continue
        fill('#922040ac', x + 0.02, i + 0.02, 0.96, 0.96)
        p.save()
        p.translate(x + 0.5, i + 0.5)
        p.rotate(Math.PI * 0.25)
        p.strokeStyle = '#ffe48598'
        p.lineWidth = 0.025
        p.strokeRect(-0.324, -0.324, 0.648, 0.648)
        p.fillStyle = '#ec9a4c38'
        p.fillRect(-0.26, -0.26, 0.52, 0.52)
        p.strokeStyle = '#ffda8796'
        p.lineWidth = 0.019
        for (let r = 0; r < 4; r++) {
          p.rotate(Math.PI * 0.5)
          p.beginPath()
          p.moveTo(-0.247, -0.24)
          p.bezierCurveTo(-0.27, 0.01, -0.02, -0.17, -0.1, -0.1)
          p.lineTo(-0.035, -0.035)
          p.stroke()
        }
        p.restore()
        fill('#eabd68bb', x + 0.03, i === 0 ? 0.86 : -0.92, 0.94, 0.05)
      }
    }
    for (let x of [-3, 3]) for (let y of [-3, 3]) halo(x, y, 3.75, '#b450df77')
    p.restore()
  }
  // Weathered stone and plaster, clipped at the tile border.
  p.save()
  p.beginPath()
  p.rect(0.5, 0.5, 12, 12)
  p.clip()
  for (let i = 0; i < 2100; i++) {
    const u = random() * 12 + 0.5,
      v = random() * 12 + 0.5
    p.fillStyle = i % 2 ? '#1c10280f' : '#f5debf0e'
    p.beginPath()
    p.ellipse(u, v, 0.016 + random() * 0.18, 0.009 + random() * 0.07, random() * Math.PI, 0, 7)
    p.fill()
  }
  p.restore()
  p.restore()
  if(forestTiles.includes(id) && boardImage(id)?.naturalWidth){
    p.save()
    p.translate(6.5,6.5)
    p.rotate(Math.PI*r/2)
    p.drawImage(boardImage(id),-6,-6,12,12)
    p.strokeStyle='#fef2e532'
    p.lineWidth=.018
    for(let n=-5;n<=5;n++){
      p.beginPath(); p.moveTo(n,-6);p.lineTo(n,6);p.moveTo(-6,n);p.lineTo(6,n);p.stroke()
    }
    p.restore()
  }
  for (let i = 0; i < 4; i++) {
    p.save()
    p.translate(6.5, 6.5)
    p.rotate((Math.PI / 2) * i)
    p.translate(-6.5, -6.5)
    for (let j = 0; j < 13; j++) {
      fill('#1a1324', j, 0, 1, 0.49)
      fill('#453748', j + 0.02, 0.04, 0.96, 0.379)
      fill('#776274', j + 0.053, 0.055, 0.89, 0.238)
      fill('#aa8c76', j + 0.05, 0.055, 0.9, 0.034)
      fill('#302739', j + 0.02, 0.275, 0.96, 0.042)
    }
    p.restore()
  }
  for (let i = 0; i < 4; i++) {
    p.save()
    p.translate(6.5, 6.5)
    p.rotate((i * Math.PI) / 2)
    p.translate(6.5, 0)
    fill('#170d1c', -0.52, -1, 0.52, 2)
    for (let l = 0; l < 4; l++) {
      fill('#855439', -0.52, -0.985 + l * 0.5, 0.52, 0.47)
      fill('#d5a361', -0.52, -0.979 + l * 0.5, 0.52, 0.035)
    }
    p.restore()
  }
  return cv
}
let table3d,
  boardFallback = false
const steps = new Map()
function setCourse(a, path) {
  steps.set(
    a.id,
    path.slice(0, -1).map((p) => {
      const [x, z] = center(p, a.n)
      return { x, z }
    })
  )
}
function haloSquares() {
  const squares = new Map()
  for (const a of heroes()) {
    if (!a.buff.includes('Iron Halo')) continue
    for (let y = a.y - 3; y < a.y + a.n + 3; y++)
      for (let x = a.x - 3; x < a.x + a.n + 3; x++) {
        if (floor(x, y) && coversHalo(a, { x, y, n: 1 })) squares.set(key(x, y), center({ x, y }))
      }
  }
  return [...squares.values()]
}
// Reuse the viewport texture between ticks. Animation alone never repaints it.
const groundCanvas = canvasOf(1)
function groundInk() {
  const density = Math.min(devicePixelRatio || 1, 1.5)
  const w = Math.max(1, Math.round(W * density)),
    h = Math.max(1, Math.round(H * density))
  if (groundCanvas.width !== w || groundCanvas.height !== h) {
    groundCanvas.width = w
    groundCanvas.height = h
  }
  const c = groundCanvas.getContext('2d')
  c.setTransform(w / W, 0, 0, h / H, 0, 0)
  return c
}
function updateWorld(markings) {
  if (boardFallback) return
  try {
    if (!table3d) table3d = Studio.board($('world'))
    const pieces = live().map((a) => {
      const [x, z] = center(a),
        obj = {
          x,
          z,
          id: a.id,
          type: miniatureFor(a),
          n: a.n,
          site: !!a.site,
          heading: a.side === 'H' ? 0.22 : -0.22,
          selected: actor() === a,
          spent: turnState(a) === 'spent',
          waypoints: steps.get(a.id),
          spikes: hasBacklash(a),
          shields: a.buff.includes('Iron Halo'),
          rage: isRaging(a)
        }
      return obj
    })
    table3d.sync({
      markings,
      models: MODELS,
      pieces,
      halo: haloSquares(),
      danger: dangerSquares(),
      decal: dangerSheet(),
      x: camera.x,
      y: (H / 2 - offY) / scale,
      z: scale,
      width: W,
      height: H,
      rooms: g.setup.rooms.slice(0, tileCount()),
      field,
      mapRevision:layoutRooms().map(t=>forestTiles.includes(t.id)?boardImage(t.id).naturalWidth:0).join(),
      makeFloor: floorArt
    })
    steps.clear()
  } catch (err) {
    console.warn('WebGL board unavailable', err)
    boardFallback = true
    $('world').hidden = true
    $('warning').hidden = false
  }
}

function exits(c) {
  layoutRooms().forEach((o, i) => {
    const { col, row } = roomPos(i)
    for (let j = 0; j < 4; j++) {
      const [dx, dy] = dirs[j],
        connected = roomIndex((col + dx) * 12, (row + dy) * 12) >= 0
      c.save()
      c.translate(col * 13 + 6.5, row * 13 + 6.5)
      c.rotate(j * Math.PI * 0.5)
      c.translate(6.25, 0)
      if (connected) {
        c.fillStyle = '#ffcf69'
        c.shadowColor = '#e17005'
        c.shadowBlur = 9
        for (let n of [-1, 1]) {
          c.beginPath()
          c.moveTo(0.16, n * 0.5)
          c.lineTo(-0.13, n * 0.5 - 0.23)
          c.lineTo(-0.05, n * 0.5)
          c.lineTo(-0.13, n * 0.5 + 0.23)
          c.fill()
        }
      } else if (g.phase === 'layout' && g.place === 'start') {
        c.fillStyle = '#7bffef'
        c.fillRect(0.08, -1, 0.11, 2)
        c.beginPath()
        c.moveTo(-0.32, 0)
        c.lineTo(0.03, -0.32)
        c.lineTo(0.03, 0.32)
        c.fill()
      }
      c.restore()
    }
  })
}
