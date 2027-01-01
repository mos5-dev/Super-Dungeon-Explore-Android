import { syncEffects, animateEffects } from './model-effects.mjs'
import * as T from 'three'
import { architecture } from './architecture.mjs'
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js'
const lavaVertex = `attribute vec4 bends;varying vec4 insideBank;attribute vec4 banks;varying vec2 v;varying vec2 cell;varying vec4 edges;
 void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);v=p.xz;cell=position.xz;edges=banks;insideBank=bends;gl_Position=projectionMatrix*viewMatrix*p;}`
const lavaFragment = `
uniform float seconds;
varying vec4 insideBank;
varying vec2 v;varying vec2 cell;varying vec4 edges;
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float flow(vec2 p){return noise(p)*.58+noise(2.36*p)*.27+noise(5.1*p)*.15;}
void main(){
 float t=seconds*.32;
 vec4 dist=vec4(cell,-cell)+.5+edges;
 // Round exposed banks and continue recesses across a shared cell boundary.
 float radius=.27+.115*noise(3.7*v);
 vec2 corner=vec2(min(dist.x,dist.z),min(dist.y,dist.w))-radius;
 float bank=radius-length(min(corner,vec2(0.)))+max(0.,min(corner.x,corner.y));
 vec4 d=vec4(cell,-cell)+.5;
 vec4 concave=vec4(length(d.xy),length(d.zy),length(d.zw),length(d.xw))+insideBank;
 bank=min(bank,min(min(concave.x,concave.y),min(concave.z,concave.w)));
 vec2 p=v*1.68+vec2(-t*.66,t*.4);
 vec2 twist=vec2(flow(p+vec2(0.,t)),flow(p.yx+vec2(t,0.)));
 float h=flow(p+twist*1.65+vec2(.05,t*.16));
 float grit=noise(v*45.);
 float rim=bank-.185*flow(v*3.+twist*.18)-.055*grit;
 float veins=(1.-smoothstep(.005,.092,abs(h-.47)));
 float heat=smoothstep(.36,.78,h);
 vec3 c=mix(vec3(.65,.077,.024),vec3(1.,.41,.012),smoothstep(.15,.5,h));
 c=mix(c,vec3(1.,.91,.21),heat);
 c+=vec3(.51,.37,.045)*veins;
 c+=vec3(.4,.52,.1)*(1.-smoothstep(0.,.145,abs(rim-.04)));
 vec3 crust=mix(vec3(.17,.108,.14),vec3(.53,.126,.04),smoothstep(-.14,.02,rim))+grit*.074;
 c=mix(crust,c,smoothstep(-.012,.026,rim));
 float grid=smoothstep(.476,.5,max(abs(cell.x),abs(cell.y)));
 gl_FragColor=vec4(mix(c,vec3(1.,.92,.55),.12*grid*smoothstep(.08,.21,bank)),1.);
}`
// World units are dungeon squares. Projection keeps the floor grid aligned with mouse picking.
export function dungeon(canvas, read) {
  const gl = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  })
  gl.setClearColor(0, 0)
  gl.setPixelRatio(Math.min(matchMedia('(pointer:coarse)').matches ? 1.2 : 1.45, devicePixelRatio))
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 150)
  const cast = new T.Scene(),
    front = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 260)
  gl.autoClear = false
  const tilt = 1.125,
    face = Math.cos(tilt)
  const clock = { value: 0 },
    lava = new T.ShaderMaterial({
      uniforms: { seconds: clock },
      vertexShader: lavaVertex,
      fragmentShader: lavaFragment
    })
  scene.add(new T.HemisphereLight(0xfff4df, 0x99b3f5, 1.54))
  cast.add(new T.HemisphereLight(0xfff4df, 0x99b3f5, 1.43))
  for (const [x, y, z, color, intensity] of [
    [-4, 6, 5, 0xffe0bb, 2.36],
    [3, 3, -4, 0x9bcbff, 2.8],
    [3, 2, 4, 0xdfedff, 0.82]
  ]) {
    const l = new T.DirectionalLight(color, intensity)
    l.position.set(x, y, z)
    scene.add(l)
    cast.add(l.clone())
  }
  const models = new Map(),
    actors = new Map(),
    ground = new T.Group(),
    glints = []
  scene.add(ground)
  let mask,
    last = 0,
    w = 0,
    h = 0,
    oldKey = '',
    lookAt = 0,
    zoom = 1,
    visible = true
  function batch(geometry, material, positions) {
    if (!positions.length) {
      geometry.dispose()
      if (material !== lava) material.dispose()
      return
    }
    const mesh = new T.InstancedMesh(geometry, material, positions.length)
    const obj = new T.Object3D()
    positions.forEach(([x, y, z, color, angle = 0, size = 1], i) => {
      obj.position.set(x, y, z)
      obj.rotation.y = angle
      obj.scale.setScalar(size)
      obj.updateMatrix()
      mesh.setMatrixAt(i, obj.matrix)
      if (color) mesh.setColorAt(i, new T.Color(color))
    })
    ground.add(mesh)
  }
  function stage({ rooms, field, makeFloor, mapRevision }) {
    const k = JSON.stringify(rooms) + mapRevision
    if (k === oldKey) return
    oldKey = k
    for (const mesh of ground.children) {
      mesh.geometry.dispose()
      if (mesh.material !== lava) {
        mesh.material.map?.dispose()
        mesh.material.dispose()
      }
      mesh.dispose?.()
    }
    ground.clear()
    glints.length = 0
    const hot = [],
      embers = [],
      banks = [],
      bends = [],
      basalt = []
    const blockers = []
    rooms.forEach(({ id, r, col, row = 0 }, i) => {
      col ??= i
      const art = makeFloor(id, r, i, rooms.length),
        map = new T.CanvasTexture(art)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      const floor = new T.Mesh(new T.PlaneGeometry(13, 13), new T.MeshBasicMaterial({ map }))
      floor.rotation.x = -Math.PI / 2
      floor.position.set(col * 13 + 6.5, 0, row * 13 + 6.5)
      ground.add(floor)
      for (let j = 0; j < 12; j++)
        for (let a = 0; a < 12; a++) {
          const x = col * 13 + a + 1,
            z = row * 13 + j + 1,
            X = col * 12 + a,
            Y = row * 12 + j,
            f = field[Y][X]
          if (f === '#') blockers.push([x, z, id, X, Y])
          if (f === '*') {
            hot.push([x, 0.006, z])
            embers.push([x, z])
            const wet = (u, v) =>
              a + u >= 0 && a + u < 12 && j + v >= 0 && j + v < 12 && field[Y + v]?.[X + u] === '*'
            for (const [u, v] of [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1]
            ])
              bends.push(wet(u, 0) && wet(0, v) && !wet(u, v) ? 0 : 2)
            for (const [u, v] of [
              [-1, 0],
              [0, -1],
              [1, 0],
              [0, 1]
            ]) {
              banks.push(wet(u, v) ? 1 : 0)
              if (wet(u, v)) continue
              for (let l = 0; l < 5; l++) {
                const seed = (a * 47 + j * 61 + u * 91 + v * 29 + l * 71 + 321) % 109
                const t = (l - 2) * 0.194 + Math.sin(seed) * 0.037,
                  edge = 0.449 + Math.cos(seed * 2) * 0.018
                basalt.push([
                  x + edge * u + t * v,
                  0.017,
                  z + edge * v + t * u,
                  [0x3a242b, 0x44242c, 0x241a24, 0x623632][seed % 4],
                  seed,
                  0.054 + 0.00054 * seed
                ])
              }
            }
          }
        }
    })
    architecture(ground, blockers, field, clock, glints, rooms)
    batch(
      new T.DodecahedronGeometry(1).scale(1, 0.72, 1),
      new T.MeshStandardMaterial({ flatShading: true, roughness: 0.86 }),
      basalt
    )
    // Match foreground masonry to the miniature camera using a depth-only pass.
    if (mask) {
      cast.remove(mask)
      mask.geometry.dispose()
      mask.material.dispose()
      mask.dispose()
    }
    mask = new T.InstancedMesh(
      new T.BoxGeometry(0.998, 0.35, 0.667 / face),
      new T.MeshBasicMaterial({ colorWrite: false }),
      blockers.length
    )
    blockers.forEach(([x, z], i) =>
      mask.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 0.175, (z + 0.166) / face))
    )
    mask.renderOrder = -10
    cast.add(mask)
    const dust = [
      ...glints.flatMap(([x, z, h]) => [0, 1, 2].map((i) => [x + i * 0.015, z, h + 2])),
      ...embers.flatMap(([x, z]) => [0, 1, 2].map((i) => [x + i * 0.03, z, 1]))
    ]
    if (dust.length) {
      const points = new T.BufferGeometry()
      points.setAttribute(
        'position',
        new T.Float32BufferAttribute(dust.map(([x, z, i]) => [x, i > 2 ? i : 0.13, z]).flat(), 3)
      )
      const glow = new T.ShaderMaterial({
        uniforms: { seconds: clock },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `uniform float seconds; varying float light; varying float hot;
 void main(){
 vec3 p=position;hot=1.;if(p.y>2.)p.y-=2.;
 float id=p.x*317.+p.z*281.;
 float t=fract(seconds*.65+id*.217);
 if(hot>.5){p.y+=t*.81;p.x+=sin(id+t*4.)*.22;p.z+=cos(id)*.29;}
 light=hot>.5?sin(t*3.14):.75+.24*sin(seconds*2.9+id);
 gl_PointSize=(hot>.5?8.:36.)*light;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
        fragmentShader: `varying float hot;varying float light;
 void main(){
 float d=length(gl_PointCoord-.5)*2.;
 vec3 tint=hot>.5?vec3(1.,.69,.13):vec3(.13,.74,1.);
 gl_FragColor=vec4(tint,light*pow(max(0.,1.-d),2.));
 }`
      })
      ground.add(new T.Points(points, glow))
    }
    const plane = new T.PlaneGeometry(1.001, 1.001)
    plane.rotateX(-Math.PI / 2)
    plane.setAttribute('bends', new T.InstancedBufferAttribute(new Float32Array(bends), 4))
    plane.setAttribute('banks', new T.InstancedBufferAttribute(new Float32Array(banks), 4))
    batch(plane, lava, hot)
  }
  // Render the large base in the grid projection. The figure retains its lower viewing angle.
  const plinth = new T.Group()
  function stoneDisc(r, top, y, color) {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(top, r, 0.022, 56),
      new T.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.18 })
    )
    mesh.position.y = y
    plinth.add(mesh)
  }
  stoneDisc(0.972, 0.965, 0.022, 0x171325)
  stoneDisc(0.954, 0.93, 0.042, 0xb38851)
  stoneDisc(0.916, 0.888, 0.059, 0x272234)
  stoneDisc(0.855, 0.83, 0.077, 0x554657)
  const notch = new T.Mesh(
    new T.BoxGeometry(0.023, 0.009, 0.111),
    new T.MeshBasicMaterial({ color: 0xd7b476 })
  )
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      p = notch.clone()
    p.position.set(0.866 * Math.sin(a), 0.092, 0.866 * Math.cos(a))
    p.rotation.y = a
    plinth.add(p)
  }
  // Stationary spawners stand on a square, gold-trimmed stone foundation.
  const foundation = new T.Group()
  function block(x, h, z, w, t, d, color) {
    const piece = new T.Mesh(
      new T.BoxGeometry(w, t, d),
      new T.MeshStandardMaterial({ color, roughness: 0.68, metalness: 0.23 })
    )
    piece.position.set(x, h, z)
    foundation.add(piece)
  }
  block(0, 0.055, 0, 0.965, 0.11, 0.965, 0x251729)
  block(0, 0.122, 0, 0.939, 0.055, 0.939, 0xffb13b)
  block(0, 0.17, 0, 0.858, 0.07, 0.858, 0x584255)
  for (const dx of [-0.375, 0.375])
    for (const dz of [-0.375, 0.375]) block(dx, 0.222, dz, 0.14, 0.14, 0.14, 0xffca5a)
  // Duplicates share the original GLTF materials. Swap the material only on
  // this actor's meshes so that another copy can still be ready in full color.
  const exhausted = new WeakMap()
  function gray(mat) {
    if (Array.isArray(mat)) return mat.map(gray)
    if (!exhausted.has(mat)) {
      const variant = mat.clone()
      variant.onBeforeCompile = (shader) => {
        const marker = '#include <colorspace_fragment>'
        shader.fragmentShader = shader.fragmentShader.replace(
          marker,
          marker + '\n gl_FragColor.rgb = vec3(dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722))*.86);'
        )
      }
      variant.customProgramCacheKey = () => 'round-spent'
      exhausted.set(mat, variant)
    }
    return exhausted.get(mat)
  }
  function tintPiece(entry, spent) {
    entry.spent = spent
    if (!entry.parts || entry.tinted === spent) return
    for (const [mesh, normal] of entry.parts) mesh.material = spent ? gray(normal) : normal
    entry.tinted = spent
  }
  function use(a, modelsByName) {
    if (!models.has(a.type)) models.set(a.type, read(modelsByName[a.type][1]))
    const pivot = new T.Group(),
      entry = { pivot, type: a.type, site: a.site, path: [], x: a.x, z: a.z, n: a.n }
    if (a.site || a.n === 2) {
      entry.base = (a.site ? foundation : plinth).clone()
      scene.add(entry.base)
    }
    pivot.position.set(a.x, 0, a.z)
    actors.set(a.id, entry)
    cast.add(pivot)
    models
      .get(a.type)
      .then((file) => {
        if (actors.get(a.id) !== entry) return
        const body = cloneRig(file.scene)
        const mixer = (entry.mixer = new T.AnimationMixer(body))
        if (!a.site && file.animations[0]) mixer.clipAction(file.animations[0]).play()
        mixer.setTime(a.id * 0.43)
        body.updateMatrixWorld(true)
        body.traverse((m) => {
          if (m.isSkinnedMesh) m.skeleton.update()
        })
        // Fit the projected reach from the base centre. A wide claw or weapon
        // on one side should leave the adjacent unit and its health badge clear.
        const yaw = body.rotation.y
        if (!a.site) body.rotation.y += a.heading
        const bounds = new T.Box3().setFromObject(body, true)
        body.rotation.y = yaw
        const reach = Math.max(-bounds.min.x, bounds.max.x)
        const factor =
          a.n / Math.max(reach * 1.96, (bounds.max.x - bounds.min.x) * 1.04, (bounds.max.y - bounds.min.y) * 0.95, 3.25)
        body.scale.setScalar(factor)
        if (a.site) {
          // Limit the silhouette to a little over one row, including the plinth.
          body.scale.x = body.scale.z = Math.min(
            0.86 / (bounds.max.x - bounds.min.x),
            0.9 / (bounds.max.z - bounds.min.z)
          )
          body.scale.y = 1.12 / (bounds.max.y - bounds.min.y)
        }
        body.position.y = -bounds.min.y * body.scale.y + (a.site ? 0.105 : 0.025)
        entry.parts = []
        body.traverse((m) => {
          if (m.isMesh) entry.parts.push([m, m.material])
        })
        tintPiece(entry, entry.spent)
        pivot.add(body)
        entry.factor = factor
      })
      .catch((err) => console.error(a.type, err.message))
    return entry
  }
  const floorSigns = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    160
  )
  floorSigns.count = 0
  floorSigns.frustumCulled = false
  floorSigns.name = 'Spawning terrain'
  scene.add(floorSigns)
  const haloFloor = new T.InstancedMesh(
    new T.PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x459fff, transparent: true, opacity: 0.18, depthWrite: false }),
    720
  )
  haloFloor.frustumCulled = false
  haloFloor.count = 0
  haloFloor.renderOrder = 1
  scene.add(haloFloor)
  // The two camera passes deliberately share screen coordinates but not depth.
  // Place the paint on the floor before the second pass draws any miniatures.
  const markings = new T.Mesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false })
  )
  markings.renderOrder = 2
  scene.add(markings)
  function syncInk(canvas, x, y, z, angle) {
    const mat = markings.material
    if (
      !mat.map ||
      mat.map.image !== canvas ||
      mat.map.userData.width !== canvas.width ||
      mat.map.userData.height !== canvas.height
    ) {
      mat.map?.dispose()
      const tex = new T.CanvasTexture(canvas)
      tex.userData.width = canvas.width
      tex.userData.height = canvas.height
      tex.colorSpace = T.SRGBColorSpace
      tex.generateMipmaps = false
      tex.minFilter = T.LinearFilter
      mat.map = tex
      mat.needsUpdate = true
    }
    mat.map.needsUpdate = true
    // Clear the 0.292-high gold corner caps, still below the miniature pass.
    const lift = 0.3
    markings.position.set(x, lift, y + lift * Math.tan(angle))
    markings.scale.set(w / z, 1, h / z)
  }
  const decalTransform = new T.Matrix4()
  function sync(o) {
    if (o.decal && floorSigns.material.map?.image !== o.decal) {
      floorSigns.material.map?.dispose()
      const map = new T.CanvasTexture(o.decal)
      map.colorSpace = T.SRGBColorSpace
      floorSigns.material.map = map
      floorSigns.material.needsUpdate = true
    }
    haloFloor.count = o.halo.length
    o.halo.forEach(([x, z], i) => haloFloor.setMatrixAt(i, decalTransform.makeTranslation(x, 0.023, z)))
    haloFloor.instanceMatrix.needsUpdate = true
    floorSigns.count = o.danger.length
    o.danger.forEach(([x, z], i) => floorSigns.setMatrixAt(i, decalTransform.makeTranslation(x, 0.016, z)))
    floorSigns.instanceMatrix.needsUpdate = true
    stage(o)
    const { width, height, z, x, y, pieces, models: library } = o
    if (width !== w || height !== h) {
      w = width
      h = height
      gl.setSize(w, h, false)
    }
    lookAt = x
    zoom = z
    const angle = 0.585
    syncInk(o.markings, x, y, z, angle)
    camera.position.set(x, 50 * Math.cos(angle), y + 50 * Math.sin(angle))
    camera.lookAt(x, 0, y)
    camera.left = -(camera.right = w / (z * 2))
    camera.bottom = -(camera.top = (h * Math.cos(angle)) / (z * 2))
    camera.updateProjectionMatrix()
    front.position.set(x, 100 * face, y / face + 100 * Math.sin(tilt))
    front.lookAt(x, 0, y / face)
    front.left = -(front.right = w / (z * 2))
    front.bottom = -(front.top = h / (z * 2))
    front.updateProjectionMatrix()
    for (const [id, obj] of actors) {
      if (!pieces.some((a) => a.id === id && a.type === obj.type && a.n === obj.n)) {
        if (obj.base) scene.remove(obj.base)
        cast.remove(obj.pivot)
        obj.mixer?.stopAllAction()
        actors.delete(id)
      }
    }
    for (const a of pieces) {
      const e = actors.get(a.id) || use(a, library)
      if (a.x !== e.x || a.z !== e.z) {
        e.path = [{ x: e.x, z: e.z }, ...(a.waypoints || []), { x: a.x, z: a.z }]
        e.x = a.x
        e.z = a.z
        e.start = performance.now()
        e.span = Math.min(620, 135 * (e.path.length - 1))
      }
      tintPiece(e, a.spent)
      syncEffects(e, a)
      e.selected = a.selected
      e.heading = a.heading
    }
  }
  function animate(now) {
    if (document.hidden || !visible || now - last < 27 || !w) return
    const dt = Math.min(0.09, (now - last) / 1000)
    last = now
    clock.value = now / 1000
    for (const [id, e] of actors) {
      const b = e.pivot
      b.visible = Math.abs(e.x - lookAt) * zoom < w / 2 + zoom * 3
      if (e.base) e.base.visible = b.visible
      if (!b.visible) continue
      e.mixer?.update(dt)
      animateEffects(e, now * 0.001)
      let lift = 0,
        cellZ = e.z
      if (e.path.length) {
        const t = Math.max(0, Math.min(1, (now - e.start) / e.span)) * (e.path.length - 1),
          i = Math.min(e.path.length - 2, Math.floor(t)),
          a = e.path[i],
          c = e.path[i + 1],
          f = t - i
        b.position.x = a.x + (c.x - a.x) * f
        cellZ = a.z + (c.z - a.z) * f
        lift = 0.13 * Math.sin(Math.PI * f)
        if (t === e.path.length - 1) e.path = []
      }
      if (e.base) e.base.position.set(b.position.x, lift, cellZ)
      b.position.z = (cellZ + (e.site ? 0.405 : e.base ? 0.23 : 0.266)) / face
      b.rotation.y = e.site ? 0 : e.heading + Math.sin(now * 0.00185 + id * 4) * 0.067
      b.position.y = 0.018 + lift + (e.selected ? 0.022 * (1 + Math.sin(now * 0.005)) : 0)
    }
    gl.clear()
    gl.render(scene, camera)
    gl.clearDepth()
    gl.render(cast, front)
  }
  gl.setAnimationLoop(animate)
  return {
    sync,
    pause: (v) => (visible = !v),
    sizes: () => [...actors.values()].map((e) => [e.type, e.factor / e.n]),
    stats: () => ({
      spentPieces: [...actors.entries()].filter(([, a]) => a.tinted).map(([id]) => id),
      haloSquares: haloFloor.count,
      effects: [...actors.values()].flatMap((a) =>
        ['spikes', 'shields', 'rage'].filter((k) => a[k]).map((k) => [a.type, k, a[k].children.length])
      ),
      groundMarks: floorSigns.count,
      largeBases: [...actors.values()].filter((a) => a.base).length,
      architecture: ground.children.filter((m) => m.name.startsWith('Wall ')).map((m) => [m.name, m.count]),
      live: actors.size,
      mixers: [...actors.values()].filter((e) => e.mixer).length,
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles
    })
  }
}
