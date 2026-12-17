import Link from 'next/link'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { LIBRARY } from '@/lib/cyber/library'

export const metadata = { title: 'Free cyber security library' }

export default function CyberLibraryPage() {
  return (
    <div className="app-canvas px-5 py-7 lg:px-9 lg:py-9">
      <div className="max-w-4xl mx-auto">
        <Link href="/cyber" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink mb-5">
          <ArrowLeft className="h-4 w-4" /> Cyber Security course
        </Link>
        <div className="mb-8">
          <p className="label-eyebrow mb-2">Free library</p>
          <h1 className="display text-3xl sm:text-4xl mb-2">Free books, references and labs</h1>
          <p className="text-sm text-ink-secondary max-w-2xl">
            Every module in this course is our own writing, based on the free, openly licensed sources below. Each module credits the ones it used. Use this list to go further than the course.
          </p>
        </div>

        {LIBRARY.map((group) => (
          <section key={group.heading} className="mb-9" aria-labelledby={group.heading}>
            <h2 id={group.heading} className="text-lg font-bold text-ink">{group.heading}</h2>
            <p className="text-sm text-ink-muted mb-3">{group.intro}</p>
            <ul className="grid sm:grid-cols-2 gap-3">
              {group.items.map((item) => (
                <li key={item.title} className="surface-card p-5 flex flex-col">
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-bold text-ink hover:text-gold-700 inline-flex items-start gap-1.5">
                    {item.title} <ExternalLink className="h-3.5 w-3.5 mt-1 flex-shrink-0" aria-hidden />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                  <p className="text-xs text-ink-muted mt-0.5">{item.by}</p>
                  <p className="text-sm text-ink-secondary mt-2 flex-1">{item.what}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <span className="rounded-full bg-gold-50 border border-gold-200 px-2.5 py-0.5 text-[0.7rem] font-semibold text-gold-800">{item.licence}</span>
                    <span className="rounded-full bg-black/[0.04] px-2.5 py-0.5 text-[0.7rem] font-semibold text-ink-muted">{item.level}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
