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
import { WhatsAppIcon } from '@/components/social/challenge-form'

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
    return (
      <div className="p-6 max-w-2xl mx-auto">
        {live}
        <div className="text-center mb-8">
          <div className="text-6xl mb-4" aria-hidden>{myRank === 1 ? '🏆' : myRank === 2 ? '🥈' : myRank === 3 ? '🥉' : '🎯'}</div>
          <h1 className="text-3xl font-black text-slate-900 mb-1">
            {teamWinner
              ? teamWinner === 'draw' ? "It's a draw!" : me?.team === teamWinner ? 'Your team won!' : `${TEAM_STYLE[teamWinner].label} wins`
              : myRank === 1 ? 'You won!' : myRank ? `You finished #${myRank}` : 'Battle finished'}
          </h1>
          {s.teamScores && (
            <p className="text-slate-600">Team A {s.teamScores.A} pts · Team B {s.teamScores.B} pts</p>
          )}
        </div>

        <ol className="space-y-3 mb-8">
          {sorted.map((p, i) => (
            <li
              key={p.userId}
              className={cn(
                'surface-card rounded-xl p-4 flex items-center gap-4',
                p.userId === user?.id && 'border border-allq-purple/30 bg-allq-purple/5'
              )}
            >
              <span className="text-2xl font-black w-8 text-center" aria-label={`Rank ${i + 1}`}>{i < 3 ? ['🥇', '🥈', '🥉'][i] : `#${i + 1}`}</span>
              <div className="flex-1">
                <p className="font-bold text-slate-900">
                  {p.name || 'Anonymous'}{p.userId === user?.id && ' (You)'}
                  {p.team && <span className={cn('ml-2 text-xs', TEAM_STYLE[p.team].text)}>{TEAM_STYLE[p.team].label}</span>}
                </p>
                <p className="text-xs text-slate-500">{p.correctAnswers}/{s.totalQuestions} correct</p>
              </div>
              <p className="font-bold text-slate-900">{p.score} pts</p>
            </li>
          ))}
        </ol>

        {me && <RematchOffer roomId={roomId} />}

        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" className="flex-1" onClick={() => router.push('/compete')}>
            <ChevronLeft className="h-4 w-4" /> Back to Compete
          </Button>
          {me && (
            <Button className="flex-1" onClick={rematch} loading={busy} disabled={busy}>
              <RotateCcw className="h-4 w-4" aria-hidden /> Rematch
            </Button>
          )}
        </div>
      </div>
    )
  }

  /* ─── COUNTDOWN ─── */
  if (s.phase === 'countdown') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        {live}
        <div className="text-center">
          <motion.div key={secondsLeft} initial={{ scale: 1.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-8xl font-black gradient-text mb-4">
            {secondsLeft}
          </motion.div>
          <p className="text-xl text-slate-500">Battle starting…</p>
        </div>
      </div>
    )
  }

  /* ─── QUESTION / REVEAL ─── */
  if ((s.phase === 'question' || s.phase === 'reveal') && s.question) {
    const q = s.question
    const isReveal = s.phase === 'reveal'
    const chosen = s.myAnswer?.answer ?? pending
    const submitted = chosen !== null && chosen !== undefined
    const pct = isReveal ? 0 : (msLeft / q.durationMs) * 100
    const danger = !isReveal && pct < 25
    const letters = ['A', 'B', 'C', 'D', 'E', 'F']
    const norm = (x: string) => x.toLowerCase().trim()

    return (
      <div className="min-h-screen p-4 lg:p-6 max-w-4xl mx-auto flex flex-col">
        {live}
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="purple" size="sm">Q{s.questionIndex + 1}/{s.totalQuestions}</Badge>
            {isReveal ? (
              <Badge variant="default" size="sm">Answer</Badge>
            ) : (
              <Badge variant={danger ? 'red' : 'cyan'} size="sm"><Clock className="h-3 w-3" aria-hidden /> {secondsLeft}s</Badge>
            )}
          </div>
          {s.teamScores ? (
            <div className="flex items-center gap-3 text-sm font-bold">
              <span className={TEAM_STYLE.A.text}>A {s.teamScores.A}</span>
              <span className="text-slate-400">vs</span>
              <span className={TEAM_STYLE.B.text}>B {s.teamScores.B}</span>
            </div>
          ) : (
            <span className="text-sm font-bold text-allq-purple">{me?.score ?? 0} pts</span>
          )}
        </div>

        <div className="h-2 bg-slate-100 rounded-full mb-6 overflow-hidden" role="progressbar" aria-label="Time left" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
          <div className={cn('h-full rounded-full transition-[width] duration-300 ease-linear', danger ? 'bg-allq-red' : 'bg-gradient-to-r from-allq-purple to-allq-cyan')} style={{ width: `${pct}%` }} />
        </div>

        <div className="surface-card rounded-2xl p-6 mb-5">
          <div className="flex items-center gap-2 mb-4">
            <Badge variant="purple" size="sm">{q.difficulty}</Badge>
            {q.topicTag && <Badge variant="default" size="sm">{q.topicTag}</Badge>}
          </div>
          <h1 className="text-xl lg:text-2xl font-bold text-slate-900 leading-relaxed">{q.questionText}</h1>
        </div>

        {q.options ? (
          <div className={cn('grid gap-3', q.options.length > 2 ? 'sm:grid-cols-2' : 'grid-cols-1')}>
            {q.options.map((opt, i) => {
              const isChosen = chosen === opt
              const isRight = isReveal && s.reveal && norm(opt) === norm(s.reveal.correctAnswer)
              const isWrongChoice = isReveal && isChosen && !isRight
              return (
                <button
                  key={opt}
                  onClick={() => submitAnswer(opt)}
                  disabled={submitted || isReveal}
                  aria-pressed={isChosen}
                  className={cn(
                    'w-full text-left bg-white rounded-xl px-5 py-4 border-2 transition-all disabled:cursor-not-allowed',
                    isRight ? 'border-emerald-500 bg-emerald-50'
                      : isWrongChoice ? 'border-rose-500 bg-rose-50'
                      : isChosen ? 'border-allq-purple/60 bg-allq-purple/10'
                      : 'border-slate-200 hover:border-allq-purple/30',
                    submitted && !isChosen && !isRight && 'opacity-60'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span className={cn('h-8 w-8 rounded-lg font-bold text-sm flex items-center justify-center flex-shrink-0', isChosen ? 'bg-allq-purple text-white' : 'bg-slate-100 text-slate-600')}>
                      {letters[i]}
                    </span>
                    <span className="font-medium text-slate-900">{opt}</span>
                    {isRight && <CheckCircle className="h-5 w-5 text-emerald-600 ml-auto" aria-label="Correct answer" />}
                    {isWrongChoice && <XCircle className="h-5 w-5 text-rose-600 ml-auto" aria-label="Your answer, incorrect" />}
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          <form
            onSubmit={(e) => { e.preventDefault(); if (typed.trim()) submitAnswer(typed.trim()) }}
            className="flex gap-2"
          >
            <label htmlFor="answer" className="sr-only">Your answer</label>
            <input
              id="answer"
              value={submitted ? chosen ?? '' : typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Type your answer and press Enter…"
              disabled={submitted || isReveal}
              autoFocus
              className="input-light flex-1 rounded-xl px-5 py-4 text-base"
            />
            {!submitted && !isReveal && <Button type="submit" disabled={!typed.trim()}>Submit</Button>}
          </form>
        )}

        {isReveal && s.reveal && (
          <div className={cn('mt-5 rounded-xl p-4 border', s.myAnswer?.isCorrect ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200')}>
            <p className="font-bold text-slate-900">
              {s.myAnswer?.isCorrect ? `Correct! +${s.myAnswer.points} pts` : s.myAnswer ? 'Not this time.' : "Time's up."}{' '}
              <span className="font-normal">Answer: {s.reveal.correctAnswer}</span>
            </p>
            {s.reveal.explanation && <p className="text-sm text-slate-700 mt-1">{s.reveal.explanation}</p>}
          </div>
        )}

        {!isReveal && submitted && (
          <p className="text-center text-sm text-emerald-700 mt-4"><CheckCircle className="h-4 w-4 inline mr-1" aria-hidden /> Answer locked in. Waiting for others…</p>
        )}

        <ul className="mt-5 flex items-center gap-3 overflow-x-auto pb-1" aria-label="Players">
          {sorted.map((p) => (
            <li key={p.userId} className={cn('flex-shrink-0 text-center surface-card rounded-xl p-2.5 min-w-[76px] border', p.team ? TEAM_STYLE[p.team].ring : p.userId === user?.id ? 'border-allq-purple/30' : 'border-slate-200')}>
              <div className={cn(
                'h-7 w-7 rounded-lg mx-auto mb-1 flex items-center justify-center text-white text-xs font-bold',
                isReveal ? (p.lastCorrect ? 'bg-emerald-500' : 'bg-slate-400') : p.answered ? 'bg-allq-green' : 'bg-gradient-to-br from-allq-purple/60 to-allq-cyan/60'
              )} aria-hidden>
                {isReveal ? (p.lastCorrect ? '✓' : '✗') : p.answered ? '✓' : (p.name || 'U')[0].toUpperCase()}
              </div>
              <p className="text-[0.625rem] text-slate-600 truncate max-w-[70px]">{p.name?.split(' ')[0] || 'User'}</p>
              <p className="text-xs font-bold text-slate-900">{p.score}</p>
              <span className="sr-only">{p.answered ? 'has answered' : 'still thinking'}</span>
            </li>
          ))}
        </ul>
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
    return (
      <div className="p-6 max-w-xl mx-auto">
        <div className="surface-card rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            {s.room.isPrivate && <Badge variant="default" size="sm"><Lock className="h-3 w-3" aria-hidden /> Private</Badge>}
            {s.room.teamMode && <Badge variant="cyan" size="sm"><Shield className="h-3 w-3" aria-hidden /> Team battle</Badge>}
            <Badge variant="default" size="sm">{s.room.subject.title}</Badge>
          </div>
          <h1 className="text-2xl font-black text-slate-900 mb-1">{s.room.title}</h1>
          <p className="text-slate-500 mb-5">{s.players.length}/{s.room.maxPlayers} players · {s.room.questionCount} questions</p>
          {s.room.isPrivate && (
            <div className="mb-4">
              <label htmlFor="room-code" className="block text-sm font-semibold text-slate-900 mb-1.5">Room code (not needed if you were invited)</label>
              <input id="room-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8} className="input-light w-full rounded-xl px-4 py-2.5 tracking-widest font-mono" />
            </div>
          )}
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => router.push('/compete')}>Back</Button>
            <Button className="flex-1" onClick={joinRoom} disabled={busy}><Zap className="h-4 w-4" aria-hidden /> Join battle</Button>
          </div>
        </div>
      </div>
    )
  }

  /* ─── LOBBY ─── */
  const shareLink = typeof window !== 'undefined' && s.room.inviteCode
    ? `${window.location.origin}/compete/room/${roomId}?code=${s.room.inviteCode}`
    : ''
  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); toast.success(`${what} copied`) } catch { toast.error('Copy failed', text) }
  }
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  const share = async () => {
    try {
      await navigator.share({
        title: s.room.title,
        text: inviteMessage(s.room.subject.title, s.room.inviteCode, '', s.room.maxPlayers === 2).split('\n')[0],
        url: shareLink,
      })
    } catch { /* closed the share sheet */ }
  }

  const PlayerCard = ({ p }: { p: Player }) => (
    <li className={cn('surface-card rounded-xl p-4 flex items-center gap-3 border', p.userId === user?.id ? 'border-allq-purple/40' : 'border-slate-200')}>
      <div aria-hidden className="h-10 w-10 rounded-xl bg-gradient-to-br from-allq-purple to-allq-cyan flex items-center justify-center text-white font-bold flex-shrink-0">
        {(p.name || 'U')[0].toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-900 truncate">
          {p.name || 'Anonymous'}
          {p.userId === user?.id && <span className="text-allq-purple"> (You)</span>}
          {p.isHost && <Crown className="h-3.5 w-3.5 inline ml-1 text-allq-amber" aria-label="Host" />}
        </p>
        <p className="text-xs text-slate-500">ELO {p.eloRating} · {p.isReady ? 'Ready' : 'Not ready'}</p>
      </div>
      {s.isHost && s.room.teamMode && p.userId !== user?.id && (
        <Button size="sm" variant="ghost" onClick={() => action({ action: 'team', userId: p.userId, team: p.team === 'A' ? 'B' : 'A' })} aria-label={`Move ${p.name || 'player'} to Team ${p.team === 'A' ? 'B' : 'A'}`}>
          → {p.team === 'A' ? 'B' : 'A'}
        </Button>
      )}
      {p.isReady && <CheckCircle className="h-5 w-5 text-emerald-600 flex-shrink-0" aria-hidden />}
    </li>
  )

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {live}
      <button onClick={leave} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 mb-6 transition-colors">
        <ChevronLeft className="h-4 w-4" /> Leave room
      </button>

      <div className="surface-card rounded-2xl p-6 mb-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <Badge variant="green" size="sm">Waiting for players</Badge>
              {s.room.isPrivate && <Badge variant="default" size="sm"><Lock className="h-3 w-3" aria-hidden /> Private</Badge>}
              {s.room.teamMode && <Badge variant="cyan" size="sm"><Shield className="h-3 w-3" aria-hidden /> Team battle</Badge>}
              <Badge variant="default" size="sm">{s.room.subject.title}</Badge>
            </div>
            <h1 className="text-2xl font-black text-slate-900">{s.room.title}</h1>
            <p className="text-slate-500 mt-1">{s.players.length}/{s.room.maxPlayers} players · {s.room.questionCount} questions</p>
          </div>
          {s.room.inviteCode && (
            <div className="text-right">
              <p className="text-xs text-ink-muted mb-1">Room code</p>
              <button onClick={() => copy(s.room.inviteCode!, 'Code')} className="font-mono text-2xl font-black tracking-widest text-ink hover:text-allq-purple" aria-label={`Room code ${s.room.inviteCode.split('').join(' ')}. Copy`}>
                {s.room.inviteCode}
              </button>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          <Button size="sm" variant="secondary" onClick={() => setShowInvite(true)}><UserPlus className="h-4 w-4" aria-hidden /> Invite friends</Button>
          {shareLink && <Button size="sm" variant="ghost" onClick={() => copy(shareLink, 'Invite link')}><Copy className="h-4 w-4" aria-hidden /> Copy invite link</Button>}
          {shareLink && (
            <a
              href={whatsappUrl(inviteMessage(s.room.subject.title, s.room.inviteCode, shareLink, s.room.maxPlayers === 2))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              <WhatsAppIcon /> WhatsApp
            </a>
          )}
          {shareLink && canShare && <Button size="sm" variant="ghost" onClick={share}><Share2 className="h-4 w-4" aria-hidden /> Share</Button>}
        </div>
        {shareLink && (
          <p className="text-xs text-ink-muted mt-3">
            Anyone with the link can join, even friends without an account yet: they sign up and land straight in this room.
          </p>
        )}
      </div>

      {s.room.teamMode ? (
        <div className="grid md:grid-cols-2 gap-4 mb-8">
          {(['A', 'B'] as const).map((t) => {
            const members = s.players.filter((p) => p.team === t)
            return (
              <section key={t} aria-labelledby={`team-${t}`} className={cn('rounded-2xl p-4 border-2', TEAM_STYLE[t].ring, TEAM_STYLE[t].bg)}>
                <div className="flex items-center justify-between mb-3">
                  <h2 id={`team-${t}`} className={cn('font-black text-lg', TEAM_STYLE[t].text)}>{TEAM_STYLE[t].label} ({members.length})</h2>
                  {me && me.team !== t && (
                    <Button size="sm" variant="secondary" onClick={() => action({ action: 'team', team: t })} disabled={busy}>Join {TEAM_STYLE[t].label}</Button>
                  )}
                </div>
                <ul className="space-y-2">
                  {members.map((p) => <PlayerCard key={p.userId} p={p} />)}
                  {!members.length && <li className="text-sm text-slate-500">No one yet</li>}
                </ul>
              </section>
            )
          })}
        </div>
      ) : (
        <>
          <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Users className="h-5 w-5 text-allq-cyan" aria-hidden /> Players ({s.players.length}/{s.room.maxPlayers})
          </h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
            {s.players.map((p) => <PlayerCard key={p.userId} p={p} />)}
          </ul>
        </>
      )}

      <div className="flex gap-3 flex-wrap">
        <Button variant="secondary" onClick={() => action({ action: 'ready', ready: !me?.isReady })} disabled={busy}>
          <CheckCircle className="h-4 w-4" aria-hidden /> {me?.isReady ? 'Not ready' : "I'm ready"}
        </Button>
        {s.isHost ? (
          <Button className="flex-1" onClick={() => action({ action: 'start' })} disabled={busy}>
            <Play className="h-4 w-4" aria-hidden /> Start battle
          </Button>
        ) : (
          <p className="flex-1 self-center text-sm text-slate-500">Waiting for the host to start the battle…</p>
        )}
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
