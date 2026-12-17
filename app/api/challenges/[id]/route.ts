import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest, getUserPlan } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { newInviteCode } from '@/lib/battle'
import { isBuiltinSubject } from '@/lib/builtin-subjects'
import { ensureBuiltinSubject } from '@/lib/builtin-subjects.server'

const patchSchema = z.object({
  action: z.enum(['accept', 'reject']),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionFromRequest(req)
    if (!session) return apiError('Unauthorized', 401)

    const body = await req.json()
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) return apiError('Invalid action')

    const { action } = parsed.data
    const { id } = await params

    const challenge = await prisma.challenge.findUnique({ where: { id } })
    if (!challenge) return apiError('Challenge not found', 404)
    if (challenge.receiverId !== session.sub) return apiError('Not authorized', 403)
    if (challenge.status !== 'PENDING') return apiError('Challenge is no longer pending')
    if (challenge.expiresAt < new Date()) return apiError('Challenge has expired')

    // Declining is always allowed; accepting means competing.
    if (action === 'accept') {
      const { limits } = await getUserPlan(session.sub)
      if (!limits.canCompete) {
        return apiError('Upgrade to Starter or Pro to accept challenges', 403)
      }
    }

    if (action === 'reject') {
      const updated = await prisma.challenge.update({ where: { id }, data: { status: 'REJECTED' } })
      return apiResponse(updated)
    }

    // Accepting opens a private head-to-head room with both players in it.
    // No subject picked (or it was deleted): fall back to the ready-made General knowledge quiz.
    const picked = challenge.subjectId && !isBuiltinSubject(challenge.subjectId)
      ? await prisma.subject.findUnique({ where: { id: challenge.subjectId }, select: { id: true, title: true } })
      : null
    const subject = picked ?? (await ensureBuiltinSubject(
      challenge.subjectId && isBuiltinSubject(challenge.subjectId) ? challenge.subjectId : 'aiiq-builtin-general-knowledge'
    ))

    const room = await prisma.quizRoom.create({
      data: {
        subjectId: subject.id,
        hostId: challenge.senderId,
        title: `Duel: ${subject.title}`,
        maxPlayers: 2,
        questionCount: challenge.questionCount,
        timeLimitSeconds: challenge.questionCount * 20,
        entryFee: 0,
        prizePool: 0,
        isPrivate: true,
        inviteCode: newInviteCode(),
        players: { create: [{ userId: challenge.senderId }, { userId: challenge.receiverId }] },
      },
    })

    const updated = await prisma.challenge.update({
      where: { id },
      data: { status: 'ACCEPTED', roomId: room.id },
    })

    await prisma.notification.create({
      data: {
        userId: challenge.senderId,
        type: 'COMPETITION',
        title: 'Challenge Accepted!',
        body: `Your duel on ${subject.title} is ready. Open the room and press Start.`,
        data: { challengeId: id, roomId: room.id, href: `/compete/room/${room.id}` },
      },
    })

    return apiResponse(updated)
  } catch (error) {
    console.error('[challenges PATCH]', error)
    return apiError('Failed to update challenge', 500)
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionFromRequest(req)
    if (!session) return apiError('Unauthorized', 401)

    const { id } = await params

    const challenge = await prisma.challenge.findUnique({ where: { id } })
    if (!challenge) return apiError('Challenge not found', 404)
    if (challenge.senderId !== session.sub) return apiError('Not authorized', 403)
    if (challenge.status !== 'PENDING') return apiError('Can only cancel pending challenges')

    await prisma.challenge.delete({ where: { id } })

    return apiResponse({ success: true })
  } catch (error) {
    console.error('[challenges DELETE]', error)
    return apiError('Failed to delete challenge', 500)
  }
}
