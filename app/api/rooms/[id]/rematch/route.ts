import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest, getUserPlan } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { newInviteCode } from '@/lib/battle'
import { notify } from '@/lib/social'

/**
 * Rematch: anyone who played a finished battle can start a new room with the
 * same subject and settings. Everyone else from the old room is invited
 * (on the same team in team battles), so friends can keep quizzing each other.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)

    const { limits } = await getUserPlan(payload.sub)
    if (!limits.canCompete) return apiError('Upgrade to Starter or Pro to host quiz rooms', 403)

    const old = await prisma.quizRoom.findUnique({
      where: { id },
      select: {
        subjectId: true, title: true, status: true, maxPlayers: true, questionCount: true,
        timeLimitSeconds: true, isPrivate: true, teamMode: true,
        subject: { select: { title: true } },
        players: { select: { userId: true, team: true } },
      },
    })
    if (!old) return apiError('Room not found', 404)
    const mine = old.players.find((p) => p.userId === payload.sub)
    if (!mine) return apiError('Only players from this battle can start a rematch', 403)
    if (old.status === 'WAITING') return apiError('This battle has not been played yet', 400)

    const me = await prisma.user.findUnique({ where: { id: payload.sub }, select: { name: true } })
    const room = await prisma.quizRoom.create({
      data: {
        subjectId: old.subjectId,
        hostId: payload.sub,
        title: old.title.startsWith('Rematch: ') ? old.title : `Rematch: ${old.title}`.slice(0, 100),
        maxPlayers: old.maxPlayers,
        questionCount: old.questionCount,
        timeLimitSeconds: old.timeLimitSeconds,
        isPrivate: old.isPrivate,
        teamMode: old.teamMode,
        entryFee: 0,
        prizePool: 0,
        inviteCode: newInviteCode(),
        players: { create: { userId: payload.sub, team: old.teamMode ? mine.team ?? 'A' : null } },
      },
      select: { id: true, title: true },
    })

    const others = old.players.filter((p) => p.userId !== payload.sub)
    for (const p of others) {
      const team = old.teamMode ? p.team : null
      await prisma.roomInvite.create({ data: { roomId: room.id, inviterId: payload.sub, inviteeId: p.userId, team } })
      await notify(
        p.userId,
        'COMPETITION',
        'Rematch!',
        `${me?.name || 'Your opponent'} wants a rematch of "${old.title}" (${old.subject.title}).`,
        { roomId: room.id, href: `/compete/room/${room.id}` }
      )
    }

    return apiResponse({ id: room.id, invited: others.length }, 201)
  } catch (error) {
    console.error('[rematch]', error)
    return apiError('Could not start a rematch', 500)
  }
}
