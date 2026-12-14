'use client'

import { Glasses, BookOpenText, Palette, Leaf, Hand, Minus, Plus, Volume2, TextSelect, Square, Sun, Moon, MousePointerClick } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  useA11y,
  PROFILES,
  isProfileActive,
  type ProfileId,
  type ThemeChoice,
  type TimerMode,
  type A11ySettings,
  type TextSpacing,
  type ColourFilter,
} from '@/lib/a11y-store'
import { speak, stopSpeaking, pageText, speechSupported, notify } from '@/lib/a11y-feedback'
import { useEffect, useState } from 'react'

/* Building blocks shared by the floating accessibility panel and the
   Settings → Accessibility tab. `explain` shows a sentence under each control. */

const PROFILE_ICONS: Record<ProfileId, typeof Glasses> = {
  lowVision: Glasses,
  dyslexia: BookOpenText,
  colourBlind: Palette,
  calm: Leaf,
  motor: MousePointerClick,
  deafblind: Hand,
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="label-eyebrow mb-3">{children}</p>
}

/** Big, obvious Light / Dark choice. Works together with every profile. */
export function LightDarkChoice() {
  const theme = useA11y((st) => st.theme)
  const set = useA11y((st) => st.set)
  const [systemDark, setSystemDark] = useState(false)
  useEffect(() => {
    setSystemDark(window.matchMedia('(prefers-color-scheme: dark)').matches)
  }, [])
  const dark = theme === 'dark' || (theme === 'system' && systemDark)
  const options = [
    { id: 'light' as const, label: 'Light', Icon: Sun, on: !dark },
    { id: 'dark' as const, label: 'Dark', Icon: Moon, on: dark },
  ]
  return (
    <div role="radiogroup" aria-label="Light or dark theme" className="grid grid-cols-2 gap-2">
      {options.map(({ id, label, Icon, on }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={on}
          onClick={() => {
            set({ theme: id })
            notify(`${label} theme on`)
          }}
          className={cn(
            'flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-[0.875rem] font-bold transition-colors',
            on ? 'border-gold-600 bg-gold-50 text-ink' : 'border-line-warm bg-white text-ink-secondary hover:bg-gold-50/60',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  )
}

export function ReadAloudButtons() {
  const [speaking, setSpeaking] = useState(false)
  const [supported, setSupported] = useState(true)

  useEffect(() => {
    setSupported(speechSupported())
    if (!speechSupported()) return
    const id = window.setInterval(() => setSpeaking(window.speechSynthesis.speaking), 400)
    return () => window.clearInterval(id)
  }, [])

  if (!supported) return null

  const readSelection = () => {
    const text = window.getSelection()?.toString() ?? ''
    if (text.trim()) speak(text)
    else notify('Select some text on the page first, then press Read selection.')
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={() => (speaking ? stopSpeaking() : speak(pageText()))}
        aria-pressed={speaking}
        className="btn-grad inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-[0.8125rem] font-semibold"
      >
        {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-4 w-4" />}
        {speaking ? 'Stop reading' : 'Read this page'}
      </button>
      <button
        type="button"
        // Keep the selection: don't let the button steal focus on mouse down.
        onMouseDown={(e) => e.preventDefault()}
        onClick={readSelection}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-line-warm bg-white px-3 py-2.5 text-[0.8125rem] font-semibold text-ink hover:bg-gold-50"
      >
        <TextSelect className="h-4 w-4" />
        Read selection
      </button>
    </div>
  )
}

export function ProfileGrid() {
  const s = useA11y()
  return (
    <div className="grid grid-cols-2 gap-2">
      {(Object.keys(PROFILES) as ProfileId[]).map((id) => {
        const p = PROFILES[id]
        const Icon = PROFILE_ICONS[id]
        const on = isProfileActive(s, id)
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => {
              s.toggleProfile(id)
              notify(`${p.label} profile ${on ? 'off' : 'on'}`)
            }}
            className={cn(
              'flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors',
              on ? 'border-gold-600 bg-gold-50' : 'border-line-warm bg-white hover:bg-gold-50/60',
            )}
          >
            <span
              className={cn(
                'flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg',
                on ? 'bg-gold-600 text-white' : 'bg-gold-50 text-gold-700',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-[0.8125rem] font-bold text-ink">{p.label}</span>
              <span className="block text-[0.7188rem] leading-snug text-ink-muted">{p.description}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function Row({
  label,
  explain,
  children,
}: {
  label: string
  explain?: string
  children: React.ReactNode
}) {
  return (
    <div className="py-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[0.8438rem] font-medium text-ink">{label}</span>
        {children}
      </div>
      {explain && <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-muted">{explain}</p>}
    </div>
  )
}

export function Switch({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors',
        checked ? 'bg-gold-600' : 'bg-slate-300',
      )}
    >
      <span
        className={cn(
          'inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
          'ring-1 ring-black/10',
          checked ? 'translate-x-[22px]' : 'translate-x-0.5',
        )}
      />
      <span className="a11y-sr-only">{checked ? 'On' : 'Off'}</span>
    </button>
  )
}

export function Segmented<T extends string | number>({
  name,
  value,
  options,
  onChange,
}: {
  name: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={name} className="flex rounded-xl border border-line-warm bg-white p-0.5">
      {options.map((o) => (
        <label
          key={String(o.value)}
          className={cn(
            'flex-1 cursor-pointer rounded-[10px] px-2 py-1.5 text-center text-[0.75rem] font-semibold transition-colors',
            'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--focus-ring)]',
            value === o.value ? 'bg-ink text-white' : 'text-ink-secondary hover:bg-gold-50',
          )}
        >
          <input
            type="radio"
            name={name}
            className="a11y-sr-only"
            checked={value === o.value}
            onChange={() => onChange(o.value)}
          />
          {o.label}
        </label>
      ))}
    </div>
  )
}

function Stepper({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
  downLabel,
  upLabel,
}: {
  label: string
  value: number
  display: string
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  downLabel: string
  upLabel: string
}) {
  const round = (n: number) => Math.round(n * 100) / 100
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={downLabel}
        disabled={value <= min}
        onClick={() => onChange(round(Math.max(min, value - step)))}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-line-warm bg-white text-ink disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-12 text-center text-[0.8125rem] font-bold tabular-nums text-ink" aria-live="polite">
        <span className="a11y-sr-only">{label} </span>
        {display}
      </span>
      <button
        type="button"
        aria-label={upLabel}
        disabled={value >= max}
        onClick={() => onChange(round(Math.min(max, value + step)))}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-line-warm bg-white text-ink disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Match device' },
]

const TIMERS: { value: TimerMode; label: string }[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'extra', label: '+50%' },
  { value: 'double', label: 'Double' },
  { value: 'off', label: 'No timer' },
]

const SPACINGS: { value: TextSpacing; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'wide', label: 'Wide' },
  { value: 'wider', label: 'Extra wide' },
]

const FILTERS: { value: ColourFilter; label: string }[] = [
  { value: 'none', label: 'Full colour' },
  { value: 'muted', label: 'Softer' },
  { value: 'greyscale', label: 'Grey' },
]

const SPEEDS: { value: number; label: string }[] = [
  { value: 0.75, label: 'Slow' },
  { value: 1, label: 'Normal' },
  { value: 1.25, label: 'Fast' },
]

/** Every individual setting, grouped. */
export function A11ySettingsSections({ explain = false }: { explain?: boolean }) {
  const s = useA11y()
  const set = (patch: Partial<A11ySettings>) => s.set(patch)
  const ex = (t: string) => (explain ? t : undefined)

  return (
    <div className="space-y-5">
      <section>
        <SectionLabel>Display</SectionLabel>
        <Row label="Text size" explain={ex('Makes all text and controls bigger. At 150% and above the app switches to the simpler phone layout so nothing overlaps.')}>
          <Stepper
            label="Text size"
            value={s.textScale}
            display={`${s.textScale}%`}
            min={80}
            max={200}
            step={10}
            onChange={(v) => set({ textScale: v })}
            downLabel="Make text smaller"
            upLabel="Make text bigger"
          />
        </Row>
        <div className="py-2.5">
          <span className="mb-2 block text-[0.8438rem] font-medium text-ink">Theme</span>
          <Segmented name="Theme" value={s.theme} options={THEMES} onChange={(v) => set({ theme: v })} />
          {explain && (
            <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-muted">
              Dark theme is easier on the eyes at night and for light sensitivity. Match device follows your phone or computer setting.
            </p>
          )}
        </div>
        <Row label="High contrast" explain={ex('Darker text, stronger borders and a thick focus outline.')}>
          <Switch label="High contrast" checked={s.highContrast} onChange={(v) => set({ highContrast: v })} />
        </Row>
        <Row label="Colour-blind mode" explain={ex('Right and wrong answers use blue and orange instead of green and red.')}>
          <Switch label="Colour-blind mode" checked={s.colourBlind} onChange={(v) => set({ colourBlind: v })} />
        </Row>
        <div className="py-2.5">
          <span className="mb-2 block text-[0.8438rem] font-medium text-ink">Colour strength</span>
          <Segmented name="Colour strength" value={s.colourFilter} options={FILTERS} onChange={(v) => set({ colourFilter: v })} />
          {explain && (
            <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-muted">
              Softer tones down bright colours, which helps with light sensitivity, migraines and sensory overload. Grey removes colour completely.
            </p>
          )}
        </div>
        <Row label="Highlight links & buttons" explain={ex('Underlines every link and draws an outline round every button, so you can see what can be tapped.')}>
          <Switch label="Highlight links and buttons" checked={s.highlightLinks} onChange={(v) => set({ highlightLinks: v })} />
        </Row>
        <Row label="Big cursor" explain={ex('A large black-and-white mouse pointer that is easy to find on screen. Buttons also get bigger tap areas.')}>
          <Switch label="Big cursor" checked={s.bigCursor} onChange={(v) => set({ bigCursor: v })} />
        </Row>
      </section>

      <section>
        <SectionLabel>Reading</SectionLabel>
        <Row label="Dyslexia-friendly text" explain={ex('Uses the Lexend font with wider letter, word and line spacing, and no all-caps labels.')}>
          <Switch label="Dyslexia-friendly text" checked={s.dyslexia} onChange={(v) => set({ dyslexia: v })} />
        </Row>
        <div className="py-2.5">
          <span className="mb-2 block text-[0.8438rem] font-medium text-ink">Text spacing</span>
          <Segmented name="Text spacing" value={s.textSpacing} options={SPACINGS} onChange={(v) => set({ textSpacing: v })} />
          {explain && (
            <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-muted">
              More space between lines, letters, words and paragraphs makes long text easier to follow.
            </p>
          )}
        </div>
        <Row label="Reading guide" explain={ex('Dims the page except a clear band that follows your pointer, to help you keep your place.')}>
          <Switch label="Reading guide" checked={s.readingGuide} onChange={(v) => set({ readingGuide: v })} />
        </Row>
        <Row label="Read quiz questions aloud" explain={ex('In practice quizzes each new question and its answer options are spoken. Press R in a quiz to hear the question again.')}>
          <Switch label="Read quiz questions aloud" checked={s.autoReadQuiz} onChange={(v) => set({ autoReadQuiz: v })} />
        </Row>
        <Row label="Read selected text" explain={ex('Select any words on a page (drag, or press and hold on a phone) and they are read out.')}>
          <Switch label="Read selected text" checked={s.speakSelection} onChange={(v) => set({ speakSelection: v })} />
        </Row>
        <Row label="Read-aloud volume">
          <Stepper
            label="Volume"
            value={s.speechVolume}
            display={`${Math.round(s.speechVolume * 100)}%`}
            min={0.1}
            max={1}
            step={0.1}
            onChange={(v) => set({ speechVolume: v })}
            downLabel="Read-aloud volume down"
            upLabel="Read-aloud volume up"
          />
        </Row>
        <div className="py-2.5">
          <span className="mb-2 block text-[0.8438rem] font-medium text-ink">Read-aloud speed</span>
          <Segmented name="Read-aloud speed" value={s.speechRate} options={SPEEDS} onChange={(v) => set({ speechRate: v })} />
        </div>
      </section>

      <section>
        <SectionLabel>Deafblind &amp; alerts</SectionLabel>
        <Row
          label="Screen reader & braille mode"
          explain={ex('Every quiz event (new question, answer chosen, right or wrong, time running out) is announced as text, so a screen reader or refreshable braille display can read it. Links are underlined and focus is very visible. Nothing relies on sound.')}
        >
          <Switch label="Screen reader and braille mode" checked={s.deafblind} onChange={(v) => set({ deafblind: v })} />
        </Row>
        <Row label="Vibration alerts" explain={ex('On phones and tablets: one buzz for correct, three quick buzzes for wrong, two long buzzes when time is nearly up.')}>
          <Switch label="Vibration alerts" checked={s.haptics} onChange={(v) => set({ haptics: v })} />
        </Row>
        <Row label="Flash screen edge" explain={ex('A coloured border flashes round the screen for alerts, instead of a sound.')}>
          <Switch label="Flash screen edge for alerts" checked={s.visualAlerts} onChange={(v) => set({ visualAlerts: v })} />
        </Row>
      </section>

      <section>
        <SectionLabel>Time &amp; motion</SectionLabel>
        <div className="py-2.5">
          <span className="mb-2 block text-[0.8438rem] font-medium text-ink">Quiz timer</span>
          <Segmented name="Quiz timer" value={s.timerMode} options={TIMERS} onChange={(v) => set({ timerMode: v })} />
          {explain && (
            <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-muted">
              Applies to your own practice quizzes. Live competitive rooms keep the same time for everyone so ranking stays fair.
            </p>
          )}
        </div>
        <Row label="Reduce motion" explain={ex('Turns off animations, the 3D scene and sliding effects.')}>
          <Switch label="Reduce motion" checked={s.reduceMotion} onChange={(v) => set({ reduceMotion: v })} />
        </Row>
      </section>
    </div>
  )
}

const SHORTCUTS: [string[], string][] = [
  [['Alt', 'A'], 'Open or close accessibility options'],
  [['Tab'], 'Move to the next link or button'],
  [['Enter'], 'Skip to main content (first Tab on a page)'],
  [['1', '–', '6'], 'Choose an answer in a quiz'],
  [['←', '→'], 'Previous / next question'],
  [['R'], 'Read the quiz question aloud'],
  [['Esc'], 'Close this panel or a dialog'],
]

/** Keyboard shortcuts, for people who don't use a mouse. */
export function ShortcutList() {
  return (
    <dl className="space-y-1.5">
      {SHORTCUTS.map(([keys, what]) => (
        <div key={what} className="flex items-center justify-between gap-3 text-[0.8125rem]">
          <dt className="flex flex-shrink-0 items-center gap-1">
            {keys.map((k) =>
              k === '–' ? (
                <span key={k} className="text-ink-muted">–</span>
              ) : (
                <kbd key={k} className="rounded border border-line-warm bg-gold-50 px-1.5 py-0.5 font-sans text-[0.6875rem] font-semibold text-ink">
                  {k}
                </kbd>
              ),
            )}
          </dt>
          <dd className="min-w-0 text-right text-ink-secondary">{what}</dd>
        </div>
      ))}
    </dl>
  )
}
