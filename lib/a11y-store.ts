'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/* Accessibility preferences. Stored on this device (localStorage) so they
   apply before login and on every page, including the marketing site. */

export type ThemeChoice = 'light' | 'dark' | 'system'
export type TimerMode = 'standard' | 'extra' | 'double' | 'off'
export type TextSpacing = 'normal' | 'wide' | 'wider'
export type ColourFilter = 'none' | 'muted' | 'greyscale'
export type ProfileId = 'lowVision' | 'dyslexia' | 'colourBlind' | 'calm' | 'motor' | 'deafblind'

export interface A11ySettings {
  textScale: number // percent, 80–200
  theme: ThemeChoice
  colourBlind: boolean
  highContrast: boolean
  dyslexia: boolean
  readingGuide: boolean
  reduceMotion: boolean
  timerMode: TimerMode
  speechRate: number // 0.75 | 1 | 1.25
  speechVolume: number // 0–1
  /* Deafblind support: no sound needed, everything is announced to screen
     readers / braille displays, alerts vibrate and flash the screen edge. */
  deafblind: boolean
  haptics: boolean
  visualAlerts: boolean
  /* Added Dec 2026 */
  textSpacing: TextSpacing // line, letter and word spacing (WCAG 1.4.12)
  highlightLinks: boolean // underline + outline every link and button
  bigCursor: boolean
  colourFilter: ColourFilter // calmer colours for light sensitivity / autism
  autoReadQuiz: boolean // speak each quiz question and its options
  speakSelection: boolean // read out any text you select
}

export const A11Y_DEFAULTS: A11ySettings = {
  textScale: 100,
  theme: 'light',
  colourBlind: false,
  highContrast: false,
  dyslexia: false,
  readingGuide: false,
  reduceMotion: false,
  timerMode: 'standard',
  speechRate: 1,
  speechVolume: 1,
  deafblind: false,
  haptics: false,
  visualAlerts: false,
  textSpacing: 'normal',
  highlightLinks: false,
  bigCursor: false,
  colourFilter: 'none',
  autoReadQuiz: false,
  speakSelection: false,
}

export const PROFILES: Record<
  ProfileId,
  { label: string; description: string; settings: Partial<A11ySettings> }
> = {
  lowVision: {
    label: 'Low vision',
    description: 'Larger text, high contrast, big cursor',
    settings: { textScale: 150, highContrast: true, bigCursor: true, highlightLinks: true },
  },
  dyslexia: {
    label: 'Dyslexia',
    description: 'Clear font, reading guide, extra time',
    settings: { dyslexia: true, readingGuide: true, timerMode: 'extra', speakSelection: true },
  },
  colourBlind: {
    label: 'Colour-blind',
    description: 'Blue and orange instead of green and red',
    settings: { colourBlind: true },
  },
  calm: {
    label: 'Calm & focus',
    description: 'No motion, no timer, softer colours',
    settings: { theme: 'dark', reduceMotion: true, timerMode: 'off', colourFilter: 'muted' },
  },
  motor: {
    label: 'Motor & tremor',
    description: 'Bigger buttons and cursor, double time',
    settings: { bigCursor: true, highlightLinks: true, textSpacing: 'wide', timerMode: 'double' },
  },
  deafblind: {
    label: 'Deafblind',
    description: 'Braille & screen reader ready, vibration, no timer',
    settings: {
      deafblind: true,
      haptics: true,
      visualAlerts: true,
      textScale: 175,
      highContrast: true,
      reduceMotion: true,
      timerMode: 'off',
    },
  },
}

/** A profile is "on" when every setting it controls currently matches it. */
export function isProfileActive(s: A11ySettings, id: ProfileId) {
  return Object.entries(PROFILES[id].settings).every(
    ([k, v]) => s[k as keyof A11ySettings] === v,
  )
}

/** Seconds a quiz question allows after the user's timer preference. */
export function adjustTimeLimit(seconds: number, mode: TimerMode): number | null {
  if (mode === 'off') return null
  if (mode === 'extra') return Math.round(seconds * 1.5)
  if (mode === 'double') return seconds * 2
  return seconds
}

interface A11yStore extends A11ySettings {
  panelOpen: boolean
  set: (patch: Partial<A11ySettings>) => void
  toggleProfile: (id: ProfileId) => void
  reset: () => void
  setPanelOpen: (open: boolean) => void
}

export const useA11y = create<A11yStore>()(
  persist(
    (set, get) => ({
      ...A11Y_DEFAULTS,
      panelOpen: false,
      set: (patch) => set(patch),
      toggleProfile: (id) => {
        const profile = PROFILES[id].settings
        if (isProfileActive(get(), id)) {
          // Turning a profile off restores the defaults for what it changed.
          const undo = Object.fromEntries(
            Object.keys(profile).map((k) => [k, A11Y_DEFAULTS[k as keyof A11ySettings]]),
          )
          set(undo)
        } else {
          set(profile)
        }
      },
      reset: () => set(A11Y_DEFAULTS),
      setPanelOpen: (open) => set({ panelOpen: open }),
    }),
    {
      name: 'aiiq:a11y',
      partialize: ({ panelOpen, set, toggleProfile, reset, setPanelOpen, ...settings }) => settings,
    },
  ),
)
