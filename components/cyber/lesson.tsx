'use client'

import { Lightbulb, User, CheckCircle2 } from 'lucide-react'
import type { CyberModule, LessonBlock } from '@/lib/cyber/course'

function Block({ block }: { block: LessonBlock }) {
  switch (block.type) {
    case 'p':
      return <p className="text-[0.9375rem] leading-relaxed text-ink-secondary">{block.text}</p>
    case 'list':
      return (
        <ul className="space-y-2 pl-5 list-disc marker:text-gold-500">
          {block.items.map((item) => (
            <li key={item} className="text-[0.9375rem] leading-relaxed text-ink-secondary">{item}</li>
          ))}
        </ul>
      )
    case 'tip':
      return (
        <div className="flex gap-3 rounded-xl border border-gold-200 bg-gold-50 p-4">
          <Lightbulb className="h-4 w-4 flex-shrink-0 mt-0.5 text-gold-deep" aria-hidden />
          <p className="text-sm leading-relaxed text-ink-secondary"><span className="sr-only">Tip: </span>{block.text}</p>
        </div>
      )
    case 'example':
      return (
        <div className="rounded-xl border border-line-warm bg-white p-4">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-ink-muted mb-2">
            <User className="h-3.5 w-3.5" aria-hidden /> Real-life example · {block.title}
          </p>
          <p className="text-sm leading-relaxed text-ink-secondary">{block.text}</p>
        </div>
      )
  }
}

export function Lesson({ module, done, saving, onComplete }: { module: CyberModule; done: boolean; saving: boolean; onComplete: () => void }) {
  return (
    <article className="space-y-6">
      <div className="surface-card p-5 sm:p-6">
        <h2 className="text-sm font-bold text-ink mb-3">By the end of this module you will be able to</h2>
        <ul className="space-y-1.5">
          {module.objectives.map((o) => (
            <li key={o} className="flex gap-2 text-sm text-ink-secondary">
              <CheckCircle2 className="h-4 w-4 flex-shrink-0 mt-0.5 text-gold-deep" aria-hidden /> {o}
            </li>
          ))}
        </ul>
      </div>

      {module.sections.map((s, i) => (
        <section key={s.heading} className="surface-card p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold text-ink">
            <span className="text-gold-deep mr-1.5">{i + 1}.</span>{s.heading}
          </h2>
          {s.blocks.map((b, j) => <Block key={j} block={b} />)}
        </section>
      ))}

      <section className="surface-card p-5 sm:p-6">
        <h2 className="text-lg font-bold text-ink mb-3">Key takeaways</h2>
        <ul className="space-y-2 pl-5 list-disc marker:text-gold-500">
          {module.takeaways.map((t) => <li key={t} className="text-[0.9375rem] text-ink-secondary">{t}</li>)}
        </ul>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">Based on</p>
        <ul className="mt-1 space-y-0.5">
          {module.sources.map((s) => <li key={s} className="text-xs text-ink-muted">{s}</li>)}
        </ul>
      </section>

      <div className="flex justify-end">
        <button
          onClick={onComplete}
          disabled={saving}
          className="btn-grad text-white rounded-xl px-5 h-11 text-sm font-semibold disabled:opacity-60"
        >
          {done ? 'Continue to flashcards' : 'I have read this lesson'}
        </button>
      </div>
    </article>
  )
}
