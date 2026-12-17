'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Award, CheckCircle2, Loader2, XCircle, Zap } from 'lucide-react'
import { Confetti } from '@/components/compete/ui'
import { Stars } from './game'
import { starsFor } from '@/lib/cyber/game'
import { CYBER_PROGRESS_KEY } from './use-cyber'
import { cn } from '@/lib/utils'

interface Question {
  id: string
  type: 'mcq' | 'true_false' | 'scenario'
  prompt: string
  scenario?: string
  options: string[]
}
interface Result {
  score: number
  correct: number
  total: number
  passed: boolean
  pointsAwarded: number
  badge: { name: string; description: string } | null
  nextModule: { slug: string; title: string } | null
  results: { id: string; selectedIndex: number; correctIndex: number; correct: boolean; explanation: string }[]
}

export function CyberQuiz({ slug }: { slug: string }) {
  const qc = useQueryClient()
  const [attempt, setAttempt] = useState(0)
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Result | null>(null)

  const { data, isLoading, error: loadError } = useQuery({
    queryKey: ['cyber', 'quiz', slug, attempt],
    queryFn: async () => {
      const res = await fetch(`/api/cyber/modules/${slug}/quiz`)
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Could not load the quiz')
      return json.data as { questions: Question[]; passMark: number }
    },
    staleTime: Infinity,
  })

  if (isLoading) {
    return <div className="surface-card p-10 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-ink-faint" /></div>
  }
  if (loadError || !data) {
    return <div className="surface-card p-8 text-center text-sm text-ink-secondary">{(loadError as Error)?.message || 'Could not load the quiz'}</div>
  }

  const questions = data.questions
  const q = questions[current]
  const allAnswered = questions.every((x) => answers[x.id] !== undefined)

  async function submit() {
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch(`/api/cyber/modules/${slug}/quiz`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Could not submit the quiz')
      setResult(json.data)
      qc.invalidateQueries({ queryKey: CYBER_PROGRESS_KEY })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  function retry() {
    setAnswers({})
    setCurrent(0)
    setResult(null)
    setAttempt((a) => a + 1)
  }

  if (result) {
    return (
      <div className="space-y-5">
        {result.passed && result.pointsAwarded > 0 && <Confetti />}
        <div className="arena cyber-arena rounded-3xl p-6 sm:p-8 text-center reward-pop">
          <p className="text-xs font-bold uppercase tracking-[0.18em] cyber-text mb-2">{result.passed ? 'Mission complete' : 'Mission not cleared yet'}</p>
          <p className="text-6xl font-black tabular-nums mb-2">{result.score}%</p>
          {result.passed && <Stars count={starsFor(result.score)} size="md" className="justify-center mb-2" />}
          <p className="text-sm cyber-muted">
            {result.correct} of {result.total} correct · pass mark {data.passMark}%
            {!result.passed && <> · you need {data.passMark}% to unlock the next mission</>}
          </p>
          {result.pointsAwarded > 0 && (
            <p className="mt-3 inline-flex items-center gap-1.5 arena-chip text-sm py-1.5 px-4"><Zap className="h-4 w-4" aria-hidden /> +{result.pointsAwarded} XP</p>
          )}
          {result.badge && (
            <div className="mt-6 flex flex-col items-center gap-2">
              <div className="coin coin-spin-once" data-earned="true"><Award className="h-8 w-8" aria-hidden /></div>
              <p className="text-sm font-black">Badge unlocked: <span className="arena-gold-text">{result.badge.name}</span></p>
              <p className="text-xs cyber-muted">{result.badge.description}</p>
            </div>
          )}
          {result.passed && starsFor(result.score) < 3 && (
            <p className="text-xs cyber-faint mt-4">Replay for a perfect score to collect all 3 stars.</p>
          )}
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <button onClick={retry} className="arena-focus arena-btn-ghost rounded-2xl px-5 min-h-[48px] text-sm">{result.passed ? 'Replay for stars' : 'Try again'}</button>
            {result.passed && result.nextModule ? (
              <Link href={`/cyber/${result.nextModule.slug}`} className="arena-focus arena-btn-gold rounded-2xl px-5 min-h-[48px] inline-flex items-center text-sm">
                Next mission: {result.nextModule.title}
              </Link>
            ) : (
              <Link href="/cyber" className="arena-focus arena-btn-gold rounded-2xl px-5 min-h-[48px] inline-flex items-center text-sm">World map</Link>
            )}
          </div>
        </div>

        <h3 className="text-base font-bold text-ink">Review your answers</h3>
        <ol className="space-y-3">
          {questions.map((qq, n) => {
            const r = result.results.find((x) => x.id === qq.id)!
            return (
              <li key={qq.id} className="surface-card p-4">
                <p className="flex gap-2 text-sm font-semibold text-ink">
                  {r.correct ? <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5 text-success" /> : <XCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-danger" />}
                  {n + 1}. {qq.prompt}
                </p>
                {!r.correct && (
                  <p className="text-sm text-ink-secondary mt-2 ml-6">
                    Your answer: {qq.options[r.selectedIndex]}<br />
                    Correct answer: <strong className="text-ink">{qq.options[r.correctIndex]}</strong>
                  </p>
                )}
                <p className="text-sm text-ink-muted mt-2 ml-6">{r.explanation}</p>
              </li>
            )
          })}
        </ol>
      </div>
    )
  }

  return (
    <div className="surface-card p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">
          Question {current + 1} of {questions.length} · pass mark {data.passMark}%
        </p>
        <p className="text-xs text-ink-muted">{Object.keys(answers).length} answered</p>
      </div>
      <div className="h-1.5 rounded-full bg-black/[0.06] mb-5 overflow-hidden">
        <div className="h-full bg-gold-deep transition-all" style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
      </div>

      {q.scenario && (
        <div className="rounded-xl border border-line-warm bg-gold-50 p-4 mb-4 text-sm text-ink-secondary">
          <span className="block text-xs font-bold uppercase tracking-[0.12em] text-ink-muted mb-1">Scenario</span>
          {q.scenario}
        </div>
      )}
      <fieldset>
        <legend className="text-base font-bold text-ink mb-4">{q.prompt}</legend>
        <div className="space-y-2">
          {q.options.map((opt, n) => {
            const sel = answers[q.id] === n
            return (
              <label
                key={opt}
                className={cn(
                  'flex items-center gap-3 rounded-xl border px-4 py-3 text-sm cursor-pointer transition-colors',
                  sel ? 'border-gold-deep bg-gold-50 text-ink' : 'border-line-warm bg-white hover:border-gold-300 text-ink-secondary',
                )}
              >
                <input
                  type="radio"
                  name={q.id}
                  checked={sel}
                  onChange={() => setAnswers((a) => ({ ...a, [q.id]: n }))}
                  className="accent-[rgb(var(--gold-deep-rgb))]"
                />
                {opt}
              </label>
            )
          })}
        </div>
      </fieldset>

      {error && <p className="text-sm text-danger mt-4" role="alert">{error}</p>}

      <div className="flex items-center justify-between mt-6">
        <button
          onClick={() => setCurrent((c) => Math.max(0, c - 1))}
          disabled={current === 0}
          className="rounded-xl border border-line-warm bg-white px-4 h-10 text-sm font-semibold text-ink-secondary disabled:opacity-40"
        >
          Previous
        </button>
        {current < questions.length - 1 ? (
          <button
            onClick={() => setCurrent((c) => c + 1)}
            disabled={answers[q.id] === undefined}
            className="btn-grad text-white rounded-xl px-5 h-10 text-sm font-semibold disabled:opacity-50"
          >
            Next
          </button>
        ) : (
          <button onClick={submit} disabled={!allAnswered || submitting} className="btn-grad text-white rounded-xl px-5 h-10 text-sm font-semibold disabled:opacity-50">
            {submitting ? 'Marking…' : 'Submit quiz'}
          </button>
        )}
      </div>
    </div>
  )
}
