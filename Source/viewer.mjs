import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
let renderer,
  stop = () => {},
  epoch = 0
const decoder = new GLTFLoader()
const incomingPieces = new Map()
globalThis.dungeonPiece=(id,encoded)=>incomingPieces.get(id)?.resolve(encoded)
function readPiece(id){
  const request=incomingPieces.get(id)
  if(request)return request.promise
  let resolve,reject
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no})
  incomingPieces.set(id,{resolve,promise})
  const el=document.createElement('script')
  el.src=id
  el.onerror=el.onload=()=>{
    reject(new Error('Missing miniature '+id))
    el.remove()
    incomingPieces.delete(id)
  }
  document.head.append(el)
  return promise
}
async function read(data) {
  if(/^piece-[A-Za-z0-9_-]+\.js$/.test(data))data=await readPiece(data)
  const s = atob(data),
    bytes = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i)
  const inflated = await new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  ).arrayBuffer()
  return decoder.parseAsync(inflated, '')
}
function dispose(root) {
  root.traverse((o) => {
    if (o.isMesh) {
      o.geometry.dispose()
      for (const m of [].concat(o.material)) m.dispose()
    }
  })
}
export function close() {
  epoch++
  stop()
  stop = () => {}
}
export async function view(holder, data, pair) {
  close()
  const id = epoch
  const status = holder.querySelector('output')
  try {
    if (!renderer) {
      const gl = document.createElement('canvas')
      const context = gl.getContext('webgl2', {
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        premultipliedAlpha: true
      })
      if (!context) throw Error('WebGL unavailable')
      renderer = new THREE.WebGLRenderer({ canvas: gl, context, alpha: true, antialias: true })
      renderer.setPixelRatio(Math.min(1.65, window.devicePixelRatio))
      renderer.setClearColor(0x000000, 0)
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.18
    }
    const files = await Promise.all([read(data), ...(pair ? [read(pair.data)] : [])])
    const root = new THREE.Group()
    const mixers = []
    for (const [i, gltf] of files.entries()) {
      const piece = gltf.scene
      const mixer = new THREE.AnimationMixer(piece)
      if (gltf.animations.length) mixer.clipAction(gltf.animations[0]).play()
      mixer.setTime(0)
      piece.updateMatrixWorld(true)
      piece.traverse((o) => {
        if (o.isSkinnedMesh) o.skeleton.update()
      })
      mixers.push(mixer)
      if (pair) {
        // Both bases sit flush on a common grid. Account for custom Setup overrides.
        const n = pair.sizes[i],
          scale = n / pair.defaults[i],
          unit = 3.53
        piece.scale.setScalar(scale)
        piece.position.y = 0.34 * scale
        const ext = new THREE.Box3().setFromObject(piece, true)
        const edge = i ? -ext.min.x : ext.max.x
        const x0 =
          (i ? 1 : -1) * Math.max(n / 2 + 0.12, Math.ceil((edge - 0.06) / unit) * 0.5 + n * 0.25) * unit
        piece.position.x = x0
        const tile = new THREE.BoxGeometry(unit - 0.08, 0.14, unit - 0.08)
        const mat = new THREE.MeshStandardMaterial({ color: i ? 0x36698e : 0xb68440, roughness: 0.71 })
        for (let x = 0; x < n; x++)
          for (let z = 0; z < n; z++) {
            const square = new THREE.Mesh(tile, mat)
            square.position.set(x0 + (x - (n - 1) / 2) * unit, -0.07, (z - (n - 1) / 2) * unit)
            root.add(square)
          }
      }
      root.add(piece)
    }
    if (id !== epoch || !holder.isConnected) {
      dispose(root)
      return
    }
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(28, 1, 0.02, 160)
    const box = new THREE.Box3().setFromObject(root, true)
    const ctr = box.getCenter(new THREE.Vector3()),
      ext = box.getSize(new THREE.Vector3())
    const group = new THREE.Group()
    group.add(root)
    group.position.copy(ctr).negate()
    scene.add(group)
    const canvas = renderer.domElement
    holder.append(canvas)
    const hemi = new THREE.HemisphereLight(0xfff3ea, 0xa2b4eb, 1.57)
    scene.add(hemi)
    function light(x, y, z, color, p) {
      const l = new THREE.DirectionalLight(color, p)
      l.position.set(x, y, z)
      scene.add(l)
    }
    light(-4, 6, 4.7, 0xffebd0, 2.19)
    light(4, 2, 3, 0xdde9ff, 1.13)
    light(2, 3, -4, 0xfff3ed, 2.68)
    const controls = new OrbitControls(camera, canvas)
    controls.enablePan = false
    controls.enableDamping = true
    controls.dampingFactor = 0.145
    controls.maxPolarAngle = Math.PI * 0.73
    controls.minPolarAngle = 0.12
    controls.autoRotateSpeed = 1.25
    let distance,
      last = performance.now(),
      frame,
      paused = false
    const reset = () => {
      camera.position
        .set(pair ? 0.06 : 0.208, pair ? 0.343 : 0.194, 1)
        .normalize()
        .multiplyScalar(distance)
      controls.target.set(0, 0, 0)
      controls.update()
    }
    const resize = () => {
      const w = holder.clientWidth,
        h = holder.clientHeight - 25
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      const prev = distance
      distance = Math.max(ext.x / camera.aspect, ext.y, (ext.z / camera.aspect) * 0.82) * 2.28 + ext.z * 0.34
      camera.far = distance * 10
      camera.updateProjectionMatrix()
      controls.minDistance = distance * 0.34
      controls.maxDistance = distance * 1.88
      if (!prev) reset()
      else camera.position.multiplyScalar(distance / prev)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(holder)
    resize()
    function animate(now) {
      if (id !== epoch) return
      frame = requestAnimationFrame(animate)
      if (document.hidden || now - last < 22) return
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.08))
      last = now
      if (!paused) for (const mixer of mixers) mixer.update(dt)
      controls.update(dt)
      renderer.render(scene, camera)
    }
    const pause = document.getElementById('clip'),
      spin = document.getElementById('spin'),
      home = document.getElementById('home')
    pause.onclick = () => {
      paused = !paused
      pause.textContent = paused ? 'Play motion' : 'Pause motion'
    }
    spin.onclick = () => {
      controls.autoRotate = !controls.autoRotate
      spin.classList.toggle('active', controls.autoRotate)
    }
    home.onclick = () => {
      controls.autoRotate = false
      spin.classList.remove('active')
      controls.reset()
      reset()
    }
    for (let b of [pause, spin, home]) b.disabled = false
    holder.classList.add('ready')
    status.textContent = pair ? pair.label : 'Drag to orbit  ·  Scroll to zoom'
    stop = () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      controls.dispose()
      for (const mixer of mixers) {
        mixer.stopAllAction()
        mixer.uncacheRoot(mixer.getRoot())
      }
      dispose(root)
      canvas.remove()
      renderer.renderLists.dispose()
    }
    animate(last + 24)
  } catch (e) {
    if (id === epoch) {
      console.warn(e)
      status.textContent = 'Rendered preview · WebGL 2 required for interactive view'
    }
  }
}

import { dungeon } from './dungeon.mjs'
export const board = (canvas) => dungeon(canvas, read)
import { battle, halt } from './battle.mjs'
export const duel = (...args) => battle(read, ...args)
export const stopDuel = halt
