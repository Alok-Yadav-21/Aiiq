'use client'

import { PageHero3D } from '@/components/three/page-hero'
import { BUILTIN_SUBJECTS } from '@/lib/builtin-subjects'
import { useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { PendingInvites } from '@/components/social/pending-invites'
import { UserPlus, Users, Swords, Check, X, Clock, Lock } from 'lucide-react'

interface Friend {
  friendshipId: string
  id: string
  name: string | null
  image: string | null
  eloRating: number
}

function Avatar({ name }: { name: string | null }) {
  return (
    <div aria-hidden className="h-10 w-10 rounded-xl bg-gradient-to-br from-allq-purple to-allq-cyan flex items-center justify-center text-white font-bold flex-shrink-0">
      {(name || 'U')[0].toUpperCase()}
    </div>
  )
}

export default function FriendsPage() {
  const { isStarter } = useAuth()
  const { toast } = useToast()
  const qc = useQueryClient()
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [challengeFor, setChallengeFor] = useState<Friend | null>(null)
  const [subjectId, setSubjectId] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['friends'],
    queryFn: async () => {
      const res = await fetch('/api/friends')
      const json = await res.json()
      return json.data as { friends: Friend[]; incoming: Friend[]; outgoing: Friend[] }
    },
    refetchInterval: 15000,
  })

  const { data: subjects } = useQuery({
    queryKey: ['subjects-for-duel'],
    enabled: !!challengeFor,
    queryFn: async () => {
      const [pub, mine] = await Promise.all([
        fetch('/api/subjects?perPage=50').then((r) => r.json()),
        fetch('/api/subjects?mine=true&perPage=50').then((r) => r.json()),
      ])
      const all = [...(mine.data?.items || []), ...(pub.data?.items || [])] as { id: string; title: string }[]
      return all.filter((s, i) => all.findIndex((x) => x.id === s.id) === i)
    },
  })

  const refresh = () => qc.invalidateQueries({ queryKey: ['friends'] })

  const sendRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    setSending(true)
    try {
      const res = await fetch('/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success(json.data.status === 'ACCEPTED' ? `You're now friends with ${json.data.name || 'them'}` : 'Friend request sent')
      setEmail('')
      refresh()
    } catch (err) {
      toast.error('Could not send request', err instanceof Error ? err.message : 'Try again')
    } finally {
      setSending(false)
    }
  }

  const act = async (id: string, method: 'PATCH' | 'DELETE') => {
    const res = await fetch(`/api/friends/${id}`, { method })
    if (!res.ok) toast.error('Something went wrong', (await res.json()).error)
    refresh()
  }

  const sendChallenge = async () => {
    if (!challengeFor) return
    const res = await fetch('/api/challenges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receiverId: challengeFor.id, subjectId: subjectId || undefined }),
    })
    const json = await res.json()
    if (!res.ok) return toast.error('Could not send challenge', json.error)
    toast.success('Challenge sent', `${challengeFor.name || 'Your friend'} has 24 hours to accept.`)
    setChallengeFor(null)
    setSubjectId('')
  }

  const friends = data?.friends ?? []
  const incoming = data?.incoming ?? []
  const outgoing = data?.outgoing ?? []

  return (
    <div className="px-5 py-7 lg:px-9 lg:py-9 max-w-3xl mx-auto">
      <PageHero3D
        scene="network"
        compact
        eyebrow={<><Users className="h-3.5 w-3.5" aria-hidden /> Your squad</>}
        title="Friends"
        subtitle="Add friends by email, then invite them to quiz battles, put them on your team, or challenge them to a duel."
      />

      <PendingInvites kind="room" />

      <form onSubmit={sendRequest} className="surface-card rounded-2xl p-5 mb-6 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[220px]">
          <label htmlFor="friend-email" className="block text-sm font-semibold text-slate-900 mb-1.5">Add a friend</label>
          <input
            id="friend-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="their.email@example.com"
            autoComplete="email"
            className="input-light w-full rounded-xl px-4 py-2.5 text-sm"
          />
        </div>
        <Button type="submit" disabled={sending || !email}>
          <UserPlus className="h-4 w-4" aria-hidden /> Send request
        </Button>
      </form>

      {incoming.length > 0 && (
        <section aria-labelledby="incoming-h" className="mb-6">
          <h2 id="incoming-h" className="text-lg font-bold text-slate-900 mb-3">Requests for you ({incoming.length})</h2>
          <ul className="space-y-2">
            {incoming.map((f) => (
              <li key={f.friendshipId} className="surface-card rounded-xl p-4 flex items-center gap-3 flex-wrap">
                <Avatar name={f.name} />
                <p className="flex-1 font-semibold text-slate-900">{f.name || 'Anonymous'}</p>
                <Button size="sm" onClick={() => act(f.friendshipId, 'PATCH')}><Check className="h-4 w-4" aria-hidden /> Accept</Button>
                <Button size="sm" variant="ghost" onClick={() => act(f.friendshipId, 'DELETE')}><X className="h-4 w-4" aria-hidden /> Decline</Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="friends-h" className="mb-6">
        <h2 id="friends-h" className="text-lg font-bold text-slate-900 mb-3">Your friends ({friends.length})</h2>
        {isLoading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : friends.length === 0 ? (
          <p className="text-sm text-slate-500">No friends yet. Add someone by email above.</p>
        ) : (
          <ul className="space-y-2">
            {friends.map((f) => (
              <li key={f.friendshipId} className="surface-card rounded-xl p-4 flex items-center gap-3 flex-wrap">
                <Avatar name={f.name} />
                <div className="flex-1 min-w-[120px]">
                  <p className="font-semibold text-slate-900">{f.name || 'Anonymous'}</p>
                  <p className="text-xs text-slate-500">ELO {f.eloRating}</p>
                </div>
                {isStarter ? (
                  <Button size="sm" variant="secondary" onClick={() => setChallengeFor(f)}>
                    <Swords className="h-4 w-4" aria-hidden /> Challenge
                  </Button>
                ) : (
                  <Link href="/pricing" className="text-xs text-slate-500 flex items-center gap-1"><Lock className="h-3 w-3" aria-hidden /> Starter to battle</Link>
                )}
                <Button size="sm" variant="ghost" onClick={() => act(f.friendshipId, 'DELETE')} aria-label={`Remove ${f.name || 'friend'}`}>
                  <X className="h-4 w-4" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-slate-500 mt-3">
          To invite friends into a battle room or onto your team, open the room from <Link href="/compete" className="underline">Compete</Link> and use “Invite friends”.
        </p>
      </section>

      {outgoing.length > 0 && (
        <section aria-labelledby="outgoing-h">
          <h2 id="outgoing-h" className="text-lg font-bold text-slate-900 mb-3">Waiting for reply</h2>
          <ul className="space-y-2">
            {outgoing.map((f) => (
              <li key={f.friendshipId} className="surface-card rounded-xl p-3 flex items-center gap-3">
                <Clock className="h-4 w-4 text-slate-400" aria-hidden />
                <p className="flex-1 text-sm text-slate-700">{f.name || 'Anonymous'}</p>
                <Button size="sm" variant="ghost" onClick={() => act(f.friendshipId, 'DELETE')}>Cancel</Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Modal
        open={!!challengeFor}
        onOpenChange={(o) => !o && setChallengeFor(null)}
        title={`Challenge ${challengeFor?.name || 'friend'}`}
        description="When they accept, a private 1-on-1 battle room opens for you both."
      >
        <label htmlFor="duel-subject" className="block text-sm font-semibold text-slate-900 mb-1.5">Subject</label>
        <select
          id="duel-subject"
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="input-light w-full rounded-xl px-4 py-2.5 text-sm mb-4"
        >
          <option value="">Any subject (General knowledge)</option>
          {BUILTIN_SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          {(subjects || []).map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setChallengeFor(null)}>Cancel</Button>
          <Button className="flex-1" onClick={sendChallenge}><Swords className="h-4 w-4" aria-hidden /> Send challenge</Button>
        </div>
      </Modal>
    </div>
  )
}
