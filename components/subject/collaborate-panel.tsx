'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/useToast'
import { useAuth } from '@/hooks/useAuth'
import { cn, formatRelativeTime } from '@/lib/utils'
import { GraduationCap, UserPlus, X, Send, Crown, BookOpen, Clock } from 'lucide-react'

type Role = 'OWNER' | 'TEACHER' | 'STUDENT'

interface Collaborator {
  id: string
  role: 'TEACHER' | 'STUDENT'
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED'
  user: { id: string; name: string | null; email?: string }
}

interface Note {
  id: string
  body: string
  createdAt: string
  author: { id: string; name: string | null }
}

const ROLE_HELP: Record<'TEACHER' | 'STUDENT', string> = {
  TEACHER: 'can add material, edit the subject and post in the discussion',
  STUDENT: 'can study, take quizzes and post in the discussion',
}

/** Invite teachers and students to a subject, and a shared discussion thread. */
export function CollaboratePanel({ subjectId, myRole }: { subjectId: string; myRole: Role }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const qc = useQueryClient()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'TEACHER' | 'STUDENT'>('TEACHER')
  const [note, setNote] = useState('')
  const [posting, setPosting] = useState(false)

  const { data: people } = useQuery({
    queryKey: ['collaborators', subjectId],
    queryFn: async () => (await (await fetch(`/api/subjects/${subjectId}/collaborators`)).json()).data as {
      owner: { id: string; name: string | null }
      collaborators: Collaborator[]
    },
  })

  const { data: notes } = useQuery({
    queryKey: ['subject-notes', subjectId],
    queryFn: async () => (await (await fetch(`/api/subjects/${subjectId}/notes`)).json()).data as Note[],
    refetchInterval: 15000,
  })

  const invite = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch(`/api/subjects/${subjectId}/collaborators`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role }),
    })
    const json = await res.json()
    if (!res.ok) return toast.error('Invite not sent', json.error)
    toast.success('Invite sent', `${json.data.name || 'They'} will see it in their notifications and on their Subjects page.`)
    setEmail('')
    qc.invalidateQueries({ queryKey: ['collaborators', subjectId] })
  }

  const remove = async (c: Collaborator) => {
    const res = await fetch(`/api/subjects/${subjectId}/collaborators/${c.id}`, { method: 'DELETE' })
    if (!res.ok) return toast.error('Could not remove', (await res.json()).error)
    if (c.user.id === user?.id) window.location.href = '/subjects'
    qc.invalidateQueries({ queryKey: ['collaborators', subjectId] })
  }

  const changeRole = async (c: Collaborator, newRole: 'TEACHER' | 'STUDENT') => {
    const res = await fetch(`/api/subjects/${subjectId}/collaborators/${c.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole }),
    })
    if (!res.ok) return toast.error('Could not change role', (await res.json()).error)
    qc.invalidateQueries({ queryKey: ['collaborators', subjectId] })
  }

  const post = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!note.trim()) return
    setPosting(true)
    const res = await fetch(`/api/subjects/${subjectId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: note }),
    })
    setPosting(false)
    if (!res.ok) return toast.error('Not posted', (await res.json()).error)
    setNote('')
    qc.invalidateQueries({ queryKey: ['subject-notes', subjectId] })
  }

  const collaborators = people?.collaborators ?? []
  const roleOf = (userId: string) =>
    userId === people?.owner.id ? 'Owner' : collaborators.find((c) => c.user.id === userId)?.role === 'TEACHER' ? 'Teacher' : 'Student'

  return (
    <div className="grid lg:grid-cols-5 gap-6">
      <section aria-labelledby="people-h" className="lg:col-span-2">
        <h2 id="people-h" className="text-sm font-bold text-ink mb-4">People on this subject</h2>
        <ul className="space-y-2 mb-5">
          {people?.owner && (
            <li className="surface-card rounded-xl p-3 flex items-center gap-3">
              <Crown className="h-4 w-4 text-gold-700" aria-hidden />
              <span className="flex-1 text-sm font-semibold text-ink">{people.owner.name || 'Owner'}{people.owner.id === user?.id && ' (You)'}</span>
              <span className="text-xs text-ink-muted">Owner</span>
            </li>
          )}
          {collaborators.map((c) => (
            <li key={c.id} className="surface-card rounded-xl p-3 flex items-center gap-3 flex-wrap">
              {c.role === 'TEACHER'
                ? <GraduationCap className="h-4 w-4 text-cyan-700" aria-hidden />
                : <BookOpen className="h-4 w-4 text-allq-purple" aria-hidden />}
              <div className="flex-1 min-w-[120px]">
                <p className="text-sm font-semibold text-ink">{c.user.name || c.user.email || 'Invited user'}{c.user.id === user?.id && ' (You)'}</p>
                {c.status === 'PENDING' && <p className="text-xs text-ink-muted flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden /> Invite pending</p>}
              </div>
              {myRole === 'OWNER' ? (
                <>
                  <label className="sr-only" htmlFor={`role-${c.id}`}>Role for {c.user.name}</label>
                  <select
                    id={`role-${c.id}`}
                    value={c.role}
                    onChange={(e) => changeRole(c, e.target.value as 'TEACHER' | 'STUDENT')}
                    className="input-light rounded-lg px-2 py-1 text-xs"
                  >
                    <option value="TEACHER">Teacher</option>
                    <option value="STUDENT">Student</option>
                  </select>
                  <Button size="icon-sm" variant="ghost" onClick={() => remove(c)} aria-label={`Remove ${c.user.name || 'collaborator'}`}>
                    <X className="h-4 w-4" aria-hidden />
                  </Button>
                </>
              ) : (
                <span className="text-xs text-ink-muted">{c.role === 'TEACHER' ? 'Teacher' : 'Student'}</span>
              )}
              {myRole !== 'OWNER' && c.user.id === user?.id && (
                <Button size="sm" variant="ghost" onClick={() => remove(c)}>Leave</Button>
              )}
            </li>
          ))}
        </ul>

        {myRole === 'OWNER' && (
          <form onSubmit={invite} className="surface-card rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2"><UserPlus className="h-4 w-4" aria-hidden /> Invite a teacher or student</h3>
            <div>
              <label htmlFor="collab-email" className="block text-xs font-semibold text-ink mb-1">Their AIIQ email</label>
              <input
                id="collab-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teacher@school.ac.uk"
                className="input-light w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <fieldset>
              <legend className="block text-xs font-semibold text-ink mb-1">Role</legend>
              <div className="flex gap-2">
                {(['TEACHER', 'STUDENT'] as const).map((r) => (
                  <label key={r} className={cn('flex-1 text-center rounded-lg border px-2 py-1.5 text-xs font-semibold cursor-pointer', role === r ? 'border-gold-deep bg-gold-50 text-ink' : 'border-line-warm text-ink-muted')}>
                    <input type="radio" name="collab-role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
                    {r === 'TEACHER' ? 'Teacher' : 'Student'}
                  </label>
                ))}
              </div>
              <p className="text-xs text-ink-muted mt-1.5">A {role.toLowerCase()} {ROLE_HELP[role]}.</p>
            </fieldset>
            <Button type="submit" size="sm" className="w-full" disabled={!email}>Send invite</Button>
          </form>
        )}
      </section>

      <section aria-labelledby="discussion-h" className="lg:col-span-3">
        <h2 id="discussion-h" className="text-sm font-bold text-ink mb-4">Discussion</h2>
        <form onSubmit={post} className="mb-4">
          <label htmlFor="note" className="sr-only">Write a note</label>
          <textarea
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder={myRole === 'STUDENT' ? 'Ask your teacher a question…' : 'Share feedback, set reading, or answer a question…'}
            className="input-light w-full rounded-xl px-4 py-3 text-sm mb-2"
          />
          <Button type="submit" size="sm" disabled={posting || !note.trim()}>
            <Send className="h-4 w-4" aria-hidden /> Post
          </Button>
        </form>
        <ul className="space-y-3" aria-live="polite">
          {(notes ?? []).map((n) => (
            <li key={n.id} className="surface-card rounded-xl p-4">
              <p className="text-xs text-ink-muted mb-1">
                <strong className="text-ink">{n.author.name || 'Someone'}</strong> · {roleOf(n.author.id)} · {formatRelativeTime(n.createdAt)}
              </p>
              <p className="text-sm text-ink-secondary whitespace-pre-wrap">{n.body}</p>
            </li>
          ))}
          {notes && notes.length === 0 && (
            <li className="text-sm text-ink-muted">No messages yet. Start the conversation with your teacher or class.</li>
          )}
        </ul>
      </section>
    </div>
  )
}
