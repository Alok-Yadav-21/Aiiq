'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { RoomCardSkeleton } from '@/components/ui/skeleton'
import { Modal } from '@/components/ui/modal'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import {
  Swords, Users, Trophy, Clock, Plus,
  Play, Lock, Crown, TrendingUp, Zap, Globe, UserPlus, Shield
} from 'lucide-react'
import { PendingInvites } from '@/components/social/pending-invites'
import { BUILTIN_SUBJECTS } from '@/lib/builtin-subjects'
import { ArenaHero, arenaBtn } from '@/components/compete/ui'
import { formatDuration, cn } from '@/lib/utils'
import { createRoomSchema, type CreateRoomInput } from '@/lib/validations'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

type RoomStatus = 'WAITING' | 'STARTING' | 'ACTIVE'

const statusConfig: Record<RoomStatus, { label: string; color: string; badge: string }> = {
  WAITING: { label: 'Open', color: 'text-allq-green', badge: 'green' },
  STARTING: { label: 'Starting', color: 'text-allq-amber', badge: 'amber' },
  ACTIVE: { label: 'Live', color: 'text-allq-red', badge: 'red' },
}

export default function CompetePage() {
  const { user, isPro, isStarter } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [statusFilter, setStatusFilter] = useState<'WAITING' | 'ACTIVE'>('WAITING')

  const { data: rooms, isLoading } = useQuery({
    queryKey: ['rooms', statusFilter],
    queryFn: async () => {
      const res = await fetch(`/api/rooms?status=${statusFilter}`)
      const json = await res.json()
      return json.data || []
    },
    refetchInterval: 5000,
  })

  const { data: subjects } = useQuery({
    queryKey: ['subjects-list'],
    queryFn: async () => {
      const lists = await Promise.all(
        ['mine=true', 'shared=true', 'sort=recent'].map((q) => fetch(`/api/subjects?${q}&perPage=50`).then((r) => r.json()))
      )
      const all = lists.flatMap((j) => j.data?.items || []) as { id: string; title: string }[]
      return all.filter((s, i) => all.findIndex((x) => x.id === s.id) === i)
    },
  })

  const joinRoom = useMutation({
    mutationFn: async (roomId: string) => {
      const res = await fetch(`/api/rooms/${roomId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join' }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      return json.data
    },
    onSuccess: (_, roomId) => {
      router.push(`/compete/room/${roomId}`)
    },
    onError: (err: Error) => {
      toast.error('Failed to join room', err.message)
    },
  })

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<CreateRoomInput>({
    resolver: zodResolver(createRoomSchema),
    defaultValues: { maxPlayers: 10, questionCount: 10, timeLimitSeconds: 300, isPrivate: false, teamMode: false },
  })

  const onCreateRoom = async (data: CreateRoomInput) => {
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success('Room created!', 'Waiting for players to join...')
      setShowCreate(false)
      reset()
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
      router.push(`/compete/room/${json.data.id}`)
    } catch (err: unknown) {
      toast.error('Failed to create room', err instanceof Error ? err.message : 'Try again')
    }
  }

  const canAccess = isStarter || isPro

  const [joinCode, setJoinCode] = useState('')
  const [joiningCode, setJoiningCode] = useState(false)
  const joinByCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setJoiningCode(true)
    try {
      const res = await fetch('/api/rooms/join-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: joinCode }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      router.push(`/compete/room/${json.data.roomId}`)
    } catch (err) {
      toast.error('Could not join', err instanceof Error ? err.message : 'Check the code')
    } finally {
      setJoiningCode(false)
    }
  }

  const openCreate = (preset: Partial<CreateRoomInput> = {}) => {
    reset({ maxPlayers: 10, questionCount: 10, timeLimitSeconds: 300, isPrivate: false, teamMode: false, ...preset } as CreateRoomInput)
    setShowCreate(true)
  }

  const openCount = rooms?.filter((r: any) => r.status === 'WAITING').length ?? 0

  const modes = [
    { icon: Globe, title: 'Open room', text: 'Anyone can join from the lobby.', onClick: () => openCreate() },
    { icon: Lock, title: 'Private with friends', text: 'Invite on WhatsApp or by code.', onClick: () => openCreate({ isPrivate: true }) },
    { icon: Shield, title: 'Team battle', text: 'Team A vs Team B, scores add up.', onClick: () => openCreate({ teamMode: true, isPrivate: true }) },
    { icon: Swords, title: '1-on-1 duel', text: 'Challenge one person head to head.', href: '/challenges' },
  ]

  return (
    <div className="px-4 py-5 sm:px-6 lg:px-9 lg:py-8 max-w-7xl mx-auto">
      <ArenaHero
        eyebrow={<><span className="h-2 w-2 rounded-full bg-[#4ccf8a] arena-live-dot" aria-hidden /> Live arena</>}
        title={<>Quiz battles, <span className="arena-gold-text">live.</span></>}
        subtitle="Same questions, same clock, live scores. Host a room, invite friends on WhatsApp, or go 1-on-1."
      >
        <button type="button" onClick={() => openCreate()} disabled={!canAccess} className={arenaBtn('gold', 'lg')}>
          <Plus className="h-5 w-5" aria-hidden /> Host a room
        </button>
        <Link href="/challenges" className={arenaBtn('ghost', 'lg')}>
          <Swords className="h-5 w-5" aria-hidden /> 1-on-1 duel
        </Link>
        <form onSubmit={joinByCode} className="arena-glass rounded-2xl p-1.5 flex items-center gap-1.5 w-full sm:w-auto">
          <label htmlFor="join-code" className="sr-only">Room code from a friend</label>
          <input
            id="join-code"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="ROOM CODE"
            maxLength={8}
            autoComplete="off"
            className="arena-focus bg-transparent text-white placeholder:text-white/40 font-mono tracking-[0.3em] text-sm px-3 py-2 w-full sm:w-36 rounded-xl outline-none"
          />
          <button type="submit" disabled={!joinCode || joiningCode || !canAccess} className={cn(arenaBtn('ghost'), 'min-h-[40px] py-2')}>
            Join
          </button>
        </form>
      </ArenaHero>

      <PendingInvites kind="room" />

      {!canAccess && (
        <div className="surface-card rounded-2xl p-5 border border-allq-amber/20 bg-amber-50 mb-6 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Crown className="h-5 w-5 text-allq-amber" aria-hidden />
            <p className="font-bold text-ink">A Starter plan or above is needed to join and host quiz rooms.</p>
          </div>
          <Link href="/pricing"><Button variant="secondary"><Zap className="h-4 w-4" /> Upgrade</Button></Link>
        </div>
      )}

      {/* Ways to play */}
      <h2 className="sr-only">Ways to play</h2>
      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
        {modes.map((m) => {
          const inner = (
            <>
              <span className="h-11 w-11 rounded-2xl bg-gold-gradient flex items-center justify-center text-[#1a120b] mb-3 shadow-md group-hover:scale-105 transition-transform">
                <m.icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="block font-black text-ink text-sm sm:text-base">{m.title}</span>
              <span className="block text-xs sm:text-sm text-ink-muted mt-1 leading-snug">{m.text}</span>
            </>
          )
          const cls = 'group surface-card-hover rounded-2xl p-4 sm:p-5 h-full text-left w-full block'
          return (
            <li key={m.title}>
              {m.href ? <Link href={m.href} className={cls}>{inner}</Link> : (
                <button type="button" onClick={m.onClick} disabled={!canAccess} className={cls}>{inner}</button>
              )}
            </li>
          )
        })}
      </ul>

      {/* Lobby */}
      <div className="flex items-end justify-between flex-wrap gap-3 mb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-ink">Live lobby</h2>
          <p className="text-sm text-ink-muted">{openCount} open {openCount === 1 ? 'room' : 'rooms'} you can jump into</p>
        </div>
        <div role="tablist" aria-label="Room status" className="inline-flex p-1 rounded-2xl bg-white border border-line-warm">
          {(['WAITING', 'ACTIVE'] as const).map((st) => (
            <button
              key={st}
              role="tab"
              aria-selected={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={cn(
                'px-4 py-2 rounded-xl text-sm font-bold transition-all min-h-[40px]',
                statusFilter === st ? 'bg-ink text-white shadow' : 'text-ink-muted hover:text-ink'
              )}
            >
              {st === 'WAITING' ? 'Open' : 'In progress'}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <RoomCardSkeleton key={i} />)}
        </div>
      ) : rooms?.length === 0 ? (
        <div className="surface-card rounded-3xl text-center py-12 px-6">
          <Swords className="h-10 w-10 text-gold-600 mx-auto mb-3" aria-hidden />
          <h3 className="text-ink font-black text-lg mb-1">{statusFilter === 'WAITING' ? 'No open rooms right now' : 'No battles in progress'}</h3>
          <p className="text-ink-muted mb-5">Start one and send the link to your friends on WhatsApp.</p>
          <Button onClick={() => openCreate({ isPrivate: true })} disabled={!canAccess}>
            <Plus className="h-4 w-4" /> Host a room
          </Button>
        </div>
      ) : (
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map((room: any, i: number) => {
            const players = room._count?.players ?? 0
            const live = room.status === 'ACTIVE'
            return (
              <motion.li key={room.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <article className="surface-card-hover rounded-3xl overflow-hidden flex flex-col h-full">
                  <div className="arena px-5 pt-4 pb-5 rounded-none border-0">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="arena-chip">
                        <span className={cn('h-2 w-2 rounded-full arena-live-dot', live ? 'bg-[#ef7a7a]' : 'bg-[#4ccf8a]')} aria-hidden />
                        {live ? 'Live' : 'Open'}
                      </span>
                      {room.teamMode && <span className="arena-chip"><Shield className="h-3 w-3" aria-hidden /> Teams</span>}
                    </div>
                    <h3 className="font-black text-lg leading-tight line-clamp-2">{room.title}</h3>
                    <p className="arena-muted text-sm mt-0.5">{room.subject?.title}</p>
                  </div>
                  <div className="p-5 flex-1 flex flex-col gap-4">
                    <div className="flex items-center gap-4 text-sm text-ink-secondary">
                      <span className="inline-flex items-center gap-1.5"><Trophy className="h-4 w-4 text-gold-600" aria-hidden /> {room.questionCount} Qs</span>
                      <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-gold-600" aria-hidden /> {formatDuration(room.timeLimitSeconds)}</span>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs text-ink-muted mb-1.5">
                        <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" aria-hidden /> Players</span>
                        <span className="font-bold text-ink">{players}/{room.maxPlayers}</span>
                      </div>
                      <div className="h-2 rounded-full bg-gold-100 overflow-hidden" aria-hidden>
                        <div className="h-full rounded-full bg-gold-gradient" style={{ width: `${Math.min(100, (players / room.maxPlayers) * 100)}%` }} />
                      </div>
                    </div>
                    <Button
                      className="w-full mt-auto"
                      variant={live ? 'secondary' : 'primary'}
                      disabled={!canAccess || live || joinRoom.isPending}
                      loading={joinRoom.isPending && joinRoom.variables === room.id}
                      onClick={() => joinRoom.mutate(room.id)}
                    >
                      {!canAccess ? <><Lock className="h-3.5 w-3.5" /> Upgrade to join</> : live ? 'In progress' : <><Play className="h-4 w-4" /> Join battle</>}
                    </Button>
                  </div>
                </article>
              </motion.li>
            )
          })}
        </ul>
      )}

      {/* Create Room Modal */}
      <Modal
        open={showCreate}
        onOpenChange={setShowCreate}
        title="Host a quiz room"
        description="Pick a subject, then invite friends on WhatsApp from the room."
      >
        <form onSubmit={handleSubmit(onCreateRoom)} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="room-title" className="text-sm font-medium text-slate-700">Room title</label>
            <input
              id="room-title"
              {...register('title')}
              placeholder="e.g., JavaScript Masters Battle"
              className="input-light w-full rounded-xl px-4 py-3 text-sm"
            />
            {errors.title && <p className="text-xs text-allq-red">{errors.title.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="room-subject" className="text-sm font-medium text-slate-700">Subject</label>
            <select id="room-subject" {...register('subjectId')} className="input-light w-full rounded-xl px-4 py-3 text-sm">
              <option value="">Select a subject...</option>
              <optgroup label="Ready-made (no upload needed)">
                {BUILTIN_SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id} className="bg-white">{s.title}</option>
                ))}
              </optgroup>
              {!!subjects?.length && (
                <optgroup label="Your subjects and public subjects">
                  {subjects.map((s: any) => (
                    <option key={s.id} value={s.id} className="bg-white">{s.title}</option>
                  ))}
                </optgroup>
              )}
            </select>
            {subjects && !subjects.length && (
              <p className="text-xs text-slate-500">
                Want questions from your own notes? <a href="/subjects/new" className="underline">Create a subject</a> and upload material first.
              </p>
            )}
            {errors.subjectId && <p className="text-xs text-allq-red">{errors.subjectId.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="room-max" className="text-sm font-medium text-slate-700">Max players</label>
              <input id="room-max" type="number" {...register('maxPlayers', { valueAsNumber: true })} min="2" max="50" className="input-light w-full rounded-xl px-4 py-3 text-sm" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="room-qs" className="text-sm font-medium text-slate-700">Questions</label>
              <input id="room-qs" type="number" {...register('questionCount', { valueAsNumber: true })} min="5" max="50" className="input-light w-full rounded-xl px-4 py-3 text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="room-time" className="text-sm font-medium text-slate-700">Time limit (seconds)</label>
              <input id="room-time" type="number" {...register('timeLimitSeconds', { valueAsNumber: true })} min="60" max="3600" className="input-light w-full rounded-xl px-4 py-3 text-sm" />
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-slate-700 mb-1">Room type</legend>
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer">
              <input type="checkbox" {...register('isPrivate')} className="h-4 w-4 mt-0.5" />
              <span className="text-sm text-slate-700"><strong className="text-slate-900">Private room</strong>: hidden from the lobby. Friends join by invite, link or room code.</span>
            </label>
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer">
              <input type="checkbox" {...register('teamMode')} className="h-4 w-4 mt-0.5" />
              <span className="text-sm text-slate-700"><strong className="text-slate-900">Team battle</strong>: players split into Team A and Team B, and team scores are added up.</span>
            </label>
          </fieldset>

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" loading={isSubmitting}>
              <Swords className="h-4 w-4" /> Create Room
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
