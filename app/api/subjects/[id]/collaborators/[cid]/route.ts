import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { getSubjectRole } from '@/lib/social'

type Ctx = { params: Promise<{ id: string; cid: string }> }

/** Owner changes a collaborator's role. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  try {
    const { id, cid } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    if ((await getSubjectRole(payload.sub, id)) !== 'OWNER') return apiError('Only the owner can change roles', 403)
    const parsed = z.object({ role: z.enum(['TEACHER', 'STUDENT']) }).safeParse(await req.json().catch(() => null))
    if (!parsed.success) return apiError('Invalid role', 400)
    const updated = await prisma.subjectCollaborator.updateMany({ where: { id: cid, subjectId: id }, data: { role: parsed.data.role } })
    if (!updated.count) return apiError('Collaborator not found', 404)
    return apiResponse({ ok: true })
  } catch (error) {
    console.error('[collaborator PATCH]', error)
    return apiError('Failed to update', 500)
  }
}

/** Owner removes a collaborator, or a collaborator leaves. */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  try {
    const { id, cid } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const collab = await prisma.subjectCollaborator.findFirst({ where: { id: cid, subjectId: id } })
    if (!collab) return apiError('Collaborator not found', 404)
    const isOwner = (await getSubjectRole(payload.sub, id)) === 'OWNER'
    if (!isOwner && collab.userId !== payload.sub) return apiError('Not allowed', 403)
    await prisma.subjectCollaborator.delete({ where: { id: cid } })
    return apiResponse({ removed: true })
  } catch (error) {
    console.error('[collaborator DELETE]', error)
    return apiError('Failed to remove', 500)
  }
}
