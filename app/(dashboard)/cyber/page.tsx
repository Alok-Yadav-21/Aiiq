'use client'

import Link from 'next/link'
import { BookMarked, Play, Star, Trophy, Zap } from 'lucide-react'
import { COURSE, LEVELS, MODULES } from '@/lib/cyber/course'
import { MAX_XP, rankFor, starsFor } from '@/lib/cyber/game'
import { useCyberProgress } from '@/components/cyber/use-cyber'
import { CyberTutor } from '@/components/cyber/tutor'
import { BadgeCoin, WorldMap } from '@/components/cyber/game'
import { PageHero3D } from '@/components/three/page-hero'

export default function CyberCoursePage() {
  const { data, bySlug } = useCyberProgress()
  const next = MODULES.find((m) => bySlug(m.slug)?.status === 'available')
  const rank = rankFor(data.points)
  const stars = MODULES.reduce((s, m) => s + starsFor(bySlug(m.slug)?.bestQuizScore), 0)

  return (
    <div className="cyber-canvas px-4 py-6 sm:px-5 lg:px-9 lg:py-9">
      <div className="max-w-5xl mx-auto">
        <PageHero3D
          tone="cyber"
          scene="shield"
          eyebrow={<>🛡️ Cyber Security Academy</>}
          title={COURSE.title}
          subtitle="Play through 5 worlds and 20 missions. Earn XP, stars and trophies, and level up from Rookie to Cyber Legend."
          aside={
            <div className="cyber-glass rounded-2xl p-4 max-w-md">
              <div className="flex items-center justify-between gap-3 mb-2">
                <p className="font-black text-lg">
                  <span aria-hidden>{rank.current.emoji} </span>
                  Rank {rank.level}: <span className="arena-gold-text">{rank.current.title}</span>
                </p>
                <p className="text-sm font-bold cyber-text tabular-nums">{data.points} XP</p>
              </div>
              <div className="xp-track" role="progressbar" aria-label="XP towards next rank" aria-valuenow={rank.pct} aria-valuemin={0} aria-valuemax={100}>
                <div className="xp-fill" style={{ width: `${Math.max(3, rank.pct)}%` }} />
              </div>
              <p className="text-xs cyber-muted mt-2">
                {rank.next ? <>{rank.toNext} XP to <strong className="text-white">{rank.next.title}</strong></> : 'Top rank reached. Legendary!'}
              </p>
              <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                <div><p className="text-xl font-black tabular-nums">{data.completedCount}<span className="text-sm cyber-faint">/{data.totalCount}</span></p><p className="text-[0.68rem] uppercase tracking-wider cyber-faint">Missions</p></div>
                <div><p className="text-xl font-black tabular-nums">{stars}<span className="text-sm cyber-faint">/{MODULES.length * 3}</span></p><p className="text-[0.68rem] uppercase tracking-wider cyber-faint">Stars</p></div>
                <div><p className="text-xl font-black tabular-nums">{data.badges.length}</p><p className="text-[0.68rem] uppercase tracking-wider cyber-faint">Badges</p></div>
              </div>
            </div>
          }
        >
          {next ? (
            <Link href={`/cyber/${next.slug}`} className="arena-focus arena-btn-gold inline-flex items-center gap-2 rounded-2xl px-6 min-h-[52px] text-base">
              <Play className="h-5 w-5" aria-hidden /> {bySlug(next.slug)?.lessonDone ? 'Continue' : 'Play'}: Mission {next.number}
            </Link>
          ) : (
            <span className="arena-chip text-sm py-2 px-4"><Trophy className="h-4 w-4" aria-hidden /> All missions complete</span>
          )}
          <Link href="/cyber/library" className="arena-focus arena-btn-ghost inline-flex items-center gap-2 rounded-2xl px-5 min-h-[52px] text-sm">
            <BookMarked className="h-4 w-4" aria-hidden /> Free library
          </Link>
        </PageHero3D>

        {/* World jump bar */}
        <nav aria-label="Worlds" className="flex gap-2 overflow-x-auto pb-2 mb-4 -mx-1 px-1">
          {LEVELS.map((l) => {
            const mods = MODULES.filter((m) => m.level === l.number)
            const done = mods.filter((m) => bySlug(m.slug)?.status === 'passed').length
            return (
              <a key={l.number} href={`#level-${l.number}`} className="arena-chip whitespace-nowrap hover:bg-white/15 min-h-[36px]">
                W{l.number} · {l.title} <span className="cyber-text">{done}/{mods.length}</span>
              </a>
            )
          })}
        </nav>

        <div className="mb-6">
          <CyberTutor tone="dark" />
        </div>

        {LEVELS.map((level) => (
          <WorldMap
            key={level.number}
            level={level.number}
            title={level.title}
            subtitle={level.subtitle}
            modules={MODULES.filter((m) => m.level === level.number)}
            progress={bySlug}
          />
        ))}

        {/* Trophy cabinet */}
        <section aria-labelledby="badges" className="arena cyber-arena rounded-3xl p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
            <h2 id="badges" className="text-2xl font-black flex items-center gap-2"><Trophy className="h-6 w-6 text-[#f1dcb9]" aria-hidden /> Trophy cabinet</h2>
            <p className="text-sm cyber-muted flex items-center gap-3">
              <span className="inline-flex items-center gap-1"><Zap className="h-4 w-4 cyber-text" aria-hidden /> {data.points}/{MAX_XP} XP</span>
              <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-[#f6d48a] text-[#f6d48a]" aria-hidden /> 3 stars = perfect quiz</span>
            </p>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {MODULES.map((m) => (
              <BadgeCoin key={m.slug} name={m.badge.name} earned={data.badges.some((b) => b.slug === m.slug)} hint={`Pass mission ${m.number}`} />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
