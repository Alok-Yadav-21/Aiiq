'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/useToast'
import { Swords, GraduationCap, Check, X } from 'lucide-react'

interface RoomInvite {
  id: string
  team: string | null
  inviterName: string | null
  room: { id: string; title: string; teamMode: boolean; subjectTitle: string; players: number; maxPlayers: number }
}
interface SubjectInvite {
  id: string
  role: 'TEACHER' | 'STUDENT'
  inviterName: string | null
  subject: { id: string; title: string }
}

/** Pending battle invites or subject collaboration invites, with accept and decline. */
export function PendingInvites({ kind }: { kind: 'room' | 'subject' }) {
  const router = useRouter()
  const qc = useQueryClient()
  const { toast } = useToast()
  const [busy, setBusy] = useState<string | null>(null)

  const { data } = useQuery({
    queryKey: ['invites'],
    queryFn: async () => {
      const res = await fetch('/api/invites')
      if (!res.ok) return { rooms: [], subjects: [] }
      return (await res.json()).data as { rooms: RoomInvite[]; subjects: SubjectInvite[] }
    },
    refetchInterval: 15000,
  })

  const respond = async (id: string, action: 'accept' | 'decline') => {
    setBusy(id)
    try {
      const res = await fetch(`/api/invites/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, action }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      qc.invalidateQueries({ queryKey: ['invites'] })
      if (action === 'accept') {
        if (json.data.roomId) router.push(`/compete/room/${json.data.roomId}`)
        if (json.data.subjectId) router.push(`/subjects/${json.data.subjectId}`)
      }
    } catch (err) {
      toast.error('Could not update invite', err instanceof Error ? err.message : 'Try again')
    } finally {
      setBusy(null)
    }
  }

  const items = kind === 'room' ? data?.rooms ?? [] : data?.subjects ?? []
  if (!items.length) return null

  return (
    <section aria-label={kind === 'room' ? 'Battle invites' : 'Collaboration invites'} className="mb-6 space-y-2">
      {kind === 'room'
        ? (items as RoomInvite[]).map((i) => (
            <div key={i.id} className="surface-card rounded-xl p-4 flex items-center gap-3 flex-wrap border border-allq-purple/30">
              <Swords className="h-5 w-5 text-allq-purple flex-shrink-0" aria-hidden />
              <p className="flex-1 min-w-[200px] text-sm text-slate-700">
                <strong className="text-slate-900">{i.inviterName || 'A friend'}</strong> invited you to{' '}
                <strong className="text-slate-900">{i.room.title}</strong> ({i.room.subjectTitle})
                {i.room.teamMode && i.team ? ` on Team ${i.team}` : ''}. {i.room.players}/{i.room.maxPlayers} players.
              </p>
              <Button size="sm" onClick={() => respond(i.id, 'accept')} disabled={busy === i.id}>
                <Check className="h-4 w-4" aria-hidden /> Join battle
              </Button>
              <Button size="sm" variant="ghost" onClick={() => respond(i.id, 'decline')} disabled={busy === i.id}>
                <X className="h-4 w-4" aria-hidden /> Decline
              </Button>
            </div>
          ))
        : (items as SubjectInvite[]).map((i) => (
            <div key={i.id} className="surface-card rounded-xl p-4 flex items-center gap-3 flex-wrap border border-allq-cyan/30">
              <GraduationCap className="h-5 w-5 text-cyan-700 flex-shrink-0" aria-hidden />
              <p className="flex-1 min-w-[200px] text-sm text-slate-700">
                <strong className="text-slate-900">{i.inviterName || 'Someone'}</strong> invited you to collaborate on{' '}
                <strong className="text-slate-900">{i.subject.title}</strong> as a {i.role.toLowerCase()}.
              </p>
              <Button size="sm" onClick={() => respond(i.id, 'accept')} disabled={busy === i.id}>
                <Check className="h-4 w-4" aria-hidden /> Accept
              </Button>
              <Button size="sm" variant="ghost" onClick={() => respond(i.id, 'decline')} disabled={busy === i.id}>
                <X className="h-4 w-4" aria-hidden /> Decline
              </Button>
            </div>
          ))}
    </section>
  )
}
