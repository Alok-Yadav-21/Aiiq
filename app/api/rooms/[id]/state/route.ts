import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { battleClock, finalizeRoom, type BattleQuestion } from '@/lib/battle'

export const dynamic = 'force-dynamic'

/**
 * Everything the battle screen needs, polled about once a second.
 * Correct answers are only sent once a question's time is up.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    const userId = payload?.sub ?? null

    const room = await prisma.quizRoom.findUnique({
      where: { id },
      include: {
        subject: { select: { id: true, title: true } },
        players: {
          include: { user: { select: { name: true, image: true, profile: { select: { eloRating: true } } } } },
          orderBy: { joinedAt: 'asc' },
        },
      },
    })
    if (!room) return apiError('Room not found', 404)

    const now = Date.now()
    const questions = (room.questions as unknown as BattleQuestion[] | null) ?? null
    const clock = battleClock(room.status, room.startedAt, questions, now)

    if (clock.phase === 'results' && room.status === 'ACTIVE') {
      await finalizeRoom(id, questions?.length ?? 0)
    }

    const isMember = !!userId && room.players.some((p) => p.userId === userId)
    const isHost = !!userId && room.hostId === userId

    // Who has answered the current question (and my own answer).
    let answeredIds: string[] = []
    let myAnswer: { answer: string; isCorrect?: boolean; points?: number } | null = null
    let revealAnswers: Record<string, boolean> = {}
    if (clock.questionIndex >= 0 && (clock.phase === 'question' || clock.phase === 'reveal')) {
      const answers = await prisma.quizRoomAnswer.findMany({
        where: { roomId: id, questionIndex: clock.questionIndex },
        select: { userId: true, answer: true, isCorrect: true, points: true },
      })
      answeredIds = answers.map((a) => a.userId)
      const mine = answers.find((a) => a.userId === userId)
      // Whether it was right stays hidden until the reveal.
      if (mine) myAnswer = clock.phase === 'reveal' ? mine : { answer: mine.answer }
      if (clock.phase === 'reveal') revealAnswers = Object.fromEntries(answers.map((a) => [a.userId, a.isCorrect]))
    }

    const q = clock.questionIndex >= 0 && questions ? questions[clock.questionIndex] : null
    const question = q && (clock.phase === 'question' || clock.phase === 'reveal')
      ? {
          id: q.id, questionText: q.questionText, questionType: q.questionType, options: q.options,
          difficulty: q.difficulty, topicTag: q.topicTag, durationMs: q.durationMs,
        }
      : null

    const players = room.players.map((p) => ({
      userId: p.userId,
      name: p.user.name,
      image: p.user.image,
      eloRating: p.user.profile?.eloRating ?? 1200,
      team: p.team,
      isReady: p.isReady,
      score: p.score,
      correctAnswers: p.correctAnswers,
      answered: answeredIds.includes(p.userId),
      lastCorrect: clock.phase === 'reveal' ? revealAnswers[p.userId] ?? false : undefined,
      isHost: p.userId === room.hostId,
    }))

    const teamScores = room.teamMode
      ? {
          A: players.filter((p) => p.team === 'A').reduce((s, p) => s + p.score, 0),
          B: players.filter((p) => p.team === 'B').reduce((s, p) => s + p.score, 0),
        }
      : null

    return apiResponse({
      room: {
        id: room.id,
        title: room.title,
        status: clock.phase === 'results' ? 'COMPLETED' : room.status,
        hostId: room.hostId,
        isPrivate: room.isPrivate,
        teamMode: room.teamMode,
        maxPlayers: room.maxPlayers,
        questionCount: room.questionCount,
        timeLimitSeconds: room.timeLimitSeconds,
        subject: room.subject,
        // Only people in the room can see the code to share it.
        inviteCode: isMember ? room.inviteCode : null,
      },
      serverNow: now,
      phase: clock.phase,
      phaseStartsAt: clock.phaseStartsAt,
      phaseEndsAt: clock.phaseEndsAt,
      questionIndex: clock.questionIndex,
      totalQuestions: questions?.length ?? room.questionCount,
      question,
      reveal: clock.phase === 'reveal' && q ? { correctAnswer: q.correctAnswer, explanation: q.explanation } : null,
      myAnswer,
      players,
      teamScores,
      isMember,
      isHost,
    })
  } catch (error) {
    console.error('[room state]', error)
    return apiError('Failed to load room', 500)
  }
}
