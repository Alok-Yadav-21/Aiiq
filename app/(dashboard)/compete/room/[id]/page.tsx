'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import {
  Users, Trophy, Clock, CheckCircle, Loader2, Zap, ChevronLeft, Crown,
  XCircle, UserPlus, Copy, Lock, Shield, Play, RotateCcw, Share2, Mail,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { whatsappUrl, inviteMessage } from '@/lib/share'
import { ArenaScene, Confetti, InviteShareBar, PlayerAvatar, TimerRing, WhatsAppIcon, arenaBtn } from '@/components/compete/ui'

type Phase = 'lobby' | 'countdown' | 'question' | 'reveal' | 'results' | 'cancelled'

interface Player {
  userId: string
  name: string | null
  eloRating: number
  team: string | null
  isReady: boolean
  score: number
  correctAnswers: number
  answered: boolean
  lastCorrect?: boolean
  isHost: boolean
}

interface RoomState {
  room: {
    id: string
    title: string
    status: string
    hostId: string | null
    isPrivate: boolean
    teamMode: boolean
    maxPlayers: number
    questionCount: number
    subject: { id: string; title: string }
    inviteCode: string | null
  }
  serverNow: number
  phase: Phase
  phaseStartsAt: number | null
  phaseEndsAt: number | null
  questionIndex: number
  totalQuestions: number
  question: {
    id: string
    questionText: string
    questionType: string
    options: string[] | null
    difficulty: string
    topicTag: string | null
    durationMs: number
  } | null
  reveal: { correctAnswer: string; explanation: string | null } | null
  myAnswer: { answer: string; isCorrect?: boolean; points?: number } | null
  players: Player[]
  teamScores: { A: number; B: number } | null
  isMember: boolean
  isHost: boolean
}

const TEAM_STYLE: Record<string, { label: string; ring: string; text: string; bg: string }> = {
  A: { label: 'Team A', ring: 'border-allq-purple/40', text: 'text-allq-purple', bg: 'bg-allq-purple/10' },
  B: { label: 'Team B', ring: 'border-allq-cyan/50', text: 'text-cyan-700', bg: 'bg-allq-cyan/10' },
}

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.error || 'Something went wrong')
  return json.data
}

export default function QuizRoomPage() {
  const params = useParams()
  const roomId = String(params.id)
  const search = useSearchParams()
  const router = useRouter()
  const qc = useQueryClient()
  const { user } = useAuth()
  const { toast } = useToast()

  const offsetRef = useRef(0) // serverNow - local now
  const [now, setNow] = useState(Date.now())
  const [typed, setTyped] = useState('')
  const [pending, setPending] = useState<string | null>(null)
  const [code, setCode] = useState(search.get('code') || '')
  const [showInvite, setShowInvite] = useState(false)
  const [busy, setBusy] = useState(false)
  const [announce, setAnnounce] = useState('')

  const { data: s, isLoading, error } = useQuery<RoomState>({
    queryKey: ['room-state', roomId],
    queryFn: async () => {
      const res = await fetch(`/api/rooms/${roomId}/state`, { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Room not found')
      offsetRef.current = json.data.serverNow - Date.now()
      return json.data
    },
    // Live updates by polling: works on serverless hosting without a socket server.
    refetchInterval: (q) => {
      const phase = q.state.data?.phase
      return phase === 'results' || phase === 'cancelled' ? false : 1000
    },
    refetchIntervalInBackground: true,
  })

  // Local clock for smooth timers between polls.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])

  const serverNow = now + offsetRef.current
  const msLeft = s?.phaseEndsAt ? Math.max(0, s.phaseEndsAt - serverNow) : 0
  const secondsLeft = Math.ceil(msLeft / 1000)

  // Reset the answer box when the question changes; announce phase changes for screen readers.
  const lastKey = useRef('')
  useEffect(() => {
    if (!s) return
    const key = `${s.phase}:${s.questionIndex}`
    if (key === lastKey.current) return
    lastKey.current = key
    if (s.phase === 'question') {
      setTyped('')
      setPending(null)
      setAnnounce(`Question ${s.questionIndex + 1} of ${s.totalQuestions}. ${s.question?.questionText ?? ''}`)
    } else if (s.phase === 'reveal' && s.reveal) {
      setAnnounce(`${s.myAnswer?.isCorrect ? 'Correct!' : 'Not this time.'} The answer was ${s.reveal.correctAnswer}.`)
    } else if (s.phase === 'countdown') {
      setAnnounce('Battle starting')
    } else if (s.phase === 'results') {
      setAnnounce('Battle finished. Results are shown.')
    }
  }, [s])

  const refresh = () => qc.invalidateQueries({ queryKey: ['room-state', roomId] })

  const action = async (body: Record<string, unknown>, success?: string) => {
    setBusy(true)
    try {
      await post(`/api/rooms/${roomId}`, body)
      if (success) toast.success(success)
      refresh()
    } catch (err) {
      toast.error('Room', err instanceof Error ? err.message : 'Try again')
    } finally {
      setBusy(false)
    }
  }

  const submitAnswer = async (answer: string) => {
    if (!s?.question || s.myAnswer || pending !== null) return
    setPending(answer)
    try {
      await post(`/api/rooms/${roomId}/answer`, { questionIndex: s.questionIndex, answer })
      refresh()
    } catch (err) {
      setPending(null)
      toast.error('Answer not saved', err instanceof Error ? err.message : 'Try again')
    }
  }

  // Number keys 1-4 pick an option.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (s?.phase !== 'question' || !s.question?.options) return
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      const i = Number(e.key) - 1
      if (i >= 0 && i < s.question.options.length) submitAnswer(s.question.options[i])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const leave = async () => {
    try {
      await post(`/api/rooms/${roomId}`, { action: 'leave' })
    } catch { /* leaving anyway */ }
    router.push('/compete')
  }

  const rematch = async () => {
    setBusy(true)
    try {
      const res = await post(`/api/rooms/${roomId}/rematch`, {})
      toast.success('Rematch room ready', res.invited ? 'Everyone from this battle has been invited.' : undefined)
      router.push(`/compete/room/${res.id}`)
    } catch (err) {
      toast.error('Rematch', err instanceof Error ? err.message : 'Try again')
      setBusy(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="status">
        <Loader2 className="h-8 w-8 animate-spin text-allq-purple" aria-hidden />
        <span className="sr-only">Loading room</span>
      </div>
    )
  }

  if (error || !s) {
    return (
      <div className="p-6 max-w-xl mx-auto text-center">
        <p className="text-lg font-bold text-slate-900 mb-4">{error instanceof Error ? error.message : 'Room not found'}</p>
        <Button onClick={() => router.push('/compete')}><ChevronLeft className="h-4 w-4" /> Back to Compete</Button>
      </div>
    )
  }

  const me = s.players.find((p) => p.userId === user?.id)
  const sorted = [...s.players].sort((a, b) => b.score - a.score)
  const live = <p aria-live="polite" className="sr-only">{announce}</p>

  /* ─── CANCELLED ─── */
  if (s.phase === 'cancelled') {
    return (
      <div className="p-6 max-w-xl mx-auto text-center">
        <p className="text-lg font-bold text-slate-900 mb-4">The host closed this room.</p>
        <Button onClick={() => router.push('/compete')}><ChevronLeft className="h-4 w-4" /> Back to Compete</Button>
      </div>
    )
  }

  /* ─── RESULTS ─── */
  if (s.phase === 'results') {
    const myRank = sorted.findIndex((p) => p.userId === user?.id) + 1
    const teamWinner = s.teamScores
      ? s.teamScores.A === s.teamScores.B ? 'draw' : s.teamScores.A > s.teamScores.B ? 'A' : 'B'
      : null
    const iWon = teamWinner ? teamWinner !== 'draw' && me?.team === teamWinner : myRank === 1
    const headline = teamWinner
      ? teamWinner === 'draw' ? "It's a draw!" : me?.team === teamWinner ? 'Your team won!' : `${TEAM_STYLE[teamWinner].label} wins`
      : myRank === 1 ? 'You won!' : myRank ? `You finished #${myRank}` : 'Battle finished'
    const podium = [sorted[1], sorted[0], sorted[2]].filter(Boolean) as Player[]
    const resultMsg = `I just scored ${me?.score ?? 0} pts (${me?.correctAnswers ?? 0}/${s.totalQuestions} correct) in a ${s.room.subject.title} quiz battle on AIIQ. Think you can beat me? ⚔️ ${typeof window !== 'undefined' ? window.location.origin + '/challenges' : ''}`
    return (
      <div className="px-4 py-5 sm:px-6 max-w-3xl mx-auto">
        {live}
        {iWon && <Confetti />}
        <section className="arena rounded-3xl p-5 sm:p-8 mb-5 text-center">
          <p className="arena-chip mb-3"><Trophy className="h-3.5 w-3.5" aria-hidden /> {s.room.subject.title}</p>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            <span className={iWon ? 'arena-gold-text' : ''}>{headline}</span>
          </h1>
          {s.teamScores && <p className="arena-muted mt-2 text-lg">Team A {s.teamScores.A} · Team B {s.teamScores.B}</p>}

          {/* Podium */}
          <ol className="mt-8 grid grid-cols-3 items-end gap-2 sm:gap-4 max-w-lg mx-auto" aria-label="Top players">
            {podium.map((p) => {
              const place = sorted.indexOf(p) + 1
              const h = place === 1 ? 'h-32 sm:h-40' : place === 2 ? 'h-24 sm:h-28' : 'h-16 sm:h-20'
              return (
                <li key={p.userId} className="flex flex-col items-center min-w-0">
                  <span className="text-2xl sm:text-3xl mb-1" aria-hidden>{['🥇', '🥈', '🥉'][place - 1]}</span>
                  <PlayerAvatar name={p.name} size={place === 1 ? 'lg' : 'md'} ring={p.userId === user?.id} />
                  <p className="mt-2 font-bold text-sm truncate max-w-full">{p.name?.split(' ')[0] || 'Player'}{p.userId === user?.id && ' (You)'}</p>
                  <p className="arena-gold-text font-black text-lg tabular-nums">{p.score}</p>
                  <div className={cn('podium-step w-full mt-2 flex items-start justify-center pt-2 font-black text-2xl arena-muted', h)} data-place={place}>
                    <span className="sr-only">Place </span>{place}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        {me && <RematchOffer roomId={roomId} />}

        <ol className="space-y-2 mb-5" aria-label="Full results">
          {sorted.map((p, i) => (
            <li key={p.userId} className={cn('surface-card rounded-2xl p-3 sm:p-4 flex items-center gap-3', p.userId === user?.id && 'ring-2 ring-gold-400')}>
              <span className="w-7 text-center font-black text-ink-muted tabular-nums">{i + 1}</span>
              <PlayerAvatar name={p.name} size="sm" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-ink truncate">
                  {p.name || 'Anonymous'}{p.userId === user?.id && ' (You)'}
                  {p.team && <span className="ml-2 text-xs text-gold-700">{TEAM_STYLE[p.team].label}</span>}
                </p>
                <p className="text-xs text-ink-muted">{p.correctAnswers}/{s.totalQuestions} correct</p>
              </div>
              <p className="font-black text-ink tabular-nums">{p.score} <span className="text-xs font-semibold text-ink-muted">pts</span></p>
            </li>
          ))}
        </ol>

        <div className="grid sm:grid-cols-3 gap-3">
          {me && (
            <Button size="lg" className="sm:col-span-1" onClick={rematch} loading={busy} disabled={busy}>
              <RotateCcw className="h-4 w-4" aria-hidden /> Rematch
            </Button>
          )}
          <a href={whatsappUrl(resultMsg)} target="_blank" rel="noopener noreferrer" className={cn(arenaBtn('wa', 'lg'), 'w-full')}>
            <WhatsAppIcon /> Share on WhatsApp
          </a>
          <Button size="lg" variant="secondary" onClick={() => router.push('/compete')}>
            <ChevronLeft className="h-4 w-4" /> Back to Compete
          </Button>
        </div>
      </div>
    )
  }

  /* ─── COUNTDOWN ─── */
  if (s.phase === 'countdown') {
    return (
      <div className="px-4 py-5 sm:px-6 max-w-3xl mx-auto">
        {live}
        <section className="arena rounded-3xl min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
          <ArenaScene variant={s.players.length === 2 ? 'duel' : 'trophy'} className="absolute inset-0 opacity-40" />
          <p className="relative arena-chip mb-4">{s.room.title}</p>
          <motion.div key={secondsLeft} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative text-[7rem] sm:text-[9rem] leading-none font-black arena-gold-text tabular-nums">
            {secondsLeft}
          </motion.div>
          <p className="relative text-xl arena-muted mt-2">Get ready…</p>
        </section>
      </div>
    )
  }

  /* ─── QUESTION / REVEAL ─── */
  if ((s.phase === 'question' || s.phase === 'reveal') && s.question) {
    const q = s.question
    const isReveal = s.phase === 'reveal'
    const chosen = s.myAnswer?.answer ?? pending
    const submitted = chosen !== null && chosen !== undefined
    const fraction = isReveal ? 0 : msLeft / q.durationMs
    const danger = !isReveal && fraction < 0.25
    const letters = ['A', 'B', 'C', 'D', 'E', 'F']
    const norm = (x: string) => x.toLowerCase().trim()

    return (
      <div className="px-3 py-3 sm:px-6 sm:py-5 max-w-4xl mx-auto">
        {live}
        <section className="arena rounded-3xl p-4 sm:p-6">
          {/* Top bar */}
          <div className="flex items-center gap-3 sm:gap-4 mb-4">
            {isReveal ? (
              <div className="h-16 w-16 rounded-full arena-glass flex items-center justify-center flex-shrink-0">
                {s.myAnswer?.isCorrect ? <CheckCircle className="h-8 w-8 text-[#4ccf8a]" aria-hidden /> : <XCircle className="h-8 w-8 text-[#ef7a7a]" aria-hidden />}
              </div>
            ) : (
              <TimerRing fraction={fraction} seconds={secondsLeft} danger={danger} />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold uppercase tracking-widest arena-faint">Question {s.questionIndex + 1} of {s.totalQuestions}</p>
              <div className="mt-2 flex gap-1" aria-hidden>
                {Array.from({ length: s.totalQuestions }).map((_, i) => (
                  <span key={i} className={cn('h-1.5 flex-1 rounded-full', i < s.questionIndex ? 'bg-[#d8b98a]' : i === s.questionIndex ? 'bg-[#f6e4c6]' : 'bg-white/15')} />
                ))}
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              {s.teamScores ? (
                <p className="font-black tabular-nums text-sm sm:text-base">A {s.teamScores.A} <span className="arena-faint">·</span> B {s.teamScores.B}</p>
              ) : (
                <>
                  <p className="text-2xl sm:text-3xl font-black arena-gold-text tabular-nums leading-none">{me?.score ?? 0}</p>
                  <p className="text-[0.7rem] arena-faint font-bold uppercase tracking-widest">points</p>
                </>
              )}
            </div>
          </div>

          {/* Question */}
          <div className="arena-glass rounded-2xl p-4 sm:p-6 mb-4">
            <div className="flex flex-wrap gap-2 mb-3">
              <span className="arena-chip">{q.difficulty}</span>
              {q.topicTag && <span className="arena-chip">{q.topicTag}</span>}
            </div>
            <h1 className="text-lg sm:text-2xl font-bold leading-snug whitespace-pre-line">{q.questionText}</h1>
          </div>

          {/* Answers */}
          {q.options ? (
            <div className={cn('grid gap-2.5 sm:gap-3', q.options.length > 2 ? 'sm:grid-cols-2' : 'grid-cols-2')}>
              {q.options.map((opt, i) => {
                const isChosen = chosen === opt
                const isRight = isReveal && s.reveal && norm(opt) === norm(s.reveal.correctAnswer)
                const isWrongChoice = isReveal && isChosen && !isRight
                const state = isRight ? 'right' : isWrongChoice ? 'wrong' : isChosen ? 'chosen' : submitted || isReveal ? 'dim' : 'idle'
                return (
                  <button
                    key={opt}
                    onClick={() => submitAnswer(opt)}
                    disabled={submitted || isReveal}
                    aria-pressed={isChosen}
                    data-state={state}
                    className="arena-option arena-focus disabled:cursor-not-allowed min-h-[56px]"
                  >
                    <span className="flex items-center gap-3">
                      <span className={cn('h-9 w-9 rounded-xl font-black text-sm flex items-center justify-center flex-shrink-0', isChosen || isRight ? 'bg-[#f1dcb9] text-[#1a120b]' : 'bg-white/10 text-white')}>
                        {letters[i]}
                      </span>
                      <span className="font-semibold text-[0.95rem] sm:text-base leading-snug">{opt}</span>
                      {isRight && <CheckCircle className="h-5 w-5 text-[#4ccf8a] ml-auto flex-shrink-0" aria-label="Correct answer" />}
                      {isWrongChoice && <XCircle className="h-5 w-5 text-[#ef7a7a] ml-auto flex-shrink-0" aria-label="Your answer, incorrect" />}
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); if (typed.trim()) submitAnswer(typed.trim()) }} className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="answer" className="sr-only">Your answer</label>
              <input
                id="answer"
                value={submitted ? chosen ?? '' : typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder="Type your answer…"
                disabled={submitted || isReveal}
                autoFocus
                className="arena-focus flex-1 rounded-2xl px-5 py-4 text-base bg-white/10 border border-white/20 text-white placeholder:text-white/40"
              />
              {!submitted && !isReveal && <button type="submit" disabled={!typed.trim()} className={arenaBtn('gold', 'lg')}>Submit</button>}
            </form>
          )}

          {isReveal && s.reveal && (
            <div className={cn('mt-4 rounded-2xl p-4 border', s.myAnswer?.isCorrect ? 'bg-[#4ccf8a]/15 border-[#4ccf8a]/40' : 'bg-white/5 border-white/15')}>
              <p className="font-black">
                {s.myAnswer?.isCorrect ? `Correct! +${s.myAnswer.points} pts` : s.myAnswer ? 'Not this time.' : "Time's up."}{' '}
                <span className="font-normal arena-muted">Answer: {s.reveal.correctAnswer}</span>
              </p>
              {s.reveal.explanation && <p className="text-sm arena-muted mt-1">{s.reveal.explanation}</p>}
            </div>
          )}
          {!isReveal && submitted && (
            <p className="text-center text-sm text-[#8de3b4] mt-4 font-semibold"><CheckCircle className="h-4 w-4 inline mr-1" aria-hidden /> Locked in. Waiting for the others…</p>
          )}

          {/* Live scoreboard */}
          <ul className="mt-5 flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" aria-label="Live scores">
            {sorted.map((p, i) => (
              <li key={p.userId} className={cn('flex-shrink-0 flex items-center gap-2 rounded-2xl pl-1.5 pr-3 py-1.5 arena-glass', p.userId === user?.id && 'ring-1 ring-[#d8b98a]')}>
                <span className="relative">
                  <PlayerAvatar name={p.name} size="sm" />
                  {(isReveal || p.answered) && (
                    <span className={cn('absolute -bottom-1 -right-1 h-4 w-4 rounded-full text-[0.6rem] font-black flex items-center justify-center', isReveal ? (p.lastCorrect ? 'bg-[#4ccf8a] text-black' : 'bg-[#ef7a7a] text-black') : 'bg-[#4ccf8a] text-black')} aria-hidden>
                      {isReveal ? (p.lastCorrect ? '✓' : '✗') : '✓'}
                    </span>
                  )}
                </span>
                <span className="text-xs leading-tight">
                  <span className="block font-bold max-w-[80px] truncate">{i + 1}. {p.name?.split(' ')[0] || 'Player'}</span>
                  <span className="block arena-gold-text font-black tabular-nums">{p.score}</span>
                </span>
                <span className="sr-only">{p.answered ? 'has answered' : 'still thinking'}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    )
  }

  /* ─── NOT A MEMBER YET ─── */
  if (!s.isMember) {
    const joinRoom = async () => {
      setBusy(true)
      try {
        await post(`/api/rooms/${roomId}`, { action: 'join', code: code || undefined })
        refresh()
      } catch (err) {
        toast.error('Could not join', err instanceof Error ? err.message : 'Try again')
      } finally {
        setBusy(false)
      }
    }
    const host = s.players.find((p) => p.isHost)
    return (
      <div className="px-4 py-5 sm:px-6 max-w-xl mx-auto">
        <section className="arena rounded-3xl overflow-hidden">
          <ArenaScene variant={s.room.maxPlayers === 2 ? 'duel' : 'trophy'} className="h-44 sm:h-56" />
          <div className="p-5 sm:p-7 -mt-6 relative">
            <p className="arena-chip mb-3">{host?.name ? `${host.name.split(' ')[0]} invited you` : "You're invited"}</p>
            <h1 className="text-2xl sm:text-3xl font-black leading-tight">{s.room.title}</h1>
            <p className="arena-muted mt-1">{s.room.subject.title} · {s.room.questionCount} questions · {s.players.length}/{s.room.maxPlayers} players</p>
            {s.room.isPrivate && (
              <div className="mt-5">
                <label htmlFor="room-code" className="block text-sm font-bold mb-1.5">Room code <span className="arena-faint font-normal">(not needed if you were invited)</span></label>
                <input id="room-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8} className="arena-focus w-full rounded-2xl px-4 py-3 tracking-[0.35em] font-mono text-lg bg-white/10 border border-white/20 text-white" />
              </div>
            )}
            <div className="mt-6 grid grid-cols-[auto_1fr] gap-3">
              <button type="button" onClick={() => router.push('/compete')} className={arenaBtn('ghost', 'lg')}>Back</button>
              <button type="button" onClick={joinRoom} disabled={busy} className={arenaBtn('gold', 'lg')}><Zap className="h-5 w-5" aria-hidden /> Join battle</button>
            </div>
          </div>
        </section>
      </div>
    )
  }

  /* ─── LOBBY ─── */
  const shareLink = typeof window !== 'undefined' && s.room.inviteCode
    ? `${window.location.origin}/compete/room/${roomId}?code=${s.room.inviteCode}`
    : ''
  const isDuel = s.room.maxPlayers === 2
  const inviteMsg = inviteMessage(s.room.subject.title, s.room.inviteCode, shareLink, isDuel)
  const copyCode = async () => {
    try { await navigator.clipboard.writeText(s.room.inviteCode || ''); toast.success('Code copied') } catch { /* ignore */ }
  }

  const PlayerCard = ({ p }: { p: Player }) => (
    <li className={cn('arena-glass rounded-2xl p-3 flex items-center gap-3', p.userId === user?.id && 'ring-1 ring-[#d8b98a]')}>
      <PlayerAvatar name={p.name} />
      <div className="flex-1 min-w-0">
        <p className="font-bold truncate">
          {p.name || 'Anonymous'}
          {p.userId === user?.id && <span className="arena-gold-text"> (You)</span>}
          {p.isHost && <Crown className="h-3.5 w-3.5 inline ml-1 text-[#efd9b8]" aria-label="Host" />}
        </p>
        <p className={cn('text-xs font-semibold', p.isReady ? 'text-[#8de3b4]' : 'arena-faint')}>{p.isReady ? 'Ready' : 'Not ready'}</p>
      </div>
      {s.isHost && s.room.teamMode && p.userId !== user?.id && (
        <button type="button" className={cn(arenaBtn('ghost'), 'min-h-[36px] px-3 py-1.5')} onClick={() => action({ action: 'team', userId: p.userId, team: p.team === 'A' ? 'B' : 'A' })} aria-label={`Move ${p.name || 'player'} to Team ${p.team === 'A' ? 'B' : 'A'}`}>
          → {p.team === 'A' ? 'B' : 'A'}
        </button>
      )}
    </li>
  )

  const opponent = isDuel ? s.players.find((p) => p.userId !== user?.id) : null

  return (
    <div className="px-3 py-3 sm:px-6 sm:py-5 max-w-5xl mx-auto">
      {live}
      <button onClick={leave} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink mb-3 min-h-[40px]">
        <ChevronLeft className="h-4 w-4" aria-hidden /> Leave room
      </button>

      <section className="arena rounded-3xl overflow-hidden mb-5">
        <div className="grid lg:grid-cols-[1.2fr_1fr]">
          <div className="p-5 sm:p-8 relative z-10">
            <div className="flex flex-wrap gap-2 mb-3">
              <span className="arena-chip"><span className="h-2 w-2 rounded-full bg-[#4ccf8a] arena-live-dot" aria-hidden /> Waiting for players</span>
              {s.room.isPrivate && <span className="arena-chip"><Lock className="h-3 w-3" aria-hidden /> Private</span>}
              {s.room.teamMode && <span className="arena-chip"><Shield className="h-3 w-3" aria-hidden /> Teams</span>}
            </div>
            <h1 className="text-2xl sm:text-4xl font-black leading-tight">{s.room.title}</h1>
            <p className="arena-muted mt-1">{s.room.subject.title} · {s.room.questionCount} questions · {s.players.length}/{s.room.maxPlayers} players</p>

            {s.room.inviteCode && (
              <div className="mt-5 flex items-center gap-3 flex-wrap">
                <button type="button" onClick={copyCode} className="arena-glass arena-focus rounded-2xl px-4 py-2 text-left" aria-label={`Room code ${s.room.inviteCode.split('').join(' ')}. Copy`}>
                  <span className="block text-[0.65rem] font-bold uppercase tracking-widest arena-faint">Room code</span>
                  <span className="block font-mono text-2xl sm:text-3xl font-black tracking-[0.3em] arena-gold-text">{s.room.inviteCode}</span>
                </button>
              </div>
            )}
            {shareLink && <InviteShareBar link={shareLink} message={inviteMsg} className="mt-5" />}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setShowInvite(true)} className="text-sm font-semibold underline underline-offset-4 arena-muted hover:text-white">
                <UserPlus className="h-4 w-4 inline mr-1" aria-hidden />Invite AIIQ friends or by email
              </button>
            </div>
          </div>

          {isDuel ? (
            <div className="relative min-h-[220px] lg:min-h-full flex items-center justify-center p-6">
              <ArenaScene variant="duel" className="absolute inset-0 opacity-70" />
              <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 w-full max-w-sm">
                <div className="text-center">
                  <PlayerAvatar name={me?.name ?? user?.name ?? null} size="xl" ring className="mx-auto" />
                  <p className="mt-2 font-bold truncate">You</p>
                </div>
                <span className="text-3xl font-black arena-gold-text">VS</span>
                <div className="text-center">
                  {opponent ? (
                    <PlayerAvatar name={opponent.name} size="xl" className="mx-auto" />
                  ) : (
                    <div className="h-24 w-24 mx-auto rounded-2xl border-2 border-dashed border-white/30 flex items-center justify-center arena-faint text-4xl" aria-hidden>?</div>
                  )}
                  <p className="mt-2 font-bold truncate">{opponent?.name?.split(' ')[0] ?? 'Waiting…'}</p>
                </div>
              </div>
            </div>
          ) : (
            <ArenaScene className="hidden lg:block min-h-[280px]" />
          )}
        </div>
      </section>

      {s.room.teamMode ? (
        <div className="grid md:grid-cols-2 gap-4 mb-5">
          {(['A', 'B'] as const).map((t) => {
            const members = s.players.filter((p) => p.team === t)
            return (
              <section key={t} aria-labelledby={`team-${t}`} className="arena rounded-3xl p-4">
                <div className="flex items-center justify-between mb-3 gap-2">
                  <h2 id={`team-${t}`} className="font-black text-lg">{TEAM_STYLE[t].label} <span className="arena-faint">({members.length})</span></h2>
                  {me && me.team !== t && (
                    <button type="button" className={arenaBtn('ghost')} onClick={() => action({ action: 'team', team: t })} disabled={busy}>Join {TEAM_STYLE[t].label}</button>
                  )}
                </div>
                <ul className="space-y-2">
                  {members.map((p) => <PlayerCard key={p.userId} p={p} />)}
                  {!members.length && <li className="text-sm arena-faint">No one yet</li>}
                </ul>
              </section>
            )
          })}
        </div>
      ) : !isDuel ? (
        <section className="arena rounded-3xl p-4 sm:p-5 mb-5" aria-labelledby="players-h">
          <h2 id="players-h" className="font-black text-lg mb-3 flex items-center gap-2">
            <Users className="h-5 w-5 text-[#efd9b8]" aria-hidden /> Players <span className="arena-faint">({s.players.length}/{s.room.maxPlayers})</span>
          </h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {s.players.map((p) => <PlayerCard key={p.userId} p={p} />)}
          </ul>
        </section>
      ) : null}

      {/* Sticky action bar: easy to reach with a thumb */}
      <div className="sticky bottom-20 lg:bottom-4 z-30">
        <div className="arena rounded-3xl p-3 pl-16 sm:pl-16 lg:pl-3 flex gap-2 sm:gap-3 items-center">
          <button type="button" onClick={() => action({ action: 'ready', ready: !me?.isReady })} disabled={busy} className={arenaBtn('ghost', 'lg')}>
            <CheckCircle className="h-5 w-5" aria-hidden /> <span className="whitespace-nowrap">{me?.isReady ? 'Not ready' : 'Ready'}</span>
          </button>
          {s.isHost ? (
            <button type="button" onClick={() => action({ action: 'start' })} disabled={busy} className={cn(arenaBtn('gold', 'lg'), 'flex-1')}>
              <Play className="h-5 w-5" aria-hidden /> <span className="whitespace-nowrap">Start battle</span>
            </button>
          ) : (
            <p className="flex-1 text-sm arena-muted text-center">Waiting for the host to start…</p>
          )}
        </div>
      </div>

      <InviteFriendsModal
        open={showInvite}
        onClose={() => setShowInvite(false)}
        roomId={roomId}
        teamMode={s.room.teamMode}
        defaultTeam={me?.team ?? 'A'}
        exclude={s.players.map((p) => p.userId)}
      />
    </div>
  )
}

function InviteFriendsModal({ open, onClose, roomId, teamMode, defaultTeam, exclude }: {
  open: boolean
  onClose: () => void
  roomId: string
  teamMode: boolean
  defaultTeam: string
  exclude: string[]
}) {
  const { toast } = useToast()
  const [picked, setPicked] = useState<string[]>([])
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [team, setTeam] = useState(defaultTeam)
  const { data } = useQuery({
    queryKey: ['friends'],
    enabled: open,
    queryFn: async () => (await (await fetch('/api/friends')).json()).data as { friends: { id: string; name: string | null }[] },
  })
  const friends = (data?.friends ?? []).filter((f) => !exclude.includes(f.id))

  const emails = email.split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean)
  const send = async () => {
    setSending(true)
    try {
      const res = await post(`/api/rooms/${roomId}/invites`, { userIds: picked, emails, team: teamMode ? team : undefined })
      const missed = (res.notFound as string[] | undefined) ?? []
      toast.success(
        `Invite${res.sent > 1 ? 's' : ''} sent`,
        missed.length
          ? `No account for ${missed.join(', ')}. Send them the invite link instead.`
          : 'They get a notification with a link to this room.'
      )
      setPicked([])
      setEmail('')
      onClose()
    } catch (err) {
      toast.error('Invites not sent', err instanceof Error ? err.message : 'Try again')
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()} title="Invite friends" description="People you invite can join even if the room is private, and their scores show on the same leaderboard.">
      {friends.length === 0 ? (
        <p className="text-sm text-slate-600 mb-4">
          No friends on your list yet. Invite someone by email below, or share the room link.
        </p>
      ) : (
        <fieldset className="mb-4">
          <legend className="text-sm font-semibold text-slate-900 mb-2">Choose friends</legend>
          <ul className="space-y-1 max-h-60 overflow-y-auto">
            {friends.map((f) => (
              <li key={f.id}>
                <label className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={picked.includes(f.id)}
                    onChange={(e) => setPicked((p) => (e.target.checked ? [...p, f.id] : p.filter((x) => x !== f.id)))}
                    className="h-4 w-4"
                  />
                  <span className="text-sm text-slate-900">{f.name || 'Anonymous'}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
      <div className="mb-4">
        <label htmlFor="invite-email" className="block text-sm font-semibold text-slate-900 mb-1.5">
          {friends.length ? 'Or invite by email' : 'Invite by email'}
        </label>
        <div className="relative">
          <Mail className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            id="invite-email"
            type="text"
            inputMode="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (picked.length || emails.length)) { e.preventDefault(); send() } }}
            placeholder="friend@example.com"
            aria-describedby="invite-email-help"
            className="input-light w-full rounded-xl pl-9 pr-4 py-2.5"
          />
        </div>
        <p id="invite-email-help" className="text-xs text-slate-500 mt-1">
          The email they use on AIIQ. Separate several with commas. They also get a friend request.
        </p>
      </div>
      {teamMode && (
        <fieldset className="mb-4">
          <legend className="text-sm font-semibold text-slate-900 mb-2">Put them on</legend>
          <div className="flex gap-2">
            {['A', 'B'].map((t) => (
              <label key={t} className={cn('flex-1 text-center rounded-xl border-2 px-3 py-2 cursor-pointer text-sm font-bold', team === t ? `${TEAM_STYLE[t].ring} ${TEAM_STYLE[t].bg} ${TEAM_STYLE[t].text}` : 'border-slate-200 text-slate-600')}>
                <input type="radio" name="team" value={t} checked={team === t} onChange={() => setTeam(t)} className="sr-only" />
                {TEAM_STYLE[t].label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="flex gap-3">
        <Button variant="secondary" onClick={onClose}>Close</Button>
        <Button className="flex-1" onClick={send} loading={sending} disabled={sending || (!picked.length && !emails.length)}><UserPlus className="h-4 w-4" aria-hidden /> Send invites</Button>
      </div>
    </Modal>
  )
}

/**
 * On the results screen: if someone from this battle started a rematch and
 * invited me, offer a one-tap join. Checks for new invites every few seconds.
 */
function RematchOffer({ roomId }: { roomId: string }) {
  const router = useRouter()
  const { data } = useQuery({
    queryKey: ['rematch-invites', roomId],
    refetchInterval: 3000,
    queryFn: async () =>
      (await (await fetch('/api/invites')).json()).data as {
        rooms: { id: string; inviterName: string | null; room: { id: string; title: string } }[]
      },
  })
  const offer = data?.rooms.find((i) => i.room.id !== roomId && i.room.title.startsWith('Rematch: '))
  if (!offer) return null
  return (
    <div role="status" className="surface-card rounded-xl p-4 mb-4 flex items-center gap-3 border border-allq-purple/40">
      <RotateCcw className="h-5 w-5 text-allq-purple flex-shrink-0" aria-hidden />
      <p className="flex-1 text-sm text-slate-900"><strong>{offer.inviterName || 'Your opponent'}</strong> wants a rematch.</p>
      <Button size="sm" onClick={() => router.push(`/compete/room/${offer.room.id}`)}>Join rematch</Button>
    </div>
  )
}
