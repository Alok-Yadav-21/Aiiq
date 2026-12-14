'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import type { Flashcard } from '@/lib/cyber/course'
import { cn } from '@/lib/utils'

export function Flashcards({ cards, done, onComplete }: { cards: Flashcard[]; done: boolean; onComplete: () => void }) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [seen, setSeen] = useState<Set<number>>(new Set())
  const card = cards[index]
  const allSeen = seen.size === cards.length

  function flip() {
    setFlipped((f) => !f)
    setSeen((s) => new Set(s).add(index))
  }
  function go(delta: number) {
    setIndex((i) => (i + delta + cards.length) % cards.length)
    setFlipped(false)
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-secondary">
        Tap a card to flip it. Turn over every card to finish this step. ({seen.size}/{cards.length} seen)
      </p>
      <button
        onClick={flip}
        aria-live="polite"
        aria-label={flipped ? `Answer: ${card.back}. Tap to see the question.` : `Question: ${card.front}. Tap to see the answer.`}
        className={cn(
          'surface-card w-full min-h-[220px] p-8 flex flex-col items-center justify-center text-center transition-colors',
          flipped ? 'bg-gold-50 border-gold-200' : 'hover:border-gold-300',
        )}
      >
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted mb-3">
          {flipped ? 'Answer' : 'Question'} · {index + 1} of {cards.length}
        </span>
        <span className={cn('text-ink', flipped ? 'text-base leading-relaxed' : 'text-xl font-bold')}>
          {flipped ? card.back : card.front}
        </span>
        <span className="mt-4 inline-flex items-center gap-1 text-xs text-ink-faint">
          <RotateCcw className="h-3 w-3" aria-hidden /> Tap to flip
        </span>
      </button>
      <div className="flex items-center justify-between gap-3">
        <button onClick={() => go(-1)} className="inline-flex items-center gap-1 rounded-xl border border-line-warm bg-white px-4 h-10 text-sm font-semibold text-ink-secondary hover:border-gold-300">
          <ChevronLeft className="h-4 w-4" /> Previous
        </button>
        {(allSeen || done) && (
          <button onClick={onComplete} className="btn-grad text-white rounded-xl px-5 h-10 text-sm font-semibold">
            {done ? 'Continue to activity' : 'Done with flashcards'}
          </button>
        )}
        <button onClick={() => go(1)} className="inline-flex items-center gap-1 rounded-xl border border-line-warm bg-white px-4 h-10 text-sm font-semibold text-ink-secondary hover:border-gold-300">
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
