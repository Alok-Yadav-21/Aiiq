'use client'

import Link from 'next/link'
import { Award, BookMarked, Clock, Layers, Lock, ShieldCheck, Star, CheckCircle2, ChevronRight } from 'lucide-react'
import { COURSE, LEVELS, MODULES } from '@/lib/cyber/course'
import { useCyberProgress } from '@/components/cyber/use-cyber'
import { CyberTutor } from '@/components/cyber/tutor'
import { cn } from '@/lib/utils'

export default function CyberCoursePage() {
  const { data, bySlug } = useCyberProgress()
  const next = MODULES.find((m) => bySlug(m.slug)?.status === 'available')
  const pct = Math.round((data.completedCount / data.totalCount) * 100)

  return (
    <div className="app-canvas px-5 py-7 lg:px-9 lg:py-9">
      <div className="max-w-4xl mx-auto">
        <div className="mb-7">
          <p className="label-eyebrow mb-2">Study cyber security</p>
          <h1 className="display text-3xl sm:text-4xl mb-2">{COURSE.title}</h1>
          <p className="text-sm text-ink-secondary max-w-2xl">{COURSE.description}</p>
          <div className="flex flex-wrap gap-2 mt-4">
            {LEVELS.map((l) => (
              <a key={l.number} href={`#level-${l.number}`} className="rounded-full border border-line-warm bg-white px-3 py-1 text-xs font-semibold text-ink-secondary hover:border-gold-300">
                L{l.number} · {l.title}
              </a>
            ))}
            <Link href="/cyber/library" className="inline-flex items-center gap-1 rounded-full border border-gold-300 bg-gold-50 px-3 py-1 text-xs font-semibold text-gold-800 hover:border-gold-deep">
              <BookMarked className="h-3.5 w-3.5" aria-hidden /> Free books and references
            </Link>
          </div>
        </div>

        {/* Progress summary */}
        <div className="grid grid-cols-2 sm:grid-cols-[1fr_auto_auto] gap-4 mb-9">
          <div className="surface-card p-5 col-span-2 sm:col-span-1">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted mb-2">Course progress</p>
            <p className="text-2xl font-bold text-ink mb-3">
              {data.completedCount}/{data.totalCount} modules
            </p>
            <div className="h-2 rounded-full bg-black/[0.06] overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
              <div className="h-full bg-gold-deep rounded-full transition-all" style={{ width: `${pct}%` }} />
            </div>
            {next && (
              <Link href={`/cyber/${next.slug}`} className="inline-flex items-center gap-1 mt-4 text-sm font-semibold text-gold-700 hover:underline">
                {bySlug(next.slug)?.lessonDone ? 'Continue' : 'Start'}: {next.title} <ChevronRight className="h-4 w-4" />
              </Link>
            )}
            {!next && data.completedCount === data.totalCount && (
              <p className="mt-4 text-sm font-semibold text-success">Course complete: all {data.totalCount} modules passed. Well done!</p>
            )}
          </div>
          <div className="surface-card p-5 text-center sm:min-w-[120px]">
            <Star className="h-5 w-5 mx-auto mb-2 text-gold-deep" />
            <p className="text-2xl font-bold text-ink">{data.points}</p>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">Points</p>
          </div>
          <div className="surface-card p-5 text-center sm:min-w-[120px]">
            <Award className="h-5 w-5 mx-auto mb-2 text-gold-deep" />
            <p className="text-2xl font-bold text-ink">{data.badges.length}</p>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">Badges</p>
          </div>
        </div>

        <div className="mb-9">
          <CyberTutor />
        </div>

        {/* Levels and modules */}
        {LEVELS.map((level) => {
          const mods = MODULES.filter((m) => m.level === level.number)
          return (
            <section key={level.number} className="mb-9" aria-labelledby={`level-${level.number}`}>
              <div className="flex items-baseline justify-between gap-3 mb-3">
                <h2 id={`level-${level.number}`} className="text-lg font-bold text-ink">
                  Level {level.number} · {level.title}
                </h2>
                <span className="text-xs italic text-ink-muted">“{level.subtitle}” · {mods.filter((m) => bySlug(m.slug)?.status === 'passed').length}/{mods.length} passed</span>
              </div>
              {!level.available || mods.length === 0 ? (
                <div className="surface-card p-5 flex items-center gap-3 opacity-75">
                  <Lock className="h-4 w-4 text-ink-faint" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">Coming soon</p>
                    <p className="text-sm text-ink-secondary">
                      Unlocks after Level {level.number - 1}. Modules for this level are being written.
                    </p>
                  </div>
                </div>
              ) : (
                <ol className="space-y-3">
                  {mods.map((m) => {
                    const p = bySlug(m.slug)
                    const locked = p?.status === 'locked'
                    const passed = p?.status === 'passed'
                    return (
                      <li key={m.slug}>
                        <Link
                          href={locked ? '#' : `/cyber/${m.slug}`}
                          aria-disabled={locked}
                          onClick={(e) => locked && e.preventDefault()}
                          className={cn(
                            'surface-card p-5 flex gap-4 items-start transition-colors',
                            locked ? 'opacity-60 cursor-not-allowed' : 'hover:border-gold-300',
                          )}
                        >
                          <span
                            className={cn(
                              'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-sm font-bold',
                              passed ? 'bg-success-tint text-success' : 'bg-gold-100 text-gold-800',
                            )}
                          >
                            {passed ? <CheckCircle2 className="h-5 w-5" /> : m.number}
                          </span>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-ink">
                              Module {m.number}: {m.title}
                            </h3>
                            <p className="text-sm text-ink-secondary mt-1">{m.summary}</p>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-ink-muted">
                              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> ~{m.minutes} min</span>
                              <span className="inline-flex items-center gap-1"><Layers className="h-3.5 w-3.5" /> {m.flashcards.length} flashcards</span>
                              <span className="inline-flex items-center gap-1"><Award className="h-3.5 w-3.5" /> {m.badge.name}</span>
                              {p?.bestQuizScore != null && <span>Best quiz: {p.bestQuizScore}%</span>}
                            </div>
                          </div>
                          <span className="text-sm font-semibold flex-shrink-0 self-center">
                            {locked ? (
                              <span className="inline-flex items-center gap-1 text-ink-faint"><Lock className="h-3.5 w-3.5" /> Locked</span>
                            ) : passed ? (
                              <span className="text-success">Review</span>
                            ) : (
                              <span className="text-gold-700">Start →</span>
                            )}
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ol>
              )}
            </section>
          )
        })}

        {/* Badges */}
        <section aria-labelledby="badges">
          <h2 id="badges" className="text-lg font-bold text-ink mb-3">Badges</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {MODULES.map((m) => {
              const earned = data.badges.some((b) => b.slug === m.slug)
              return (
                <div key={m.slug} className={cn('surface-card p-4 text-center', !earned && 'opacity-50')}>
                  <ShieldCheck className={cn('h-7 w-7 mx-auto mb-2', earned ? 'text-gold-deep' : 'text-ink-faint')} />
                  <p className="text-sm font-bold text-ink">{m.badge.name}</p>
                  <p className="text-xs text-ink-muted">{earned ? 'Earned' : `Pass Module ${m.number}`}</p>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
