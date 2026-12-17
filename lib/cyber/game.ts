/** Game layer for the cyber course: ranks from XP (course points) and stars from quiz scores. */
import { MODULES, POINTS } from './course'

export const RANKS = [
  { xp: 0, title: 'Rookie', emoji: '🛡️' },
  { xp: 100, title: 'Cadet', emoji: '🔐' },
  { xp: 250, title: 'Analyst', emoji: '🔎' },
  { xp: 500, title: 'Defender', emoji: '🧱' },
  { xp: 850, title: 'Threat Hunter', emoji: '🎯' },
  { xp: 1200, title: 'Guardian', emoji: '🦾' },
  { xp: 1600, title: 'Cyber Legend', emoji: '👑' },
] as const

export const MAX_XP = MODULES.length * (POINTS.lesson + POINTS.flashcards + POINTS.activity + POINTS.quizPass)

export function rankFor(xp: number) {
  let i = 0
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++
  const current = RANKS[i]
  const next = RANKS[i + 1]
  const pct = next ? Math.round(((xp - current.xp) / (next.xp - current.xp)) * 100) : 100
  return { level: i + 1, current, next, pct, toNext: next ? next.xp - xp : 0 }
}

/** 0-3 stars: pass (70%+) = 1, 85%+ = 2, perfect = 3. */
export function starsFor(bestQuizScore: number | null | undefined): number {
  if (bestQuizScore == null || bestQuizScore < 70) return 0
  if (bestQuizScore >= 100) return 3
  if (bestQuizScore >= 85) return 2
  return 1
}

export const STEP_XP = POINTS
