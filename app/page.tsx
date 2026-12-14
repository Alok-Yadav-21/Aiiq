'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { motion } from 'framer-motion'
import {
  ArrowRight, Upload, Sparkles, TrendingUp, Brain, Swords, Trophy, BarChart3,
  Layers, FileText, Check, Timer, Users, Plus,
} from 'lucide-react'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { cn } from '@/lib/utils'

/* three.js only ever loads in the browser, after first paint. */
const HeroScene = dynamic(
  () => import('@/components/marketing/hero-scene').then((m) => m.HeroScene),
  { ssr: false, loading: () => null }
)

/* ─────────────────────────────── Content ─────────────────────────────── */

const SOURCES = [
  'Lecture slides', 'PDF chapters', 'Word notes', 'Revision guides', 'Past papers',
  'Seminar readings', 'Lab handouts', 'Markdown notes', 'PowerPoint decks', 'Textbook extracts',
]

const STEPS = [
  {
    n: '01',
    icon: Upload,
    title: 'Learn it',
    body: 'Upload a PDF, Word file, PowerPoint or your own notes. AIIQ reads the material and indexes what it actually contains.',
  },
  {
    n: '02',
    icon: Sparkles,
    title: 'Quiz it',
    body: 'Questions, flashcards and summaries generated strictly from that material. Never invented, never generic.',
  },
  {
    n: '03',
    icon: TrendingUp,
    title: 'Win it',
    body: 'Track mastery topic by topic, close your weak spots, and climb the leaderboard in live rooms.',
  },
]

const PLANS = [
  {
    name: 'Explorer',
    price: '£0',
    period: 'forever',
    points: ['1 subject', '10 questions per quiz', '3 quiz attempts'],
    highlight: false,
  },
  {
    name: 'Learner',
    price: '£4.99',
    period: '/month',
    points: ['5 subjects', 'Unlimited attempts', 'Host & join live rooms'],
    highlight: false,
  },
  {
    name: 'Champion',
    price: '£14.99',
    period: '/month',
    points: ['Unlimited subjects', 'Ranked ELO competition', 'Full analytics & heatmaps'],
    highlight: true,
  },
]

const FAQ = [
  {
    q: 'What can I upload?',
    a: 'PDFs, Word documents, PowerPoint decks and plain text or Markdown notes. Each subject can hold several uploads, and quizzes draw from all of them.',
  },
  {
    q: 'Will the questions match my course?',
    a: 'Yes. Every question, flashcard and summary is generated from the material you upload, so nothing comes from outside your syllabus.',
  },
  {
    q: 'How do live rooms work?',
    a: 'One player hosts a room from a subject, shares the code, and everyone answers the same questions on the same clock. Faster correct answers score more.',
  },
  {
    q: 'Do I need a card to start?',
    a: 'No. The Explorer plan is free forever. Upgrade to Learner or Champion any time from your settings, and cancel whenever you like.',
  },
]

/* ─────────────────────────────── Helpers ─────────────────────────────── */

function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

/* Card that tilts toward the pointer in real 3D space. */
function TiltCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn('group [perspective:900px]', className)}
      onPointerMove={(e) => {
        const el = e.currentTarget.firstElementChild as HTMLElement | null
        if (!el || e.pointerType !== 'mouse') return
        const r = e.currentTarget.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width - 0.5
        const y = (e.clientY - r.top) / r.height - 0.5
        el.style.transform = `rotateX(${-y * 8}deg) rotateY(${x * 10}deg) translateZ(0)`
      }}
      onPointerLeave={(e) => {
        const el = e.currentTarget.firstElementChild as HTMLElement | null
        if (el) el.style.transform = ''
      }}
    >
      <div className="h-full transition-transform duration-300 ease-out [transform-style:preserve-3d]">
        {children}
      </div>
    </div>
  )
}

/* ─────────────────────────────── Page ─────────────────────────────── */

export default function LandingPage() {
  return (
    <MarketingShell>
      {/* ───────────────────────── HERO ───────────────────────── */}
      <section id="home" className="relative px-7 sm:px-12 pt-8 sm:pt-10 pb-10 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(70% 60% at 75% 35%, rgba(205,160,111,0.16), transparent 70%), radial-gradient(40% 40% at 10% 90%, rgba(205,160,111,0.08), transparent 70%)',
          }}
        />

        <div className="relative grid lg:grid-cols-[1.05fr_1fr] items-center gap-4 lg:gap-2">
          <div className="text-center lg:text-left order-2 lg:order-1">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-full border border-line-warm bg-white/70 backdrop-blur px-3.5 py-1.5 mb-6"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-gold animate-pulse" />
              <span className="text-[0.6875rem] font-semibold tracking-[0.14em] uppercase text-ink-secondary">
                AI study platform
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="display text-[15vw] sm:text-7xl lg:text-[5.5rem] leading-[0.9]"
            >
              Learn it.
              <br />
              Quiz it.
              <br />
              <span className="gradient-text">Win it.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="mt-6 text-[0.9375rem] leading-relaxed text-ink-secondary max-w-md mx-auto lg:mx-0"
            >
              Upload your notes and AIIQ turns them into quizzes, flashcards and summaries that test
              you on exactly what you studied. Then take it live against friends.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3"
            >
              <Link
                href="/signup"
                className="group inline-flex items-center gap-2 rounded-full bg-ink text-white px-8 py-3.5 text-[0.6875rem] font-semibold tracking-[0.2em] uppercase hover:bg-black transition-colors shadow-[0_12px_30px_-12px_rgba(0,0,0,0.5)]"
              >
                Start for free
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a href="#how" className="btn-pill px-8 py-3.5">
                How it works
              </a>
            </motion.div>

            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="mt-8 flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-2 text-[0.75rem] text-ink-muted"
            >
              {['Free plan, no card', 'Grounded in your sources', 'Live multiplayer rooms'].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-gold-deep" />
                  {t}
                </li>
              ))}
            </motion.ul>
          </div>

          <div className="order-1 lg:order-2 relative h-[340px] sm:h-[440px] lg:h-[580px] -mx-7 sm:mx-0 lg:-mr-12 lg:-ml-6">
            <HeroScene />
          </div>
        </div>
      </section>

      {/* ─────────────────────── SOURCES MARQUEE ─────────────────────── */}
      <section aria-label="What you can upload" className="border-y border-line-soft bg-white/50 py-5 overflow-hidden">
        <div className="flex w-max animate-[marquee_40s_linear_infinite] motion-reduce:animate-none">
          {[...SOURCES, ...SOURCES].map((s, i) => (
            <span
              key={i}
              className="flex items-center gap-3 px-6 text-[0.75rem] font-semibold tracking-[0.16em] uppercase text-ink-muted whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5 text-gold" />
              {s}
            </span>
          ))}
        </div>
      </section>

      {/* ───────────────────── HOW IT WORKS ───────────────────── */}
      <section id="how" className="px-7 sm:px-12 py-20 sm:py-28 scroll-mt-6">
        <Reveal className="text-center mb-14">
          <p className="label-eyebrow mb-3">How it works</p>
          <h2 className="display text-4xl sm:text-6xl">Three steps, one loop.</h2>
        </Reveal>

        <div className="relative grid md:grid-cols-3 gap-5 max-w-5xl mx-auto">
          {/* connecting line */}
          <div className="hidden md:block absolute top-[52px] left-[16%] right-[16%] h-px bg-gradient-to-r from-transparent via-gold-300 to-transparent" />
          {STEPS.map((step, i) => (
            <Reveal key={step.n} delay={i * 0.1}>
              <TiltCard className="h-full">
                <div className="surface-card h-full p-7 relative overflow-hidden">
                  <span className="absolute -right-3 -top-6 display text-[7.5rem] text-gold-50 select-none">
                    {step.n}
                  </span>
                  <span className="relative h-14 w-14 rounded-2xl bg-gold-gradient flex items-center justify-center shadow-neon-purple mb-6 [transform:translateZ(30px)]">
                    <step.icon className="h-6 w-6 text-white" />
                  </span>
                  <h3 className="relative text-2xl font-black tracking-tight mb-2">{step.title}</h3>
                  <p className="relative text-[0.875rem] leading-relaxed text-ink-secondary">{step.body}</p>
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ─────────────────────── FEATURES BENTO ─────────────────────── */}
      <section id="features" className="px-7 sm:px-12 pb-20 sm:pb-28">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="label-eyebrow mb-3">The system</p>
            <h2 className="display text-4xl sm:text-6xl">
              Everything
              <br />
              in one place.
            </h2>
          </div>
          <p className="text-[0.875rem] leading-relaxed text-ink-muted max-w-xs sm:text-right">
            Six parts of one platform, all fed by the same uploads, so practice always matches what
            you study.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          {/* AI quiz generation, large */}
          <Reveal className="md:col-span-4">
            <div className="surface-card h-full p-7 sm:p-8 grid sm:grid-cols-2 gap-6 items-center overflow-hidden">
              <div>
                <FeatureIcon icon={Brain} />
                <h3 className="text-xl font-black tracking-tight mt-5 mb-2">AI quiz generation</h3>
                <p className="text-[0.875rem] leading-relaxed text-ink-secondary">
                  Documents become grounded questions in seconds. Multiple choice, true/false and
                  fill-in-the-blank, at the difficulty you choose.
                </p>
                <div className="flex flex-wrap gap-2 mt-5">
                  {['Easy', 'Medium', 'Hard'].map((d, i) => (
                    <span
                      key={d}
                      className={cn(
                        'rounded-full px-3 py-1 text-[0.6875rem] font-semibold border',
                        i === 1 ? 'bg-ink text-white border-ink' : 'border-line-warm text-ink-secondary'
                      )}
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>
              <div className="surface-sunken p-5 rotate-[-2deg] shadow-card">
                <p className="text-[0.625rem] font-bold tracking-[0.2em] text-gold-700 mb-2">QUESTION 4 / 10</p>
                <p className="text-[0.875rem] font-bold mb-3 leading-snug">
                  What does the Krebs cycle produce for each turn?
                </p>
                {['2 ATP', '3 NADH, 1 FADH₂, 1 ATP', '6 CO₂'].map((o, i) => (
                  <div
                    key={o}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl px-3 py-2 mb-1.5 text-[0.75rem] border',
                      i === 1
                        ? 'bg-gold-50 border-gold-300 font-semibold text-gold-800'
                        : 'bg-white border-line-soft text-ink-secondary'
                    )}
                  >
                    <span
                      className={cn(
                        'h-4 w-4 rounded-md flex items-center justify-center',
                        i === 1 ? 'bg-gold-gradient' : 'bg-black/5'
                      )}
                    >
                      {i === 1 && <Check className="h-3 w-3 text-white" />}
                    </span>
                    {o}
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          {/* Flashcards with a real 3D flip */}
          <Reveal className="md:col-span-2" delay={0.05}>
            <div className="surface-card h-full p-7 flex flex-col">
              <FeatureIcon icon={Layers} />
              <h3 className="text-xl font-black tracking-tight mt-5 mb-2">Flashcards</h3>
              <p className="text-[0.875rem] leading-relaxed text-ink-secondary mb-5">
                Recall decks from the same upload. Hover to flip.
              </p>
              <div className="group mt-auto h-32 [perspective:800px]">
                <div className="relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)]">
                  <div className="absolute inset-0 rounded-2xl bg-ink text-white flex items-center justify-center [backface-visibility:hidden] shadow-pop">
                    <span className="text-lg font-black">Mitosis</span>
                  </div>
                  <div className="absolute inset-0 rounded-2xl bg-gold-gradient text-white p-4 flex items-center justify-center text-center text-[0.8125rem] font-semibold [transform:rotateY(180deg)] [backface-visibility:hidden]">
                    Cell division producing two identical daughter cells.
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Analytics */}
          <Reveal className="md:col-span-2">
            <div className="surface-card h-full p-7">
              <FeatureIcon icon={BarChart3} />
              <h3 className="text-xl font-black tracking-tight mt-5 mb-2">Analytics</h3>
              <p className="text-[0.875rem] leading-relaxed text-ink-secondary mb-5">
                Accuracy per topic over time, so revision goes where it is needed.
              </p>
              <div className="flex items-end gap-2 h-20">
                {[40, 55, 48, 66, 72, 80, 88].map((h, i) => (
                  <motion.div
                    key={i}
                    className={cn('flex-1 rounded-md', i === 6 ? 'bg-gold-gradient' : 'bg-gold-100')}
                    initial={{ height: 0 }}
                    whileInView={{ height: `${h}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, delay: i * 0.06 }}
                  />
                ))}
              </div>
            </div>
          </Reveal>

          {/* Summaries */}
          <Reveal className="md:col-span-2" delay={0.05}>
            <div className="surface-card h-full p-7">
              <FeatureIcon icon={FileText} />
              <h3 className="text-xl font-black tracking-tight mt-5 mb-2">Smart summaries</h3>
              <p className="text-[0.875rem] leading-relaxed text-ink-secondary mb-5">
                A whole chapter condensed into the key points, ready before the quiz.
              </p>
              <div className="space-y-2">
                {[92, 78, 85, 60].map((w, i) => (
                  <div key={i} className="h-2 rounded-full bg-black/[0.06]" style={{ width: `${w}%` }} />
                ))}
              </div>
            </div>
          </Reveal>

          {/* Leaderboard */}
          <Reveal className="md:col-span-2" delay={0.1}>
            <div className="surface-card h-full p-7">
              <FeatureIcon icon={Trophy} />
              <h3 className="text-xl font-black tracking-tight mt-5 mb-2">Leaderboards</h3>
              <p className="text-[0.875rem] leading-relaxed text-ink-secondary mb-4">
                ELO-rated standings earned through accuracy and speed.
              </p>
              <Link
                href="/leaderboard"
                className="group inline-flex items-center gap-2 text-[0.6875rem] font-bold tracking-[0.16em] uppercase text-ink hover:text-gold-700 transition-colors"
              >
                View rankings
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ─────────────────────── LIVE QUIZ ─────────────────────── */}
      <section id="live" className="px-3 sm:px-6 pb-20 sm:pb-28">
        <Reveal>
          <div className="relative rounded-[26px] bg-ink text-white overflow-hidden px-6 sm:px-12 py-14 sm:py-20">
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(60% 70% at 85% 20%, rgba(205,160,111,0.28), transparent 70%), radial-gradient(40% 50% at 0% 100%, rgba(205,160,111,0.14), transparent 70%)',
              }}
            />
            <div className="relative grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <p className="text-[0.6875rem] font-semibold tracking-[0.2em] uppercase text-gold-300 mb-4 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold-300 animate-pulse" /> Live battles
                </p>
                <h2 className="display !text-white text-4xl sm:text-6xl mb-6">
                  Same questions.
                  <br />
                  Same clock.
                  <br />
                  <span className="gradient-text">One winner.</span>
                </h2>
                <p className="text-[0.9375rem] leading-relaxed text-white/65 max-w-md mb-8">
                  Host a room from any subject, share the code, and race your classmates in real
                  time. Faster correct answers score more, and every match moves your rating.
                </p>
                <div className="grid grid-cols-3 gap-4 max-w-md mb-9">
                  {[
                    { icon: Users, label: 'Multiplayer rooms' },
                    { icon: Timer, label: 'Timed rounds' },
                    { icon: Swords, label: 'Ranked ELO' },
                  ].map(({ icon: Icon, label }) => (
                    <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                      <Icon className="h-5 w-5 text-gold-300 mb-3" />
                      <p className="text-[0.75rem] font-semibold text-white/80 leading-snug">{label}</p>
                    </div>
                  ))}
                </div>
                <Link
                  href="/compete/preview"
                  className="group inline-flex items-center gap-2 rounded-full bg-white text-ink px-7 py-3.5 text-[0.6875rem] font-semibold tracking-[0.2em] uppercase hover:bg-gold-100 transition-colors"
                >
                  Preview the arena
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>

              {/* Mock live room, tilted in 3D */}
              <div className="[perspective:1200px]">
                <div className="rounded-3xl border border-white/10 bg-white/[0.06] backdrop-blur p-6 sm:p-7 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6)] lg:[transform:rotateY(-12deg)_rotateX(6deg)] transition-transform duration-500 hover:[transform:none]">
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <p className="text-[0.625rem] tracking-[0.2em] uppercase text-white/45 font-semibold">Room · 4K7Q</p>
                      <p className="font-black text-lg">Biology sprint</p>
                    </div>
                    <span className="rounded-full bg-gold-gradient px-3 py-1 text-[0.6875rem] font-bold">Q 6 / 10</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 mb-5 overflow-hidden">
                    <motion.div
                      className="h-full bg-gold-gradient"
                      initial={{ width: '100%' }}
                      whileInView={{ width: '35%' }}
                      viewport={{ once: true }}
                      transition={{ duration: 6, ease: 'linear' }}
                    />
                  </div>
                  <p className="font-bold text-[0.9375rem] mb-4">Which molecule carries amino acids to the ribosome?</p>
                  <div className="grid grid-cols-2 gap-2.5 mb-6">
                    {['mRNA', 'tRNA', 'rRNA', 'DNA'].map((o, i) => (
                      <div
                        key={o}
                        className={cn(
                          'rounded-xl px-4 py-3 text-[0.8125rem] font-semibold border',
                          i === 1
                            ? 'bg-gold-gradient border-transparent text-white'
                            : 'border-white/10 bg-white/[0.04] text-white/75'
                        )}
                      >
                        {o}
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2">
                    {[
                      ['Priya', 940, 'bg-gold-300'],
                      ['You', 880, 'bg-white'],
                      ['Marcus', 720, 'bg-white/40'],
                    ].map(([name, score, dot], i) => (
                      <div key={name as string} className="flex items-center gap-3 text-[0.8125rem]">
                        <span className="w-4 text-white/40 font-bold">{i + 1}</span>
                        <span className={cn('h-6 w-6 rounded-full', dot as string)} />
                        <span className={cn('flex-1', name === 'You' ? 'font-black' : 'text-white/75')}>{name}</span>
                        <span className="font-bold tabular-nums">{score}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ─────────────────────── PRICING TEASER ─────────────────────── */}
      <section id="pricing" className="px-7 sm:px-12 pb-20 sm:pb-28">
        <Reveal className="text-center mb-12">
          <p className="label-eyebrow mb-3">Pricing</p>
          <h2 className="display text-4xl sm:text-6xl mb-4">Start free. Go further.</h2>
          <p className="text-[0.875rem] text-ink-muted">Simple monthly plans. Cancel any time.</p>
        </Reveal>

        <div className="grid md:grid-cols-3 gap-4 max-w-5xl mx-auto items-stretch">
          {PLANS.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.08}>
              <TiltCard className="h-full">
                <div
                  className={cn(
                    'h-full rounded-[1.25rem] p-7 flex flex-col',
                    p.highlight
                      ? 'bg-ink text-white shadow-pop'
                      : 'surface-card'
                  )}
                >
                  <div className="flex items-center justify-between mb-5">
                    <p className={cn('text-[0.6875rem] font-semibold tracking-[0.2em] uppercase', p.highlight ? 'text-gold-300' : 'text-ink-muted')}>
                      {p.name}
                    </p>
                    {p.highlight && (
                      <span className="rounded-full bg-gold-gradient px-2.5 py-1 text-[0.625rem] font-bold">Most popular</span>
                    )}
                  </div>
                  <p className="mb-6">
                    <span className="text-4xl font-black tracking-tight">{p.price}</span>
                    <span className={cn('text-[0.8125rem] ml-1', p.highlight ? 'text-white/50' : 'text-ink-muted')}>{p.period}</span>
                  </p>
                  <ul className="space-y-2.5 mb-8">
                    {p.points.map((pt) => (
                      <li key={pt} className={cn('flex items-center gap-2.5 text-[0.8125rem]', p.highlight ? 'text-white/80' : 'text-ink-secondary')}>
                        <Check className={cn('h-4 w-4', p.highlight ? 'text-gold-300' : 'text-gold-deep')} />
                        {pt}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/pricing"
                    className={cn(
                      'mt-auto text-center rounded-full py-3 text-[0.6875rem] font-semibold tracking-[0.2em] uppercase transition-colors',
                      p.highlight ? 'bg-white text-ink hover:bg-gold-100' : 'btn-pill'
                    )}
                  >
                    See plan
                  </Link>
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ─────────────────────── FAQ ─────────────────────── */}
      <section id="faq" className="px-7 sm:px-12 pb-20 sm:pb-28">
        <div className="grid lg:grid-cols-[1fr_1.4fr] gap-10 max-w-5xl mx-auto">
          <Reveal>
            <p className="label-eyebrow mb-3">Questions</p>
            <h2 className="display text-4xl sm:text-5xl mb-4">Good to know.</h2>
            <p className="text-[0.875rem] text-ink-muted max-w-xs">
              Can&apos;t find your answer? The{' '}
              <Link href="/pricing" className="text-gold-700 font-semibold hover:underline">
                pricing page
              </Link>{' '}
              lists exactly what each plan includes.
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <div className="border-t border-line-soft">
              {FAQ.map((f) => (
                <details key={f.q} className="group border-b border-line-soft py-5">
                  <summary className="flex items-center justify-between gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                    <span className="text-[1rem] font-bold tracking-tight">{f.q}</span>
                    <span className="h-8 w-8 rounded-full border border-line-warm flex items-center justify-center flex-shrink-0 transition-transform group-open:rotate-45">
                      <Plus className="h-4 w-4 text-ink-secondary" />
                    </span>
                  </summary>
                  <p className="mt-3 text-[0.875rem] leading-relaxed text-ink-secondary pr-10">{f.a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────────────────────── CTA ───────────────────────── */}
      <section className="px-3 sm:px-6 pb-10">
        <Reveal>
          <div className="relative rounded-[26px] overflow-hidden bg-gold-50 border border-line-warm px-7 sm:px-12 py-16 sm:py-20 text-center">
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(50% 80% at 50% 0%, rgba(205,160,111,0.35), transparent 70%)',
              }}
            />
            <div className="relative">
              <p className="label-eyebrow mb-4">Ready when you are</p>
              <h2 className="display text-4xl sm:text-6xl mb-5">
                Upload something.
                <br />
                See what it asks you.
              </h2>
              <p className="text-[0.875rem] text-ink-secondary max-w-md mx-auto mb-9 leading-relaxed">
                Free to start, no card required. Your first subject takes about a minute to set up.
              </p>
              <Link
                href="/signup"
                className="group inline-flex items-center gap-2 rounded-full bg-ink text-white px-9 py-4 text-[0.6875rem] font-semibold tracking-[0.2em] uppercase hover:bg-black transition-colors shadow-[0_12px_30px_-12px_rgba(0,0,0,0.5)]"
              >
                Get started free
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </MarketingShell>
  )
}

function FeatureIcon({ icon: Icon }: { icon: React.ComponentType<{ className?: string }> }) {
  return (
    <span className="h-11 w-11 rounded-xl bg-gold-50 border border-line-warm flex items-center justify-center">
      <Icon className="h-5 w-5 text-gold-700" />
    </span>
  )
}
