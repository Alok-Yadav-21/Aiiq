'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, Award, BookOpen, CheckCircle2, Clock, Gamepad2, Layers, ListChecks, Lock, Play, Zap } from 'lucide-react'
import { LEVELS, POINTS, getModule, getPreviousModule } from '@/lib/cyber/course'
import { starsFor } from '@/lib/cyber/game'
import { Stars } from '@/components/cyber/game'
import { PageHero3D } from '@/components/three/page-hero'
import { useCyberProgress, useSaveCyberStep } from '@/components/cyber/use-cyber'
import { Lesson } from '@/components/cyber/lesson'
import { Flashcards } from '@/components/cyber/flashcards'
import { ActivityView } from '@/components/cyber/activities'
import { CyberQuiz } from '@/components/cyber/quiz'
import { CyberTutor } from '@/components/cyber/tutor'
import { useToast } from '@/hooks/useToast'
import { cn } from '@/lib/utils'

type Tab = 'lesson' | 'flashcards' | 'activity' | 'quiz'

export default function CyberModulePage() {
  const params = useParams<{ slug: string }>()
  const slug = params?.slug ?? ''
  const mod = getModule(slug)
  const prev = getPreviousModule(slug)
  const { bySlug, isLoading } = useCyberProgress()
  const save = useSaveCyberStep(slug)
  const { toast } = useToast()
  const progress = bySlug(slug)
  const [tab, setTab] = useState<Tab>('lesson')
  const [initialised, setInitialised] = useState(false)

  // Resume where the learner left off.
  useEffect(() => {
    if (initialised || isLoading || !progress) return
    setInitialised(true)
    setTab(progress.lessonDone ? (progress.activityDone ? 'quiz' : 'activity') : 'lesson')
  }, [progress, isLoading, initialised])

  const saveStep = useCallback(
    (step: 'lesson' | 'flashcards' | 'activity', score?: number, then?: Tab) => {
      save.mutate(
        { step, score },
        {
          onSuccess: (d) => {
            if (d.pointsAwarded > 0) toast.success(`+${d.pointsAwarded} XP`, 'Mission progress saved.')
            if (then) {
              setTab(then)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }
          },
          onError: (e) => toast.error('Could not save progress', (e as Error).message),
        },
      )
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slug],
  )
  const onActivityDone = useCallback((score: number) => saveStep('activity', score), [saveStep])

  if (!mod) {
    return (
      <div className="app-canvas px-5 py-16 text-center">
        <h1 className="text-xl font-bold text-ink mb-2">Module not found</h1>
        <Link href="/cyber" className="text-sm font-semibold text-gold-700 hover:underline">Back to the course</Link>
      </div>
    )
  }

  const level = LEVELS.find((l) => l.number === mod.level)
  const locked = !isLoading && progress?.status === 'locked'

  const tabs: { id: Tab; label: string; icon: typeof BookOpen; done: boolean }[] = [
    { id: 'lesson', label: 'Lesson', icon: BookOpen, done: !!progress?.lessonDone },
    { id: 'flashcards', label: 'Flashcards', icon: Layers, done: !!progress?.flashcardsDone },
    { id: 'activity', label: 'Activity', icon: Gamepad2, done: !!progress?.activityDone },
    { id: 'quiz', label: 'Quiz', icon: ListChecks, done: progress?.status === 'passed' },
  ]

  const stepXp: Record<Tab, number> = { lesson: POINTS.lesson, flashcards: POINTS.flashcards, activity: POINTS.activity, quiz: POINTS.quizPass }
  const stars = starsFor(progress?.bestQuizScore)
  const doneSteps = tabs.filter((t) => t.done).length

  return (
    <div className="cyber-canvas px-4 py-6 sm:px-5 lg:px-9 lg:py-9">
      <div className="max-w-4xl mx-auto">
        <Link href="/cyber" className="arena-focus inline-flex items-center gap-1 text-sm font-semibold cyber-muted hover:text-white mb-4 rounded-lg">
          <ArrowLeft className="h-4 w-4" aria-hidden /> World map
        </Link>

        <PageHero3D
          tone="cyber"
          scene="shield"
          compact
          eyebrow={<>World {mod.level} · {level?.title} · Mission {mod.number}</>}
          title={mod.title}
          subtitle={mod.summary}
          aside={
            <div className="flex flex-wrap gap-2">
              <span className="arena-chip"><Clock className="h-3.5 w-3.5" aria-hidden /> ~{mod.minutes} min</span>
              <span className="arena-chip"><Zap className="h-3.5 w-3.5" aria-hidden /> Up to {POINTS.lesson + POINTS.flashcards + POINTS.activity + POINTS.quizPass} XP</span>
              <span className="arena-chip"><Award className="h-3.5 w-3.5" aria-hidden /> Badge: {mod.badge.name}</span>
              {progress?.status === 'passed' && <span className="arena-chip"><Stars count={stars} /> <span className="sr-only">{stars} stars</span></span>}
            </div>
          }
        />

        {locked ? (
          <div className="arena cyber-arena rounded-3xl p-8 text-center">
            <Lock className="h-10 w-10 mx-auto mb-3 cyber-muted" aria-hidden />
            <h2 className="text-xl font-black mb-1">Mission locked</h2>
            <p className="text-sm cyber-muted mb-5">Pass {prev ? `Mission ${prev.number}: ${prev.title}` : 'the previous mission'} to unlock it.</p>
            {prev && (
              <Link href={`/cyber/${prev.slug}`} className="arena-focus arena-btn-gold inline-flex items-center gap-2 rounded-2xl px-5 min-h-[48px] text-sm">
                <Play className="h-4 w-4" aria-hidden /> Play Mission {prev.number}
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Mission step tracker (tabs) */}
            <div className="arena cyber-arena rounded-3xl px-3 py-4 sm:px-6 sm:py-5 mb-5">
              <div className="flex items-center justify-between mb-3 px-1">
                <p className="text-xs font-bold uppercase tracking-[0.16em] cyber-text">Mission progress</p>
                <p className="text-xs cyber-muted">{doneSteps}/4 steps</p>
              </div>
              <div className="relative">
                <div className="absolute left-[12.5%] right-[12.5%] top-[1.45rem] h-1 rounded-full bg-white/10" aria-hidden>
                  <div className="h-full rounded-full bg-gradient-to-r from-[#38e1d0] to-[#f1dcb9] transition-all duration-700" style={{ width: `${(Math.max(0, doneSteps - 1) / 3) * 100}%` }} />
                </div>
                <ol className="relative grid grid-cols-4 gap-1" role="tablist" aria-label="Mission steps">
                  {tabs.map((t, n) => (
                    <li key={t.id} role="presentation" className="flex justify-center">
                      <button
                        role="tab"
                        aria-selected={tab === t.id}
                        data-done={t.done}
                        onClick={() => setTab(t.id)}
                        className="mission-step w-full"
                      >
                        <span className="mission-step-disc">
                          {t.done ? <CheckCircle2 className="h-5 w-5" aria-hidden /> : <t.icon className="h-5 w-5" aria-hidden />}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-white">{n + 1}. {t.label}</span>
                        <span className={cn('text-[0.68rem] font-bold', t.done ? 'text-[#f1dcb9]' : 'cyber-text')}>{t.done ? 'Done' : `+${stepXp[t.id]} XP`}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="rounded-3xl p-3 sm:p-6 text-ink" style={{ background: 'var(--canvas)' }}>
            <div role="tabpanel">
              {tab === 'lesson' && (
                <Lesson
                  module={mod}
                  done={!!progress?.lessonDone}
                  saving={save.isPending}
                  onComplete={() => saveStep('lesson', undefined, 'flashcards')}
                />
              )}
              {tab === 'flashcards' && (
                <Flashcards
                  key={mod.slug}
                  cards={mod.flashcards}
                  done={!!progress?.flashcardsDone}
                  onComplete={() => saveStep('flashcards', undefined, 'activity')}
                />
              )}
              {tab === 'activity' && (
                <div className="space-y-5">
                  <ActivityView key={mod.slug} activity={mod.activity} onDone={onActivityDone} />
                  {progress?.activityDone && (
                    <div className="flex justify-end">
                      <button onClick={() => setTab('quiz')} className="btn-grad text-white rounded-xl px-5 h-10 text-sm font-semibold">Continue to quiz</button>
                    </div>
                  )}
                </div>
              )}
              {tab === 'quiz' && <CyberQuiz key={mod.slug} slug={mod.slug} />}
            </div>
            </div>

            <div className="mt-8">
              <CyberTutor key={mod.slug} slug={mod.slug} title={mod.title} tone="dark" />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
