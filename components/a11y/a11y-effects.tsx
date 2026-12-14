'use client'

import { useEffect, useState } from 'react'
import { useA11y } from '@/lib/a11y-store'
import { speak } from '@/lib/a11y-feedback'

/* Applies the stored accessibility settings to <html>, renders the screen
   reader live regions and the reading guide, and wires the Alt+A shortcut. */
export function A11yEffects() {
  const s = useA11y()
  const [systemDark, setSystemDark] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    setSystemDark(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const dark = s.theme === 'dark' || (s.theme === 'system' && systemDark)

  useEffect(() => {
    const root = document.documentElement
    const flags: Record<string, boolean> = {
      'a11y-dark': dark,
      'a11y-contrast': s.highContrast,
      'a11y-colourblind': s.colourBlind,
      'a11y-dyslexia': s.dyslexia,
      'a11y-reduce-motion': s.reduceMotion,
      'a11y-deafblind': s.deafblind,
      'a11y-links': s.highlightLinks,
      'a11y-big-cursor': s.bigCursor,
    }
    for (const [cls, on] of Object.entries(flags)) root.classList.toggle(cls, on)
    if (s.textSpacing === 'normal') root.removeAttribute('data-a11y-spacing')
    else root.setAttribute('data-a11y-spacing', s.textSpacing)
    if (s.colourFilter === 'none') root.removeAttribute('data-a11y-filter')
    else root.setAttribute('data-a11y-filter', s.colourFilter)
    root.style.fontSize = s.textScale === 100 ? '' : `${s.textScale}%`
    // The accessibility panel and its button grow with text size only up to
    // 125%, so at very large sizes they still fit on a phone screen.
    root.style.setProperty('--a11y-ui-zoom', String(Math.min(s.textScale, 125) / s.textScale))
    if (s.textScale >= 150) root.setAttribute('data-a11y-large', '')
    else root.removeAttribute('data-a11y-large')
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', dark ? '#141311' : '#e4e3e0')
  }, [dark, s.highContrast, s.colourBlind, s.dyslexia, s.reduceMotion, s.deafblind, s.textScale, s.highlightLinks, s.bigCursor, s.textSpacing, s.colourFilter])

  // Alt + A opens / closes the accessibility panel from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'a' || e.key === 'A' || e.code === 'KeyA')) {
        e.preventDefault()
        const { panelOpen, setPanelOpen } = useA11y.getState()
        setPanelOpen(!panelOpen)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Read selected text aloud: speaks whatever you highlight, once you let go.
  useEffect(() => {
    if (!s.speakSelection) return
    let timer = 0
    let last = ''
    const onChange = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        const sel = window.getSelection()
        const text = sel?.toString().trim() ?? ''
        // Ignore typing in form fields and re-reading the same selection.
        const node = sel?.anchorNode?.parentElement
        if (!text || text === last || node?.closest('input, textarea, [contenteditable]')) return
        last = text
        speak(text)
      }, 600)
    }
    document.addEventListener('selectionchange', onChange)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('selectionchange', onChange)
    }
  }, [s.speakSelection])

  return (
    <>
      <div id="a11y-live-polite" className="a11y-sr-only" role="status" aria-live="polite" aria-atomic="true" />
      <div id="a11y-live-assertive" className="a11y-sr-only" role="alert" aria-live="assertive" aria-atomic="true" />
      {s.readingGuide && <ReadingGuide />}
    </>
  )
}

/* First thing a keyboard user reaches on every page: jumps past the
   navigation to the main content. Rendered first in <body>. */
export function SkipLink() {
  return (
    <a href="#main-content" className="a11y-skip" onClick={skipToContent}>
      Skip to main content
    </a>
  )
}

function skipToContent(e: React.MouseEvent<HTMLAnchorElement>) {
  e.preventDefault()
  const target = (document.querySelector('main') ?? document.querySelector('h1')) as HTMLElement | null
  if (!target) return
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.focus()
  target.scrollIntoView({ block: 'start' })
}

/* Dims the page except a band around the pointer / last touch, to help keep
   your place while reading. */
function ReadingGuide() {
  const [y, setY] = useState<number | null>(null)
  const band = 64

  useEffect(() => {
    // Mouse and pen move the band with the pointer. On touch screens the band
    // follows your finger while you scroll, and stays where you lifted it.
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') setY(e.clientY)
    }
    const touch = (e: TouchEvent) => {
      const t = e.touches[0]
      if (t) setY(t.clientY)
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', move, { passive: true })
    window.addEventListener('touchstart', touch, { passive: true })
    window.addEventListener('touchmove', touch, { passive: true })
    // Start in the upper third of the screen so the guide is visible straight away.
    setY((v) => v ?? Math.round(window.innerHeight / 3))
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
      window.removeEventListener('touchstart', touch)
      window.removeEventListener('touchmove', touch)
    }
  }, [])

  if (y === null) return null
  const top = Math.max(0, y - band / 2)
  return (
    <div aria-hidden="true">
      <div className="a11y-reading-mask" style={{ top: 0, height: top }} />
      <div className="a11y-reading-edge" style={{ top }} />
      <div className="a11y-reading-edge" style={{ top: top + band }} />
      <div className="a11y-reading-mask" style={{ top: top + band, bottom: 0 }} />
    </div>
  )
}
