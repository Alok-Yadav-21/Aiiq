'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Eye, EyeOff, XCircle, Target } from 'lucide-react'
import type {
  Activity,
  OversharingHuntActivity,
  SafeOrUnsafeActivity,
  UrlInspectorActivity,
} from '@/lib/cyber/course'
import { cn } from '@/lib/utils'

type Done = (score: number) => void

function Feedback({ correct, text }: { correct: boolean; text: string }) {
  return (
    <div
      role="status"
      className={cn(
        'mt-3 flex gap-2 rounded-xl p-3 text-sm',
        correct ? 'bg-success-tint text-ink-secondary' : 'bg-danger-tint text-ink-secondary',
      )}
    >
      {correct ? <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5 text-success" /> : <XCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-danger" />}
      <p><strong className="text-ink">{correct ? 'Correct. ' : 'Not quite. '}</strong>{text}</p>
    </div>
  )
}

function Finished({ score, label, onRetry }: { score: number; label: string; onRetry: () => void }) {
  return (
    <div className="surface-card p-6 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted mb-1">Activity complete</p>
      <p className="text-4xl font-black text-ink mb-1">{score}%</p>
      <p className="text-sm text-ink-secondary mb-4">{label}</p>
      <button onClick={onRetry} className="text-sm font-semibold text-gold-700 hover:underline">Try again</button>
    </div>
  )
}

/* ── Module 1: Safe or Unsafe ─────────────────────────────────────────── */
function SafeOrUnsafe({ activity, onDone }: { activity: SafeOrUnsafeActivity; onDone: Done }) {
  const [i, setI] = useState(0)
  const [answer, setAnswer] = useState<boolean | null>(null)
  const [correct, setCorrect] = useState(0)
  const [finished, setFinished] = useState(false)
  const item = activity.items[i]

  function choose(safe: boolean) {
    if (answer !== null) return
    setAnswer(safe)
    if (safe === item.safe) setCorrect((c) => c + 1)
  }
  function next() {
    if (i + 1 >= activity.items.length) {
      const score = Math.round((correct / activity.items.length) * 100)
      setFinished(true)
      onDone(score)
      return
    }
    setI(i + 1)
    setAnswer(null)
  }

  if (finished) {
    return (
      <Finished
        score={Math.round((correct / activity.items.length) * 100)}
        label={`${correct} of ${activity.items.length} decisions right.`}
        onRetry={() => { setI(0); setAnswer(null); setCorrect(0); setFinished(false) }}
      />
    )
  }

  return (
    <div className="surface-card p-5 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted mb-3">
        Situation {i + 1} of {activity.items.length} · {correct} right so far
      </p>
      <p className="text-base text-ink leading-relaxed mb-5">{item.situation}</p>
      <div className="grid grid-cols-2 gap-3">
        {[true, false].map((safe) => (
          <button
            key={String(safe)}
            onClick={() => choose(safe)}
            disabled={answer !== null}
            className={cn(
              'h-12 rounded-xl border text-sm font-bold transition-colors',
              answer === null && 'border-line-warm bg-white hover:border-gold-300',
              answer !== null && safe === item.safe && 'border-success bg-success-tint text-success',
              answer === safe && safe !== item.safe && 'border-danger bg-danger-tint text-danger',
              answer !== null && safe !== item.safe && answer !== safe && 'border-line-warm bg-white opacity-50',
            )}
          >
            {safe ? 'Safe' : 'Unsafe'}
          </button>
        ))}
      </div>
      {answer !== null && (
        <>
          <Feedback correct={answer === item.safe} text={item.explanation} />
          <div className="flex justify-end mt-4">
            <button onClick={next} className="btn-grad text-white rounded-xl px-5 h-10 text-sm font-semibold">
              {i + 1 >= activity.items.length ? 'See result' : 'Next situation'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

/* ── Module 2: Password Strength Lab (zxcvbn, in-browser only) ────────── */
type ZxcvbnFn = (pw: string) => {
  score: number
  crack_times_seconds: { offline_slow_hashing_1e4_per_second: number | string }
  crack_times_display: { offline_slow_hashing_1e4_per_second: number | string }
  feedback: { warning: string; suggestions: string[] }
}

const PRESETS = ['P@ssw0rd!', 'Summer2025!', 'liverpool1', 'kettle orbit pickle', 'velvet canyon toaster lamp']
const BAR = ['bg-danger', 'bg-danger', 'bg-warning', 'bg-success', 'bg-success']
const LABEL = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong']

function PasswordLab({ onDone }: { onDone: Done }) {
  const zx = useRef<ZxcvbnFn | null>(null)
  const [ready, setReady] = useState(false)
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [goals, setGoals] = useState({ weak: false, century: false, words: false })
  const [reported, setReported] = useState(false)

  useEffect(() => {
    let alive = true
    import('zxcvbn').then((m) => {
      if (!alive) return
      zx.current = (m.default ?? m) as unknown as ZxcvbnFn
      setReady(true)
    })
    return () => { alive = false }
  }, [])

  const result = useMemo(() => {
    if (!ready || !zx.current || !pw) return null
    const r = zx.current(pw)
    return {
      score: r.score,
      crackDisplay: String(r.crack_times_display.offline_slow_hashing_1e4_per_second),
      crackSeconds: Number(r.crack_times_seconds.offline_slow_hashing_1e4_per_second),
      warning: r.feedback.warning,
      suggestions: r.feedback.suggestions,
    }
  }, [pw, ready])

  useEffect(() => {
    if (!result) return
    setGoals((g) => ({
      weak: g.weak || result.score <= 1,
      century: g.century || result.crackSeconds >= 3_153_600_000,
      words: g.words || (pw.trim().split(/[\s\-_.]+/).filter((w) => /^[a-zA-Z]{3,}$/.test(w)).length >= 3 && result.score >= 3),
    }))
  }, [result, pw])

  const allDone = goals.weak && goals.century && goals.words
  useEffect(() => {
    if (allDone && !reported) {
      setReported(true)
      onDone(100)
    }
  }, [allDone, reported, onDone])

  const checklist = [
    { done: goals.weak, text: 'See how fast a "complex-looking" password falls: try P@ssw0rd!' },
    { done: goals.century, text: 'Make a password that would take at least a century to crack' },
    { done: goals.words, text: 'Do it with three or more random words, so it stays memorable' },
  ]

  return (
    <div className="grid lg:grid-cols-[1fr_300px] gap-5">
      <div className="space-y-4">
        <div className="flex gap-3 rounded-xl border border-warning/30 bg-warning-tint p-4">
          <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5 text-warning" aria-hidden />
          <p className="text-sm text-ink-secondary">Never type a password you really use. This lab runs only in your browser: nothing is saved or sent.</p>
        </div>
        <div className="surface-card p-5 sm:p-6">
          <label htmlFor="pwlab" className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">Try a made-up password</label>
          <div className="relative mt-2">
            <input
              id="pwlab"
              type={show ? 'text' : 'password'}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              data-lpignore="true"
              placeholder={ready ? 'e.g. kettle orbit pickle' : 'Loading strength checker…'}
              disabled={!ready}
              className="w-full rounded-xl border border-line-warm bg-white px-4 py-3 pr-11 text-base font-mono text-ink outline-none focus:border-gold-300"
            />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {PRESETS.map((p) => (
              <button key={p} onClick={() => setPw(p)} disabled={!ready} className="px-2.5 py-1 rounded-lg text-xs font-mono border border-line-warm bg-white hover:border-gold-300 text-ink-secondary">
                {p}
              </button>
            ))}
          </div>
          <div className="mt-6" aria-live="polite">
            <div className="grid grid-cols-5 gap-1.5 mb-2">
              {[0, 1, 2, 3, 4].map((n) => (
                <div key={n} className={cn('h-2 rounded-full', result && n <= result.score ? BAR[result.score] : 'bg-black/[0.06]')} />
              ))}
            </div>
            {result ? (
              <>
                <p className="text-sm font-bold text-ink">{LABEL[result.score]}</p>
                <p className="text-sm text-ink-secondary mt-1">Time to crack: <strong className="text-ink">{result.crackDisplay}</strong></p>
                {result.warning && <p className="text-sm text-danger mt-2">{result.warning}</p>}
                {result.suggestions.length > 0 && (
                  <ul className="mt-2 list-disc pl-5 text-sm text-ink-secondary">
                    {result.suggestions.map((s) => <li key={s}>{s}</li>)}
                  </ul>
                )}
              </>
            ) : (
              <p className="text-sm text-ink-faint">Start typing to see the estimate.</p>
            )}
          </div>
        </div>
        <p className="text-xs text-ink-faint leading-relaxed px-1">
          The estimate assumes an attacker has stolen a properly protected password database and can make about 10,000 guesses per second. Real attackers vary, but the comparison between passwords is what matters. Strength checking by the open-source zxcvbn library.
        </p>
      </div>
      <aside className="surface-card p-5 h-fit">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink mb-4">
          <Target className="h-4 w-4 text-gold-deep" aria-hidden /> Lab goals
        </h3>
        <ul className="space-y-3">
          {checklist.map((c) => (
            <li key={c.text} className="flex gap-2 text-sm">
              {c.done ? <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5 text-success" /> : <span className="h-4 w-4 flex-shrink-0 mt-0.5 rounded-full border-2 border-line-warm" />}
              <span className={c.done ? 'text-ink' : 'text-ink-secondary'}>{c.text}</span>
            </li>
          ))}
        </ul>
        {allDone && <p className="mt-4 text-sm font-semibold text-success">All goals complete!</p>}
      </aside>
    </div>
  )
}

/* ── Module 3: URL Inspector ─────────────────────────────────────────── */
function UrlInspector({ activity, onDone }: { activity: UrlInspectorActivity; onDone: Done }) {
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [correct, setCorrect] = useState(0)
  const [finished, setFinished] = useState(false)
  const round = activity.rounds[i]

  function pick(n: number) {
    if (picked !== null) return
    setPicked(n)
    if (n === round.correctIndex) setCorrect((c) => c + 1)
  }
  function next() {
    if (i + 1 >= activity.rounds.length) {
      setFinished(true)
      onDone(Math.round((correct / activity.rounds.length) * 100))
      return
    }
    setI(i + 1)
    setPicked(null)
  }

  if (finished) {
    return (
      <Finished
        score={Math.round((correct / activity.rounds.length) * 100)}
        label={`${correct} of ${activity.rounds.length} addresses read correctly.`}
        onRetry={() => { setI(0); setPicked(null); setCorrect(0); setFinished(false) }}
      />
    )
  }

  return (
    <div className="surface-card p-5 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted mb-1">Round {i + 1} of {activity.rounds.length}</p>
      <p className="text-sm text-ink-muted mb-2">{round.brand}</p>
      <p className="text-base font-bold text-ink mb-4">{round.prompt}</p>
      <div className="space-y-2">
        {round.options.map((opt, n) => (
          <button
            key={opt}
            onClick={() => pick(n)}
            disabled={picked !== null}
            className={cn(
              'w-full text-left rounded-xl border px-4 py-3 text-sm break-all transition-colors',
              opt.startsWith('http') && 'font-mono',
              picked === null && 'border-line-warm bg-white hover:border-gold-300',
              picked !== null && n === round.correctIndex && 'border-success bg-success-tint',
              picked === n && n !== round.correctIndex && 'border-danger bg-danger-tint',
              picked !== null && n !== round.correctIndex && picked !== n && 'border-line-warm bg-white opacity-50',
            )}
          >
            {opt}
          </button>
        ))}
      </div>
      {picked !== null && (
        <>
          <Feedback correct={picked === round.correctIndex} text={round.explanation} />
          <div className="flex justify-end mt-4">
            <button onClick={next} className="btn-grad text-white rounded-xl px-5 h-10 text-sm font-semibold">
              {i + 1 >= activity.rounds.length ? 'See result' : 'Next round'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

/* ── Module 4: Oversharing Hunt ──────────────────────────────────────── */
function OversharingHunt({ activity, onDone }: { activity: OversharingHuntActivity; onDone: Done }) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [checked, setChecked] = useState(false)

  const score = useMemo(() => {
    const right = activity.posts.filter((p) => selected.has(p.id) === p.risky).length
    return Math.round((right / activity.posts.length) * 100)
  }, [selected, activity.posts])

  function toggle(id: string) {
    if (checked) return
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }
  function check() {
    setChecked(true)
    onDone(score)
  }

  return (
    <div className="space-y-4">
      <div className="surface-card p-5 flex items-center gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-100 text-gold-800 font-bold">JC</span>
        <div>
          <p className="font-bold text-ink">{activity.profileName}</p>
          <p className="text-sm text-ink-secondary">{activity.profileBio}</p>
        </div>
      </div>
      <ul className="space-y-3">
        {activity.posts.map((p) => {
          const isSel = selected.has(p.id)
          const right = isSel === p.risky
          return (
            <li key={p.id}>
              <button
                onClick={() => toggle(p.id)}
                aria-pressed={isSel}
                className={cn(
                  'w-full text-left surface-card p-4 transition-colors',
                  !checked && (isSel ? 'border-danger bg-danger-tint' : 'hover:border-gold-300'),
                  checked && (right ? 'border-success' : 'border-danger'),
                )}
              >
                <p className="text-sm text-ink">{p.text}</p>
                <p className="text-xs text-ink-muted mt-1">{p.meta}{isSel && !checked ? ' · Marked as risky' : ''}</p>
                {checked && (
                  <p className={cn('text-xs mt-2 font-medium', right ? 'text-success' : 'text-danger')}>
                    {p.risky ? 'Risky' : 'Harmless'}{right ? ' ✓ ' : ' ✗ '}{p.why}
                  </p>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      {!checked ? (
        <div className="flex justify-end">
          <button onClick={check} className="btn-grad text-white rounded-xl px-5 h-10 text-sm font-semibold">Check my answers</button>
        </div>
      ) : (
        <Finished
          score={score}
          label={`You judged ${Math.round((score / 100) * activity.posts.length)} of ${activity.posts.length} posts correctly.`}
          onRetry={() => { setSelected(new Set()); setChecked(false) }}
        />
      )}
    </div>
  )
}

export function ActivityView({ activity, onDone }: { activity: Activity; onDone: Done }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-ink">{activity.title}</h2>
        <p className="text-sm text-ink-secondary mt-1">{activity.intro}</p>
      </div>
      {activity.kind === 'safe-or-unsafe' && <SafeOrUnsafe activity={activity} onDone={onDone} />}
      {activity.kind === 'password-lab' && <PasswordLab onDone={onDone} />}
      {activity.kind === 'url-inspector' && <UrlInspector activity={activity} onDone={onDone} />}
      {activity.kind === 'oversharing-hunt' && <OversharingHunt activity={activity} onDone={onDone} />}
    </div>
  )
}
