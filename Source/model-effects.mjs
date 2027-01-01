import * as T from 'three'

// Prototypes share immutable geometry and materials. Their clones are ordinary
// world-space meshes, depth-tested against the figure in the same scene.
const metal = (color) => new T.MeshStandardMaterial({ color, roughness: 0.39, metalness: 0.27 })
function plate(points, color, depth = 0.024) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  return new T.Mesh(
    new T.ExtrudeGeometry(shape, { depth, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 }),
    metal(color)
  )
}
function spikes() {
  const g = new T.Group()
  const blade = new T.Mesh(new T.ConeGeometry(0.075, 0.225, 5), metal(0xe3f3ff))
  const cuff = new T.Mesh(new T.CylinderGeometry(0.082, 0.058, 0.05, 7), metal(0x3d506c))
  cuff.position.y = -0.106
  blade.add(cuff)
  for (let i = 0; i < 8; i++) {
    const piece = blade.clone(),
      p = (i * Math.PI) / 4
    piece.position.set(Math.sin(p) * 0.456, 0.34, Math.cos(p) * 0.456)
    piece.rotation.set(0.89, p, 0, 'YXZ')
    g.add(piece)
  }
  return g
}
function shields() {
  const g = new T.Group()
  const outline = [
    [-0.15, 0.12],
    [0, 0.184],
    [0.15, 0.12],
    [0.13, -0.052],
    [0.08, -0.13],
    [0, -0.194],
    [-0.08, -0.13],
    [-0.13, -0.052]
  ]
  const shield = plate(outline, 0xffcb68)
  const inset = plate(outline, 0x1d67d2)
  inset.scale.setScalar(0.81)
  inset.position.z = 0.022
  const boss = plate(
    [
      [0, 0.101],
      [0.055, 0],
      [0, -0.102],
      [-0.055, 0]
    ],
    0xcff6ff
  )
  boss.position.z = 0.047
  shield.add(inset, boss)
  for (let i = 0; i < 3; i++) {
    const piece = shield.clone(),
      p = (i * 2 * Math.PI) / 3
    piece.position.set(Math.sin(p) * 0.47, 0.46, Math.cos(p) * 0.47)
    piece.rotation.set(-0.18, p, 0, 'YXZ')
    g.add(piece)
  }
  return g
}
function rage() {
  const g = new T.Group()
  const arrow = plate(
    [
      [0, 0.15],
      [0.11, 0.012],
      [0.046, 0.032],
      [0.046, -0.09],
      [-0.046, -0.09],
      [-0.046, 0.032],
      [-0.11, 0.012]
    ],
    0xff3912
  )
  arrow.material.emissive.setHex(0xfa1806)
  for (let i = 0; i < 5; i++) {
    const piece = arrow.clone(),
      p = (i * 2 * Math.PI) / 5
    piece.position.set(Math.sin(p) * 0.4, 0.2, Math.cos(p) * 0.4)
    g.add(piece)
  }
  const surface = document.createElement('canvas')
  surface.width = surface.height = 96
  const c = surface.getContext('2d'),
    red = c.createRadialGradient(48, 48, 3, 48, 48, 48)
  red.addColorStop(0, '#ff2100')
  red.addColorStop(0.51, '#ff1000a0')
  red.addColorStop(1, '#ff000000')
  c.fillStyle = red
  c.fillRect(0, 0, 96, 96)
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(surface),
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.65
    })
  )
  glow.position.set(0, 0.49, 0.34)
  glow.name = 'rageGlow'
  g.add(glow)
  return g
}
const builders = { spikes, shields, rage },
  prototypes = {}
export function syncEffects(entry, piece) {
  for (const kind of Object.keys(builders)) {
    if (piece[kind] && !entry[kind]) {
      const fx = (prototypes[kind] ??= builders[kind]()).clone()
      fx.scale.setScalar(piece.n)
      entry[kind] = fx
      entry.pivot.add(fx)
    } else if (!piece[kind] && entry[kind]) {
      entry.pivot.remove(entry[kind])
      delete entry[kind]
    }
  }
}
export function animateEffects(entry, time) {
  if (entry.spikes) entry.spikes.rotation.y = time * 0.73
  if (entry.shields) {
    entry.shields.rotation.y = -time * 1.08
    entry.shields.position.y = 0.026 * Math.sin(3 * time)
  }
  if (!entry.rage) return
  entry.rage.children.forEach((piece, i) => {
    if (piece.isSprite) {
      piece.scale.setScalar(1.48 + 0.16 * Math.sin(5 * time))
      return
    }
    const t = (time * 0.77 + i * 0.37) % 1
    piece.position.y = 0.13 + 0.99 * t
    piece.scale.setScalar(Math.sin(Math.PI * t))
  })
}
