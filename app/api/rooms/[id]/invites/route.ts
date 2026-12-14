import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { areFriends, notify } from '@/lib/social'

const schema = z.object({
  userIds: z.array(z.string().min(1)).min(1).max(20),
  team: z.enum(['A', 'B']).optional(),
})

/** Invite friends to a battle room (optionally onto a team). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return apiError('Choose at least one friend', 400)

    const room = await prisma.quizRoom.findUnique({
      where: { id },
      select: {
        title: true, status: true, teamMode: true,
        players: { select: { userId: true } },
        subject: { select: { title: true } },
      },
    })
    if (!room) return apiError('Room not found', 404)
    if (!room.players.some((p) => p.userId === payload.sub)) return apiError('Join the room before inviting others', 403)
    if (room.status !== 'WAITING') return apiError('The battle has already started', 400)

    const inviter = await prisma.user.findUnique({ where: { id: payload.sub }, select: { name: true } })
    const sent: string[] = []
    for (const inviteeId of parsed.data.userIds) {
      if (inviteeId === payload.sub || room.players.some((p) => p.userId === inviteeId)) continue
      if (!(await areFriends(payload.sub, inviteeId))) continue
      const team = room.teamMode ? parsed.data.team ?? null : null
      await prisma.roomInvite.upsert({
        where: { roomId_inviteeId: { roomId: id, inviteeId } },
        create: { roomId: id, inviterId: payload.sub, inviteeId, team },
        update: { status: 'PENDING', inviterId: payload.sub, team },
      })
      await notify(
        inviteeId,
        'COMPETITION',
        room.teamMode ? 'Team battle invite' : 'Quiz battle invite',
        `${inviter?.name || 'A friend'} invited you to "${room.title}" (${room.subject.title})${team ? ` on Team ${team}` : ''}.`,
        { roomId: id, href: `/compete/room/${id}` }
      )
      sent.push(inviteeId)
    }
    if (!sent.length) return apiError('No invites sent. You can only invite friends who are not already in the room.', 400)
    return apiResponse({ sent: sent.length })
  } catch (error) {
    console.error('[room invites]', error)
    return apiError('Failed to send invites', 500)
  }
}
