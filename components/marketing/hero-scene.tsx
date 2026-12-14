'use client'

import { useEffect, useRef, useState } from 'react'
import { StudyObject } from './study-object'

/**
 * The landing-page 3D hero: a faceted champagne "knowledge gem" with the
 * product's four surfaces (quiz, flashcard, live room, mastery) orbiting it
 * as floating cards. Plain three.js, loaded lazily on the client so it never
 * touches the server bundle or blocks first paint.
 *
 * Falls back to the CSS StudyObject when WebGL is unavailable, and renders a
 * single still frame when the visitor prefers reduced motion.
 */
export function HeroScene() {
  const mountRef = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<'loading' | 'webgl' | 'fallback'>('loading')

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    if (!hasWebGL()) {
      setMode('fallback')
      return
    }

    let disposed = false
    let cleanup: (() => void) | undefined

    import('three')
      .then(async (THREE) => {
        if (disposed) return
        const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js')
        if (disposed) return
        cleanup = buildScene(THREE, RoomEnvironment, mount)
        setMode('webgl')
      })
      .catch(() => setMode('fallback'))

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [])

  return (
    <div className="relative w-full h-full" aria-hidden>
      {/* Soft champagne bloom + floor shadow, shared by both renderers */}
      <div
        className="absolute inset-[8%] rounded-full blur-3xl pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(205,160,111,0.30), rgba(205,160,111,0) 65%)',
        }}
      />
      <div
        className="absolute left-1/2 bottom-[6%] -translate-x-1/2 w-[55%] h-8 rounded-[50%] blur-xl pointer-events-none"
        style={{ background: 'rgba(60,40,20,0.16)' }}
      />

      <div
        ref={mountRef}
        className="absolute inset-0 transition-opacity duration-700"
        style={{ opacity: mode === 'webgl' ? 1 : 0 }}
      />

      {mode === 'fallback' && (
        <div className="absolute inset-0 flex items-center justify-center">
          <StudyObject size={300} />
        </div>
      )}
    </div>
  )
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

/* ───────────────────────────── Scene ───────────────────────────── */

type Three = typeof import('three')

function buildScene(
  THREE: Three,
  RoomEnvironment: typeof import('three/examples/jsm/environments/RoomEnvironment.js').RoomEnvironment,
  mount: HTMLDivElement
) {
  const reduceMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.classList.contains('a11y-reduce-motion')

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  renderer.domElement.style.display = 'block'
  mount.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envTex

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
  camera.position.set(0, 0.35, 9.2)

  scene.add(new THREE.AmbientLight(0xffffff, 0.35))
  const key = new THREE.DirectionalLight(0xfff1dc, 1.6)
  key.position.set(4, 6, 5)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xcda06f, 1.2)
  rim.position.set(-5, -2, -4)
  scene.add(rim)

  const root = new THREE.Group()
  scene.add(root)

  const disposables: { dispose: () => void }[] = [envTex, pmrem]
  const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x)

  /* — Central gem — */
  const gemGeo = track(new THREE.IcosahedronGeometry(1.05, 0))
  const gemMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xcda06f,
      metalness: 1,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      flatShading: true,
    })
  )
  const gem = new THREE.Mesh(gemGeo, gemMat)
  root.add(gem)

  const shellGeo = track(new THREE.IcosahedronGeometry(1.45, 1))
  const shellMat = track(
    new THREE.MeshBasicMaterial({ color: 0x9c6d44, wireframe: true, transparent: true, opacity: 0.22 })
  )
  const shell = new THREE.Mesh(shellGeo, shellMat)
  root.add(shell)

  /* — Orbit rings — */
  const ringMat = track(new THREE.MeshStandardMaterial({ color: 0xcda06f, metalness: 1, roughness: 0.3 }))
  const ring1 = new THREE.Mesh(track(new THREE.TorusGeometry(2.3, 0.012, 8, 160)), ringMat)
  ring1.rotation.set(Math.PI / 2.25, 0.15, 0)
  root.add(ring1)
  const ring2 = new THREE.Mesh(track(new THREE.TorusGeometry(1.95, 0.008, 8, 140)), ringMat)
  ring2.rotation.set(Math.PI / 1.7, -0.5, 0.3)
  root.add(ring2)

  /* — Gold dust — */
  const COUNT = 260
  const pos = new Float32Array(COUNT * 3)
  for (let i = 0; i < COUNT; i++) {
    const r = 2.2 + Math.random() * 2.2
    const t = Math.random() * Math.PI * 2
    const y = (Math.random() - 0.5) * 3.2
    pos[i * 3] = Math.cos(t) * r
    pos[i * 3 + 1] = y
    pos[i * 3 + 2] = Math.sin(t) * r
  }
  const dustGeo = track(new THREE.BufferGeometry())
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const dustMat = track(
    new THREE.PointsMaterial({ color: 0xb5835a, size: 0.035, transparent: true, opacity: 0.7, depthWrite: false })
  )
  const dust = new THREE.Points(dustGeo, dustMat)
  root.add(dust)

  /* — Orbiting product cards — */
  const cardShape = roundedRect(THREE, 1.5, 1.9, 0.14)
  const cardGeo = track(
    new THREE.ExtrudeGeometry(cardShape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 })
  )
  cardGeo.center()
  const faceGeo = track(new THREE.PlaneGeometry(1.5, 1.9))
  const edgeMat = track(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.6 }))

  const drawers = [drawQuiz, drawFlashcard, drawLive, drawMastery]
  const cards = drawers.map((draw, i) => {
    const tex = track(new THREE.CanvasTexture(makeCanvas(draw)))
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    const faceMat = track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }))
    const g = new THREE.Group()
    g.add(new THREE.Mesh(cardGeo, edgeMat))
    const face = new THREE.Mesh(faceGeo, faceMat)
    face.position.z = 0.04
    g.add(face)
    g.scale.setScalar(0.85)
    root.add(g)
    return { g, phase: (i / drawers.length) * Math.PI * 2 }
  })

  /* — Sizing — */
  const resize = () => {
    const w = mount.clientWidth || 1
    const h = mount.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // Pull the camera back until the whole orbit fits the frame width.
    const halfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    camera.position.z = Math.max(7.6, 3.35 / (halfFov * camera.aspect))
    camera.updateProjectionMatrix()
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(mount)

  /* — Pointer parallax — */
  const target = { x: 0, y: 0 }
  const onPointer = (e: PointerEvent) => {
    target.x = (e.clientX / window.innerWidth) * 2 - 1
    target.y = (e.clientY / window.innerHeight) * 2 - 1
  }
  window.addEventListener('pointermove', onPointer, { passive: true })

  /* — Loop, paused while off-screen — */
  let visible = true
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible && !reduceMotion) start()
  })
  io.observe(mount)

  const clock = new THREE.Clock()
  let raf = 0
  let running = false
  const tmp = new THREE.Vector3()

  const frame = (t: number) => {
    gem.rotation.y = t * 0.35
    gem.rotation.x = Math.sin(t * 0.4) * 0.25
    shell.rotation.y = -t * 0.12
    shell.rotation.z = t * 0.05
    ring1.rotation.z = t * 0.08
    ring2.rotation.z = -t * 0.06
    dust.rotation.y = t * 0.03

    const R = 2.35
    cards.forEach(({ g, phase }) => {
      const a = phase + t * 0.22
      g.position.set(Math.cos(a) * R, Math.sin(a * 2 + phase) * 0.25 + Math.sin(a) * 0.55, Math.sin(a) * R * 0.7)
      // Face the camera with a slight lean so the cards read as physical objects.
      tmp.copy(camera.position)
      root.worldToLocal(tmp)
      g.lookAt(tmp)
      g.rotateZ(Math.sin(a) * 0.08)
      g.rotateY(Math.cos(a) * 0.25)
    })

    root.rotation.y += (target.x * 0.35 - root.rotation.y) * 0.04
    root.rotation.x += (target.y * 0.15 + 0.05 - root.rotation.x) * 0.04
    renderer.render(scene, camera)
  }

  const loop = () => {
    if (!running) return
    if (!visible) {
      running = false
      return
    }
    frame(clock.getElapsedTime())
    raf = requestAnimationFrame(loop)
  }
  const start = () => {
    if (running) return
    running = true
    raf = requestAnimationFrame(loop)
  }

  if (reduceMotion) {
    frame(1.2)
    const still = () => frame(1.2)
    ro.disconnect()
    const ro2 = new ResizeObserver(() => (resize(), still()))
    ro2.observe(mount)
    disposables.push({ dispose: () => ro2.disconnect() })
  } else {
    start()
  }

  return () => {
    running = false
    cancelAnimationFrame(raf)
    ro.disconnect()
    io.disconnect()
    window.removeEventListener('pointermove', onPointer)
    disposables.forEach((d) => d.dispose())
    renderer.dispose()
    renderer.domElement.remove()
  }
}

function roundedRect(THREE: Three, w: number, h: number, r: number) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

/* ─────────────────────── Card face textures ─────────────────────── */

const W = 450
const H = 570
const INK = '#111111'
const MUTED = '#8b8b87'
const GOLD = '#a9774b'
const FONT = 'Inter, "Segoe UI", system-ui, sans-serif'

function makeCanvas(draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')!
  rr(c, 0, 0, W, H, 42)
  const bg = c.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#ffffff')
  bg.addColorStop(1, '#f6f4f0')
  c.fillStyle = bg
  c.fill()
  draw(c)
  return canvas
}

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
}

function eyebrow(c: CanvasRenderingContext2D, text: string, y = 64) {
  c.fillStyle = GOLD
  c.font = `700 20px ${FONT}`
  c.letterSpacing = '4px'
  c.fillText(text, 40, y)
  c.letterSpacing = '0px'
}

function drawQuiz(c: CanvasRenderingContext2D) {
  eyebrow(c, 'QUESTION 3 / 10')
  c.fillStyle = INK
  c.font = `800 32px ${FONT}`
  c.fillText('Which organelle', 40, 122)
  c.fillText('produces ATP?', 40, 162)
  const opts = ['Nucleus', 'Ribosome', 'Mitochondria', 'Golgi body']
  opts.forEach((o, i) => {
    const y = 200 + i * 86
    const ok = i === 2
    rr(c, 36, y, W - 72, 68, 18)
    c.fillStyle = ok ? 'rgba(205,160,111,0.18)' : 'rgba(0,0,0,0.035)'
    c.fill()
    c.strokeStyle = ok ? 'rgba(169,119,75,0.7)' : 'rgba(0,0,0,0.06)'
    c.lineWidth = 2
    c.stroke()
    rr(c, 54, y + 18, 32, 32, 9)
    c.fillStyle = ok ? GOLD : 'rgba(0,0,0,0.07)'
    c.fill()
    c.fillStyle = ok ? '#fff' : MUTED
    c.font = `700 18px ${FONT}`
    c.fillText('ABCD'[i], 63, y + 41)
    c.fillStyle = ok ? '#6f4a2d' : '#444'
    c.font = `${ok ? 700 : 500} 24px ${FONT}`
    c.fillText(o, 104, y + 43)
  })
}

function drawFlashcard(c: CanvasRenderingContext2D) {
  eyebrow(c, 'FLASHCARD')
  c.fillStyle = INK
  c.font = `900 44px ${FONT}`
  c.fillText('Osmosis', 40, 190)
  c.fillStyle = '#444'
  c.font = `500 24px ${FONT}`
  ;['Water moving across a', 'semi-permeable membrane', 'to a higher solute', 'concentration.'].forEach((l, i) =>
    c.fillText(l, 40, 250 + i * 36)
  )
  rr(c, 40, 460, 170, 56, 28)
  c.fillStyle = INK
  c.fill()
  c.fillStyle = '#fff'
  c.font = `700 20px ${FONT}`
  c.fillText('Got it ✓', 76, 496)
  c.fillStyle = MUTED
  c.fillText('Again', 250, 496)
}

function drawLive(c: CanvasRenderingContext2D) {
  eyebrow(c, '● LIVE ROOM')
  c.fillStyle = INK
  c.font = `800 32px ${FONT}`
  c.fillText('Biology sprint', 40, 118)
  const rows: [string, number][] = [
    ['Priya', 940],
    ['You', 880],
    ['Marcus', 720],
    ['Lena', 610],
  ]
  rows.forEach(([n, s], i) => {
    const y = 160 + i * 84
    const me = n === 'You'
    rr(c, 36, y, W - 72, 66, 18)
    c.fillStyle = me ? 'rgba(205,160,111,0.18)' : 'rgba(0,0,0,0.035)'
    c.fill()
    c.fillStyle = me ? GOLD : MUTED
    c.font = `800 22px ${FONT}`
    c.fillText(String(i + 1), 58, y + 42)
    c.fillStyle = INK
    c.font = `${me ? 800 : 600} 24px ${FONT}`
    c.fillText(n, 96, y + 42)
    c.textAlign = 'right'
    c.fillStyle = me ? GOLD : '#444'
    c.fillText(String(s), W - 60, y + 42)
    c.textAlign = 'left'
  })
  rr(c, 40, 516, W - 80, 10, 5)
  c.fillStyle = 'rgba(0,0,0,0.07)'
  c.fill()
  rr(c, 40, 516, (W - 80) * 0.62, 10, 5)
  c.fillStyle = GOLD
  c.fill()
}

function drawMastery(c: CanvasRenderingContext2D) {
  eyebrow(c, 'TOPIC MASTERY')
  c.fillStyle = INK
  c.font = `900 84px ${FONT}`
  c.fillText('86%', 36, 170)
  c.fillStyle = '#0f9b6c'
  c.font = `700 22px ${FONT}`
  c.fillText('▲ 12% this week', 40, 210)
  const bars = [0.42, 0.55, 0.5, 0.68, 0.74, 0.81, 0.86]
  const bw = 38
  bars.forEach((v, i) => {
    const h = v * 230
    const x = 40 + i * (bw + 16)
    rr(c, x, 520 - h, bw, h, 10)
    const g = c.createLinearGradient(0, 520 - h, 0, 520)
    g.addColorStop(0, i === bars.length - 1 ? '#cda06f' : '#e7d3b4')
    g.addColorStop(1, i === bars.length - 1 ? '#9c6d44' : '#f3eadb')
    c.fillStyle = g
    c.fill()
  })
}
