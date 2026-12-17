/**
 * Quiz battle engine that works on serverless hosting (Vercel).
 *
 * There is no long-running socket server. The battle's timeline is derived from
 * `QuizRoom.startedAt` and the question snapshot in `QuizRoom.questions`, so any
 * request can work out the current phase from the clock. Clients poll
 * GET /api/rooms/:id/state about once a second.
 *
 * When every player has answered a question early, `startedAt` is moved back by
 * the unused time, which skips the rest of that question for everyone.
 */
import { prisma } from '@/lib/prisma'
import { isBuiltinSubject } from '@/lib/builtin-subjects'
import { builtinQuestions } from '@/lib/builtin-subjects.server'

export const COUNTDOWN_MS = 5_000
export const REVEAL_MS = 4_000

export interface BattleQuestion {
  id: string
  questionText: string
  questionType: string
  options: string[] | null
  correctAnswer: string
  explanation: string | null
  difficulty: string
  topicTag: string | null
  durationMs: number
}

export type BattlePhase = 'lobby' | 'countdown' | 'question' | 'reveal' | 'results' | 'cancelled'

export interface BattleClock {
  phase: BattlePhase
  questionIndex: number
  phaseStartsAt: number | null
  phaseEndsAt: number | null
}

/** Works out where the battle is on its timeline at time `now` (ms). */
export function battleClock(
  status: string,
  startedAt: Date | null,
  questions: BattleQuestion[] | null,
  now: number
): BattleClock {
  if (status === 'CANCELLED') return { phase: 'cancelled', questionIndex: -1, phaseStartsAt: null, phaseEndsAt: null }
  if (status === 'WAITING' || !startedAt || !questions?.length) {
    return { phase: status === 'COMPLETED' ? 'results' : 'lobby', questionIndex: -1, phaseStartsAt: null, phaseEndsAt: null }
  }
  const start = startedAt.getTime()
  if (now < start) {
    return { phase: 'countdown', questionIndex: -1, phaseStartsAt: start - COUNTDOWN_MS, phaseEndsAt: start }
  }
  let t = start
  for (let i = 0; i < questions.length; i++) {
    const qEnd = t + questions[i].durationMs
    if (now < qEnd) return { phase: 'question', questionIndex: i, phaseStartsAt: t, phaseEndsAt: qEnd }
    const rEnd = qEnd + REVEAL_MS
    if (now < rEnd) return { phase: 'reveal', questionIndex: i, phaseStartsAt: qEnd, phaseEndsAt: rEnd }
    t = rEnd
  }
  return { phase: 'results', questionIndex: questions.length, phaseStartsAt: t, phaseEndsAt: null }
}

const MULTIPLIER: Record<string, number> = { EASY: 1, MEDIUM: 1.5, HARD: 2, EXPERT: 3 }

export function scoreAnswer(q: BattleQuestion, answer: string, msLeft: number) {
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()
  const isCorrect = norm(answer) !== '' && norm(answer) === norm(q.correctAnswer)
  if (!isCorrect) return { isCorrect, points: 0 }
  const ratio = Math.max(0, Math.min(1, msLeft / q.durationMs))
  return { isCorrect, points: Math.round(100 * (0.5 + 0.5 * ratio) * (MULTIPLIER[q.difficulty] ?? 1)) }
}

/** Seconds each question gets, from the room's total time limit. */
export function perQuestionMs(timeLimitSeconds: number, questionCount: number) {
  const s = Math.round(timeLimitSeconds / Math.max(1, questionCount))
  return Math.max(10, Math.min(60, s)) * 1000
}

/** Picks questions from the subject's bank; falls back to a general set. */
export async function pickQuestions(subjectId: string, count: number, durationMs: number): Promise<BattleQuestion[]> {
  if (isBuiltinSubject(subjectId)) {
    const pool = builtinQuestions(subjectId, FALLBACK_QUESTIONS).sort(() => Math.random() - 0.5).slice(0, count)
    return pool.map((q) => ({ ...q, durationMs }))
  }
  const bank = await prisma.questionBank.findMany({
    where: { subjectId, isActive: true },
    select: {
      id: true, questionText: true, questionType: true, options: true, correctAnswer: true,
      explanation: true, difficulty: true, topicTag: true,
    },
    take: 200,
  })
  const shuffled = bank.sort(() => Math.random() - 0.5).slice(0, count)
  const source = shuffled.length ? shuffled : FALLBACK_QUESTIONS.slice(0, count)
  return source.map((q) => ({
    id: q.id,
    questionText: q.questionText,
    questionType: q.questionType,
    options: Array.isArray(q.options) ? (q.options as string[]) : q.questionType === 'TRUE_FALSE' ? ['True', 'False'] : null,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation ?? null,
    difficulty: q.difficulty,
    topicTag: q.topicTag ?? null,
    durationMs,
  }))
}

export function newInviteCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)]
  return code
}

/** Team with fewer players, or A when tied. */
export function smallerTeam(players: { team: string | null }[]) {
  const a = players.filter((p) => p.team === 'A').length
  const b = players.filter((p) => p.team === 'B').length
  return b < a ? 'B' : 'A'
}

/**
 * Writes final results once, the first time anyone sees the battle finished.
 * Safe to call repeatedly: only the call that flips ACTIVE → COMPLETED writes.
 */
export async function finalizeRoom(roomId: string, totalQuestions: number) {
  const flipped = await prisma.quizRoom.updateMany({
    where: { id: roomId, status: 'ACTIVE' },
    data: { status: 'COMPLETED', completedAt: new Date() },
  })
  if (flipped.count !== 1) return
  const players = await prisma.quizRoomPlayer.findMany({ where: { roomId }, orderBy: { score: 'desc' } })
  for (let i = 0; i < players.length; i++) {
    const p = players[i]
    const rank = i + 1
    await prisma.quizRoomPlayer.update({ where: { id: p.id }, data: { rank } })
    await prisma.quizRoomResult.create({
      data: { roomId, userId: p.userId, rank, score: p.score, correctAnswers: p.correctAnswers, totalQuestions },
    })
    if (players.length > 1) {
      await prisma.userProfile.updateMany({
        where: { userId: p.userId },
        data: rank === 1 ? { totalWins: { increment: 1 } } : { totalLosses: { increment: 1 } },
      })
    }
  }
}

const FALLBACK_QUESTIONS = [
  { id: 'f1', questionText: 'What does HTML stand for?', questionType: 'MCQ', options: ['HyperText Markup Language', 'High Tech Modern Language', 'Hyperlink Text Method Language', 'Home Tool Markup Language'], correctAnswer: 'HyperText Markup Language', explanation: null, difficulty: 'EASY', topicTag: 'General' },
  { id: 'f2', questionText: 'Water boils at 100°C at sea level.', questionType: 'TRUE_FALSE', options: ['True', 'False'], correctAnswer: 'True', explanation: null, difficulty: 'EASY', topicTag: 'Science' },
  { id: 'f3', questionText: 'Which planet is known as the Red Planet?', questionType: 'MCQ', options: ['Venus', 'Mars', 'Jupiter', 'Mercury'], correctAnswer: 'Mars', explanation: null, difficulty: 'EASY', topicTag: 'Science' },
  { id: 'f4', questionText: 'Which keyword declares a constant in JavaScript?', questionType: 'MCQ', options: ['var', 'let', 'const', 'def'], correctAnswer: 'const', explanation: null, difficulty: 'MEDIUM', topicTag: 'Computing' },
  { id: 'f5', questionText: 'The Great Wall of China is visible from the Moon with the naked eye.', questionType: 'TRUE_FALSE', options: ['True', 'False'], correctAnswer: 'False', explanation: null, difficulty: 'MEDIUM', topicTag: 'General' },
  { id: 'f6', questionText: 'What is the chemical symbol for gold?', questionType: 'MCQ', options: ['Go', 'Gd', 'Au', 'Ag'], correctAnswer: 'Au', explanation: null, difficulty: 'EASY', topicTag: 'Science' },
  { id: 'f7', questionText: 'Which HTTP status code means "Not Found"?', questionType: 'MCQ', options: ['200', '301', '404', '500'], correctAnswer: '404', explanation: null, difficulty: 'EASY', topicTag: 'Computing' },
  { id: 'f8', questionText: 'How many sides does a hexagon have?', questionType: 'MCQ', options: ['5', '6', '7', '8'], correctAnswer: '6', explanation: null, difficulty: 'EASY', topicTag: 'Maths' },
  { id: 'f9', questionText: 'What is 12 × 12?', questionType: 'MCQ', options: ['124', '144', '132', '154'], correctAnswer: '144', explanation: null, difficulty: 'EASY', topicTag: 'Maths' },
  { id: 'f10', questionText: 'Git is a version control system.', questionType: 'TRUE_FALSE', options: ['True', 'False'], correctAnswer: 'True', explanation: null, difficulty: 'EASY', topicTag: 'Computing' },
]
