'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Eye, EyeOff, XCircle, Target } from 'lucide-react'
import type {
  Activity,
  CipherLabActivity,
  LogHuntActivity,
  OversharingHuntActivity,
  ScenarioRoundsActivity,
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
            {safe ? (activity.labels?.[0] ?? 'Safe') : (activity.labels?.[1] ?? 'Unsafe')}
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

/* ── Scenario rounds (code review, triage, ATT&CK mapping…) ──────────── */
/** Moves the right answer to a stable position derived from the prompt, so it is not always A or B. */
function balanceRound<T extends { prompt: string; options: string[]; correctIndex: number }>(r: T): T {
  let h = 0
  for (let n = 0; n < r.prompt.length; n++) h = (h * 31 + r.prompt.charCodeAt(n)) >>> 0
  const target = h % r.options.length
  if (target === r.correctIndex) return r
  const options = [...r.options]
  ;[options[target], options[r.correctIndex]] = [options[r.correctIndex], options[target]]
  return { ...r, options, correctIndex: target }
}

function ScenarioRounds({ activity, onDone }: { activity: ScenarioRoundsActivity; onDone: Done }) {
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [correct, setCorrect] = useState(0)
  const [finished, setFinished] = useState(false)
  const rounds = useMemo(() => activity.rounds.map(balanceRound), [activity.rounds])
  const round = rounds[i]
  const total = activity.rounds.length

  function pick(n: number) {
    if (picked !== null) return
    setPicked(n)
    if (n === round.correctIndex) setCorrect((c) => c + 1)
  }
  function next() {
    if (i + 1 >= total) {
      setFinished(true)
      onDone(Math.round((correct / total) * 100))
      return
    }
    setI(i + 1)
    setPicked(null)
  }

  if (finished) {
    return (
      <Finished
        score={Math.round((correct / total) * 100)}
        label={`${correct} of ${total} calls made correctly.`}
        onRetry={() => { setI(0); setPicked(null); setCorrect(0); setFinished(false) }}
      />
    )
  }

  return (
    <div className="surface-card p-5 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted mb-1">Round {i + 1} of {total} · {correct} right so far</p>
      <p className="text-sm text-ink-muted mb-2">{round.context}</p>
      {round.code && (
        <pre className="mb-4 overflow-x-auto rounded-xl bg-[#0f172a] p-4 text-[0.8125rem] leading-relaxed text-slate-100 whitespace-pre"><code>{round.code}</code></pre>
      )}
      <p className="text-base font-bold text-ink mb-4">{round.prompt}</p>
      <div className="space-y-2">
        {round.options.map((opt, n) => (
          <button
            key={opt}
            onClick={() => pick(n)}
            disabled={picked !== null}
            className={cn(
              'w-full text-left rounded-xl border px-4 py-3 text-sm transition-colors',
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
              {i + 1 >= total ? 'See result' : 'Next round'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

/* ── Log hunt: tap the suspicious lines ───────────────────────────────── */
function LogHunt({ activity, onDone }: { activity: LogHuntActivity; onDone: Done }) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [checked, setChecked] = useState(false)
  const right = activity.lines.filter((l) => selected.has(l.id) === l.suspicious).length
  const score = Math.round((right / activity.lines.length) * 100)

  function toggle(id: string) {
    if (checked) return
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl overflow-hidden border border-line-warm">
        <p className="bg-[#0f172a] px-4 py-2 text-xs font-mono text-slate-400 border-b border-white/10">{activity.source}</p>
        <ul className="bg-[#0b1220] divide-y divide-white/5">
          {activity.lines.map((l) => {
            const isSel = selected.has(l.id)
            const ok = isSel === l.suspicious
            return (
              <li key={l.id}>
                <button
                  onClick={() => toggle(l.id)}
                  aria-pressed={isSel}
                  className={cn(
                    'w-full text-left px-4 py-2.5 font-mono text-[0.78rem] leading-relaxed text-slate-200 break-words transition-colors',
                    !checked && (isSel ? 'bg-red-500/25' : 'hover:bg-white/5'),
                    checked && (ok ? 'bg-emerald-500/15' : 'bg-red-500/25'),
                  )}
                >
                  {isSel && !checked && <span className="mr-2 text-red-300">⚑</span>}
                  {l.text}
                  {checked && (
                    <span className={cn('block mt-1 font-sans text-xs', ok ? 'text-emerald-300' : 'text-red-300')}>
                      {l.suspicious ? 'Suspicious' : 'Normal'}{ok ? ' ✓ ' : ' ✗ '}{l.why}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      {!checked ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">{selected.size} line{selected.size === 1 ? '' : 's'} flagged</p>
          <button onClick={() => { setChecked(true); onDone(score) }} className="btn-grad text-white rounded-xl px-5 h-10 text-sm font-semibold">Check my answers</button>
        </div>
      ) : (
        <Finished
          score={score}
          label={`You judged ${right} of ${activity.lines.length} log lines correctly.`}
          onRetry={() => { setSelected(new Set()); setChecked(false) }}
        />
      )}
    </div>
  )
}

/* ── Cipher lab: Caesar, hashing avalanche, Base64 ────────────────────── */
function caesar(text: string, shift: number) {
  return text.replace(/[A-Z]/gi, (ch) => {
    const base = ch <= 'Z' ? 65 : 97
    return String.fromCharCode(((ch.charCodeAt(0) - base + shift + 26 * 10) % 26) + base)
  })
}

async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

function toBase64(text: string) {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin)
}

function CipherLab({ activity, onDone }: { activity: CipherLabActivity; onDone: Done }) {
  const [shift, setShift] = useState(0)
  const [guess, setGuess] = useState('')
  const [hashA, setHashA] = useState('password1')
  const [hashB, setHashB] = useState('password2')
  const [digests, setDigests] = useState<[string, string]>(['', ''])
  const [b64Answer, setB64Answer] = useState<string | null>(null)
  const [triedHash, setTriedHash] = useState(false)
  const reported = useRef(false)

  const decoded = caesar(activity.caesar.ciphertext, -shift)
  const crackedShift = shift === activity.caesar.shift
  const solved = guess.trim().toUpperCase().replace(/\s+/g, ' ') === activity.caesar.plaintext
  const secretB64 = useMemo(() => toBase64('my secret password'), [])

  useEffect(() => {
    let live = true
    Promise.all([sha256(hashA), sha256(hashB)]).then(([a, b]) => live && setDigests([a, b]))
    return () => { live = false }
  }, [hashA, hashB])

  useEffect(() => {
    if (hashA !== 'password1' || hashB !== 'password2') setTriedHash(true)
  }, [hashA, hashB])

  const differing = digests[0] && digests[1] ? digests[0].split('').filter((c, n) => c !== digests[1][n]).length : 0

  const goals = [
    { text: 'Find the Caesar shift that reveals the message', done: crackedShift },
    { text: 'Type the decrypted message', done: solved },
    { text: 'Change a hash input and watch the avalanche effect', done: triedHash },
    { text: 'Decide whether Base64 is encryption', done: b64Answer === 'no' },
  ]
  const doneCount = goals.filter((g) => g.done).length
  const allDone = doneCount === goals.length

  useEffect(() => {
    if (allDone && !reported.current) {
      reported.current = true
      onDone(100)
    }
  }, [allDone, onDone])

  return (
    <div className="grid lg:grid-cols-[1fr_260px] gap-4">
      <div className="space-y-4">
        <section className="surface-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-ink">1. Crack the Caesar cipher</h3>
          <p className="text-sm text-ink-secondary">Julius Caesar shifted each letter a fixed number of places. With only 25 possible keys, a computer (or you) can try them all: this is a brute-force attack.</p>
          <p className="font-mono text-base tracking-wider text-ink bg-black/[0.04] rounded-lg px-3 py-2 break-all">{activity.caesar.ciphertext}</p>
          <label className="block text-sm font-semibold text-ink" htmlFor="shift">Shift back by: {shift}</label>
          <input id="shift" type="range" min={0} max={25} value={shift} onChange={(e) => setShift(Number(e.target.value))} className="w-full" />
          <p className={cn('font-mono text-base tracking-wider rounded-lg px-3 py-2 break-all', crackedShift ? 'bg-success-tint text-success' : 'bg-black/[0.04] text-ink-secondary')}>{decoded}</p>
          <label className="block text-sm font-semibold text-ink" htmlFor="plain">Type the hidden message</label>
          <input id="plain" value={guess} onChange={(e) => setGuess(e.target.value)} className="w-full h-11 rounded-xl border border-line-warm bg-white px-3 text-sm" placeholder="Decrypted message" autoComplete="off" />
          {solved && <p className="text-sm font-semibold text-success">Cracked! Modern ciphers like AES have so many keys that brute force is impossible.</p>}
        </section>

        <section className="surface-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-ink">2. Hashing and the avalanche effect (SHA-256)</h3>
          <p className="text-sm text-ink-secondary">Change one character in either box. The fingerprints change completely, and you cannot work backwards from them.</p>
          {[0, 1].map((n) => (
            <div key={n} className="space-y-1">
              <input aria-label={`Hash input ${n + 1}`} value={n === 0 ? hashA : hashB} onChange={(e) => (n === 0 ? setHashA : setHashB)(e.target.value)} className="w-full h-10 rounded-xl border border-line-warm bg-white px-3 text-sm font-mono" />
              <p className="font-mono text-[0.72rem] break-all text-ink-muted">{digests[n] || '…'}</p>
            </div>
          ))}
          <p className="text-xs text-ink-muted">{differing} of 64 hex characters differ.</p>
        </section>

        <section className="surface-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-ink">3. Is this encrypted?</h3>
          <p className="text-sm text-ink-secondary">A developer stored a password like this:</p>
          <p className="font-mono text-sm bg-black/[0.04] rounded-lg px-3 py-2 break-all">{secretB64}</p>
          <div className="grid grid-cols-2 gap-3">
            {[['yes', 'Yes, it is encrypted'], ['no', 'No, it is only encoded']].map(([v, label]) => (
              <button key={v} onClick={() => setB64Answer(v)} className={cn('h-11 rounded-xl border text-sm font-semibold', b64Answer === v ? (v === 'no' ? 'border-success bg-success-tint text-success' : 'border-danger bg-danger-tint text-danger') : 'border-line-warm bg-white hover:border-gold-300')}>{label}</button>
            ))}
          </div>
          {b64Answer && (
            <Feedback correct={b64Answer === 'no'} text={`It is Base64. Anyone can decode it, with no key: "${typeof atob === 'function' ? new TextDecoder().decode(Uint8Array.from(atob(secretB64), (c) => c.charCodeAt(0))) : ''}". Passwords must be stored with a salted, slow hash.`} />
          )}
        </section>
      </div>
      <aside className="surface-card p-5 h-fit">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink mb-4">
          <Target className="h-4 w-4 text-gold-deep" aria-hidden /> Lab goals ({doneCount}/{goals.length})
        </h3>
        <ul className="space-y-3">
          {goals.map((g) => (
            <li key={g.text} className="flex gap-2 text-sm">
              {g.done ? <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5 text-success" /> : <span className="h-4 w-4 flex-shrink-0 mt-0.5 rounded-full border-2 border-line-warm" />}
              <span className={g.done ? 'text-ink' : 'text-ink-secondary'}>{g.text}</span>
            </li>
          ))}
        </ul>
        {allDone && <p className="mt-4 text-sm font-semibold text-success">All goals complete!</p>}
      </aside>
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
      {activity.kind === 'scenarios' && <ScenarioRounds activity={activity} onDone={onDone} />}
      {activity.kind === 'log-hunt' && <LogHunt activity={activity} onDone={onDone} />}
      {activity.kind === 'cipher-lab' && <CipherLab activity={activity} onDone={onDone} />}
    </div>
  )
}
