import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { notify } from '@/lib/social'

/** Accept a friend request. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const f = await prisma.friendship.findUnique({ where: { id } })
    if (!f || f.addresseeId !== payload.sub) return apiError('Request not found', 404)
    if (f.status === 'ACCEPTED') return apiResponse({ ok: true })
    await prisma.friendship.update({ where: { id }, data: { status: 'ACCEPTED' } })
    const me = await prisma.user.findUnique({ where: { id: payload.sub }, select: { name: true } })
    await notify(f.requesterId, 'FRIEND', 'New friend', `${me?.name || 'Someone'} accepted your friend request.`, { href: '/friends' })
    return apiResponse({ ok: true })
  } catch (error) {
    console.error('[friend PATCH]', error)
    return apiError('Failed to accept', 500)
  }
}

/** Decline a request, cancel one you sent, or remove a friend. */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const f = await prisma.friendship.findUnique({ where: { id } })
    if (!f || (f.requesterId !== payload.sub && f.addresseeId !== payload.sub)) return apiError('Not found', 404)
    await prisma.friendship.delete({ where: { id } })
    return apiResponse({ removed: true })
  } catch (error) {
    console.error('[friend DELETE]', error)
    return apiError('Failed to remove', 500)
  }
}
