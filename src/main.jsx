import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import './index.css'
import './branding.css'
import './community.css'
import './nexus-design-system.css'
import './nexus-glass-upgrade.css'
import './nexus-motion-restore.css'
import './nexusel-laptop-glass.css'
import './nexus-polish.css'
import './nexus-preview-refinement.css'
import './adaptive-menu.js'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import * as Sentry from '@sentry/react'
import { Toaster } from 'sonner'
import { createRoot as createToastRoot } from 'react-dom/client'

// Error reporting switches on once VITE_SENTRY_DSN is set in Render.
if (import.meta.env.VITE_SENTRY_DSN) Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN, sendDefaultPii: false })

const toastHost = document.body.appendChild(document.createElement('div'))
createToastRoot(toastHost).render(<Toaster theme="dark" position="top-center" />)

// Smooth wheel and trackpad scrolling. Touch scrolling stays native.
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  new Lenis({ autoRaf: true, allowNestedScroll: true, lerp: 0.12 })
}

// Restore saved appearance before the first React paint. Invalid stored numbers fall back safely.
const clampPreference = (value, fallback, min, max) => {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
}
try {
  const parsed = JSON.parse(localStorage.getItem('yujay-nexus-preferences-v1') || '{}')
  const saved = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  // Migrate the former violet default; preserve any other colour the user deliberately chose.
  if ((saved.accentColor || '').toUpperCase() === '#A78BFA') {
    saved.accentColor = '#145A8D'
    localStorage.setItem('yujay-nexus-preferences-v1', JSON.stringify(saved))
  }
  const accent = /^#[0-9a-fA-F]{6}$/.test(saved.accentColor || '') ? saved.accentColor.toUpperCase() : '#7C3AED'
  document.documentElement.style.setProperty('--nx-user-accent', accent)
  document.documentElement.style.setProperty('--nx-user-accent-soft', `color-mix(in srgb, ${accent} 22%, transparent)`)
  document.documentElement.style.setProperty('--nx-user-accent-border', `color-mix(in srgb, ${accent} 42%, transparent)`)
  if (saved.density) document.documentElement.dataset.nexusDensity = saved.density
  document.documentElement.dataset.nexusMotion = saved.reduceMotion === true ? 'reduced' : 'full'
  const accent2 = /^#[0-9a-fA-F]{6}$/.test(saved.accentColor2 || '') ? saved.accentColor2.toUpperCase() : '#2563EB'
  const accent3 = /^#[0-9a-fA-F]{6}$/.test(saved.accentColor3 || '') ? saved.accentColor3.toUpperCase() : '#22D3EE'
  const accent4 = /^#[0-9a-fA-F]{6}$/.test(saved.accentColor4 || '') ? saved.accentColor4.toUpperCase() : '#EC4899'
  const accentCount = [2,3,4].includes(Number(saved.accentCount)) ? Number(saved.accentCount) : 2
  document.documentElement.style.setProperty('--nx-theme-accent-3', accentCount >= 3 ? accent3 : accent)
  document.documentElement.style.setProperty('--nx-theme-accent-4', accentCount >= 4 ? accent4 : accent2)
  document.documentElement.dataset.nexusTheme = saved.themeMode === 'light' ? 'light' : 'dark'
  const glassOpacity = clampPreference(saved.glassOpacity, 34, 12, 75)
  document.documentElement.style.setProperty('--nx-glass-opacity', String(glassOpacity / 100))
  const animationSpeed = clampPreference(saved.animationSpeed, 14, 1, 30)
  document.documentElement.style.setProperty('--nx-animation-speed', animationSpeed + 's')
  document.documentElement.style.setProperty('--nx-theme-accent-1', accent)
  document.documentElement.style.setProperty('--nx-theme-accent-2', accent2)
  document.documentElement.style.setProperty('--nx-theme-glow', String(clampPreference(saved.glowIntensity, 75, 10, 100) / 100))
  document.documentElement.style.setProperty('--nx-theme-blur', `${clampPreference(saved.glassBlur, 24, 6, 42)}px`)
  document.documentElement.dataset.nexusHueShift = saved.autoShiftColors !== false ? 'on' : 'off'
  document.documentElement.dataset.nexusAmbient = saved.ambientEnabled === false ? 'off' : 'on'
  document.documentElement.dataset.nexusGlassStyle = ['light','balanced','deep','solid'].includes(saved.glassStyle) ? saved.glassStyle : 'balanced'
} catch { /* Keep the default Nexus appearance when local preferences are unavailable. */ }

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary><App /></ErrorBoundary>
  </React.StrictMode>,
)