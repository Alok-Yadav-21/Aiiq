import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { apiResponse, apiError } from '@/lib/utils'
import { findUserByEmail, getSubjectRole, notify } from '@/lib/social'

export const dynamic = 'force-dynamic'

/** Owner and collaborators of a subject. Visible to anyone on the subject. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    const myRole = await getSubjectRole(payload.sub, id)
    if (!myRole) return apiResponse({ myRole: null, owner: null, collaborators: [] })

    const subject = await prisma.subject.findUnique({
      where: { id },
      select: {
        creator: { select: { id: true, name: true, image: true } },
        collaborators: {
          include: { user: { select: { id: true, name: true, image: true, email: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    })
    if (!subject) return apiError('Subject not found', 404)

    return apiResponse({
      myRole,
      owner: subject.creator,
      collaborators: subject.collaborators.map((c) => ({
        id: c.id,
        role: c.role,
        status: c.status,
        user: {
          id: c.user.id,
          name: c.user.name,
          image: c.user.image,
          // Only the owner sees emails, to manage invites.
          email: myRole === 'OWNER' ? c.user.email : undefined,
        },
      })),
    })
  } catch (error) {
    console.error('[collaborators GET]', error)
    return apiError('Failed to load collaborators', 500)
  }
}

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  role: z.enum(['TEACHER', 'STUDENT']).default('TEACHER'),
})

/** Owner invites a teacher (can edit and add materials) or a student (can view and study). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getSessionFromRequest(req)
    if (!payload) return apiError('Unauthorized', 401)
    if ((await getSubjectRole(payload.sub, id)) !== 'OWNER') return apiError('Only the subject owner can invite collaborators', 403)

    const parsed = schema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return apiError(parsed.error.errors[0]?.message || 'Invalid input', 400)

    const target = await findUserByEmail(parsed.data.email)
    if (!target) return apiError('No AIIQ account uses that email. Ask them to sign up first.', 404)
    if (target.id === payload.sub) return apiError("You already own this subject", 400)

    const count = await prisma.subjectCollaborator.count({ where: { subjectId: id } })
    if (count >= 30) return apiError('A subject can have up to 30 collaborators', 400)

    const collab = await prisma.subjectCollaborator.upsert({
      where: { subjectId_userId: { subjectId: id, userId: target.id } },
      create: { subjectId: id, userId: target.id, invitedById: payload.sub, role: parsed.data.role },
      update: { role: parsed.data.role },
    })

    if (collab.status === 'PENDING') {
      const [me, subject] = await Promise.all([
        prisma.user.findUnique({ where: { id: payload.sub }, select: { name: true } }),
        prisma.subject.findUnique({ where: { id }, select: { title: true } }),
      ])
      await notify(
        target.id,
        'COLLABORATION',
        parsed.data.role === 'TEACHER' ? 'Invitation to teach' : 'Invitation to study',
        `${me?.name || 'Someone'} invited you to collaborate on "${subject?.title}" as a ${parsed.data.role.toLowerCase()}.`,
        { subjectId: id, href: '/subjects' }
      )
    }
    return apiResponse({ id: collab.id, status: collab.status, name: target.name }, 201)
  } catch (error) {
    console.error('[collaborators POST]', error)
    return apiError('Failed to invite', 500)
  }
}
