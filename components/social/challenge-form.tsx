'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Swords, Mail, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { arenaBtn, WhatsAppIcon } from '@/components/compete/ui'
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

  const subjectSelect = (id: string) => (
    <select
      id={id}
      value={subjectId}
      onChange={(e) => setSubjectId(e.target.value)}
      className="input-light w-full rounded-xl px-4 py-3 text-sm min-h-[48px]"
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
  )

  return (
    <section aria-labelledby="duel-heading" className="mb-8">
      <h2 id="duel-heading" className="sr-only">Start a 1-on-1 duel</h2>
      <div className="surface-card rounded-3xl p-4 sm:p-5 mb-4">
        <label htmlFor="duel-subject-pick" className="block text-sm font-bold text-ink mb-1.5">1. Pick the subject</label>
        {subjectSelect('duel-subject-pick')}
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="arena rounded-3xl p-5 sm:p-6 flex flex-col">
          <p className="arena-chip mb-3 self-start">Anyone, even without an account</p>
          <h3 className="text-xl font-black">2. Invite on WhatsApp</h3>
          <p className="arena-muted text-sm mt-1 mb-5">
            We make a private duel room and open WhatsApp with the link. They tap it, sign up if they&apos;re new, and land in your room.
          </p>
          <button type="button" onClick={inviteByLink} disabled={linking} className={cn(arenaBtn('wa', 'lg'), 'mt-auto w-full')}>
            {linking ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <WhatsAppIcon className="h-5 w-5" />} Invite on WhatsApp
          </button>
        </div>
        <form onSubmit={send} className="surface-card rounded-3xl p-5 sm:p-6 flex flex-col">
          <p className="label-eyebrow mb-3">Already on AIIQ</p>
          <h3 className="text-xl font-black text-ink">2. Or challenge by email</h3>
          <p className="text-sm text-ink-muted mt-1 mb-4">They get a notification and press Accept. You&apos;ll see Play now here.</p>
          <label htmlFor="duel-email" className="block text-sm font-bold text-ink mb-1.5">Their email</label>
          <div className="relative mb-4">
            <Mail className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              id="duel-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="friend@example.com"
              className="input-light w-full rounded-xl pl-9 pr-4 py-3 min-h-[48px]"
            />
          </div>
          <Button type="submit" size="lg" className="mt-auto w-full" loading={sending} disabled={sending || !email}>
            <Swords className="h-4 w-4" aria-hidden /> Send challenge
          </Button>
          <p className="text-xs text-ink-muted mt-3 text-center">
            Or pick someone from your <Link href="/friends" className="underline">Friends</Link>.
          </p>
        </form>
      </div>
    </section>
  )
}

export { WhatsAppIcon }
