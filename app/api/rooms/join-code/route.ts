import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { joinRoom } from '@/lib/rooms'

/** Join a room by its 6-character code. */
export async function POST(req: NextRequest) {
  try {
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const body = await req.json().catch(() => ({}))
    const code = String(body?.code || '').trim().toUpperCase()
    if (code.length < 4) return apiError('Enter the room code', 400)

    const room = await prisma.quizRoom.findFirst({
      where: { inviteCode: code, status: { in: ['WAITING', 'ACTIVE'] } },
      select: { id: true },
      orderBy: { createdAt: 'desc' },
    })
    if (!room) return apiError('No open room has that code', 404)

    const result = await joinRoom(payload.sub, room.id, { code })
    if (!result.ok) return apiError(result.error, result.status)
    return apiResponse({ roomId: room.id })
  } catch (error) {
    console.error('[join-code]', error)
    return apiError('Failed to join room', 500)
  }
}
