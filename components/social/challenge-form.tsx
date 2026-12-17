'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { Swords, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/useToast'
import { BUILTIN_SUBJECTS } from '@/lib/builtin-subjects'

/** Send a 1-on-1 challenge to anyone with an AIIQ account, by email. */
export function ChallengeForm() {
  const { toast } = useToast()
  const qc = useQueryClient()
  const [email, setEmail] = useState('')
  const [subjectId, setSubjectId] = useState<string>(BUILTIN_SUBJECTS[0].id)
  const [sending, setSending] = useState(false)

  const { data: subjects } = useQuery({
    queryKey: ['subjects-for-duel-mine'],
    queryFn: async () => {
      const lists = await Promise.all(
        ['mine=true', 'shared=true'].map((q) => fetch(`/api/subjects?${q}&perPage=50`).then((r) => r.json()))
      )
      const all = lists.flatMap((j) => j.data?.items || []) as { id: string; title: string }[]
      return all.filter((s, i) => all.findIndex((x) => x.id === s.id) === i)
    },
  })

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setSending(true)
    try {
      const res = await fetch('/api/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, subjectId }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success('Challenge sent', `${json.data?.receiver?.name || 'They'} can accept within 24 hours. Play now appears here when they do.`)
      setEmail('')
      qc.invalidateQueries({ queryKey: ['challenges'] })
    } catch (err) {
      toast.error('Could not send challenge', err instanceof Error ? err.message : 'Try again')
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={send} className="surface-card rounded-2xl p-5 mb-8" aria-labelledby="duel-heading">
      <h2 id="duel-heading" className="text-lg font-black text-slate-900 flex items-center gap-2 mb-1">
        <Swords className="h-5 w-5 text-allq-purple" aria-hidden /> Challenge someone 1-on-1
      </h2>
      <p className="text-sm text-slate-500 mb-4">
        They get a notification. When they accept, you both land in a private duel room: same questions, same clock, highest score wins.
      </p>
      <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
        <div>
          <label htmlFor="duel-email" className="block text-sm font-semibold text-slate-900 mb-1.5">Their email</label>
          <div className="relative">
            <Mail className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              id="duel-email"
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="friend@example.com"
              className="input-light w-full rounded-xl pl-9 pr-4 py-2.5"
            />
          </div>
        </div>
        <div>
          <label htmlFor="duel-subject-pick" className="block text-sm font-semibold text-slate-900 mb-1.5">Subject</label>
          <select
            id="duel-subject-pick"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="input-light w-full rounded-xl px-4 py-2.5 text-sm"
          >
            <optgroup label="Ready-made">
              {BUILTIN_SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </optgroup>
            {!!subjects?.length && (
              <optgroup label="Your subjects">
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
              </optgroup>
            )}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 mt-4">
        <Button type="submit" loading={sending} disabled={sending || !email}>
          <Swords className="h-4 w-4" aria-hidden /> Send challenge
        </Button>
        <span className="text-xs text-slate-500">
          Or pick someone from your <Link href="/friends" className="underline">Friends</Link>.
        </span>
      </div>
    </form>
  )
}
