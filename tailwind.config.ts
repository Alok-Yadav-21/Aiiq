import type { Config } from 'tailwindcss'

/* ═══════════════════════════════════════════════════════════════════════════
   AIIQ — single-accent design tokens.

   The brand runs on ONE accent: a champagne / rose-gold ramp against warm grey
   and ink black. Tailwind's purple/indigo/violet/cyan scales are overridden by
   the same ramp so that any legacy `purple-50`, `to-indigo-600`, `text-cyan-700`
   in the codebase resolves to champagne instead of an off-brand hue.
   ═══════════════════════════════════════════════════════════════════════════ */

/* Every colour is an RGB triplet in a CSS variable (see app/globals.css), so the
   accessibility themes (dark, high contrast, colour-blind) can retint the whole
   site by swapping variables, and Tailwind opacity modifiers like bg-ink/50 still work. */
const v = (name: string) => `rgb(var(--${name}-rgb) / <alpha-value>)`
const ramp = (name: string) =>
  Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((k) => [k, v(`${name}-${k}`)]))

/* Champagne / rose-gold accent ramp (light values live in :root). */
const champagne = ramp('gold')

/* Warm neutral ramp. Overrides Tailwind's cool slate/gray so greys sit on the
   same warm axis as the canvas instead of drifting blue. */
const warm = ramp('warm')

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        /* ── Canonical brand tokens ────────────────────────────────────── */
        canvas: v('canvas'),
        white: v('white'),
        black: v('black'),
        sheet: v('white'),
        ink: {
          DEFAULT: v('ink'),
          secondary: v('ink-secondary'),
          muted: v('ink-muted'),
          faint: v('ink-faint'),
        },
        gold: {
          ...champagne,
          DEFAULT: champagne[600],
          light: v('gold-light'),
          deep: v('gold-deep'),
        },
        line: {
          DEFAULT: 'var(--line)',
          soft: 'var(--line-soft)',
          warm: v('line-warm'),
          card: v('line-card'),
        },

        /* ── Semantic states — muted so they sit beside champagne ──────── */
        success: { DEFAULT: v('success'), tint: v('success-tint') },
        warning: { DEFAULT: v('warning'), tint: v('warning-tint') },
        danger: { DEFAULT: v('danger'), tint: v('danger-tint') },

        /* ── Legacy aliases ────────────────────────────────────────────────
           Kept so the existing `allq-*` classes keep rendering while pages are
           migrated batch by batch. `purple`/`cyan`/`pink` all resolve to the
           single champagne accent — the brand has one accent, not four. */
        allq: {
          purple: champagne[600],
          'purple-dim': champagne[700],
          cyan: v('gold-light'),
          'cyan-dim': champagne[600],
          pink: champagne[500],
          green: v('success'),
          amber: v('warning'),
          red: v('danger'),
        },

        /* Collapse off-brand hues onto the champagne ramp site-wide. */
        purple: champagne,
        violet: champagne,
        indigo: champagne,
        cyan: champagne,

        /* Warm the neutrals so `slate-*` stops reading blue. */
        slate: warm,
        gray: warm,
      },

      backgroundImage: {
        'gold-gradient': 'var(--gold-gradient)',
        'sheet-gradient': 'linear-gradient(180deg,var(--sheet) 0%,var(--sheet-grad-end) 100%)',
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
      },

      boxShadow: {
        sheet: 'var(--shadow-sheet)',
        card: 'var(--shadow-card)',
        'card-hover': 'var(--shadow-card-hover)',
        pop: 'var(--shadow-pop)',
        /* Legacy names — retuned from neon glows to soft champagne lifts. */
        'neon-purple': '0 8px 24px -8px rgba(169,119,75,0.35)',
        'neon-cyan': '0 8px 24px -8px rgba(205,160,111,0.35)',
        'neon-sm': '0 4px 14px -4px rgba(169,119,75,0.28)',
      },

      borderRadius: {
        sheet: '30px',
      },

      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'Fira Code', 'monospace'],
      },

      letterSpacing: {
        eyebrow: '0.2em',
      },

      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        float: 'float 6s ease-in-out infinite',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
        'fade-in': 'fadeIn 0.3s ease-out',
        'spin-slow': 'spin 8s linear infinite',
        'bounce-subtle': 'bounceSubtle 2s ease-in-out infinite',
        timer: 'timer linear forwards',
        shimmer: 'shimmer 1.5s infinite',
      },

      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        timer: {
          '0%': { width: '100%' },
          '100%': { width: '0%' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}

export default config
