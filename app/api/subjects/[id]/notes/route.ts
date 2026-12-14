import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { getSubjectRole } from '@/lib/social'

export const dynamic = 'force-dynamic'

/** Shared discussion between a subject's owner, teachers and students. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    if (!(await getSubjectRole(payload.sub, id))) return apiError('Only people on this subject can see its discussion', 403)

    const notes = await prisma.subjectNote.findMany({
      where: { subjectId: id },
      include: { author: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return apiResponse(notes)
  } catch (error) {
    console.error('[notes GET]', error)
    return apiError('Failed to load discussion', 500)
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const role = await getSubjectRole(payload.sub, id)
    if (!role) return apiError('Only people on this subject can post', 403)

    const parsed = z.object({ body: z.string().trim().min(1).max(2000) }).safeParse(await req.json().catch(() => null))
    if (!parsed.success) return apiError('Write a message first (up to 2000 characters)', 400)

    const note = await prisma.subjectNote.create({
      data: { subjectId: id, authorId: payload.sub, body: parsed.data.body },
      include: { author: { select: { id: true, name: true } } },
    })

    // Let everyone else on the subject know.
    const subject = await prisma.subject.findUnique({
      where: { id },
      select: { title: true, creatorId: true, collaborators: { where: { status: 'ACCEPTED' }, select: { userId: true } } },
    })
    if (subject) {
      const others = [subject.creatorId, ...subject.collaborators.map((c) => c.userId)].filter((u) => u !== payload.sub)
      await prisma.notification.createMany({
        data: others.map((userId) => ({
          userId,
          type: 'COLLABORATION',
          title: `New note on ${subject.title}`,
          body: `${note.author.name || 'Someone'}${role === 'TEACHER' ? ' (teacher)' : ''}: ${parsed.data.body.slice(0, 120)}`,
          data: { subjectId: id, href: `/subjects/${id}` },
        })),
      })
    }
    return apiResponse(note, 201)
  } catch (error) {
    console.error('[notes POST]', error)
    return apiError('Failed to post', 500)
  }
}
