'use client'

import { useA11y } from './a11y-store'

/* Non-visual and non-audio feedback, used by quiz and room pages.
   Each helper is safe to call anywhere: it only does something when the
   matching preference is on and the browser supports it. */

export type Tone = 'success' | 'danger' | 'warning' | 'info'

const VIBRATION: Record<Tone, number[]> = {
  success: [80], // one short buzz
  danger: [60, 80, 60, 80, 60], // three quick buzzes
  warning: [250, 120, 250], // two long buzzes
  info: [40],
}

/** Read a message out on screen readers and braille displays. */
export function announce(message: string, assertive = false) {
  if (typeof document === 'undefined') return
  const el = document.getElementById(assertive ? 'a11y-live-assertive' : 'a11y-live-polite')
  if (!el) return
  // Clear first so repeating the same message is still announced.
  el.textContent = ''
  window.setTimeout(() => {
    el.textContent = message
  }, 50)
}

export function vibrate(tone: Tone) {
  const { haptics } = useA11y.getState()
  if (!haptics || typeof navigator === 'undefined' || !('vibrate' in navigator)) return
  navigator.vibrate(VIBRATION[tone])
}

export function flash(tone: Tone) {
  const { visualAlerts, reduceMotion } = useA11y.getState()
  if (!visualAlerts || typeof document === 'undefined') return
  const el = document.createElement('div')
  el.className = 'a11y-flash'
  el.dataset.tone = tone
  el.setAttribute('aria-hidden', 'true')
  document.body.appendChild(el)
  // Steady border (no blinking) when motion is reduced.
  window.setTimeout(() => el.remove(), reduceMotion ? 900 : 600)
}

/** Announce + vibrate + flash in one call. */
export function notify(message: string, tone: Tone = 'info', assertive = tone !== 'info') {
  announce(message, assertive)
  vibrate(tone)
  flash(tone)
}

/* ─── Read aloud (text-to-speech) ───────────────────────────────────────── */

export function speechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function speak(text: string) {
  if (!speechSupported() || !text.trim()) return
  const { speechRate, speechVolume } = useA11y.getState()
  window.speechSynthesis.cancel()
  // Long pages are split into sentences; some browsers stop long utterances.
  const chunks = text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g) ?? [text]
  for (const chunk of chunks) {
    const u = new SpeechSynthesisUtterance(chunk.trim())
    u.rate = speechRate
    u.volume = speechVolume
    u.lang = document.documentElement.lang || 'en-GB'
    window.speechSynthesis.speak(u)
  }
}

export function stopSpeaking() {
  if (speechSupported()) window.speechSynthesis.cancel()
}

export function pageText() {
  const main = document.querySelector('main') ?? document.body
  return (main as HTMLElement).innerText
}
