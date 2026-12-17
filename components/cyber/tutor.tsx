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

export function CyberTutor({ slug, title }: { slug?: string; title?: string }) {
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
    <section className="surface-card overflow-hidden" aria-labelledby="cyber-tutor-title">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center gap-3 p-4 sm:p-5 text-left hover:bg-black/[0.02]"
      >
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gold-100 text-gold-800">
          <Sparkles className="h-5 w-5" aria-hidden />
        </span>
        <span className="flex-1 min-w-0">
          <span id="cyber-tutor-title" className="block font-bold text-ink">Ask the AI tutor</span>
          <span className="block text-xs text-ink-muted">
            {title ? `Questions about “${title}”, or anything in cyber security` : 'Ask anything about cyber security'} · powered by Gemini, with ChatGPT as backup
          </span>
        </span>
        <ChevronDown className={cn('h-5 w-5 text-ink-muted transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div className="border-t border-line-warm p-4 sm:p-5 space-y-4">
          {status.isLoading && <p className="text-sm text-ink-muted flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Connecting…</p>}
          {unavailable && (
            <p className="rounded-xl bg-gold-50 border border-gold-200 p-3 text-sm text-ink-secondary">
              The AI tutor is not switched on yet. It starts working as soon as the site owner adds a Gemini (or OpenAI) API key. Everything else in the course works without it.
            </p>
          )}

          {messages.length === 0 && !unavailable && (
            <div className="flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button key={q} onClick={() => send(q)} disabled={busy || !status.data?.available} className="rounded-full border border-line-warm bg-white px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:border-gold-300 disabled:opacity-50">
                  {q}
                </button>
              ))}
            </div>
          )}

          {messages.length > 0 && (
            <div className="max-h-[28rem] overflow-y-auto space-y-3 pr-1" aria-live="polite">
              {messages.map((m, i) => (
                <div key={i} className={cn('flex gap-2', m.role === 'user' && 'justify-end')}>
                  {m.role === 'assistant' && <Bot className="h-5 w-5 flex-shrink-0 mt-1 text-gold-deep" aria-hidden />}
                  <div className={cn('rounded-2xl px-4 py-2.5 text-sm leading-relaxed max-w-[85%]', m.role === 'user' ? 'bg-gold-100 text-ink' : 'bg-black/[0.04] text-ink-secondary')}>
                    <span className="sr-only">{m.role === 'user' ? 'You: ' : 'Tutor: '}</span>
                    {m.role === 'assistant' ? <Rich text={m.content} /> : m.content}
                  </div>
                </div>
              ))}
              {busy && <p className="flex items-center gap-2 text-sm text-ink-muted"><Loader2 className="h-4 w-4 animate-spin" /> Thinking…</p>}
              <div ref={endRef} />
            </div>
          )}

          {error && <p role="alert" className="text-sm text-danger">{error}</p>}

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
                className="flex-1 h-11 rounded-xl border border-line-warm bg-white px-3 text-sm"
                autoComplete="off"
              />
              <button type="submit" disabled={busy || !input.trim()} className="btn-grad text-white rounded-xl px-4 h-11 text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-60">
                <Send className="h-4 w-4" aria-hidden /> Ask
              </button>
            </form>
          )}
          <p className="text-[0.7rem] text-ink-faint">AI can make mistakes. Check important facts against the module and its sources. Never share passwords or card details.</p>
        </div>
      )}
    </section>
  )
}
