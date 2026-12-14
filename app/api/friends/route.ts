import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { findUserByEmail, notify } from '@/lib/social'

export const dynamic = 'force-dynamic'

const userSelect = { id: true, name: true, image: true, profile: { select: { eloRating: true } } } as const

/** Friends, incoming requests and outgoing requests. */
export async function GET(req: NextRequest) {
  try {
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const me = payload.sub

    const rows = await prisma.friendship.findMany({
      where: { OR: [{ requesterId: me }, { addresseeId: me }] },
      include: { requester: { select: userSelect }, addressee: { select: userSelect } },
      orderBy: { updatedAt: 'desc' },
    })

    const shape = (u: { id: string; name: string | null; image: string | null; profile: { eloRating: number } | null }, friendshipId: string) => ({
      friendshipId, id: u.id, name: u.name, image: u.image, eloRating: u.profile?.eloRating ?? 1200,
    })

    return apiResponse({
      friends: rows.filter((r) => r.status === 'ACCEPTED').map((r) => shape(r.requesterId === me ? r.addressee : r.requester, r.id)),
      incoming: rows.filter((r) => r.status === 'PENDING' && r.addresseeId === me).map((r) => shape(r.requester, r.id)),
      outgoing: rows.filter((r) => r.status === 'PENDING' && r.requesterId === me).map((r) => shape(r.addressee, r.id)),
    })
  } catch (error) {
    console.error('[friends GET]', error)
    return apiError('Failed to load friends', 500)
  }
}

const postSchema = z.object({ email: z.string().email('Enter a valid email address') })

/** Send a friend request by email. If they already asked you, you become friends. */
export async function POST(req: NextRequest) {
  try {
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const parsed = postSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return apiError(parsed.error.errors[0]?.message || 'Invalid email', 400)

    const target = await findUserByEmail(parsed.data.email)
    if (!target) return apiError('No AIIQ account uses that email. Ask them to sign up first.', 404)
    if (target.id === payload.sub) return apiError("That's your own email", 400)

    const existing = await prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId: payload.sub, addresseeId: target.id },
          { requesterId: target.id, addresseeId: payload.sub },
        ],
      },
    })
    const me = await prisma.user.findUnique({ where: { id: payload.sub }, select: { name: true } })

    if (existing?.status === 'ACCEPTED') return apiError(`You're already friends with ${target.name || 'them'}`, 400)
    if (existing && existing.requesterId === payload.sub) return apiError('Request already sent', 400)
    if (existing) {
      await prisma.friendship.update({ where: { id: existing.id }, data: { status: 'ACCEPTED' } })
      await notify(target.id, 'FRIEND', 'New friend', `${me?.name || 'Someone'} accepted your friend request.`, { href: '/friends' })
      return apiResponse({ status: 'ACCEPTED', name: target.name })
    }

    await prisma.friendship.create({ data: { requesterId: payload.sub, addresseeId: target.id } })
    await notify(target.id, 'FRIEND', 'Friend request', `${me?.name || 'Someone'} wants to be friends so you can battle together.`, { href: '/friends' })
    return apiResponse({ status: 'PENDING', name: target.name }, 201)
  } catch (error) {
    console.error('[friends POST]', error)
    return apiError('Failed to send request', 500)
  }
}
