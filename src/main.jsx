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
  const accent = /^#[0-9a-fA-F]{6}$/.test(saved.accentColor || '') ? saved.accentColor.toUpperCase() : '#7C3AED'
  document.documentElement.style.setProperty('--nx-user-accent', accent)
  document.documentElement.style.setProperty('--nx-user-accent-soft', `color-mix(in srgb, ${accent} 22%, transparent)`)
  document.documentElement.style.setProperty('--nx-user-accent-border', `color-mix(in srgb, ${accent} 42%, transparent)`)
  if (saved.density) document.documentElement.dataset.nexusDensity = saved.density
  document.documentElement.dataset.nexusMotion = saved.reduceMotion ? 'reduced' : 'full'
  const accent2 = /^#[0-9a-fA-F]{6}$/.test(saved.accentColor2 || '') ? saved.accentColor2 : '#2563EB'
  document.documentElement.style.setProperty('--nx-theme-accent-1', accent)
  document.documentElement.style.setProperty('--nx-theme-accent-2', accent2)
  document.documentElement.style.setProperty('--nx-theme-glow', String(Math.min(100, Math.max(5, Number(saved.glowIntensity ?? 42))) / 100))
  document.documentElement.style.setProperty('--nx-theme-blur', `${Math.min(36, Math.max(4, Number(saved.glassBlur ?? 22)))}px`)
  document.documentElement.style.setProperty('--nx-glass-opacity', String(Math.min(90, Math.max(25, Number(saved.glassOpacity ?? 58))) / 100))
  document.documentElement.style.setProperty('--nx-theme-speed', `${Math.min(60, Math.max(8, Number(saved.animationSpeed ?? 24)))}s`)
  document.documentElement.dataset.nexusHueShift = saved.autoShiftColors ? 'on' : 'off'
} catch { /* Keep the default Nexus appearance when local preferences are unavailable. */ }

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)