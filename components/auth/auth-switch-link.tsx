'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { safeCallbackUrl } from '@/lib/utils'

/**
 * Link between /login and /signup that keeps ?callbackUrl, so a friend who
 * opens a battle invite link and still has to make an account lands back in
 * that battle room afterwards.
 */
export function AuthSwitchLink({ to, children, className }: { to: '/login' | '/signup'; children: React.ReactNode; className?: string }) {
  const [href, setHref] = useState<string>(to)
  useEffect(() => {
    const cb = new URLSearchParams(window.location.search).get('callbackUrl')
    const safe = safeCallbackUrl(cb, '')
    if (safe) setHref(`${to}?callbackUrl=${encodeURIComponent(safe)}`)
  }, [to])
  return <Link href={href} className={className}>{children}</Link>
}
