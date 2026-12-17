'use client'

import { useEffect, useRef, useState } from 'react'

export type Scene3DVariant = 'shield' | 'study' | 'network' | 'bars'

/**
 * Decorative 3D scenes for page heroes, in the same material language as the
 * competition arena (components/compete/arena-scene.tsx):
 *  - shield:  cyber security — a metal shield inside a wireframe globe, with data packets in orbit
 *  - study:   subjects/dashboard — floating books and a quiz card
 *  - network: friends — glowing people-nodes linked into a network
 *  - bars:    analytics — a 3D bar chart rising on a disc
 *
 * three.js is imported lazily on the client. The scene pauses off screen,
 * renders one still frame for reduced motion, and falls back to a CSS glow
 * when WebGL is missing. Always aria-hidden.
 */
export function Scene3D({ variant, className = '', tone = 'gold' }: { variant: Scene3DVariant; className?: string; tone?: 'gold' | 'cyber' }) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<'loading' | 'webgl' | 'fallback'>('loading')

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    if (!hasWebGL()) { setMode('fallback'); return }
    let disposed = false
    let cleanup: (() => void) | undefined
    Promise.all([import('three'), import('three/examples/jsm/environments/RoomEnvironment.js')])
      .then(([THREE, env]) => {
        if (disposed) return
        cleanup = build(THREE, env.RoomEnvironment, mount, variant, tone)
        setMode('webgl')
      })
      .catch(() => setMode('fallback'))
    return () => { disposed = true; cleanup?.() }
  }, [variant, tone])

  const glow = tone === 'cyber' ? 'rgba(56,225,208,0.38)' : 'rgba(216,185,138,0.45)'
  return (
    <div className={`relative ${className}`} aria-hidden>
      <div className="absolute inset-[10%] rounded-full blur-3xl pointer-events-none" style={{ background: `radial-gradient(circle, ${glow}, transparent 65%)` }} />
      {mode === 'fallback' && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="arena-fallback-gem" />
        </div>
      )}
      <div ref={mountRef} className="absolute inset-0" />
    </div>
  )
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

type Three = typeof import('three')
type Obj = import('three').Object3D

function build(THREE: Three, RoomEnvironment: any, mount: HTMLDivElement, variant: Scene3DVariant, tone: 'gold' | 'cyber') {
  const reduceMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.classList.contains('a11y-reduce-motion')

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  Object.assign(renderer.domElement.style, { width: '100%', height: '100%', display: 'block' })
  mount.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envTex

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
  camera.position.set(0, 0.2, 9)

  const accent = tone === 'cyber' ? 0x38e1d0 : 0xd8b98a
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8b98a, metalness: 1, roughness: 0.22, flatShading: true })
  const rose = new THREE.MeshStandardMaterial({ color: 0xb5835a, metalness: 1, roughness: 0.3, flatShading: true })
  const cyan = new THREE.MeshStandardMaterial({ color: 0x38e1d0, metalness: 0.85, roughness: 0.25, emissive: 0x0b5f58, emissiveIntensity: 0.6, flatShading: true })
  const ink = new THREE.MeshStandardMaterial({ color: 0x2b2520, metalness: 0.4, roughness: 0.5 })
  const paper = new THREE.MeshStandardMaterial({ color: 0xf7f1e8, metalness: 0, roughness: 0.7 })
  const lineMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.35 })
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.6, transparent: true, opacity: 0.6 })

  const disposables: { dispose(): void }[] = [gold, rose, cyan, ink, paper, lineMat, glass, envTex, pmrem]
  const geo = <T extends { dispose(): void }>(g: T) => { disposables.push(g); return g }

  const root = new THREE.Group()
  scene.add(root)
  const spinners: { obj: Obj; speed: number; axis: 'x' | 'y' | 'z' }[] = []
  const orbiters: { obj: Obj; r: number; speed: number; phase: number; y: number }[] = []
  const bobbers: { obj: Obj; base: number; amp: number; phase: number }[] = []
  const growers: { obj: Obj; target: number; phase: number }[] = []

  const addShards = (count: number, mats: import('three').Material[], radius = 2.6) => {
    const shard = geo(new THREE.TetrahedronGeometry(0.15, 0))
    const cube = geo(new THREE.BoxGeometry(0.18, 0.18, 0.18))
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(i % 3 === 0 ? cube : shard, mats[i % mats.length])
      root.add(m)
      orbiters.push({ obj: m, r: radius + (i % 5) * 0.3, speed: 0.12 + (i % 4) * 0.05, phase: (i / count) * Math.PI * 2, y: ((i % 7) - 3) * 0.32 })
      spinners.push({ obj: m, speed: 1 + (i % 3) * 0.5, axis: i % 2 ? 'x' : 'y' })
    }
  }

  if (variant === 'shield') {
    // Shield outline, extruded with a bevel
    const s = new THREE.Shape()
    s.moveTo(0, 1.55)
    s.bezierCurveTo(0.6, 1.25, 1.05, 1.2, 1.3, 1.2)
    s.bezierCurveTo(1.3, 0.2, 1.0, -0.9, 0, -1.6)
    s.bezierCurveTo(-1.0, -0.9, -1.3, 0.2, -1.3, 1.2)
    s.bezierCurveTo(-1.05, 1.2, -0.6, 1.25, 0, 1.55)
    const shieldGeo = geo(new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 3, curveSegments: 24 }))
    shieldGeo.center()
    const shield = new THREE.Group()
    shield.add(new THREE.Mesh(shieldGeo, tone === 'cyber' ? cyan : gold))
    // Keyhole emblem
    const hole = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 32)), gold)
    hole.rotation.x = Math.PI / 2
    hole.position.set(0, 0.25, 0.3)
    const slot = new THREE.Mesh(geo(new THREE.BoxGeometry(0.16, 0.55, 0.2)), gold)
    slot.position.set(0, -0.15, 0.3)
    shield.add(hole, slot)
    root.add(shield)
    bobbers.push({ obj: shield, base: 0, amp: 0.12, phase: 0 })
    spinners.push({ obj: shield, speed: 0.35, axis: 'y' })

    // Wireframe globe
    const globe = new THREE.LineSegments(geo(new THREE.EdgesGeometry(geo(new THREE.IcosahedronGeometry(2.55, 1)))), lineMat)
    root.add(globe)
    spinners.push({ obj: globe, speed: -0.08, axis: 'y' })
    const ring = new THREE.Mesh(geo(new THREE.TorusGeometry(2.9, 0.03, 12, 140)), gold)
    ring.rotation.set(1.25, 0.3, 0)
    root.add(ring)
    spinners.push({ obj: ring, speed: 0.2, axis: 'z' })
    addShards(16, [cyan, gold, glass], 2.7)
  }

  if (variant === 'study') {
    const mats = [gold, rose, tone === 'cyber' ? cyan : gold]
    for (let i = 0; i < 3; i++) {
      const book = new THREE.Group()
      const cover = new THREE.Mesh(geo(new THREE.BoxGeometry(2.1, 0.32, 1.5)), mats[i])
      const pages = new THREE.Mesh(geo(new THREE.BoxGeometry(1.95, 0.24, 1.42)), paper)
      pages.position.x = 0.06
      book.add(cover, pages)
      book.position.set((i - 1) * 0.12, -0.7 + i * 0.4, 0)
      book.rotation.y = (i - 1) * 0.25
      root.add(book)
      bobbers.push({ obj: book, base: book.position.y, amp: 0.05, phase: i })
    }
    // Quiz card floating above the stack
    const card = new THREE.Group()
    card.add(new THREE.Mesh(geo(new THREE.BoxGeometry(1.7, 1.05, 0.06)), paper))
    for (let i = 0; i < 3; i++) {
      const line = new THREE.Mesh(geo(new THREE.BoxGeometry(i === 0 ? 1.2 : 0.9, 0.09, 0.07)), i === 1 ? gold : ink)
      line.position.set(i === 0 ? -0.1 : -0.25, 0.25 - i * 0.25, 0.02)
      card.add(line)
    }
    card.position.set(0.3, 1.25, 0.3)
    card.rotation.set(-0.25, -0.35, 0.08)
    root.add(card)
    bobbers.push({ obj: card, base: 1.25, amp: 0.15, phase: 1.5 })
    const ring = new THREE.Mesh(geo(new THREE.TorusGeometry(2.5, 0.035, 12, 120)), gold)
    ring.rotation.set(1.3, 0.2, 0)
    root.add(ring)
    spinners.push({ obj: ring, speed: 0.18, axis: 'z' })
    addShards(10, [gold, rose, glass], 2.6)
  }

  if (variant === 'network') {
    const nodeGeo = geo(new THREE.IcosahedronGeometry(0.22, 1))
    const points: import('three').Vector3[] = []
    for (let i = 0; i < 18; i++) {
      // Fibonacci sphere
      const y = 1 - (i / 17) * 2
      const r = Math.sqrt(1 - y * y)
      const t = i * 2.399963
      points.push(new THREE.Vector3(Math.cos(t) * r * 2.2, y * 1.9, Math.sin(t) * r * 2.2))
    }
    const net = new THREE.Group()
    points.forEach((p, i) => {
      const n = new THREE.Mesh(nodeGeo, i % 4 === 0 ? rose : gold)
      n.position.copy(p)
      n.scale.setScalar(i % 5 === 0 ? 1.5 : 1)
      net.add(n)
    })
    const linePts: number[] = []
    points.forEach((a, i) => points.forEach((b, j) => {
      if (j > i && a.distanceTo(b) < 2.1) linePts.push(a.x, a.y, a.z, b.x, b.y, b.z)
    }))
    const lg = geo(new THREE.BufferGeometry())
    lg.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3))
    net.add(new THREE.LineSegments(lg, lineMat))
    const core = new THREE.Mesh(geo(new THREE.OctahedronGeometry(0.75, 0)), gold)
    core.scale.set(1, 1.3, 1)
    net.add(core)
    spinners.push({ obj: core, speed: 0.6, axis: 'y' })
    root.add(net)
    spinners.push({ obj: net, speed: 0.15, axis: 'y' })
  }

  if (variant === 'bars') {
    const disc = new THREE.Mesh(geo(new THREE.CylinderGeometry(2.4, 2.4, 0.12, 64)), ink)
    disc.position.y = -1.3
    root.add(disc)
    const heights = [1.0, 1.7, 1.3, 2.3, 1.9]
    heights.forEach((h, i) => {
      const bar = new THREE.Mesh(geo(new THREE.BoxGeometry(0.55, 1, 0.55)), i === 3 ? gold : i % 2 ? rose : gold)
      bar.position.set((i - 2) * 0.8, -1.25, (i % 2) * 0.3 - 0.15)
      bar.scale.y = reduceMotion ? h : 0.01
      root.add(bar)
      growers.push({ obj: bar, target: h, phase: i * 0.15 })
    })
    const ring = new THREE.Mesh(geo(new THREE.TorusGeometry(2.7, 0.03, 12, 120)), gold)
    ring.rotation.set(1.45, 0, 0)
    ring.position.y = -1.2
    root.add(ring)
    spinners.push({ obj: ring, speed: 0.2, axis: 'z' })
    addShards(8, [gold, glass], 2.8)
    root.rotation.x = 0.25
  }

  const key = new THREE.DirectionalLight(0xffffff, 1.2)
  key.position.set(3, 4, 5)
  const rim = new THREE.PointLight(accent, 12, 20)
  rim.position.set(-3, 2, -2)
  scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.3))

  const resize = () => {
    const w = mount.clientWidth || 1
    const h = mount.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.z = w / h < 1 ? 9 / Math.max(0.55, w / h) : 9
    camera.updateProjectionMatrix()
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(mount)

  let px = 0, py = 0
  const onPointer = (e: PointerEvent) => {
    const r = mount.getBoundingClientRect()
    px = ((e.clientX - r.left) / r.width - 0.5) * 2
    py = ((e.clientY - r.top) / r.height - 0.5) * 2
  }
  window.addEventListener('pointermove', onPointer, { passive: true })

  const baseX = root.rotation.x
  const clock = new THREE.Clock()
  const frame = (t: number) => {
    for (const s of spinners) s.obj.rotation[s.axis] += s.speed * 0.016
    for (const o of orbiters) {
      const a = o.phase + t * o.speed
      o.obj.position.set(Math.cos(a) * o.r, o.y + Math.sin(t + o.phase) * 0.15, Math.sin(a) * o.r * 0.5)
    }
    for (const b of bobbers) b.obj.position.y = b.base + Math.sin(t * 1.2 + b.phase) * b.amp
    for (const g of growers) {
      const k = Math.min(1, Math.max(0, (t - g.phase) / 1.2))
      const eased = 1 - Math.pow(1 - k, 3)
      g.obj.scale.y = Math.max(0.01, g.target * eased)
      g.obj.position.y = -1.25 + g.obj.scale.y / 2
    }
    root.rotation.y += (px * 0.3 - root.rotation.y) * 0.05
    root.rotation.x += (baseX + py * 0.12 - root.rotation.x) * 0.05
    renderer.render(scene, camera)
  }

  let raf = 0
  let visible = true
  const loop = () => {
    raf = requestAnimationFrame(loop)
    if (visible) frame(clock.getElapsedTime())
  }
  if (reduceMotion) frame(3)
  else loop()

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
  io.observe(mount)

  return () => {
    cancelAnimationFrame(raf)
    io.disconnect()
    ro.disconnect()
    window.removeEventListener('pointermove', onPointer)
    disposables.forEach((d) => d.dispose())
    renderer.dispose()
    renderer.domElement.remove()
  }
}
