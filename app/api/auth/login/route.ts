import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPassword, createTokens, setAuthCookies } from '@/lib/auth'
import { loginSchema } from '@/lib/validations'
import { apiError } from '@/lib/utils'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

// Account lockout: after MAX_FAILED wrong passwords in a row the account is
// locked for LOCK_MINUTES. Stored in the DB so it holds across serverless
// instances, unlike the in-memory per-IP limit below.
const MAX_FAILED = 5
const LOCK_MINUTES = 15

// A real bcrypt hash (cost 12) compared against when the email is unknown, so
// "no such user" takes as long as "wrong password" and can't be told apart by timing.
const DUMMY_HASH = '$2a$12$G/rVJvh1JICyuYlwtKaame3fkC6AyepZX50H.1mL/FlKdGCrrEAOC'

function tooMany(retryAfterSec: number, message: string) {
  const res = apiError(message, 429)
  res.headers.set('Retry-After', String(Math.max(1, retryAfterSec)))
  return res
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    const ipLimit = rateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000) // 20 tries / 15 min / IP
    if (!ipLimit.allowed) {
      return tooMany(ipLimit.retryAfterSec, 'Too many login attempts. Please wait a few minutes and try again.')
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return apiError('Invalid JSON body', 400)
    }
    const parsed = loginSchema.safeParse(body)

    if (!parsed.success) {
      return apiError(parsed.error.errors[0].message, 400)
    }

    const email = parsed.data.email.trim()
    const { password } = parsed.data

    const emailLimit = rateLimit(`login:email:${email.toLowerCase()}`, 10, 15 * 60 * 1000)
    if (!emailLimit.allowed) {
      return tooMany(emailLimit.retryAfterSec, 'Too many login attempts. Please wait a few minutes and try again.')
    }

    // Emails used to be stored exactly as typed, so match case-insensitively.
    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      include: { profile: true, subscription: true },
    })

    if (!user || !user.passwordHash) {
      await verifyPassword(password, DUMMY_HASH)
      return apiError('Invalid email or password', 401)
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const mins = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000)
      return tooMany(
        mins * 60,
        `Too many failed attempts. This account is locked for ${mins} more minute(s). You can also reset your password.`,
      )
    }

    const valid = await verifyPassword(password, user.passwordHash)
    if (!valid) {
      const attempts = user.failedLoginAttempts + 1
      const lock = attempts >= MAX_FAILED
      await prisma.user.update({
        where: { id: user.id },
        data: lock
          ? { failedLoginAttempts: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60 * 1000) }
          : { failedLoginAttempts: attempts },
      })
      if (lock) {
        return tooMany(
          LOCK_MINUTES * 60,
          `Too many failed attempts. This account is locked for ${LOCK_MINUTES} minutes. You can also reset your password.`,
        )
      }
      return apiError('Invalid email or password', 401)
    }

    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      })
    }

    const session = await prisma.userSession.create({
      data: {
        userId: user.id,
        token: crypto.randomUUID(),
        refreshToken: crypto.randomUUID(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ipAddress: ip === 'unknown' ? null : ip,
        userAgent: req.headers.get('user-agent')?.slice(0, 512) || null,
      },
    })

    const { accessToken, refreshToken } = await createTokens({
      sub: user.id,
      email: user.email,
      role: user.role,
      sessionId: session.id,
    })

    const res = NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          role: user.role,
          subscription: user.subscription,
          profile: user.profile,
        },
        accessToken,
      },
    })

    setAuthCookies(res, accessToken, refreshToken)
    return res
  } catch (error) {
    console.error('[login]', error)
    return apiError('Login failed. Please try again.', 500)
  }
}
