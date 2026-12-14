import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, createTokens, setAuthCookies } from '@/lib/auth'
import { registerSchema } from '@/lib/validations'
import { apiResponse, apiError } from '@/lib/utils'
import { NextResponse } from 'next/server'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  try {
    // Stop scripted mass sign-ups: 5 new accounts per IP per hour.
    const ip = getClientIp(req)
    const limit = rateLimit(`register:ip:${ip}`, 5, 60 * 60 * 1000)
    if (!limit.allowed) {
      const res = apiError('Too many sign-ups from this network. Please try again later.', 429)
      res.headers.set('Retry-After', String(limit.retryAfterSec))
      return res
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return apiError('Invalid JSON body', 400)
    }
    const parsed = registerSchema.safeParse(body)

    if (!parsed.success) {
      return apiError(parsed.error.errors[0].message, 400)
    }

    const { name, email, password } = parsed.data

    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true },
    })
    if (existing) {
      return apiError('An account with this email already exists', 409)
    }

    const passwordHash = await hashPassword(password)

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: 'FREE',
        profile: { create: { eloRating: 1200 } },
        subscription: { create: { plan: 'FREE' } },
      },
      include: { profile: true, subscription: true },
    })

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
    console.error('[register]', error)
    return apiError('Registration failed. Please try again.', 500)
  }
}
