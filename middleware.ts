import { NextRequest, NextResponse } from 'next/server'
import { verifyAccessToken } from './lib/auth'

const publicRoutes = ['/', '/login', '/signup', '/pricing', '/about', '/terms', '/privacy', '/forgot-password', '/reset-password', '/compete/preview']
const authRoutes = ['/login', '/signup']
const protectedRoutes = ['/dashboard', '/subjects', '/compete', '/settings', '/profile', '/challenges', '/analytics', '/quiz', '/notifications']
// Paths that start with a protected prefix but are actually public
const publicExceptions = ['/compete/preview']

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/**
 * CSRF guard for the API: a browser always sends Origin on cross-site
 * POST/PUT/PATCH/DELETE, so reject any whose Origin isn't this site.
 * Requests without an Origin (Stripe webhooks, curl, server-to-server) are
 * unaffected; they can't ride on a user's cookies anyway.
 */
function isCrossSiteWrite(request: NextRequest): boolean {
  if (!UNSAFE_METHODS.has(request.method)) return false
  if (request.nextUrl.pathname.startsWith('/api/webhooks')) return false
  const origin = request.headers.get('origin')
  if (!origin) return false
  let originHost: string
  try {
    originHost = new URL(origin).host
  } catch {
    return true // "null" or garbage origin on a write: refuse
  }
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || request.nextUrl.host
  return originHost !== host
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname.startsWith('/api')) {
    if (isCrossSiteWrite(request)) {
      return NextResponse.json({ success: false, error: 'Cross-site request blocked' }, { status: 403 })
    }
    return NextResponse.next()
  }
  const token = request.cookies.get('allq_token')?.value

  const isPublicException = publicExceptions.some((r) => pathname.startsWith(r))
  const isProtected = !isPublicException && protectedRoutes.some((r) => pathname.startsWith(r))
  const isAuthRoute = authRoutes.some((r) => pathname.startsWith(r))

  if (isProtected) {
    if (!token) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(loginUrl)
    }

    const payload = await verifyAccessToken(token)
    if (!payload) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  if (isAuthRoute && token) {
    const payload = await verifyAccessToken(token)
    if (payload) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/api/:path*', '/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
}
