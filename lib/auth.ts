import { SignJWT, jwtVerify } from 'jose'
import { PAYWALL_ON } from '@/lib/paywall'
import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import { prisma } from './prisma'

/**
 * JWT signing keys.
 *
 * Use JWT_SECRET / JWT_REFRESH_SECRET when they are set. The repo is public, so
 * a hard-coded fallback would let anyone forge a login token on a deployment
 * that forgot to set them. In production we therefore derive the fallback key
 * from DATABASE_URL (a server-only secret) instead; the public dev strings are
 * only ever used outside production. Web Crypto works in both the Node runtime
 * and Edge middleware, so both derive the same key.
 */
const DEV_ACCESS_SECRET = 'allq-dev-secret-please-change-in-production'
const DEV_REFRESH_SECRET = 'allq-refresh-secret-please-change-in-production'
const keyCache = new Map<string, Promise<Uint8Array>>()
let warnedMissingSecret = false

function resolveKey(kind: 'access' | 'refresh'): Promise<Uint8Array> {
  const cached = keyCache.get(kind)
  if (cached) return cached
  const enc = new TextEncoder()
  const explicit = kind === 'access' ? process.env.JWT_SECRET : process.env.JWT_REFRESH_SECRET
  let p: Promise<Uint8Array>
  if (explicit && explicit.length >= 16) {
    p = Promise.resolve(enc.encode(explicit))
  } else if (process.env.NODE_ENV === 'production' && process.env.DATABASE_URL) {
    if (!warnedMissingSecret) {
      warnedMissingSecret = true
      console.warn('[auth] JWT_SECRET / JWT_REFRESH_SECRET not set (or shorter than 16 chars). Using a key derived from DATABASE_URL. Set real secrets in your hosting env.')
    }
    p = globalThis.crypto.subtle
      .digest('SHA-256', enc.encode(`aiiq-jwt-${kind}:${process.env.DATABASE_URL}`))
      .then((buf) => new Uint8Array(buf))
  } else {
    p = Promise.resolve(enc.encode(kind === 'access' ? DEV_ACCESS_SECRET : DEV_REFRESH_SECRET))
  }
  keyCache.set(kind, p)
  return p
}

export interface JWTPayload {
  sub: string
  email: string
  role: string
  sessionId: string
  iat?: number
  exp?: number
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

/**
 * Password-reset tokens.
 * Only a SHA-256 hash of the token is stored in the DB; the raw token lives
 * solely in the email link. This way a database leak cannot be used to hijack
 * a reset, because the raw token can't be derived from its hash.
 */
export function generateResetToken(): { raw: string; hash: string } {
  const raw = crypto.randomBytes(32).toString('hex')
  return { raw, hash: hashResetToken(raw) }
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

// Access-token lifetime. There is no refresh-token endpoint wired up, so a
// short 15m access token silently expired mid-session (the client keeps `user`
// in localStorage, so the UI still looked logged in while API calls 401'd —
// e.g. "Unauthorized" when creating a subject). Align it with the 7-day
// session/refresh token so the session lasts as long as it claims to.
// Override with ACCESS_TOKEN_TTL (e.g. '15m') once a refresh flow exists.
const ACCESS_TOKEN_TTL = process.env.ACCESS_TOKEN_TTL || '7d'

export async function createTokens(payload: Omit<JWTPayload, 'iat' | 'exp'>) {
  const accessToken = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .sign(await resolveKey('access'))

  const refreshToken = await new SignJWT({ sub: payload.sub, sessionId: payload.sessionId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(await resolveKey('refresh'))

  return { accessToken, refreshToken }
}

export async function verifyAccessToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, await resolveKey('access'), { algorithms: ['HS256'] })
    return payload as unknown as JWTPayload
  } catch {
    return null
  }
}

export async function verifyRefreshToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, await resolveKey('refresh'), { algorithms: ['HS256'] })
    return payload as { sub: string; sessionId: string }
  } catch {
    return null
  }
}

export async function getSessionFromRequest(req: NextRequest): Promise<JWTPayload | null> {
  const authHeader = req.headers.get('authorization')
  const cookieToken = req.cookies.get('allq_token')?.value

  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : cookieToken

  if (!token) return null
  const payload = await verifyAccessToken(token)
  if (!payload || !(await isSessionActive(payload))) return null
  return payload
}

/**
 * A signed token is only honoured while its server-side session row is live.
 * This makes logout and password reset actually end existing sessions instead
 * of leaving stolen tokens valid until they expire.
 */
export async function isSessionActive(payload: JWTPayload): Promise<boolean> {
  if (!payload.sessionId) return false
  const session = await prisma.userSession.findUnique({
    where: { id: payload.sessionId },
    select: { userId: true, revoked: true, expiresAt: true },
  })
  return !!session && !session.revoked && session.userId === payload.sub && session.expiresAt > new Date()
}

export async function getCurrentUser() {
  const cookieStore = await cookies()
  const token = cookieStore.get('allq_token')?.value
  if (!token) return null

  const payload = await verifyAccessToken(token)
  if (!payload || !(await isSessionActive(payload))) return null

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    include: {
      profile: true,
      subscription: true,
    },
  })

  return user
}

export function setAuthCookies(
  res: { cookies: { set: (name: string, value: string, opts: object) => void } },
  accessToken: string,
  refreshToken: string
) {
  // Mark cookies Secure only when the app is actually served over HTTPS.
  // A local production build runs over http://localhost, where Secure cookies
  // are silently dropped by the browser — which would break login. Basing this
  // on the app URL's protocol (rather than NODE_ENV) keeps local HTTP working
  // while still enforcing Secure on a real HTTPS deployment.
  // On Vercel the site is always HTTPS, even if NEXT_PUBLIC_APP_URL is unset.
  const secure =
    (process.env.NEXT_PUBLIC_APP_URL || '').startsWith('https') || process.env.VERCEL === '1'

  res.cookies.set('allq_token', accessToken, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days — must match the access-token TTL above
    path: '/',
  })

  res.cookies.set('allq_refresh', refreshToken, {
    httpOnly: true,
    secure,
    sameSite: 'strict', // never needed on cross-site navigations
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  })
}

export function clearAuthCookies(res: { cookies: { set: (name: string, value: string, opts: object) => void } }) {
  res.cookies.set('allq_token', '', { maxAge: 0, path: '/' })
  res.cookies.set('allq_refresh', '', { maxAge: 0, path: '/' })
}

// Stripe statuses that entitle a user to their paid plan. Anything else
// (incomplete, past_due, unpaid, canceled, paused, ...) falls back to FREE.
export const ENTITLED_SUBSCRIPTION_STATUSES = ['active', 'trialing']

export function getEffectivePlan(
  subscription: { plan: string; status: string | null } | null | undefined
): 'FREE' | 'STARTER' | 'PRO' {
  if (!subscription || subscription.plan === 'FREE') return 'FREE'
  if (!subscription.status || !ENTITLED_SUBSCRIPTION_STATUSES.includes(subscription.status)) {
    return 'FREE'
  }
  return subscription.plan === 'PRO' ? 'PRO' : subscription.plan === 'STARTER' ? 'STARTER' : 'FREE'
}

export function getPlanLimits(plan: string) {
  const limits = {
    FREE: {
      maxSubjects: 1,
      maxUploadsPerSubject: 10,
      maxUploadsPerDay: 10,
      maxQuestions: 10,
      maxAttempts: 3,
      canCompete: false,
      aiExplanations: false,
      analytics: false,
      ads: true,
    },
    STARTER: {
      maxSubjects: 5,
      maxUploadsPerSubject: 50,
      maxUploadsPerDay: 50,
      maxQuestions: 50,
      maxAttempts: Infinity,
      canCompete: true,
      aiExplanations: true,
      analytics: true,
      ads: false,
    },
    PRO: {
      maxSubjects: Infinity,
      maxUploadsPerSubject: Infinity,
      maxUploadsPerDay: Infinity,
      maxQuestions: 100,
      maxAttempts: Infinity,
      canCompete: true,
      aiExplanations: true,
      analytics: true,
      ads: false,
    },
  }

  // Everything is free until the paywall is switched on (lib/paywall.ts).
  if (!PAYWALL_ON) return limits.PRO
  return limits[plan as keyof typeof limits] || limits.FREE
}

/**
 * The plan a user is entitled to right now, with its limits. Use this instead
 * of reading userSubscription.plan directly, so a past_due, unpaid or
 * canceled subscription falls back to FREE limits.
 */
export async function getUserPlan(userId: string) {
  const subscription = await prisma.userSubscription.findUnique({
    where: { userId },
    select: { plan: true, status: true },
  })
  // A missing status covers plans set by hand (seed data, admin grants).
  const entitled =
    !subscription?.status || ENTITLED_SUBSCRIPTION_STATUSES.includes(subscription.status)
  const plan = subscription && entitled ? subscription.plan : 'FREE'
  return { plan, limits: getPlanLimits(plan) }
}

/**
 * Returns an error message when the user has used up their quiz attempts
 * (started quiz sessions), or null when they may start another.
 */
export async function checkQuizAttemptLimit(
  userId: string,
  plan: string,
  limits: ReturnType<typeof getPlanLimits>
): Promise<string | null> {
  if (limits.maxAttempts === Infinity) return null
  const used = await prisma.quizSession.count({ where: { userId } })
  if (used < limits.maxAttempts) return null
  return `Your ${plan} plan includes ${limits.maxAttempts} quiz attempts in total, and you have used them all. Upgrade for unlimited attempts.`
}
