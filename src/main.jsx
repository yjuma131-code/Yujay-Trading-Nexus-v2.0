import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import './branding.css'
import './community.css'
import './nexus-design-system.css'
import './nexus-glass-upgrade.css'

// Restore the user's saved accent before the first React paint so every page uses it.
try {
  const saved = JSON.parse(localStorage.getItem('yujay-nexus-preferences-v1') || '{}')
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
  document.documentElement.dataset.nexusMotion = saved.reduceMotion ? 'reduced' : 'full'
  const accent2 = /^#[0-9a-fA-F]{6}$/.test(saved.accentColor2 || '') ? saved.accentColor2 : '#2563EB'
  const glassOpacity = Math.min(78, Math.max(8, Number(saved.glassOpacity ?? 34)))
  document.documentElement.style.setProperty('--nx-glass-opacity', String(glassOpacity / 100))
  const animationSpeed = Math.min(30, Math.max(5, Number(saved.animationSpeed ?? 14)))
  document.documentElement.style.setProperty('--nx-animation-speed', animationSpeed + 's')
  document.documentElement.style.setProperty('--nx-theme-accent-1', accent)
  document.documentElement.style.setProperty('--nx-theme-accent-2', accent2)
  document.documentElement.style.setProperty('--nx-theme-glow', String(Math.min(100, Math.max(5, Number(saved.glowIntensity ?? 42))) / 100))
  document.documentElement.style.setProperty('--nx-theme-blur', `${Math.min(42, Math.max(0, Number(saved.glassBlur ?? 22)))}px`)
  document.documentElement.dataset.nexusHueShift = saved.autoShiftColors ? 'on' : 'off'

  const root = document.documentElement
  const motionOff = saved.animationsEnabled === false || saved.reduceMotion === true || saved.animationStyle === 'none'
  root.style.setProperty('--nx-glass-radius', Math.min(36, Math.max(0, Number(saved.panelRadius ?? 22))) + 'px')
  root.style.setProperty('--nx-glass-reflection', String(Math.min(100, Math.max(0, Number(saved.glassReflection ?? 48))) / 100))
  root.style.setProperty('--nx-glass-shine', String(Math.min(100, Math.max(0, Number(saved.glassShine ?? 55))) / 100))
  root.style.setProperty('--nx-glass-droplets', String(Math.min(100, Math.max(0, Number(saved.dropletIntensity ?? 28))) / 100))
  root.style.setProperty('--nx-glass-tint', /^#[0-9a-fA-F]{6}$/.test(saved.glassTint || '') ? saved.glassTint : accent)
  root.dataset.nexusGlass = saved.glassStyle || 'liquid'
  root.dataset.nexusMotion = motionOff ? 'reduced' : 'full'
  root.dataset.nexusAnimation = saved.animationStyle || 'mixed'
  root.dataset.nexusPerformance = saved.performanceMode || 'balanced'
  root.dataset.nexusDecorative = saved.decorativeEffects === false ? 'off' : 'on'
  root.dataset.nexusBgAnimation = saved.backgroundAnimation || 'inherit'
  root.dataset.nexusPanelAnimation = saved.panelAnimation || 'inherit'
  root.dataset.nexusButtonAnimation = saved.buttonAnimation || 'inherit'
  root.dataset.nexusTransition = saved.pageTransition || 'inherit'
} catch { /* Keep the default Nexus appearance when local preferences are unavailable. */ }

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)