import Link from 'next/link'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { LIBRARY } from '@/lib/cyber/library'
import { PageHero3D } from '@/components/three/page-hero'

export const metadata = { title: 'Free cyber security library' }

export default function CyberLibraryPage() {
  return (
    <div className="cyber-canvas px-4 py-6 sm:px-5 lg:px-9 lg:py-9">
      <div className="max-w-5xl mx-auto">
        <Link href="/cyber" className="arena-focus inline-flex items-center gap-1 text-sm font-semibold cyber-muted hover:text-white mb-4 rounded-lg">
          <ArrowLeft className="h-4 w-4" aria-hidden /> World map
        </Link>
        <PageHero3D
          tone="cyber"
          scene="study"
          compact
          eyebrow={<>📚 Free library</>}
          title="Free books, references and labs"
          subtitle="Every mission is our own writing, based on the free, openly licensed sources below. Use them to level up beyond the course."
        />

        {LIBRARY.map((group) => (
          <section key={group.heading} className="arena cyber-arena rounded-3xl p-5 sm:p-7 mb-6" aria-labelledby={group.heading}>
            <h2 id={group.heading} className="text-xl font-black">{group.heading}</h2>
            <p className="text-sm cyber-muted mb-4">{group.intro}</p>
            <ul className="grid sm:grid-cols-2 gap-3">
              {group.items.map((item) => (
                <li key={item.title} className="cyber-glass tilt-3d rounded-2xl p-5 flex flex-col">
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="arena-focus font-bold text-white hover:underline inline-flex items-start gap-1.5 rounded">
                    {item.title} <ExternalLink className="h-3.5 w-3.5 mt-1 flex-shrink-0" aria-hidden />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                  <p className="text-xs cyber-faint mt-0.5">{item.by}</p>
                  <p className="text-sm cyber-muted mt-2 flex-1">{item.what}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <span className="arena-chip text-[0.7rem]">{item.licence}</span>
                    <span className="arena-chip text-[0.7rem] cyber-text">{item.level}</span>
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
