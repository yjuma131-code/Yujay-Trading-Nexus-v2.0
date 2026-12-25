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
  const glassOpacity = Math.min(75, Math.max(12, Number(saved.glassOpacity ?? 34)))
  document.documentElement.style.setProperty('--nx-glass-opacity', String(glassOpacity / 100))
  const animationSpeed = Math.min(30, Math.max(5, Number(saved.animationSpeed ?? 14)))
  document.documentElement.style.setProperty('--nx-animation-speed', animationSpeed + 's')
  document.documentElement.style.setProperty('--nx-theme-accent-1', accent)
  document.documentElement.style.setProperty('--nx-theme-accent-2', accent2)
  document.documentElement.style.setProperty('--nx-theme-glow', String(Math.min(100, Math.max(5, Number(saved.glowIntensity ?? 75))) / 100))
  document.documentElement.style.setProperty('--nx-theme-blur', `${Math.min(36, Math.max(4, Number(saved.glassBlur ?? 24)))}px`)
  document.documentElement.dataset.nexusHueShift = saved.autoShiftColors !== false ? 'on' : 'off'
  document.documentElement.dataset.nexusAmbient = saved.ambientEnabled === false ? 'off' : 'on'
  document.documentElement.dataset.nexusGlassStyle = ['light','balanced','deep','solid'].includes(saved.glassStyle) ? saved.glassStyle : 'balanced'
} catch { /* Keep the default Nexus appearance when local preferences are unavailable. */ }

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)