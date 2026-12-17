'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { Copy, Share2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { whatsappUrl } from '@/lib/share'
import { useToast } from '@/hooks/useToast'

/** Lazy 3D scene: never in the server bundle, never blocks first paint. */
export const ArenaScene = dynamic(() => import('./arena-scene').then((m) => m.ArenaScene), {
  ssr: false,
  loading: () => null,
})

export function WhatsAppIcon({ className = 'h-4 w-4', color = 'currentColor' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill={color}>
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.5-.3Z" />
    </svg>
  )
}

/** Dark hero band with the 3D arena on the right (below the text on phones). */
export function ArenaHero({
  eyebrow, title, subtitle, children, variant = 'trophy', compact = false,
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  subtitle?: React.ReactNode
  children?: React.ReactNode
  variant?: 'trophy' | 'duel'
  compact?: boolean
}) {
  return (
    <section className="arena rounded-3xl mb-6">
      <div className={cn('grid md:grid-cols-[1.25fr_1fr] items-center', compact ? 'min-h-[220px]' : 'min-h-[300px]')}>
        <div className="relative z-10 p-6 sm:p-8 lg:p-10">
          {eyebrow && <p className="arena-chip mb-4">{eyebrow}</p>}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.05]">{title}</h1>
          {subtitle && <p className="arena-muted mt-3 text-base sm:text-lg max-w-xl">{subtitle}</p>}
          {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
        </div>
        <ArenaScene variant={variant} className={cn('w-full', compact ? 'h-40 md:h-full' : 'h-44 sm:h-64 md:h-full md:min-h-[300px]')} />
      </div>
    </section>
  )
}

/** Big, finger-friendly button styles for dark arena panels. */
export function arenaBtn(kind: 'gold' | 'ghost' | 'wa', size: 'md' | 'lg' = 'md') {
  return cn(
    'arena-focus inline-flex items-center justify-center gap-2 rounded-2xl transition disabled:opacity-50 disabled:cursor-not-allowed',
    size === 'lg' ? 'px-6 py-3.5 text-base min-h-[52px]' : 'px-4 py-2.5 text-sm min-h-[44px]',
    kind === 'gold' ? 'arena-btn-gold' : kind === 'wa' ? 'arena-btn-wa' : 'arena-btn-ghost'
  )
}

/** Copy link, WhatsApp and the phone share sheet, side by side. */
export function InviteShareBar({ link, message, className }: { link: string; message: string; className?: string }) {
  const { toast } = useToast()
  const [canShare, setCanShare] = useState(false)
  useEffect(() => setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function'), [])
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast.success('Invite link copied') } catch { toast.error('Copy failed', link) }
  }
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      <a href={whatsappUrl(message)} target="_blank" rel="noopener noreferrer" className={arenaBtn('wa')}>
        <WhatsAppIcon /> Invite on WhatsApp
      </a>
      <button type="button" onClick={copy} className={arenaBtn('ghost')}>
        <Copy className="h-4 w-4" aria-hidden /> Copy link
      </button>
      {canShare && (
        <button
          type="button"
          onClick={() => navigator.share({ text: message }).catch(() => {})}
          className={arenaBtn('ghost')}
        >
          <Share2 className="h-4 w-4" aria-hidden /> More apps
        </button>
      )}
    </div>
  )
}

const AVATAR_TONES = [
  'from-[#f1dcb9] to-[#a5734a]',
  'from-[#e8c9a6] to-[#7a5233]',
  'from-[#f6e4c6] to-[#c08a5c]',
  'from-[#d9b48a] to-[#5b3d26]',
]

export function PlayerAvatar({ name, size = 'md', ring, className }: { name: string | null; size?: 'sm' | 'md' | 'lg' | 'xl'; ring?: boolean; className?: string }) {
  const initial = (name || '?').trim()[0]?.toUpperCase() || '?'
  const tone = AVATAR_TONES[(name || '').length % AVATAR_TONES.length]
  const dims = { sm: 'h-8 w-8 text-xs', md: 'h-11 w-11 text-sm', lg: 'h-16 w-16 text-xl', xl: 'h-24 w-24 text-3xl' }[size]
  return (
    <div
      aria-hidden
      className={cn(
        'rounded-2xl bg-gradient-to-br flex items-center justify-center font-black text-[#1a120b] flex-shrink-0 shadow-lg',
        tone, dims, ring && 'ring-2 ring-[#efd9b8] ring-offset-2 ring-offset-[#120e0b]', className
      )}
    >
      {initial}
    </div>
  )
}

/** Circular countdown. `fraction` is 1 at the start and 0 when time is up. */
export function TimerRing({ fraction, seconds, danger }: { fraction: number; seconds: number; danger?: boolean }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-16 w-16 flex-shrink-0" role="timer" aria-label={`${seconds} seconds left`}>
      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="6" />
        <circle
          cx="32" cy="32" r={r} fill="none"
          stroke={danger ? '#ef7a7a' : '#d8b98a'} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, fraction)))}
          style={{ transition: 'stroke-dashoffset 0.25s linear' }}
        />
      </svg>
      <span className={cn('absolute inset-0 flex items-center justify-center text-xl font-black tabular-nums', danger ? 'text-[#ff9b9b]' : 'text-white')} aria-hidden>
        {seconds}
      </span>
    </div>
  )
}

/** Winner confetti: CSS only, hidden for reduced motion. */
export function Confetti() {
  const colors = ['#f1dcb9', '#d8b98a', '#b5835a', '#ffffff', '#4ccf8a']
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-40" aria-hidden>
      {Array.from({ length: 36 }).map((_, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animationDuration: `${2.6 + (i % 5) * 0.5}s`,
            animationDelay: `${(i % 9) * 0.12}s`,
          }}
        />
      ))}
    </div>
  )
}
