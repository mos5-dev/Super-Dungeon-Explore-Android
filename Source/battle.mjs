import * as T from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
let renderer,
  ticket = 0,
  frame
const clamp = (x) => Math.min(1, Math.max(0, x))
function smooth(a, b, v) {
  let x = clamp((v - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const cache = new Map()
export function halt() {
  ticket++
  cancelAnimationFrame(frame)
  renderer?.domElement.remove()
}
export async function battle(read, stage, lib, attacker, defender, style, hit, evade) {
  halt()
  const token = ticket
  renderer ??= new T.WebGLRenderer({ alpha: true, antialias: true })
  const gl = renderer
  gl.setPixelRatio(Math.min(1.6, devicePixelRatio))
  gl.setSize(720, 246, false)
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-4.39, 4.39, 1.5, -1.5, 0.01, 35)
  cam.position.set(0, 3.07, 12)
  cam.lookAt(0, 1.12, 0)
  scene.add(new T.HemisphereLight(0xfff3ec, 0x96bdff, 1.85))
  const key = new T.DirectionalLight(0xffedca, 2.8)
  key.position.set(-3, 5, 4)
  scene.add(key)
  const rim = new T.DirectionalLight(0xbcaeff, 3.6)
  rim.position.set(1, 3, -4)
  scene.add(rim)
  const tint =
    { fire: 0xff6122, ice: 0x70efff, poison: 0x75fa31, magic: 0xc18aff, missile: 0xffcc74, clash: 0xffbf53 }[
      style
    ] || 0xffcf54
  const light = new T.PointLight(tint, 0, 4)
  scene.add(light)
  async function figure(k, side) {
    if (!cache.has(k)) cache.set(k, read(lib[k][1]))
    const file = await cache.get(k)
    if (token !== ticket) return
    const model = clone(file.scene),
      group = new T.Group(),
      mixer = new T.AnimationMixer(model)
    if (file.animations[0]) mixer.clipAction(file.animations[0]).play()
    mixer.setTime(0)
    model.updateMatrixWorld(true)
    model.traverse((m) => {
      if (m.isSkinnedMesh) m.skeleton.update()
    })
    const b = new T.Box3().setFromObject(model, true),
      dim = b.getSize(new T.Vector3()),
      size = Math.min(2.16 / dim.y, 3.4 / Math.max(dim.x, dim.z))
    model.scale.setScalar(size)
    model.position.y = -b.min.y * size - 0.03
    group.add(model)
    scene.add(group)
    const joint = []
    model.traverse((m) => {
      if (!m.children.length) return
      if (/^(Sword_grip|Sword grip|Staff|Shoulder|Forearm|Grip|Draw_hand|Bow_hand|Jaw)$/i.test(m.name)) {
        const parentMoving = joint.some(([j]) => m.parent === j || m.parent?.parent === j)
        if (!parentMoving) joint.push([m, m.quaternion.clone()])
      }
    })
    group.position.x = side * 2.31
    return { group, mixer, joint }
  }
  const [att, def] = await Promise.all([figure(attacker, -1), figure(defender, 1)])
  if (token !== ticket) return
  stage.prepend(gl.domElement)
  const fx = document.createElement('canvas')
  fx.width = 1440
  fx.height = 492
  stage.append(fx)
  stage.classList.add('ready')
  const c = fx.getContext('2d')
  c.scale(2, 2)
  const melee = style === 'clash',
    color = '#' + tint.toString(16).padStart(6, '0')
  const glow = (x, y, r, col) => {
    const a = c.createRadialGradient(x, y, 0, x, y, r)
    a.addColorStop(0, '#fffbe2')
    a.addColorStop(0.24, col)
    a.addColorStop(1, col + '00')
    c.fillStyle = a
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  let start
  function play(now) {
    if (token !== ticket) return
    start ??= now
    const t = (now - start) / 1100,
      wind = smooth(0, 0.32, t) - smooth(0.32, 0.59, t),
      swing = smooth(0.3, 0.71, t) - smooth(0.82, 1.32, t)
    const travel = smooth(0.38, 0.75, t),
      impact = smooth(0.7, 0.78, t) - smooth(0.78, 1.3, t)
    const punch = evade ? 0 : impact
    const rush = melee ? 2.89 : 0.52
    att.group.position.x = -2.31 - 0.28 * wind + swing * rush
    att.group.position.y = 0.19 * Math.sin(Math.PI * swing)
    att.group.rotation.set(0.05 * wind, 0.65 - 0.56 * wind + 0.74 * swing, 0.13 * wind - 0.19 * swing)
    def.group.position.x = 2.31 + (evade ? 0.75 * swing : punch * (hit ? 0.93 : 0.07))
    def.group.rotation.set(0, -0.68 - impact * 0.38, evade ? 0 : -punch * (hit ? 0.42 : 0.045))
    def.group.position.y = evade ? 0.31 * swing : (hit ? 0.33 : 0.06) * punch
    for (const [m, q] of att.joint) m.quaternion.copy(q)
    for (let f of [att, def]) f.mixer.setTime(t * 0.91)
    for (const [m] of att.joint) {
      m.rotateX((/Jaw/.test(m.name) ? 1 : 0.68) * (swing - wind))
      m.rotateY(-0.45 * wind + 0.5 * swing)
    }
    light.intensity = 9 * impact + (!melee ? 5 * Math.sin(travel * Math.PI) : 0)
    light.position.set(-1.57 + 3.5 * travel, 1.35, 1.16)
    gl.render(scene, cam)
    c.clearRect(0, 0, 720, 246)
    c.save()
    c.globalCompositeOperation = 'lighter'
    if (melee && t > 0.36 && t < 0.98) {
      const u = smooth(0.36, 0.76, t)
      c.save()
      c.translate(132 + 215 * swing, 114)
      c.rotate(0.29)
      c.scale(1, 0.67)
      for (let i = 0; i < 30; i++) {
        c.globalAlpha = (1 - i / 30) * (1 - smooth(0.75, 0.98, t))
        c.beginPath()
        c.arc(0, 0, 162, 3.48 + u * 3.1 - i * 0.053, 3.58 + u * 3.1 - i * 0.053)
        c.strokeStyle = i < 4 ? '#ffffda' : color
        c.lineWidth = 1 + 9 * Math.sin(i * 0.104)
        c.stroke()
      }
      c.restore()
    } else if (!melee && t > 0.18 && t < 0.83) {
      const x = 220 + travel * 309,
        y = 121 - 32 * Math.sin(Math.PI * travel)
      if (style === 'missile') {
        c.save()
        c.translate(x, y)
        c.rotate(0.33 * (travel * 2 - 1))
        c.fillStyle = '#fff5bc'
        c.fillRect(-81, -2, 81, 4)
        c.beginPath()
        c.moveTo(12, 0)
        c.lineTo(-10, -7)
        c.lineTo(-6, 0)
        c.lineTo(-10, 7)
        c.fill()
        c.restore()
      } else {
        c.globalAlpha = smooth(0.18, 0.41, t)
        for (let i = 0; i < 39; i++) {
          const u = Math.max(0, travel - i * 0.0115)
          c.globalAlpha = 0.25 * (1 - i / 42) * smooth(0.18, 0.44, t)
          glow(
            220 + u * 309,
            121 - 32 * Math.sin(Math.PI * u) + 16 * Math.sin(i * 9 + t * 17),
            32 - i * 0.6,
            color
          )
        }
        c.globalAlpha = 1
        glow(x, y, 49, color)
        glow(x, y, 23, '#ffdf7a')
      }
    }
    if (!hit && !evade && t > 0.22 && t < 1.6) {
      const rise = smooth(0.22, 0.66, t) - smooth(1.12, 1.55, t)
      c.save()
      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = rise
      c.translate(456 + impact * 11, 225 - 107 * rise)
      c.rotate(0.12 + 0.17 * impact)
      c.shadowBlur = 22
      c.shadowColor = '#55faff'
      c.beginPath()
      c.moveTo(0, -62)
      c.lineTo(53, -40)
      c.bezierCurveTo(52, 25, 39, 49, 0, 72)
      c.bezierCurveTo(-39, 49, -52, 25, -53, -40)
      c.closePath()
      const hue = c.createLinearGradient(0, -51, 0, 55)
      hue.addColorStop(0, '#87faffed')
      hue.addColorStop(0.43, '#2263bcee')
      hue.addColorStop(1, '#12194eee')
      c.fillStyle = hue
      c.fill()
      c.lineWidth = 6
      c.strokeStyle = '#fff2b0'
      c.stroke()
      c.scale(0.81, 0.82)
      c.lineWidth = 2
      c.strokeStyle = '#b8f4ff'
      c.stroke()
      c.fillStyle = '#fff3ac'
      c.beginPath()
      c.moveTo(0, -45)
      c.lineTo(8, -7)
      c.lineTo(36, 0)
      c.lineTo(8, 7)
      c.lineTo(0, 49)
      c.lineTo(-8, 7)
      c.lineTo(-36, 0)
      c.lineTo(-8, -7)
      c.closePath()
      c.fill()
      c.restore()
    }
    if (t > 0.7 && !evade && t < 1.48) {
      const u = (t - 0.7) / 0.78,
        cx = 516,
        cy = 116,
        flash = hit ? color : '#8adfff'
      c.globalAlpha = 1 - u
      glow(cx, cy, 105 * (1 - u) + 6, flash)
      c.strokeStyle = flash
      c.lineWidth = hit ? 3 : 9
      c.beginPath()
      c.ellipse(cx, cy, (hit ? 103 : 33) * Math.sqrt(u), (hit ? 103 : 134) * Math.sqrt(u), 0, 0, Math.PI * 2)
      c.stroke()
      for (let i = 0; i < 48; i++) {
        const a = i * 2.401,
          r = 32 + ((i * 71) % 172) * Math.sqrt(u),
          x = cx + r * Math.cos(a),
          y = cy + 0.83 * r * Math.sin(a) + 99 * u * u
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x - Math.cos(a) * 23 * (1 - u), y - 18 * Math.sin(a) * (1 - u))
        c.lineWidth = (i % 4) + 1
        c.strokeStyle = i % 2 ? flash : '#fffcae'
        c.stroke()
      }
    }
    c.restore()
    if (t < 1.67) frame = requestAnimationFrame(play)
  }
  frame = requestAnimationFrame(play)
}
