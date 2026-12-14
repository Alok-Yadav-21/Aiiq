import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { POINTS } from '@/lib/cyber/course'
import { checkModuleAccess } from '@/lib/cyber/progress'

const schema = z.object({
  step: z.enum(['lesson', 'flashcards', 'activity'], {
    errorMap: () => ({ message: 'step must be lesson, flashcards or activity' }),
  }),
  score: z.number().int().min(0).max(100).optional(),
})

/** Mark a lesson, flashcards or activity step done. Points are awarded the first time only. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const session = await getSessionFromRequest(req)
  if (!session) return apiError('Unauthorized', 401)
  const { slug } = await params

  try {
    const blocked = await checkModuleAccess(session.sub, slug)
    if (blocked) return apiError(blocked.error, blocked.status)

    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return apiError(`Invalid request: ${parsed.error.errors[0].message}`, 400)
    const { step, score } = parsed.data

    const where = { userId_moduleSlug: { userId: session.sub, moduleSlug: slug } }
    const existing = await prisma.cyberProgress.findUnique({ where })
    const field = step === 'lesson' ? 'lessonDone' : step === 'flashcards' ? 'flashcardsDone' : 'activityDone'
    const firstTime = !existing?.[field]
    const pointsAwarded = firstTime ? POINTS[step] : 0

    const data: Record<string, unknown> = { [field]: true }
    if (step === 'activity' && typeof score === 'number') {
      data.activityScore = Math.max(score, existing?.activityScore ?? 0)
    }

    await prisma.cyberProgress.upsert({
      where,
      create: { userId: session.sub, moduleSlug: slug, ...data, points: pointsAwarded },
      update: { ...data, points: { increment: pointsAwarded } },
    })

    return apiResponse({ step, pointsAwarded })
  } catch (error) {
    console.error('[cyber/progress POST]', error)
    return apiError('Could not save progress', 500)
  }
}
