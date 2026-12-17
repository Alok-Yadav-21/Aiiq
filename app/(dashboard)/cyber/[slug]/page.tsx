'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, BookOpen, CheckCircle2, Clock, Gamepad2, Layers, ListChecks, Lock } from 'lucide-react'
import { LEVELS, getModule, getPreviousModule } from '@/lib/cyber/course'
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
            if (d.pointsAwarded > 0) toast.success(`+${d.pointsAwarded} points`, 'Progress saved.')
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

  return (
    <div className="app-canvas px-5 py-7 lg:px-9 lg:py-9">
      <div className="max-w-4xl mx-auto">
        <Link href="/cyber" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink mb-5">
          <ArrowLeft className="h-4 w-4" /> Cyber Security course
        </Link>

        <div className="mb-6">
          <p className="label-eyebrow mb-2">
            Level {mod.level} · {level?.title} · Module {mod.number}
          </p>
          <h1 className="display text-3xl sm:text-4xl mb-2">{mod.title}</h1>
          <p className="text-sm text-ink-secondary max-w-2xl">{mod.summary}</p>
          <p className="inline-flex items-center gap-1 mt-3 text-xs text-ink-muted"><Clock className="h-3.5 w-3.5" /> ~{mod.minutes} min</p>
        </div>

        {locked ? (
          <div className="surface-card p-8 text-center">
            <Lock className="h-8 w-8 mx-auto mb-3 text-ink-faint" />
            <h2 className="text-lg font-bold text-ink mb-1">This module is locked</h2>
            <p className="text-sm text-ink-secondary mb-4">Pass {prev ? `Module ${prev.number}: ${prev.title}` : 'the previous module'} to unlock it.</p>
            {prev && (
              <Link href={`/cyber/${prev.slug}`} className="btn-grad text-white rounded-xl px-5 h-10 inline-flex items-center text-sm font-semibold">
                Go to Module {prev.number}
              </Link>
            )}
          </div>
        ) : (
          <>
            <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6" role="tablist" aria-label="Module steps">
              {tabs.map((t, n) => (
                <li key={t.id} role="presentation">
                  <button
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      'w-full flex items-center gap-2 rounded-xl border px-3 h-11 text-sm font-semibold transition-colors',
                      tab === t.id ? 'border-gold-deep bg-gold-50 text-ink' : 'border-line-warm bg-white text-ink-secondary hover:border-gold-300',
                    )}
                  >
                    {t.done ? <CheckCircle2 className="h-4 w-4 text-success" /> : <t.icon className="h-4 w-4" />}
                    <span>{n + 1}. {t.label}</span>
                  </button>
                </li>
              ))}
            </ol>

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

            <div className="mt-8">
              <CyberTutor key={mod.slug} slug={mod.slug} title={mod.title} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
