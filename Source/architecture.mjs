import * as T from 'three'
// Four courses of beveled ashlar. All dimensions are fractions of a wall square.
// Offset the upper courses so the sloped camera leaves the floor grid readable.
function ashlar() {
  const v = [],
    c = [],
    uv = [],
    levels = [
      [0.414, 0, 0.59],
      [0.5, 0.15, 0.83],
      [0.5, 0.78, 0.96],
      [0.418, 1, 1.2]
    ]
  const face = (i, j) => {
    let [r, y, b] = levels[j],
      s = r * 0.84
    const [x, z] = [
      [-s, -r],
      [-r, -s],
      [-r, s],
      [-s, r],
      [s, r],
      [r, s],
      [r, -s],
      [s, -r]
    ][i % 8]
    v.push(x, y, z)
    c.push(b, b, b)
    uv.push(x + 0.5, z + 0.5)
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 8; i++) {
      face(i, j)
      face(i + 1, j)
      face(i, j + 1)
      face(i, j + 1)
      face(i + 1, j)
      face(i + 1, j + 1)
    }
  for (let i = 1; i < 7; i++) {
    face(0, 3)
    face(i, 3)
    face(i + 1, 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
function stonePattern() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const p = canvas.getContext('2d')
  let state = 268,
    random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  p.fillStyle = '#eeeaf4'
  p.fillRect(0, 0, 128, 128)
  for (let j = 0; j < 1500; j++) {
    const x = random() * 128,
      y = random() * 128,
      w = j < 24 ? 16 + random() * 33 : random() * 8,
      h = j < 24 ? w * 0.6 : random() * 3
    p.fillStyle = j < 24 ? '#211c2810' : random() > 0.3 ? '#1813231e' : '#ffffff87'
    p.fillRect(x, y, w, h)
  }
  for (let t = 0; t < 3; t++) {
    let x = random() * 128,
      y = t % 2 ? 128 : 0
    p.strokeStyle = '#07061546'
    p.lineWidth = 1.8
    p.beginPath()
    p.moveTo(x, y)
    for (let j = 0; j < 4; j++) {
      x += random() * 18 - 9
      y += (t % 2 ? -1 : 1) * random() * 9
      p.lineTo(x, y)
    }
    p.stroke()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  return map
}
function lampMaterial(clock) {
  return new T.ShaderMaterial({
    uniforms: { time: clock },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `uniform float time;varying vec2 loc; varying vec3 colorLamp;varying float freq;
 void main(){
 vec4 world=instanceMatrix*vec4(position,1.);
 colorLamp=instanceColor;loc=uv*2.-1.;
 freq=time+world.x*3.1+world.z;
 gl_Position=projectionMatrix*modelViewMatrix*world;
 }`,
    fragmentShader: `varying vec2 loc;varying vec3 colorLamp;varying float freq;
 void main(){
 float h=length(loc);float flicker=.9+.07*sin(13.*freq)+.03*sin(29.*freq);
 gl_FragColor=vec4(colorLamp,pow(max(0.,1.-h),2.4)*flicker*.87);
 }`
  })
}
function flameMaterial(clock) {
  return new T.ShaderMaterial({
    uniforms: { time: clock },
    side: T.DoubleSide,
    vertexShader: `uniform float time;varying float tip;
 void main(){
 vec3 p=position;tip=p.y+.5;
 float t=time*6.8+instanceMatrix[3].x*17.3+instanceMatrix[3].z*3.7;
 p.x+=tip*tip*(sin(t+tip*6.)*.25+.16);
 p.y+=tip*(.12*sin(t)+.06*sin(t*2.76));
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
 }`,
    fragmentShader: `varying float tip;
 void main(){gl_FragColor=vec4(mix(vec3(1.,1.,.72),vec3(1.,.18,.015),pow(tip,1.35)),1.);}`
  })
}
export function architecture(ground, walls, field, clock, sparks, rooms) {
  const shapes = {
    stone: ashlar(),
    band: new T.BoxGeometry(1, 1, 1),
    column: new T.CylinderGeometry(1, 1, 1, 8),
    bowl: new T.CylinderGeometry(1, 0.46, 1, 10),
    fire: new T.ConeGeometry(1, 1, 9),
    glow: new T.PlaneGeometry(1, 1),
    gem: new T.OctahedronGeometry(1, 0),
    iron: new T.CylinderGeometry(1, 1, 1, 8),
    vein: new T.BoxGeometry(1, 1, 1)
  }
  const groups = {},
    obj = new T.Object3D()
  function emit(k, x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(rx, ry, rz)
    obj.updateMatrix()
    ;(groups[k] ??= []).push([obj.matrix.clone(), c])
  }
  const brass = 0xb47133,
    gilt = 0xfbbe5c,
    iron = 0x342535
  // Staggered courses and coping along each room boundary, leaving the two hallway squares clear.
  rooms.forEach(({ id, col, row = 0 }, i) => {
    const cx = (col ?? i) * 13 + 6.5,
      cz = row * 13 + 6.5
    const warm = [3331, 3347, 3357, 3320, 3313, 3336, 3351].includes(id)
    const rock = warm ? 0x734037 : 0x47415b,
      cap = warm ? 0xb67c62 : 0x726d86
    for (const [u, v] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1]
    ]) {
      const angle = v ? 0 : Math.PI / 2
      for (let j = 0; j < 12; j++) {
        if (j === 5 || j === 6) continue
        const ledge = j === 4 || j === 7,
          t = j - 5.5
        const x = cx + 6.25 * u + t * v,
          z = cz + 6.25 * v + t * u + 0.086
        const depth = ledge ? 0.31 : 0.205
        for (const n of [-1, 1])
          emit('stone', x + n * v * 0.25, 0.009, z + n * u * 0.25, 0.474, depth * 0.6, 0.441, rock, angle)
        emit(
          'stone',
          x,
          depth * 0.52,
          z,
          0.974,
          depth * 0.48,
          0.45,
          new T.Color(rock).multiplyScalar(1.24),
          angle
        )
        emit(
          'stone',
          x,
          depth,
          z,
          0.986,
          0.086,
          0.477,
          new T.Color(cap).multiplyScalar(0.79 + ((j * 9 + id) % 7) * 0.042),
          angle
        )
        if (ledge) {
          emit('band', x, depth + 0.091, z, 0.17, 0.018, 0.475, brass, angle)
          emit('iron', x, depth + 0.14, z, 0.068, 0.073, 0.068, gilt)
        }
      }
      emit('stone', cx + 6.25 * (u + v), 0.01, cz + 6.25 * (v - u) + 0.086, 0.49, 0.32, 0.49, rock)
    }
  })
  let seed = 518,
    random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [x, z, id, X, Y] of walls) {
    const check = (dx, dz) =>
      field[Y + dz]?.[X + dx] === '#' &&
      (X % 12) + dx >= 0 &&
      (X % 12) + dx <= 11 &&
      (Y % 12) + dz >= 0 &&
      (Y % 12) + dz <= 11
    const [n, e, s, w] = [check(0, -1), check(1, 0), check(0, 1), check(-1, 0)]
    const edges = 4 - n - e - s - w,
      corner = edges > 1 && !((e && w) || (n && s)),
      seedKey = (X * 17 + Y * 43 + id) % 13
    const palace = [3331, 3347, 3357, 3320].includes(id),
      fire = [3313, 3336, 3351].includes(id)
    const base = palace ? 0x754035 : fire ? 0x4b3039 : 0x343857
    const trim = palace ? 0xb46e47 : fire ? 0x75454a : 0x535f81
    const g = edges === 0 ? 0.18 : corner ? 0.49 : 0.36
    const shade = (c, light = 1) => new T.Color(c).multiplyScalar(light * (0.69 + random() * 0.42))
    const block = (dx, h, dz, a, b, l, c, r = 0) => emit('stone', x + dx, h, z + dz, a, b, l, c, r)
    const strip = (dx, h, dz, a, b, l, c, r = 0) => emit('band', x + dx, h, z + dz, a, b, l, c, r)
    block(0, 0, 0.06, 0.99, g, 0.88, shade(base, 0.58))
    if (!s) {
      for (let j = 0; j < 2; j++)
        for (let i = 0; i <= j; i++)
          block(
            j ? i * 0.493 - 0.247 : 0,
            0.02 + j * g * 0.46,
            0.416,
            j ? 0.49 : 0.98,
            g * 0.44,
            0.15,
            shade(base)
          )
    }
    if (!w || !e) {
      for (let side of [-1, 1])
        if (side === 1 ? !e : !w) strip(side * 0.47, g * 0.77, 0.072, 0.05, 0.058, 0.8, trim)
    }
    const depth = n && s ? 1.02 : n ? 0.89 : 0.8,
      offset = s ? 0.13 : 0.08
    if (!edges) {
      for (let i of [-1, 1]) block(0, g, offset + 0.245 * i, 0.996, 0.093, 0.484, shade(base, 0.7))
    } else {
      for (let i of [-1, 1]) block(i * 0.249, g, offset, 0.497, 0.108, depth, shade(trim, 0.7))
      if (!s) strip(0, g + 0.028, 0.481, 0.98, 0.05, 0.024, palace ? gilt : trim)
      if (!n || !s)
        strip(0, g + 0.108, offset + (!s ? 0.33 : -0.315), 0.99, 0.012, 0.054, palace ? brass : base)
      if (!w || !e) strip(!e ? 0.42 : -0.42, g + 0.109, offset, 0.036, 0.015, depth, palace ? brass : base)
    }
    const lamp = (corner && ((X + Y) % 2 === 0 || seedKey === 4)) || (edges === 1 && seedKey === 3 && !palace)
    const crystal = !palace && !fire && !lamp && (corner || (seedKey === 5 && edges > 0))
    if (corner || lamp) {
      block(0, g + 0.104, 0.125, 0.84, 0.095, 0.69, shade(base))
      block(0, g + 0.196, 0.152, 0.715, 0.074, 0.56, shade(trim))
      const ring = (y, r, h, col, kind = 'iron') => emit(kind, x, y, z + 0.165, r, h, r, col)
      ring(g + 0.29, 0.34, 0.085, iron)
      ring(g + 0.34, 0.306, 0.05, brass)
      if (lamp) {
        ring(g + 0.43, 0.254, 0.17, iron, 'bowl')
        ring(g + 0.536, 0.285, 0.062, gilt)
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3
          emit(
            'iron',
            x + 0.24 * Math.cos(a),
            g + 0.54,
            z + 0.165 + 0.24 * Math.sin(a),
            0.027,
            0.19,
            0.027,
            brass
          )
        }
        for (let i = -1; i <= 1; i++)
          emit(
            'fire',
            x + i * 0.096,
            g + (i ? 0.69 : 0.8),
            z + 0.167 + i * 0.04,
            i ? 0.102 : 0.146,
            i ? 0.36 : 0.62,
            0.14,
            0xff8709,
            0,
            0,
            -i * 0.33
          )
        emit('glow', x, g + 0.8, z + 0.29, 2.5, 2.5, 1, 0xff7621, 0, -0.99)
        sparks.push([x, z + 0.2, g + 0.65])
      } else if (palace) {
        ring(g + 0.425, 0.25, 0.14, base, 'column')
        ring(g + 0.51, 0.274, 0.055, brass)
        block(0, g + 0.54, 0.178, 0.59, 0.085, 0.53, shade(trim))
        strip(0, g + 0.64, 0.178, 0.27, 0.038, 0.27, gilt, 0.785)
        strip(0, g + 0.664, 0.178, 0.178, 0.038, 0.178, 0x691040, 0.785)
      } else if (!crystal) {
        ring(g + 0.386, 0.255, 0.056, iron)
        for (let j = -2; j <= 2; j++)
          strip(j * 0.078, g + 0.424, 0.165, 0.04, 0.036, 0.35 - Math.abs(j) * 0.04, brass)
      }
    }
    if (crystal) {
      const hue = [0x5ecbff, 0xb677ff, 0x21ffa9, 0xf15593][(X % 12 >= 6 ? 1 : 0) + (Y % 12 >= 6 ? 2 : 0)]
      const level = corner ? g + 0.35 : g + 0.105
      for (const i of [-1, 0, 1])
        emit(
          'gem',
          x + i * 0.128,
          level + 0.084,
          z + 0.186 + i * 0.05,
          0.126,
          i ? 0.265 : 0.396,
          0.122,
          hue,
          i * 0.22,
          -0.35,
          -i * 0.5
        )
      emit('glow', x, level + 0.26, z + 0.32, 1.55, 1.55, 1, hue, 0, -0.99)
    } else if (fire && !corner && edges && seedKey % 4 === 1) {
      for (let i = -1; i <= 1; i++) emit('vein', x + i * 0.16, g + 0.115, z + 0.1, 0.069, 0.022, 0.38, 0xff7a18)
      emit('glow', x, g + 0.16, z + 0.17, 1.54, 1.54, 1, 0xff4e08, 0, -0.99)
    }
  }
  for (const [k, geom] of Object.entries(shapes)) {
    const items = groups[k]
    if (!items) {
      geom.dispose()
      continue
    }
    const mat =
      k === 'glow'
        ? lampMaterial(clock)
        : k === 'fire'
          ? flameMaterial(clock)
          : k === 'vein'
            ? new T.MeshBasicMaterial()
            : new T.MeshStandardMaterial({
                map: k === 'stone' ? stonePattern() : null,
                flatShading: true,
                vertexColors: k === 'stone',
                roughness: k === 'stone' ? 0.86 : 0.39,
                metalness: ['iron', 'band', 'bowl'].includes(k) ? 0.4 : 0.04
              })
    const mesh = new T.InstancedMesh(geom, mat, items.length)
    items.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, new T.Color(c))
    })
    mesh.name = 'Wall ' + k
    ground.add(mesh)
  }
}
