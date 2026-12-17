'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MODULES } from '@/lib/cyber/course'
import type { ModuleProgress } from '@/lib/cyber/progress'

export const CYBER_PROGRESS_KEY = ['cyber', 'progress']

export interface CourseProgress {
  modules: ModuleProgress[]
  points: number
  badges: { slug: string; name: string; description: string; awardedAt: string }[]
  completedCount: number
  totalCount: number
}

const FALLBACK: CourseProgress = {
  modules: MODULES.map((m, i) => ({
    slug: m.slug,
    status: i === 0 || MODULES[i - 1].level !== m.level ? 'available' : 'locked',
    lessonDone: false,
    flashcardsDone: false,
    activityDone: false,
    activityScore: null,
    bestQuizScore: null,
    quizAttempts: 0,
    passedAt: null,
  })),
  points: 0,
  badges: [],
  completedCount: 0,
  totalCount: MODULES.length,
}

export function useCyberProgress() {
  const query = useQuery({
    queryKey: CYBER_PROGRESS_KEY,
    queryFn: async (): Promise<CourseProgress> => {
      const res = await fetch('/api/cyber/progress')
      if (!res.ok) throw new Error('Failed to load progress')
      return (await res.json()).data
    },
    staleTime: 15_000,
  })
  const data = query.data ?? FALLBACK
  return {
    ...query,
    data,
    bySlug: (slug: string) => data.modules.find((m) => m.slug === slug),
    isFallback: !query.data,
  }
}

export function useSaveCyberStep(slug: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (body: { step: 'lesson' | 'flashcards' | 'activity'; score?: number }) => {
      const res = await fetch(`/api/cyber/modules/${slug}/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || 'Could not save progress')
      return json.data as { step: string; pointsAwarded: number }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: CYBER_PROGRESS_KEY }),
  })
}
