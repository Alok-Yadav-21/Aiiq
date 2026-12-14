import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { joinRoom } from '@/lib/rooms'
import { notify } from '@/lib/social'

const schema = z.object({
  kind: z.enum(['room', 'subject']),
  action: z.enum(['accept', 'decline']),
})

/** Accept or decline a battle invite or a subject collaboration invite. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return apiError('Invalid request', 400)
    const { kind, action } = parsed.data

    if (kind === 'room') {
      const invite = await prisma.roomInvite.findUnique({ where: { id } })
      if (!invite || invite.inviteeId !== payload.sub) return apiError('Invite not found', 404)
      if (action === 'decline') {
        await prisma.roomInvite.update({ where: { id }, data: { status: 'DECLINED' } })
        return apiResponse({ declined: true })
      }
      const result = await joinRoom(payload.sub, invite.roomId)
      if (!result.ok) return apiError(result.error, result.status)
      await prisma.roomInvite.update({ where: { id }, data: { status: 'ACCEPTED' } })
      return apiResponse({ roomId: invite.roomId })
    }

    const collab = await prisma.subjectCollaborator.findUnique({
      where: { id },
      include: { subject: { select: { id: true, title: true } }, user: { select: { name: true } } },
    })
    if (!collab || collab.userId !== payload.sub) return apiError('Invite not found', 404)
    if (action === 'decline') {
      await prisma.subjectCollaborator.delete({ where: { id } })
      return apiResponse({ declined: true })
    }
    await prisma.subjectCollaborator.update({ where: { id }, data: { status: 'ACCEPTED' } })
    await notify(
      collab.invitedById,
      'COLLABORATION',
      'Collaboration accepted',
      `${collab.user.name || 'Your invitee'} joined "${collab.subject.title}" as a ${collab.role.toLowerCase()}.`,
      { subjectId: collab.subjectId, href: `/subjects/${collab.subjectId}` }
    )
    return apiResponse({ subjectId: collab.subjectId })
  } catch (error) {
    console.error('[invite PATCH]', error)
    return apiError('Failed to update invite', 500)
  }
}
