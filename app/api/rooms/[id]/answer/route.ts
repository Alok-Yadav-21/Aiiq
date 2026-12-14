import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { battleClock, scoreAnswer, type BattleQuestion } from '@/lib/battle'

const schema = z.object({
  questionIndex: z.number().int().min(0),
  answer: z.string().max(500),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return apiError('Invalid answer', 400)

    const room = await prisma.quizRoom.findUnique({
      where: { id },
      select: { status: true, startedAt: true, questions: true, players: { select: { id: true, userId: true } } },
    })
    if (!room) return apiError('Room not found', 404)
    const me = room.players.find((p) => p.userId === payload.sub)
    if (!me) return apiError('You are not in this battle', 403)

    const questions = room.questions as unknown as BattleQuestion[] | null
    const now = Date.now()
    const clock = battleClock(room.status, room.startedAt, questions, now)
    if (clock.phase !== 'question' || clock.questionIndex !== parsed.data.questionIndex || !questions) {
      return apiError("Time's up for that question", 409)
    }

    const q = questions[clock.questionIndex]
    const { isCorrect, points } = scoreAnswer(q, parsed.data.answer, (clock.phaseEndsAt ?? now) - now)

    try {
      await prisma.quizRoomAnswer.create({
        data: { roomId: id, userId: payload.sub, questionIndex: clock.questionIndex, answer: parsed.data.answer, isCorrect, points },
      })
    } catch {
      return apiError('You already answered this question', 409)
    }
    await prisma.quizRoomPlayer.update({
      where: { id: me.id },
      data: { score: { increment: points }, ...(isCorrect && { correctAnswers: { increment: 1 } }) },
    })

    // Everyone has answered: skip the rest of this question's time.
    const answered = await prisma.quizRoomAnswer.count({ where: { roomId: id, questionIndex: clock.questionIndex } })
    if (answered >= room.players.length && clock.phaseEndsAt && room.startedAt) {
      const skipMs = Math.max(0, clock.phaseEndsAt - Date.now() - 300)
      if (skipMs > 0) {
        await prisma.quizRoom.updateMany({
          where: { id, startedAt: room.startedAt },
          data: { startedAt: new Date(room.startedAt.getTime() - skipMs) },
        })
      }
    }

    return apiResponse({ received: true })
  } catch (error) {
    console.error('[room answer]', error)
    return apiError('Failed to submit answer', 500)
  }
}
