import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { areFriends, findUserByEmail, notify } from '@/lib/social'

const schema = z
  .object({
    userIds: z.array(z.string().min(1)).max(20).default([]),
    // Invite someone by the email they signed up with, even if you aren't friends yet.
    emails: z.array(z.string().trim().email('Enter a valid email address')).max(10).default([]),
    team: z.enum(['A', 'B']).optional(),
  })
  .refine((d) => d.userIds.length + d.emails.length > 0, { message: 'Choose a friend or enter an email' })

/**
 * Invite people to a battle room (optionally onto a team). Friends are picked
 * by id; anyone else with an AIIQ account can be invited by email, which also
 * sends them a friend request so they show up in the list next time.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return apiError(parsed.error.errors[0]?.message || 'Choose a friend to invite', 400)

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
    const inviterName = inviter?.name || 'A friend'
    const team = room.teamMode ? parsed.data.team ?? null : null
    const inRoom = (uid: string) => room.players.some((p) => p.userId === uid)

    // Who to invite: friends by id, plus anyone found by email.
    const targets = new Set<string>()
    for (const uid of parsed.data.userIds) {
      if (uid !== payload.sub && !inRoom(uid) && (await areFriends(payload.sub, uid))) targets.add(uid)
    }
    const notFound: string[] = []
    const skipped: string[] = []
    for (const email of parsed.data.emails) {
      const u = await findUserByEmail(email)
      if (!u) { notFound.push(email); continue }
      if (u.id === payload.sub || inRoom(u.id)) { skipped.push(email); continue }
      targets.add(u.id)
      if (!(await areFriends(payload.sub, u.id))) {
        // Leave any existing request as it is; otherwise send one.
        const existing = await prisma.friendship.findFirst({
          where: { OR: [{ requesterId: payload.sub, addresseeId: u.id }, { requesterId: u.id, addresseeId: payload.sub }] },
          select: { id: true },
        })
        if (!existing) {
          await prisma.friendship.create({ data: { requesterId: payload.sub, addresseeId: u.id } })
          await notify(u.id, 'FRIEND', 'Friend request', `${inviterName} wants to be friends on AIIQ.`, { href: '/friends' })
        }
      }
    }

    for (const inviteeId of targets) {
      await prisma.roomInvite.upsert({
        where: { roomId_inviteeId: { roomId: id, inviteeId } },
        create: { roomId: id, inviterId: payload.sub, inviteeId, team },
        update: { status: 'PENDING', inviterId: payload.sub, team },
      })
      await notify(
        inviteeId,
        'COMPETITION',
        room.teamMode ? 'Team battle invite' : 'Quiz battle invite',
        `${inviterName} invited you to "${room.title}" (${room.subject.title})${team ? ` on Team ${team}` : ''}.`,
        { roomId: id, href: `/compete/room/${id}` }
      )
    }

    if (!targets.size) {
      if (notFound.length) {
        return apiError(`No AIIQ account uses ${notFound.join(', ')}. Send them the invite link instead: they can sign up and land straight in this room.`, 404)
      }
      return apiError('No invites sent. Everyone you picked is already in the room.', 400)
    }
    return apiResponse({ sent: targets.size, notFound })
  } catch (error) {
    console.error('[room invites]', error)
    return apiError('Failed to send invites', 500)
  }
}
