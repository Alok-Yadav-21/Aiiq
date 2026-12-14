import { prisma } from '@/lib/prisma'
import { getUserPlan } from '@/lib/auth'
import { smallerTeam } from '@/lib/battle'

type JoinResult = { ok: true } | { ok: false; error: string; status: number }

/**
 * Adds a user to a waiting room after checking plan, capacity and (for private
 * rooms) that they were invited or know the code.
 */
export async function joinRoom(
  userId: string,
  roomId: string,
  opts: { code?: string | null; team?: string | null } = {}
): Promise<JoinResult> {
  const room = await prisma.quizRoom.findUnique({
    where: { id: roomId },
    include: { players: { select: { userId: true, team: true } } },
  })
  if (!room) return { ok: false, error: 'Room not found', status: 404 }
  if (room.players.some((p) => p.userId === userId)) return { ok: true }
  if (room.status !== 'WAITING') return { ok: false, error: 'This battle has already started', status: 400 }
  if (room.players.length >= room.maxPlayers) return { ok: false, error: 'Room is full', status: 400 }

  const { limits } = await getUserPlan(userId)
  if (!limits.canCompete) {
    return { ok: false, error: 'Quiz battles need a Starter or Pro plan', status: 403 }
  }

  let invitedTeam: string | null = null
  if (room.isPrivate) {
    const invite = await prisma.roomInvite.findUnique({ where: { roomId_inviteeId: { roomId, inviteeId: userId } } })
    const codeOk = !!opts.code && !!room.inviteCode && opts.code.trim().toUpperCase() === room.inviteCode
    if (!invite && !codeOk) return { ok: false, error: 'This is a private room. Ask the host for an invite or the room code.', status: 403 }
    invitedTeam = invite?.team ?? null
    if (invite && invite.status === 'PENDING') {
      await prisma.roomInvite.update({ where: { id: invite.id }, data: { status: 'ACCEPTED' } })
    }
  } else {
    await prisma.roomInvite.updateMany({ where: { roomId, inviteeId: userId, status: 'PENDING' }, data: { status: 'ACCEPTED' } })
  }

  const requested = opts.team === 'A' || opts.team === 'B' ? opts.team : invitedTeam
  const team = room.teamMode ? requested || smallerTeam(room.players) : null

  await prisma.quizRoomPlayer.create({ data: { roomId, userId, team } })
  return { ok: true }
}
