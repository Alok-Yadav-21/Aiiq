'use client'

import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useA11y } from '@/lib/a11y-store'
import { cn } from '@/lib/utils'

/* Light / dark switch for the top navigation bars. */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useA11y((s) => s.theme)
  const set = useA11y((s) => s.set)
  const [dark, setDark] = useState(false)

  useEffect(() => {
    setDark(document.documentElement.classList.contains('a11y-dark'))
  }, [theme])

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark theme"
      title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={() => set({ theme: dark ? 'light' : 'dark' })}
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-full border border-line-warm text-ink hover:bg-black/[0.04] transition-colors',
        className,
      )}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  )
}
