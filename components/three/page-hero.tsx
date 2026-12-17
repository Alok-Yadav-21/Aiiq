'use client'

import dynamic from 'next/dynamic'
import { cn } from '@/lib/utils'
import type { Scene3DVariant } from './scene-3d'

const Scene3D = dynamic(() => import('./scene-3d').then((m) => m.Scene3D), { ssr: false, loading: () => null })
const ArenaScene = dynamic(() => import('@/components/compete/arena-scene').then((m) => m.ArenaScene), { ssr: false, loading: () => null })

/**
 * Dark 3D hero band used at the top of the main app pages, so every page shares
 * the arena look. Text left, a lazy three.js scene right (below on phones).
 */
export function PageHero3D({
  eyebrow, title, subtitle, children, aside, scene, tone = 'gold', compact = false, className,
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  subtitle?: React.ReactNode
  children?: React.ReactNode
  /** Extra content under the subtitle (stats, XP bar…). */
  aside?: React.ReactNode
  scene: Scene3DVariant | 'trophy'
  tone?: 'gold' | 'cyber'
  compact?: boolean
  className?: string
}) {
  const sceneClass = cn('w-full', compact ? 'h-28 sm:h-40 md:h-full md:min-h-[220px] -mt-4 md:mt-0' : 'h-44 sm:h-60 md:h-full md:min-h-[300px]')
  return (
    <section className={cn('arena rounded-3xl mb-6', tone === 'cyber' && 'cyber-arena', className)}>
      <div className={cn('grid md:grid-cols-[1.3fr_1fr] items-center', compact ? 'md:min-h-[220px]' : 'md:min-h-[300px]')}>
        <div className="relative z-10 p-6 sm:p-8 lg:p-10">
          {eyebrow && <p className="arena-chip mb-4">{eyebrow}</p>}
          <h1 className={cn('font-black tracking-tight leading-[1.05]', compact ? 'text-2xl sm:text-3xl lg:text-4xl' : 'text-3xl sm:text-4xl lg:text-5xl')}>{title}</h1>
          {subtitle && <p className={cn('mt-3 text-base sm:text-lg max-w-xl', tone === 'cyber' ? 'cyber-muted' : 'arena-muted')}>{subtitle}</p>}
          {aside && <div className="mt-5">{aside}</div>}
          {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
        </div>
        {scene === 'trophy' ? <ArenaScene className={sceneClass} /> : <Scene3D variant={scene} tone={tone} className={sceneClass} />}
      </div>
    </section>
  )
}
