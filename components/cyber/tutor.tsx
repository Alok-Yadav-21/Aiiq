'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bot, ChevronDown, Loader2, Send, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

type Msg = { role: 'user' | 'assistant'; content: string }

const QUICK = [
  'Explain this module simply, like I am new to it',
  'Give me a real-world example',
  'Quiz me with one question at a time',
  'Go deeper: what would a professional need to know?',
  'How is this used in a cyber security job?',
]

/** Minimal, safe formatting: paragraphs, "- " bullets and **bold**. No HTML is injected. */
function Rich({ text }: { text: string }) {
  const bold = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? <strong key={i} className="text-ink">{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
    )
  const blocks = text.split(/\n{2,}/)
  return (
    <div className="space-y-2">
      {blocks.map((block, i) => {
        const lines = block.split('\n').filter(Boolean)
        if (lines.length && lines.every((l) => /^\s*([-*•]|\d+\.)\s+/.test(l))) {
          return (
            <ul key={i} className="list-disc pl-5 space-y-1">
              {lines.map((l, j) => <li key={j}>{bold(l.replace(/^\s*([-*•]|\d+\.)\s+/, ''))}</li>)}
            </ul>
          )
        }
        return <p key={i}>{lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{bold(l.replace(/^#+\s*/, ''))}</Fragment>)}</p>
      })}
    </div>
  )
}

export function CyberTutor({ slug, title, tone = 'light' }: { slug?: string; title?: string; tone?: 'light' | 'dark' }) {
  const d = tone === 'dark'
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

  const status = useQuery({
    queryKey: ['cyber', 'tutor-status'],
    queryFn: async () => {
      const res = await fetch('/api/cyber/tutor')
      const json = await res.json()
      return (json?.data ?? { available: false, providers: [] }) as { available: boolean; providers: string[] }
    },
    enabled: open,
    staleTime: 5 * 60_000,
  })

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, busy])

  async function send(text: string) {
    const content = text.trim()
    if (!content || busy) return
    const next = [...messages, { role: 'user' as const, content }]
    setMessages(next)
    setInput('')
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/cyber/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, messages: next.slice(-12) }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.success) throw new Error(json?.error || 'The tutor could not answer.')
      setMessages([...next, { role: 'assistant', content: json.data.reply }])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const unavailable = status.data && !status.data.available

  return (
    <section className={cn('overflow-hidden', d ? 'arena cyber-arena rounded-3xl' : 'surface-card')} aria-labelledby="cyber-tutor-title">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={cn('w-full flex items-center gap-3 p-4 sm:p-5 text-left', d ? 'hover:bg-white/5' : 'hover:bg-black/[0.02]')}
      >
        <span className={cn('flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl', d ? 'bg-[#38e1d0]/15 text-[#6ff0e3]' : 'bg-gold-100 text-gold-800')}>
          <Sparkles className="h-5 w-5" aria-hidden />
        </span>
        <span className="flex-1 min-w-0">
          <span id="cyber-tutor-title" className={cn('block font-bold', d ? 'text-white' : 'text-ink')}>{d ? 'Ask the AI tutor (your mission guide)' : 'Ask the AI tutor'}</span>
          <span className={cn('block text-xs', d ? 'cyber-muted' : 'text-ink-muted')}>
            {title ? `Questions about “${title}”, or anything in cyber security` : 'Ask anything about cyber security'} · powered by Gemini, with ChatGPT as backup
          </span>
        </span>
        <ChevronDown className={cn('h-5 w-5 transition-transform', d ? 'cyber-muted' : 'text-ink-muted', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div className={cn('border-t p-4 sm:p-5 space-y-4', d ? 'border-white/10' : 'border-line-warm')}>
          {status.isLoading && <p className={cn('text-sm flex items-center gap-2', d ? 'cyber-muted' : 'text-ink-muted')}><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Connecting…</p>}
          {unavailable && (
            <p className={cn('rounded-xl p-3 text-sm', d ? 'cyber-glass cyber-muted' : 'bg-gold-50 border border-gold-200 text-ink-secondary')}>
              The AI tutor is not switched on yet. It starts working as soon as the site owner adds a Gemini (or OpenAI) API key. Everything else in the course works without it.
            </p>
          )}

          {messages.length === 0 && !unavailable && (
            <div className="flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button key={q} onClick={() => send(q)} disabled={busy || !status.data?.available} className={cn('rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-50', d ? 'arena-chip hover:bg-white/15' : 'border border-line-warm bg-white text-ink-secondary hover:border-gold-300')}>
                  {q}
                </button>
              ))}
            </div>
          )}

          {messages.length > 0 && (
            <div className="max-h-[28rem] overflow-y-auto space-y-3 pr-1" aria-live="polite">
              {messages.map((m, i) => (
                <div key={i} className={cn('flex gap-2', m.role === 'user' && 'justify-end')}>
                  {m.role === 'assistant' && <Bot className={cn('h-5 w-5 flex-shrink-0 mt-1', d ? 'cyber-text' : 'text-gold-deep')} aria-hidden />}
                  <div className={cn('rounded-2xl px-4 py-2.5 text-sm leading-relaxed max-w-[85%]', m.role === 'user' ? (d ? 'bg-[#f1dcb9] text-[#1a120b]' : 'bg-gold-100 text-ink') : d ? 'bg-white/[0.07] text-[#eaf7f6]' : 'bg-black/[0.04] text-ink-secondary')}>
                    <span className="sr-only">{m.role === 'user' ? 'You: ' : 'Tutor: '}</span>
                    {m.role === 'assistant' ? <Rich text={m.content} /> : m.content}
                  </div>
                </div>
              ))}
              {busy && <p className={cn('flex items-center gap-2 text-sm', d ? 'cyber-muted' : 'text-ink-muted')}><Loader2 className="h-4 w-4 animate-spin" /> Thinking…</p>}
              <div ref={endRef} />
            </div>
          )}

          {error && <p role="alert" className={cn('text-sm', d ? 'text-[#ff9b9b]' : 'text-danger')}>{error}</p>}

          {!unavailable && (
            <form
              onSubmit={(e) => { e.preventDefault(); send(input) }}
              className="flex gap-2"
            >
              <label htmlFor="tutor-input" className="sr-only">Your question</label>
              <input
                id="tutor-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={2000}
                placeholder="Ask a question…"
                className={cn('flex-1 h-11 rounded-xl px-3 text-sm', d ? 'bg-white/[0.07] border border-white/15 text-white placeholder:text-white/40' : 'border border-line-warm bg-white')}
                autoComplete="off"
              />
              <button type="submit" disabled={busy || !input.trim()} className={cn('rounded-xl px-4 h-11 text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-60', d ? 'arena-btn-gold' : 'btn-grad text-white')}>
                <Send className="h-4 w-4" aria-hidden /> Ask
              </button>
            </form>
          )}
          <p className={cn('text-[0.7rem]', d ? 'cyber-faint' : 'text-ink-faint')}>AI can make mistakes. Check important facts against the module and its sources. Never share passwords or card details.</p>
        </div>
      )}
    </section>
  )
}
