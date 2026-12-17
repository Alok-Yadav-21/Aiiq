import { SkipLink } from '@/components/a11y/a11y-effects'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import './a11y.css'
import './arena.css'
import './game.css'
import { Providers } from './providers'

export const metadata: Metadata = {
  title: {
    default: 'AIIQ — Learn It. Quiz It. Win It.',
    template: '%s | AIIQ',
  },
  description:
    'AIIQ turns your study material into intelligent quizzes, flashcards and notes — grounded strictly in what you upload. Learn it, quiz it, win it.',
  keywords: ['AIIQ', 'AI quiz', 'study', 'flashcards', 'learning platform', 'revision', 'education'],
  authors: [{ name: 'AIIQ' }],
  icons: {
    icon: '/favicon.ico',
  },
  manifest: '/manifest.json',
  openGraph: {
    title: 'AIIQ — Learn It. Quiz It. Win It.',
    description:
      'Turn your documents into AI-generated quizzes, flashcards and study notes. Track mastery as you go.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: '#e4e3e0',
  width: 'device-width',
  initialScale: 1,
}

const A11Y_BOOT = `try{var s=(JSON.parse(localStorage.getItem('aiiq:a11y'))||{}).state||{};var c=document.documentElement.classList;var d=s.theme==='dark'||(s.theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);if(d)c.add('a11y-dark');if(s.highContrast)c.add('a11y-contrast');if(s.colourBlind)c.add('a11y-colourblind');if(s.dyslexia)c.add('a11y-dyslexia');if(s.reduceMotion)c.add('a11y-reduce-motion');if(s.deafblind)c.add('a11y-deafblind');if(s.highlightLinks)c.add('a11y-links');if(s.bigCursor)c.add('a11y-big-cursor');if(s.textSpacing&&s.textSpacing!=='normal')document.documentElement.setAttribute('data-a11y-spacing',s.textSpacing);if(s.colourFilter&&s.colourFilter!=='none')document.documentElement.setAttribute('data-a11y-filter',s.colourFilter);if(s.textScale&&s.textScale!==100){document.documentElement.style.fontSize=s.textScale+'%';if(s.textScale>=150)document.documentElement.setAttribute('data-a11y-large','')}}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        {/* Apply saved accessibility settings before first paint (no flash of the wrong theme). */}
        <script dangerouslySetInnerHTML={{ __html: A11Y_BOOT }} />
      </head>
      <body className="antialiased">
        <SkipLink />
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
