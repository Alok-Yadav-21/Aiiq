import { prisma } from '@/lib/prisma'

export async function areFriends(a: string, b: string) {
  const f = await prisma.friendship.findFirst({
    where: {
      status: 'ACCEPTED',
      OR: [
        { requesterId: a, addresseeId: b },
        { requesterId: b, addresseeId: a },
      ],
    },
    select: { id: true },
  })
  return !!f
}

export async function findUserByEmail(email: string) {
  return prisma.user.findFirst({
    where: { email: { equals: email.trim(), mode: 'insensitive' } },
    select: { id: true, name: true, image: true },
  })
}

export async function notify(userId: string, type: string, title: string, body: string, data: Record<string, unknown> = {}) {
  try {
    await prisma.notification.create({ data: { userId, type, title, body, data: data as any } })
  } catch (err) {
    console.error('[notify]', err)
  }
}

// ─── Subject collaboration ───────────────────────────────────────────────────

export type SubjectRole = 'OWNER' | 'TEACHER' | 'STUDENT'

/** Prisma OR clauses for subjects a user may read (public, owned, or shared with them). */
export function subjectReadableBy(userId?: string | null) {
  return [
    { isPublic: true },
    ...(userId
      ? [
          { creatorId: userId },
          { collaborators: { some: { userId, status: 'ACCEPTED' as const } } },
        ]
      : []),
  ]
}

/** The user's role on a subject, or null when they are not the owner or an accepted collaborator. */
export async function getSubjectRole(userId: string, subjectId: string): Promise<SubjectRole | null> {
  const subject = await prisma.subject.findUnique({
    where: { id: subjectId },
    select: {
      creatorId: true,
      collaborators: { where: { userId, status: 'ACCEPTED' }, select: { role: true } },
    },
  })
  if (!subject) return null
  if (subject.creatorId === userId) return 'OWNER'
  return subject.collaborators[0]?.role ?? null
}

/** Owners and teachers can edit a subject and add materials. */
export function canEditSubject(role: SubjectRole | null) {
  return role === 'OWNER' || role === 'TEACHER'
}
