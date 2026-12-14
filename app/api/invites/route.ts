import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'

export const dynamic = 'force-dynamic'

/** My pending battle invites and subject (teacher) collaboration invites. */
export async function GET(req: NextRequest) {
  try {
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)

    const [rooms, subjects] = await Promise.all([
      prisma.roomInvite.findMany({
        where: { inviteeId: payload.sub, status: 'PENDING', room: { status: 'WAITING' } },
        include: {
          inviter: { select: { name: true } },
          room: { select: { id: true, title: true, teamMode: true, subject: { select: { title: true } }, _count: { select: { players: true } }, maxPlayers: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      prisma.subjectCollaborator.findMany({
        where: { userId: payload.sub, status: 'PENDING' },
        include: {
          invitedBy: { select: { name: true } },
          subject: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ])

    return apiResponse({
      rooms: rooms.map((i) => ({
        id: i.id, team: i.team, inviterName: i.inviter.name, createdAt: i.createdAt,
        room: { id: i.room.id, title: i.room.title, teamMode: i.room.teamMode, subjectTitle: i.room.subject.title, players: i.room._count.players, maxPlayers: i.room.maxPlayers },
      })),
      subjects: subjects.map((c) => ({
        id: c.id, role: c.role, inviterName: c.invitedBy.name, createdAt: c.createdAt,
        subject: c.subject,
      })),
    })
  } catch (error) {
    console.error('[invites GET]', error)
    return apiError('Failed to load invites', 500)
  }
}
