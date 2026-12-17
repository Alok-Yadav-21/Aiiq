'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Decorative 3D scene for the competition screens: a champagne-metal trophy
 * gem inside two tilted rings, with shards orbiting it. `variant="duel"` puts
 * two gems face to face for 1-on-1 lobbies.
 *
 * Plain three.js, imported lazily on the client. Pauses when off screen,
 * renders one still frame for reduced motion, and falls back to a CSS glow
 * when WebGL isn't available. Always aria-hidden: it carries no information.
 */
export function ArenaScene({ variant = 'trophy', className = '' }: { variant?: 'trophy' | 'duel'; className?: string }) {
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
        cleanup = build(THREE, env.RoomEnvironment, mount, variant)
        setMode('webgl')
      })
      .catch(() => setMode('fallback'))
    return () => { disposed = true; cleanup?.() }
  }, [variant])

  return (
    <div className={`relative ${className}`} aria-hidden>
      <div
        className="absolute inset-[10%] rounded-full blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(216,185,138,0.45), rgba(216,185,138,0) 65%)' }}
      />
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

function build(THREE: Three, RoomEnvironment: any, mount: HTMLDivElement, variant: 'trophy' | 'duel') {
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

  const gold = new THREE.MeshStandardMaterial({ color: 0xd8b98a, metalness: 1, roughness: 0.22, flatShading: true })
  const rose = new THREE.MeshStandardMaterial({ color: 0xb5835a, metalness: 1, roughness: 0.3, flatShading: true })
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xefd9b8, metalness: 1, roughness: 0.15 })
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.05, transmission: 0.9, thickness: 0.6, transparent: true, opacity: 0.6 })

  const root = new THREE.Group()
  scene.add(root)
  const disposables: { dispose(): void }[] = [gold, rose, ringMat, glass, envTex, pmrem]
  const geo = <T extends { dispose(): void }>(g: T) => { disposables.push(g); return g }

  const spinners: { obj: import('three').Object3D; speed: number; axis: 'x' | 'y' | 'z' }[] = []
  const orbiters: { obj: import('three').Object3D; r: number; speed: number; phase: number; y: number }[] = []

  if (variant === 'trophy') {
    const gem = new THREE.Mesh(geo(new THREE.OctahedronGeometry(1.35, 0)), gold)
    gem.scale.set(1, 1.35, 1)
    root.add(gem)
    spinners.push({ obj: gem, speed: 0.5, axis: 'y' })
    const ring1 = new THREE.Mesh(geo(new THREE.TorusGeometry(2.3, 0.05, 16, 120)), ringMat)
    ring1.rotation.set(1.2, 0.2, 0)
    const ring2 = new THREE.Mesh(geo(new THREE.TorusGeometry(2.7, 0.035, 16, 120)), ringMat)
    ring2.rotation.set(1.9, -0.5, 0.4)
    root.add(ring1, ring2)
    spinners.push({ obj: ring1, speed: 0.25, axis: 'z' }, { obj: ring2, speed: -0.18, axis: 'z' })
  } else {
    for (const side of [-1, 1]) {
      const gem = new THREE.Mesh(geo(new THREE.OctahedronGeometry(0.95, 0)), side < 0 ? gold : rose)
      gem.scale.set(1, 1.3, 1)
      gem.position.set(side * 1.9, 0, 0)
      root.add(gem)
      spinners.push({ obj: gem, speed: 0.6 * side, axis: 'y' })
    }
    const ring = new THREE.Mesh(geo(new THREE.TorusGeometry(0.55, 0.06, 16, 80)), ringMat)
    ring.rotation.x = Math.PI / 2.4
    root.add(ring)
    spinners.push({ obj: ring, speed: 0.8, axis: 'z' })
  }

  // Orbiting shards
  const shardGeo = geo(new THREE.TetrahedronGeometry(0.16, 0))
  const cubeGeo = geo(new THREE.BoxGeometry(0.2, 0.2, 0.2))
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(i % 3 === 0 ? cubeGeo : shardGeo, i % 4 === 0 ? glass : i % 2 ? gold : rose)
    root.add(m)
    orbiters.push({ obj: m, r: 2.6 + (i % 5) * 0.35, speed: 0.12 + (i % 4) * 0.05, phase: (i / 14) * Math.PI * 2, y: ((i % 7) - 3) * 0.35 })
    spinners.push({ obj: m, speed: 1 + (i % 3) * 0.5, axis: i % 2 ? 'x' : 'y' })
  }

  const key = new THREE.DirectionalLight(0xffffff, 1.2)
  key.position.set(3, 4, 5)
  scene.add(key, new THREE.AmbientLight(0xffffff, 0.3))

  const resize = () => {
    const w = mount.clientWidth || 1
    const h = mount.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // Keep the whole arena in frame on narrow (phone) boxes.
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

  const clock = new THREE.Clock()
  const frame = (t: number) => {
    for (const s of spinners) s.obj.rotation[s.axis] += s.speed * 0.016
    for (const o of orbiters) {
      const a = o.phase + t * o.speed
      o.obj.position.set(Math.cos(a) * o.r, o.y + Math.sin(t + o.phase) * 0.15, Math.sin(a) * o.r * 0.5)
    }
    root.rotation.y += (px * 0.25 - root.rotation.y) * 0.05
    root.rotation.x += (py * 0.12 - root.rotation.x) * 0.05
    renderer.render(scene, camera)
  }

  let raf = 0
  let visible = true
  const loop = () => {
    raf = requestAnimationFrame(loop)
    if (visible) frame(clock.getElapsedTime())
  }
  if (reduceMotion) frame(0.8)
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
