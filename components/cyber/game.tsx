'use client'

import Link from 'next/link'
import { Lock, Star, ShieldCheck, ChevronRight, Play } from 'lucide-react'
import type { CyberModule } from '@/lib/cyber/course'
import type { ModuleProgress } from '@/lib/cyber/progress'
import { starsFor } from '@/lib/cyber/game'
import { cn } from '@/lib/utils'

export function Stars({ count, size = 'sm', className }: { count: number; size?: 'sm' | 'md'; className?: string }) {
  const s = size === 'md' ? 'h-5 w-5' : 'h-3.5 w-3.5'
  return (
    <span className={cn('game-stars', className)} role="img" aria-label={`${count} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <Star key={i} className={cn(s, i < count ? 'fill-[#f6d48a] text-[#f6d48a] drop-shadow-[0_0_4px_rgba(246,212,138,0.8)]' : 'text-white/20')} aria-hidden />
      ))}
    </span>
  )
}

type Pt = [number, number]

function curve(points: Pt[]) {
  if (points.length < 2) return ''
  let d = `M ${points[0][0]} ${points[0][1]}`
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1]
    const [x2, y2] = points[i]
    const vertical = Math.abs(y2 - y1) > Math.abs(x2 - x1)
    if (vertical) {
      const dy = (y2 - y1) / 2
      d += ` C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`
    } else {
      const dx = (x2 - x1) / 2
      d += ` C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
    }
  }
  return d
}

const LAYOUTS = {
  wide: { w: 1000, h: 270, pts: [[100, 175], [310, 85], [520, 175], [730, 85], [915, 160]] as Pt[] },
  tall: { w: 360, h: 720, pts: [[95, 60], [265, 200], [95, 340], [265, 480], [180, 630]] as Pt[] },
}

function Board({ layout, modules, progress, cleared, rewardName }: {
  layout: keyof typeof LAYOUTS
  modules: CyberModule[]
  progress: (slug: string) => ModuleProgress | undefined
  cleared: boolean
  rewardName: string
}) {
  const { w, h, pts } = LAYOUTS[layout]
  const nodes = pts.slice(0, modules.length)
  // Highlight the path up to the last passed mission (and on to the chest once the world is cleared).
  let lastPassed = -1
  modules.forEach((m, i) => { if (progress(m.slug)?.status === 'passed' && lastPassed === i - 1) lastPassed = i })
  const donePts = cleared ? pts.slice(0, modules.length + 1) : nodes.slice(0, Math.min(modules.length, lastPassed + 2))
  const chest = pts[modules.length]

  return (
    <div className="game-board" style={{ aspectRatio: `${w} / ${h}` }}>
      <svg viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 h-full w-full" aria-hidden preserveAspectRatio="none">
        <path d={curve([...nodes, chest])} className="game-path" />
        {donePts.length > 1 && <path d={curve(donePts)} className="game-path-done" />}
      </svg>
      <ol className="absolute inset-0 list-none">
        {modules.map((m, i) => {
          const p = progress(m.slug)
          const state = p?.status ?? 'locked'
          const stars = starsFor(p?.bestQuizScore)
          const [x, y] = nodes[i]
          const label = `Mission ${m.number}: ${m.title}. ${state === 'locked' ? 'Locked' : state === 'passed' ? `Passed, ${stars} of 3 stars` : 'Ready to play'}`
          const inner = (
            <>
              <span className="game-node-disc">
                {state === 'locked' ? <Lock className="h-6 w-6" aria-hidden /> : m.number}
              </span>
              <Stars count={stars} className={state === 'passed' ? '' : 'invisible'} />
              <span className="game-node-label">{m.title}</span>
            </>
          )
          const style = { left: `${(x / w) * 100}%`, top: `${(y / h) * 100}%` }
          return (
            <li key={m.slug}>
              {state === 'locked' ? (
                <div className="game-node" data-state="locked" style={style} aria-label={label} role="img">{inner}</div>
              ) : (
                <Link href={`/cyber/${m.slug}`} className="game-node" data-state={state} style={style} aria-label={label}>{inner}</Link>
              )}
            </li>
          )
        })}
        <li>
          <div className="game-node" data-state="chest" style={{ left: `${(chest[0] / w) * 100}%`, top: `${(chest[1] / h) * 100}%` }} role="img" aria-label={cleared ? `World cleared. Reward unlocked: ${rewardName}` : `World reward: ${rewardName}. Pass every mission to open it.`}>
            <span className="game-node-disc"><span className="game-chest" data-open={cleared}><span className="game-chest-body" /><span className="game-chest-lid" /></span></span>
            <span className="game-node-label">{cleared ? `Cleared! ${rewardName}` : 'World reward'}</span>
          </div>
        </li>
      </ol>
    </div>
  )
}

export const WORLD_REWARDS: Record<number, string> = {
  1: 'Safe Surfer trophy',
  2: 'Threat Spotter trophy',
  3: 'Responder trophy',
  4: 'Defender trophy',
  5: 'Cyber Pro trophy',
}

export function WorldMap({ level, title, subtitle, modules, progress }: {
  level: number
  title: string
  subtitle: string
  modules: CyberModule[]
  progress: (slug: string) => ModuleProgress | undefined
}) {
  const passed = modules.filter((m) => progress(m.slug)?.status === 'passed').length
  const stars = modules.reduce((s, m) => s + starsFor(progress(m.slug)?.bestQuizScore), 0)
  const cleared = passed === modules.length && modules.length > 0
  const next = modules.find((m) => progress(m.slug)?.status === 'available')
  const reward = WORLD_REWARDS[level] ?? 'World trophy'

  return (
    <section id={`level-${level}`} aria-labelledby={`level-${level}-title`} className="arena cyber-arena rounded-3xl p-5 sm:p-7 mb-6 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] cyber-text">World {level}</p>
          <h2 id={`level-${level}-title`} className="text-2xl sm:text-3xl font-black tracking-tight">{title}</h2>
          <p className="text-sm cyber-muted italic">“{subtitle}”</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="arena-chip"><ShieldCheck className="h-3.5 w-3.5" aria-hidden /> {passed}/{modules.length} missions</span>
          <span className="arena-chip"><Star className="h-3.5 w-3.5 fill-[#f6d48a] text-[#f6d48a]" aria-hidden /> {stars}/{modules.length * 3} stars</span>
        </div>
      </div>

      <div className="hidden sm:block pt-4 pb-8 px-2">
        <Board layout="wide" modules={modules} progress={progress} cleared={cleared} rewardName={reward} />
      </div>
      <div className="sm:hidden pt-8 pb-6">
        <Board layout="tall" modules={modules} progress={progress} cleared={cleared} rewardName={reward} />
      </div>

      {next && (
        <div className="cyber-glass rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.14em] cyber-text">Next mission · {next.minutes} min · up to 85 XP</p>
            <p className="font-bold mt-0.5">Mission {next.number}: {next.title}</p>
            <p className="text-sm cyber-muted mt-0.5">{next.summary}</p>
          </div>
          <Link href={`/cyber/${next.slug}`} className="arena-focus arena-btn-gold inline-flex items-center justify-center gap-2 rounded-2xl px-5 min-h-[48px] text-sm flex-shrink-0">
            <Play className="h-4 w-4" aria-hidden /> {progress(next.slug)?.lessonDone ? 'Continue' : 'Play'}
          </Link>
        </div>
      )}
      {cleared && (
        <p className="cyber-glass rounded-2xl p-4 text-sm font-semibold">
          🏆 World cleared. You unlocked the <span className="arena-gold-text font-black">{reward}</span>. Replay any mission to earn more stars.
        </p>
      )}
    </section>
  )
}

export function BadgeCoin({ name, earned, hint }: { name: string; earned: boolean; hint: string }) {
  return (
    <div className="coin-card text-center p-3 rounded-2xl cyber-glass" tabIndex={0} aria-label={`${name}: ${earned ? 'earned' : hint}`}>
      <div className="coin" data-earned={earned}>
        {earned ? <ShieldCheck className="h-8 w-8" aria-hidden /> : <Lock className="h-6 w-6" aria-hidden />}
      </div>
      <p className={cn('text-xs font-bold mt-2 leading-tight', !earned && 'cyber-faint')}>{name}</p>
      <p className="text-[0.68rem] cyber-faint">{earned ? 'Earned' : hint}</p>
    </div>
  )
}

export function NextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold cyber-text hover:underline">
      {children} <ChevronRight className="h-4 w-4" aria-hidden />
    </Link>
  )
}
