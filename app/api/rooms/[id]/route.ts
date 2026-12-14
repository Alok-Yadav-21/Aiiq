import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { COUNTDOWN_MS, perQuestionMs, pickQuestions } from '@/lib/battle'
import { joinRoom } from '@/lib/rooms'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const room = await prisma.quizRoom.findUnique({
      where: { id },
      select: {
        id: true, title: true, status: true, maxPlayers: true, questionCount: true, timeLimitSeconds: true,
        isPrivate: true, teamMode: true, hostId: true,
        subject: { select: { title: true, category: true, difficulty: true, description: true } },
        _count: { select: { players: true } },
      },
    })
    if (!room) return apiError('Room not found', 404)
    return apiResponse(room)
  } catch (error) {
    console.error('[room GET]', error)
    return apiError('Failed to fetch room', 500)
  }
}

/**
 * Room actions: join, leave, ready, team, start.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const body = await req.json().catch(() => ({}))
    const action = body?.action as string

    if (action === 'join') {
      const result = await joinRoom(payload.sub, id, { code: body.code, team: body.team })
      if (!result.ok) return apiError(result.error, result.status)
      return apiResponse({ joined: true })
    }

    const room = await prisma.quizRoom.findUnique({
      where: { id },
      include: { players: { select: { id: true, userId: true, team: true } } },
    })
    if (!room) return apiError('Room not found', 404)
    const me = room.players.find((p) => p.userId === payload.sub)
    const isHost = room.hostId === payload.sub

    if (action === 'leave') {
      if (room.status === 'WAITING' && isHost) {
        await prisma.quizRoom.update({ where: { id }, data: { status: 'CANCELLED' } })
        const others = room.players.filter((p) => p.userId !== payload.sub)
        await prisma.notification.createMany({
          data: others.map((p) => ({
            userId: p.userId, type: 'COMPETITION', title: 'Battle cancelled',
            body: `The host closed "${room.title}".`, data: { roomId: id },
          })),
        })
        return apiResponse({ left: true, cancelled: true })
      }
      if (me && room.status === 'WAITING') await prisma.quizRoomPlayer.delete({ where: { id: me.id } })
      return apiResponse({ left: true })
    }

    if (!me) return apiError('Join the room first', 403)
    if (room.status !== 'WAITING') return apiError('The battle has already started', 400)

    if (action === 'ready') {
      await prisma.quizRoomPlayer.update({ where: { id: me.id }, data: { isReady: body.ready !== false } })
      return apiResponse({ ok: true })
    }

    if (action === 'team') {
      if (!room.teamMode) return apiError('This is not a team battle', 400)
      const team = body.team === 'B' ? 'B' : 'A'
      // The host can move anyone; players can move themselves.
      const targetId = isHost && body.userId ? String(body.userId) : payload.sub
      const target = room.players.find((p) => p.userId === targetId)
      if (!target) return apiError('Player not in room', 404)
      await prisma.quizRoomPlayer.update({ where: { id: target.id }, data: { team } })
      return apiResponse({ ok: true })
    }

    if (action === 'start') {
      if (!isHost) return apiError('Only the host can start the battle', 403)
      if (room.teamMode) {
        const teams = new Set(room.players.map((p) => p.team))
        if (!teams.has('A') || !teams.has('B')) return apiError('Team battles need at least one player on each team', 400)
      }
      const durationMs = perQuestionMs(room.timeLimitSeconds, room.questionCount)
      const questions = await pickQuestions(room.subjectId, room.questionCount, durationMs)
      const started = await prisma.quizRoom.updateMany({
        where: { id, status: 'WAITING' },
        data: {
          status: 'ACTIVE',
          questions: questions as any,
          startedAt: new Date(Date.now() + COUNTDOWN_MS),
        },
      })
      if (started.count !== 1) return apiError('The battle has already started', 400)
      await prisma.quizRoomPlayer.updateMany({ where: { roomId: id }, data: { score: 0, correctAnswers: 0 } })
      return apiResponse({ started: true })
    }

    return apiError('Unknown action', 400)
  } catch (error) {
    console.error('[room action]', error)
    return apiError('Failed to perform action', 500)
  }
}
