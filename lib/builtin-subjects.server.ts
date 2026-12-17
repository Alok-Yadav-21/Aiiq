// Server-only: reads the cyber quiz answers. Import only from API routes and lib/battle.ts.
import { randomBytes } from 'crypto'
import { prisma } from '@/lib/prisma'
import { QUIZZES } from '@/lib/cyber/quizzes'
import { MODULES } from '@/lib/cyber/course'
import { BUILTIN_SUBJECTS, type BuiltinSubjectId } from '@/lib/builtin-subjects'

/** Owner of the built-in subjects. It has no password, so nobody can log in as it. */
const SYSTEM_USER_ID = 'aiiq-system'

/**
 * Rooms need a real Subject row, so the built-in topics are created on first
 * use. They are private (not listed on the public subjects page).
 */
export async function ensureBuiltinSubject(id: BuiltinSubjectId) {
  const def = BUILTIN_SUBJECTS.find((s) => s.id === id)!
  await prisma.user.upsert({
    where: { id: SYSTEM_USER_ID },
    update: {},
    create: { id: SYSTEM_USER_ID, email: `system+${randomBytes(6).toString('hex')}@aiiq.invalid`, name: 'AIIQ' },
  })
  return prisma.subject.upsert({
    where: { id },
    update: {},
    create: {
      id,
      title: def.title,
      description: def.description,
      category: def.category,
      difficulty: 'BEGINNER',
      isPublic: false,
      creatorId: SYSTEM_USER_ID,
    },
    select: { id: true, title: true },
  })
}

type BankQuestion = {
  id: string
  questionText: string
  questionType: string
  options: string[]
  correctAnswer: string
  explanation: string | null
  difficulty: string
  topicTag: string | null
}

const MODULE_BY_SLUG = new Map(MODULES.map((m) => [m.slug, m]))

function levelDifficulty(level: number, type: string): string {
  if (level >= 4) return type === 'scenario' ? 'EXPERT' : 'HARD'
  if (level >= 2) return type === 'scenario' ? 'HARD' : 'MEDIUM'
  return type === 'scenario' ? 'MEDIUM' : 'EASY'
}

/** Question bank for a built-in subject, in the same shape as QuestionBank rows. */
export function builtinQuestions(id: BuiltinSubjectId, fallback: BankQuestion[]): BankQuestion[] {
  if (id === 'aiiq-builtin-cyber-security') {
    return Object.entries(QUIZZES).flatMap(([module, qs]) =>
      qs.map((q) => ({
        id: `cyber-${q.id}`,
        questionText: q.scenario ? `${q.scenario}\n\n${q.prompt}` : q.prompt,
        questionType: q.type === 'true_false' ? 'TRUE_FALSE' : 'MCQ',
        options: q.options,
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        difficulty: levelDifficulty(MODULE_BY_SLUG.get(module)?.level ?? 1, q.type),
        topicTag: MODULE_BY_SLUG.get(module)?.topic ?? 'Cyber security',
      }))
    )
  }
  return fallback
}
