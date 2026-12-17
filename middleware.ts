import { NextRequest, NextResponse } from 'next/server'
import { verifyAccessToken } from './lib/auth'

const publicRoutes = ['/', '/login', '/signup', '/pricing', '/about', '/terms', '/privacy', '/forgot-password', '/reset-password', '/compete/preview']
const authRoutes = ['/login', '/signup']
const protectedRoutes = ['/dashboard', '/subjects', '/compete', '/settings', '/profile', '/challenges', '/analytics', '/quiz', '/notifications', '/cyber']
// Paths that start with a protected prefix but are actually public
const publicExceptions = ['/compete/preview']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get('allq_token')?.value

  const isPublicException = publicExceptions.some((r) => pathname.startsWith(r))
  const isProtected = !isPublicException && protectedRoutes.some((r) => pathname.startsWith(r))
  const isAuthRoute = authRoutes.some((r) => pathname.startsWith(r))

  if (isProtected) {
    if (!token) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('callbackUrl', pathname + request.nextUrl.search)
      return NextResponse.redirect(loginUrl)
    }

    const payload = await verifyAccessToken(token)
    if (!payload) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('callbackUrl', pathname + request.nextUrl.search)
      return NextResponse.redirect(loginUrl)
    }
  }

  if (isAuthRoute && token) {
    const payload = await verifyAccessToken(token)
    if (payload) {
      // Already signed in: go where the link was heading (e.g. a battle invite), else the dashboard.
      const cb = request.nextUrl.searchParams.get('callbackUrl')
      const dest = cb && cb.startsWith('/') && !cb.startsWith('//') && !cb.startsWith('/\\') ? cb : '/dashboard'
      return NextResponse.redirect(new URL(dest, request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
}
