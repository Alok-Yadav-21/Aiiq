'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { Accessibility, X, RotateCcw } from 'lucide-react'
import { useA11y } from '@/lib/a11y-store'
import { A11ySettingsSections, ProfileGrid, ReadAloudButtons, SectionLabel, LightDarkChoice, ShortcutList } from './a11y-controls'

/* Floating accessibility button (bottom-left) and its panel. In the signed-in
   app on phones and tablets the button sits in the top bar instead (see
   .app-a11y-btn in navbar.tsx and the rules in a11y.css). */
export function A11yPanel() {
  const open = useA11y((s) => s.panelOpen)
  const setOpen = useA11y((s) => s.setPanelOpen)
  const reset = useA11y((s) => s.reset)
  const panelRef = useRef<HTMLDivElement>(null)
  const fabRef = useRef<HTMLButtonElement>(null)

  // Focus the panel when it opens; return focus to the button when it closes.
  useEffect(() => {
    if (open) panelRef.current?.focus()
  }, [open])

  // On phones the panel is a bottom sheet: stop the page behind it scrolling.
  useEffect(() => {
    if (!open || window.innerWidth >= 640) return
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        fabRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  return (
    <>
      {open && (
        <div
          className="a11y-sheet-backdrop"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      )}
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby="a11y-panel-title"
          tabIndex={-1}
          className="a11y-ui a11y-fab-panel flex flex-col overflow-hidden rounded-3xl border border-line-card bg-white shadow-pop outline-none animate-slide-up"
        >
          <div className="flex items-center gap-3 border-b border-line-warm bg-gold-50 px-5 py-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-600 text-white">
              <Accessibility className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="a11y-panel-title" className="text-[0.9375rem] font-black text-ink">
                Accessibility
              </h2>
              <p className="text-[0.75rem] text-ink-muted">Make AIIQ work the way you do</p>
            </div>
            <button
              type="button"
              aria-label="Close accessibility options"
              onClick={() => {
                setOpen(false)
                fabRef.current?.focus()
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-black/[0.05] hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="a11y-scroll flex-1 space-y-5 px-5 py-4">
            <section>
              <SectionLabel>Appearance</SectionLabel>
              <LightDarkChoice />
            </section>
            <ReadAloudButtons />
            <section>
              <SectionLabel>Quick profiles</SectionLabel>
              <ProfileGrid />
            </section>
            <A11ySettingsSections />
            <details className="group rounded-xl border border-line-warm px-4 py-3">
              <summary className="cursor-pointer text-[0.8438rem] font-semibold text-ink">Keyboard shortcuts</summary>
              <div className="mt-3">
                <ShortcutList />
              </div>
            </details>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line-warm px-5 py-3 text-[0.75rem]">
            <span className="hidden whitespace-nowrap text-ink-muted sm:inline">
              Shortcut{' '}
              <kbd className="rounded border border-line-warm bg-gold-50 px-1.5 py-0.5 font-sans text-[0.6875rem] text-ink">Alt</kbd>{' '}
              +{' '}
              <kbd className="rounded border border-line-warm bg-gold-50 px-1.5 py-0.5 font-sans text-[0.6875rem] text-ink">A</kbd>
            </span>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 text-ink-muted hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
            <Link
              href="/settings?tab=accessibility"
              onClick={() => setOpen(false)}
              className="font-semibold text-gold-700 hover:underline"
            >
              All settings &amp; explanations →
            </Link>
          </div>
        </div>
      )}

      <button
        ref={fabRef}
        type="button"
        aria-label={open ? 'Close accessibility options' : 'Accessibility options'}
        aria-expanded={open}
        title="Accessibility (Alt + A)"
        onClick={() => setOpen(!open)}
        className={`a11y-ui a11y-fab fixed z-[90] left-3 bottom-4 sm:left-4 h-12 w-12 items-center justify-center rounded-full bg-ink text-white shadow-pop ring-4 ring-white/70 transition-transform hover:scale-105 ${open ? 'hidden sm:flex' : 'flex'}`}
      >
        {open ? <X className="h-5 w-5" /> : <Accessibility className="h-6 w-6" />}
      </button>
    </>
  )
}
