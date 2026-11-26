import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export interface Placement {
  id: string
  src: string
  aspect: number // framed width / height
  side: -1 | 1 // -1 left wall, 1 right wall
  z: number
  h: number // framed height in metres
  plain?: boolean // unframed print: thin dark float frame instead of gilt
}

export interface RoomDef {
  name: string
  start: number // z where the room begins (arch position)
  terracotta?: boolean
}

export interface CorridorOptions {
  placements: Placement[]
  rooms: RoomDef[]
  endZ: number
  camStart: number
  camEnd: number
  onFocus: (id: string | null) => void
  onSelect: (id: string) => void
  onReady: () => void
}

export interface CorridorHandle {
  setProgress: (p: number) => void
  setActive: (on: boolean) => void
  resize: () => void
  dispose: () => void
}

const W = 9 // corridor width
const H = 6.4 // ceiling height
const EYE = 1.72
const ROOM_LEN = 20

const PLASTER = new THREE.Color('#e8cfac')
const FOG = new THREE.Color('#dcc19b')

/** warm plaster: soft mottling + a baked vertical light gradient */
function plasterTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, '#d9c7ab')
  grad.addColorStop(0.18, '#efe3cf')
  grad.addColorStop(0.55, '#f3e8d6')
  grad.addColorStop(0.9, '#e2d1b7')
  grad.addColorStop(1, '#cdb998')
  g.fillStyle = grad
  g.fillRect(0, 0, 512, 512)
  // mottling
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 512
    const y = rnd() * 512
    const r = 6 + rnd() * 40
    const a = 0.015 + rnd() * 0.03
    const rg = g.createRadialGradient(x, y, 0, x, y, r)
    const tone = rnd() > 0.5 ? '255,250,240' : '170,140,105'
    rg.addColorStop(0, `rgba(${tone},${a})`)
    rg.addColorStop(1, `rgba(${tone},0)`)
    g.fillStyle = rg
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

/** honed travertine tiles */
function stoneTexture() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 1024
  const g = c.getContext('2d')!
  g.fillStyle = '#dccab0'
  g.fillRect(0, 0, 1024, 1024)
  let seed = 11
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  // veining streaks
  for (let i = 0; i < 260; i++) {
    const y = rnd() * 1024
    g.strokeStyle = `rgba(${rnd() > 0.5 ? '245,236,220' : '170,145,110'},${0.05 + rnd() * 0.07})`
    g.lineWidth = 1 + rnd() * 5
    g.beginPath()
    g.moveTo(0, y)
    for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 6 + (rnd() - 0.5) * 8)
    g.stroke()
  }
  // tile seams: 2 x 4 grid (long tiles)
  g.strokeStyle = 'rgba(120,96,66,0.35)'
  g.lineWidth = 2
  for (let i = 0; i <= 2; i++) {
    g.beginPath()
    g.moveTo(i * 512, 0)
    g.lineTo(i * 512, 1024)
    g.stroke()
  }
  for (let j = 0; j <= 4; j++) {
    g.beginPath()
    g.moveTo(0, j * 256)
    g.lineTo(1024, j * 256)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

function radialTexture(inner: string, outer: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128)
  rg.addColorStop(0, inner)
  rg.addColorStop(1, outer)
  g.fillStyle = rg
  g.fillRect(0, 0, 256, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function archShape(outerW: number, outerH: number, openW: number, spring: number) {
  const s = new THREE.Shape()
  s.moveTo(-outerW / 2, 0)
  s.lineTo(outerW / 2, 0)
  s.lineTo(outerW / 2, outerH)
  s.lineTo(-outerW / 2, outerH)
  s.lineTo(-outerW / 2, 0)
  const r = openW / 2
  const hole = new THREE.Path()
  hole.moveTo(-r, 0)
  hole.lineTo(-r, spring)
  hole.absarc(0, spring, r, Math.PI, 0, true)
  hole.lineTo(r, 0)
  hole.lineTo(-r, 0)
  s.holes.push(hole)
  return s
}

export function createCorridor(container: HTMLElement, opts: CorridorOptions): CorridorHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  container.appendChild(renderer.domElement)
  renderer.domElement.style.display = 'block'

  const scene = new THREE.Scene()
  scene.background = FOG.clone()
  scene.fog = new THREE.Fog(FOG, 16, 78)

  const pmrem = new THREE.PMREMGenerator(renderer)
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envTex
  scene.environmentIntensity = 0.55

  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 120)
  camera.position.set(0, EYE, opts.camStart)

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#ffe8c6', '#a9865b', 1.3))
  const sun = new THREE.DirectionalLight('#ffd9a6', 1.15)
  sun.position.set(-3, 10, 4)
  scene.add(sun)

  const disposables: { dispose: () => void }[] = [envTex, pmrem]
  const track = <T extends { dispose: () => void }>(o: T) => (disposables.push(o), o)

  const zFront = opts.camStart + 8
  const zBack = opts.endZ
  const LEN = zFront - zBack
  const zMid = (zFront + zBack) / 2

  // ---------- walls ----------
  const plaster = track(plasterTexture())
  plaster.repeat.set(LEN / 6, 1)
  const wallMat = track(new THREE.MeshStandardMaterial({ map: plaster, color: PLASTER, roughness: 0.95 }))
  const wallGeo = track(new THREE.PlaneGeometry(LEN, H))
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(wallGeo, wallMat)
    m.position.set((side * W) / 2, H / 2, zMid)
    m.rotation.y = -side * (Math.PI / 2)
    scene.add(m)
  }
  // skirting shadow line
  const skirtMat = track(new THREE.MeshBasicMaterial({ color: '#9c8466', transparent: true, opacity: 0.5 }))
  const skirtGeo = track(new THREE.PlaneGeometry(LEN, 0.03))
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(skirtGeo, skirtMat)
    m.position.set((side * W) / 2 - side * 0.005, 0.015, zMid)
    m.rotation.y = -side * (Math.PI / 2)
    scene.add(m)
  }

  // ---------- floor: reflector under a honed-stone layer ----------
  const reflector = new Reflector(track(new THREE.PlaneGeometry(W, LEN)), {
    textureWidth: Math.round(window.innerWidth * 0.5),
    textureHeight: Math.round(window.innerHeight * 0.5),
    color: new THREE.Color('#8c7a64'),
  })
  reflector.rotation.x = -Math.PI / 2
  reflector.position.set(0, -0.002, zMid)
  scene.add(reflector)
  disposables.push({ dispose: () => reflector.dispose() })

  const stone = track(stoneTexture())
  stone.repeat.set(W / 4.5, LEN / 4.5)
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: stone,
      color: '#e2c59c',
      roughness: 0.42,
      metalness: 0,
      transparent: true,
      opacity: 0.9,
    }),
  )
  const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(W, LEN)), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, 0, zMid)
  scene.add(floor)

  // ---------- ceiling, skylights, track lights ----------
  const ceilMat = track(
    new THREE.MeshStandardMaterial({ color: '#efe4d2', roughness: 1, emissive: '#e4c9a1', emissiveIntensity: 0.6 }),
  )
  const ceil = new THREE.Mesh(track(new THREE.PlaneGeometry(W, LEN)), ceilMat)
  ceil.rotation.x = Math.PI / 2
  ceil.position.set(0, H, zMid)
  scene.add(ceil)

  const skyMat = track(new THREE.MeshBasicMaterial({ color: '#fffaf0', fog: true }))
  const skyFrameMat = track(new THREE.MeshStandardMaterial({ color: '#d8c8ae', roughness: 0.9 }))
  const skyGeo = track(new THREE.PlaneGeometry(2.6, 8))
  const mullionGeo = track(new THREE.BoxGeometry(2.6, 0.06, 0.08))
  const rodMat = track(new THREE.MeshStandardMaterial({ color: '#2b2620', roughness: 0.5, metalness: 0.6 }))
  const railGeo = track(new THREE.BoxGeometry(0.05, 0.05, ROOM_LEN - 3))
  const spotGeo = track(new THREE.CylinderGeometry(0.06, 0.075, 0.24, 12))

  for (const room of opts.rooms) {
    const zc = room.start - ROOM_LEN / 2
    const sky = new THREE.Mesh(skyGeo, skyMat)
    sky.rotation.x = Math.PI / 2
    sky.position.set(0, H - 0.01, zc)
    scene.add(sky)
    for (let i = -2; i <= 2; i++) {
      const mu = new THREE.Mesh(mullionGeo, skyFrameMat)
      mu.position.set(0, H - 0.05, zc + i * 2)
      scene.add(mu)
    }
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, rodMat)
      rail.position.set(side * 2.6, H - 0.12, zc)
      scene.add(rail)
      for (let k = -3; k <= 3; k++) {
        const sp = new THREE.Mesh(spotGeo, rodMat)
        sp.position.set(side * 2.6, H - 0.3, zc + k * 2.4)
        sp.rotation.z = side * 0.7
        scene.add(sp)
      }
    }
    // a soft pool of light on the floor in each room
    const pool = new THREE.SpotLight('#ffd29a', 30, 16, 0.7, 0.9, 1.6)
    pool.position.set(0, H - 0.2, zc + 1)
    pool.target.position.set(0, 0, zc - 1)
    scene.add(pool, pool.target)
  }

  // ---------- arches between rooms ----------
  const archGeo = track(
    new THREE.ExtrudeGeometry(archShape(W, H, 5.8, 3.3), { depth: 0.9, bevelEnabled: false, curveSegments: 40 }),
  )
  const archMat = track(
    new THREE.MeshStandardMaterial({ color: '#e8d0ad', roughness: 0.92, emissive: '#6a4a28', emissiveIntensity: 0.24 }),
  )
  const terraMat = track(new THREE.MeshStandardMaterial({ color: '#8a4630', roughness: 0.9 }))
  for (const room of opts.rooms) {
    const a = new THREE.Mesh(archGeo, room.terracotta ? terraMat : archMat)
    a.position.set(0, 0, room.start + 0.45)
    a.rotation.y = Math.PI // extrude toward -z
    a.position.z = room.start - 0.45 + 0.9
    scene.add(a)
  }

  // end wall with a bright opening: the exhibition continues
  const endMat = track(
    new THREE.MeshStandardMaterial({ color: '#e8d0ad', roughness: 0.95, emissive: '#6a4a28', emissiveIntensity: 0.22 }),
  )
  const endWall = new THREE.Mesh(
    track(new THREE.ShapeGeometry(archShape(W, H, 3.4, 3.6), 40)),
    endMat,
  )
  endWall.position.set(0, 0, zBack)
  scene.add(endWall)
  const glow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4, 6)),
    track(new THREE.MeshBasicMaterial({ color: '#fff0d4', fog: false, toneMapped: false })),
  )
  glow.position.set(0, 2.8, zBack - 0.6)
  scene.add(glow)

  // ---------- benches and plinths ----------
  const travertine = track(new THREE.MeshStandardMaterial({ color: '#e4d6bf', roughness: 0.6, map: stone }))
  const benchGeo = track(new THREE.BoxGeometry(0.62, 0.46, 2.6))
  const plinthGeo = track(new THREE.BoxGeometry(0.62, 1.05, 0.62))
  const vasePts: THREE.Vector2[] = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    vasePts.push(new THREE.Vector2(0.06 + Math.sin(t * Math.PI) * 0.17 + (t > 0.85 ? (t - 0.85) * 0.5 : 0), t * 0.55))
  }
  const vaseGeo = track(new THREE.LatheGeometry(vasePts, 28))
  const vaseMat = track(new THREE.MeshStandardMaterial({ color: '#c7ad8a', roughness: 0.45 }))
  opts.rooms.forEach((room, i) => {
    const zc = room.start - ROOM_LEN / 2
    const side = i % 2 === 0 ? -1 : 1
    const b = new THREE.Mesh(benchGeo, travertine)
    b.position.set(side * 1.75, 0.23, zc + 4)
    scene.add(b)
    const pz = room.start - 2.2
    const p = new THREE.Mesh(plinthGeo, travertine)
    p.position.set(-side * 3.7, 0.525, pz)
    const v = new THREE.Mesh(vaseGeo, vaseMat)
    v.position.set(-side * 3.7, 1.05, pz)
    scene.add(p, v)
  })

  // ---------- paintings ----------
  const loader = new THREE.TextureLoader()
  const washTex = track(radialTexture('rgba(255,210,150,0.95)', 'rgba(255,210,150,0)'))
  const shadowTex = track(radialTexture('rgba(40,26,12,0.55)', 'rgba(40,26,12,0)'))
  const goldMat = track(new THREE.MeshStandardMaterial({ color: '#a7803f', metalness: 0.85, roughness: 0.38 }))
  const floatMat = track(new THREE.MeshStandardMaterial({ color: '#3a2a1e', roughness: 0.6 }))
  const paintingMeshes: THREE.Mesh[] = []
  let pending = opts.placements.length
  let needsRender = true

  for (const pl of opts.placements) {
    const h = pl.h
    const w = h * pl.aspect
    const y = Math.max(2.85, 0.95 + h / 2)
    const x = (pl.side * W) / 2
    const group = new THREE.Group()
    group.position.set(x, y, pl.z)
    group.rotation.y = -pl.side * (Math.PI / 2)
    scene.add(group)

    // wall-washer glow above, soft shadow behind
    const wash = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w * 1.9, h * 2.1)),
      track(
        new THREE.MeshBasicMaterial({
          map: washTex,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    wash.position.set(0, h * 0.35, 0.012)
    const shadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w * 1.12, h * 1.14)),
      track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })),
    )
    shadow.position.set(0.06, -0.16, 0.014)
    // frame body (gives the gilt edge its depth)
    const body = pl.plain
      ? new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06)), floatMat)
      : new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.985, h * 0.985, 0.12)), goldMat)
    body.position.z = pl.plain ? 0.1 : 0.07
    const mat = track(new THREE.MeshBasicMaterial({ color: '#b9ad9c' }))
    const face = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), mat)
    face.position.z = 0.135
    face.userData.id = pl.id
    paintingMeshes.push(face)
    group.add(wash, shadow, body, face)

    loader.load(
      pl.src,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy()
        mat.map = track(tex)
        mat.color.set('#f4efe6')
        mat.needsUpdate = true
        needsRender = true
        if (--pending === 0) opts.onReady()
      },
      undefined,
      () => {
        if (--pending === 0) opts.onReady()
      },
    )
  }

  // ---------- camera motion ----------
  let targetZ = opts.camStart
  let currentZ = opts.camStart
  let yaw = 0
  let active = false
  let raf = 0
  let last = performance.now()
  let focusId: string | null = null

  const focusFor = (z: number) => {
    let best: Placement | null = null
    let bestScore = Infinity
    for (const pl of opts.placements) {
      const ahead = z - pl.z // > 0 painting ahead of the camera
      if (ahead < 0.5 || ahead > 11) continue
      const score = Math.abs(ahead - 4.5)
      if (score < bestScore) {
        bestScore = score
        best = pl
      }
    }
    return best
  }

  const tick = () => {
    raf = 0
    const now = performance.now()
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const k = 1 - Math.exp(-dt * 5.5)
    currentZ += (targetZ - currentZ) * k

    const f = focusFor(currentZ)
    // turn the head gently toward the work being approached
    let yawTarget = 0
    if (f) {
      const ahead = currentZ - f.z
      const weight = THREE.MathUtils.smoothstep(ahead, -1.5, 3) * (1 - THREE.MathUtils.smoothstep(ahead, 6, 11))
      yawTarget = -f.side * 0.2 * weight
    }
    yaw += (yawTarget - yaw) * k
    camera.position.z = currentZ
    camera.rotation.set(0, yaw, 0)

    const id = f ? f.id : null
    if (id !== focusId) {
      focusId = id
      opts.onFocus(id)
    }

    renderer.render(scene, camera)
    needsRender = false
    const moving = Math.abs(targetZ - currentZ) > 0.002 || Math.abs(yawTarget - yaw) > 0.0005
    if (active && (moving || needsRender)) raf = requestAnimationFrame(tick)
  }
  const kick = () => {
    if (!raf && active) {
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
  }

  // keep rendering briefly while textures stream in
  const loadPoll = window.setInterval(() => {
    if (needsRender) kick()
    if (pending <= 0) window.clearInterval(loadPoll)
  }, 120)

  // ---------- picking ----------
  const ray = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const pick = (e: PointerEvent) => {
    const r = renderer.domElement.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, camera)
    const hit = ray.intersectObjects(paintingMeshes, false)[0]
    return hit && hit.distance < 22 ? (hit.object.userData.id as string) : null
  }
  const onMove = (e: PointerEvent) => {
    renderer.domElement.style.cursor = pick(e) ? 'pointer' : ''
  }
  let downAt: { x: number; y: number } | null = null
  const onDown = (e: PointerEvent) => (downAt = { x: e.clientX, y: e.clientY })
  const onUp = (e: PointerEvent) => {
    if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return
    const id = pick(e)
    if (id) opts.onSelect(id)
  }
  renderer.domElement.addEventListener('pointermove', onMove)
  renderer.domElement.addEventListener('pointerdown', onDown)
  renderer.domElement.addEventListener('pointerup', onUp)

  const resize = () => {
    const w = container.clientWidth
    const h = container.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    camera.aspect = w / h
    // keep the corridor readable on tall or narrow viewports
    camera.fov = w / h < 1.2 ? 68 : 58
    camera.updateProjectionMatrix()
    needsRender = true
    kick()
  }
  resize()

  return {
    setProgress(p) {
      const e = Math.min(1, Math.max(0, p))
      targetZ = opts.camStart + (opts.camEnd - opts.camStart) * e
      kick()
    },
    setActive(on) {
      active = on
      if (on) {
        needsRender = true
        kick()
      } else if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    },
    resize,
    dispose() {
      active = false
      cancelAnimationFrame(raf)
      window.clearInterval(loadPoll)
      renderer.domElement.removeEventListener('pointermove', onMove)
      renderer.domElement.removeEventListener('pointerdown', onDown)
      renderer.domElement.removeEventListener('pointerup', onUp)
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose()
      })
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
