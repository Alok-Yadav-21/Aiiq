'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Swords, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/useToast'
import { BUILTIN_SUBJECTS } from '@/lib/builtin-subjects'
import { whatsappUrl, inviteMessage } from '@/lib/share'

/** Send a 1-on-1 challenge to anyone with an AIIQ account, by email. */
export function ChallengeForm() {
  const { toast } = useToast()
  const qc = useQueryClient()
  const [email, setEmail] = useState('')
  const [subjectId, setSubjectId] = useState<string>(BUILTIN_SUBJECTS[0].id)
  const [sending, setSending] = useState(false)
  const [linking, setLinking] = useState(false)
  const router = useRouter()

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

  // WhatsApp (or any app): make a private 2-player room and share its link.
  // Works for people without an account too: the link takes them through sign-up into the room.
  const inviteByLink = async () => {
    // Open the window now, while we still have the click, so pop-up blockers allow it.
    const win = window.open('', '_blank')
    setLinking(true)
    try {
      const title = BUILTIN_SUBJECTS.find((b) => b.id === subjectId)?.title
        ?? subjects?.find((x) => x.id === subjectId)?.title ?? 'Quiz'
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subjectId, title: `1-on-1: ${title}`.slice(0, 100), maxPlayers: 2, questionCount: 10, timeLimitSeconds: 200, isPrivate: true }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      const room = json.data as { id: string; inviteCode: string }
      const link = `${window.location.origin}/compete/room/${room.id}?code=${room.inviteCode}`
      const url = whatsappUrl(inviteMessage(title, room.inviteCode, link, true))
      if (win) win.location.href = url
      else window.location.href = url
      toast.success('Duel room ready', 'Send the message on WhatsApp. Start the battle when they join.')
      router.push(`/compete/room/${room.id}`)
    } catch (err) {
      win?.close()
      toast.error('Could not create the duel', err instanceof Error ? err.message : 'Try again')
    } finally {
      setLinking(false)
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
          <label htmlFor="duel-email" className="block text-sm font-semibold text-slate-900 mb-1.5">Their email (if they use AIIQ)</label>
          <div className="relative">
            <Mail className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              id="duel-email"
              type="email"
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
        <Button type="button" variant="secondary" onClick={inviteByLink} loading={linking} disabled={linking}>
          <WhatsAppIcon /> Invite on WhatsApp
        </Button>
        <span className="text-xs text-slate-500 basis-full">
          WhatsApp works even if they don&apos;t have an account yet: the link signs them up and drops them into your duel.
        </span>
        <span className="text-xs text-slate-500">
          Or pick someone from your <Link href="/friends" className="underline">Friends</Link>.
        </span>
      </div>
    </form>
  )
}

export function WhatsAppIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="#25D366">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.5-.3Z" />
    </svg>
  )
}
