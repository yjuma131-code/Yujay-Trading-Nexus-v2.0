import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import './branding.css'
import './community.css'
import './nexus-design-system.css'

// Restore the user's saved accent before the first React paint so every page uses it.
try {
  const saved = JSON.parse(localStorage.getItem('yujay-nexus-preferences-v1') || '{}')
  // Migrate the former violet default; preserve any other colour the user deliberately chose.
  if ((saved.accentColor || '').toUpperCase() === '#A78BFA') {
    saved.accentColor = '#145A8D'
    localStorage.setItem('yujay-nexus-preferences-v1', JSON.stringify(saved))
  }
  const accent = /^#[0-9a-fA-F]{6}$/.test(saved.accentColor || '') ? saved.accentColor.toUpperCase() : '#145A8D'
  document.documentElement.style.setProperty('--nx-user-accent', accent)
  document.documentElement.style.setProperty('--nx-user-accent-soft', `color-mix(in srgb, ${accent} 22%, transparent)`)
  document.documentElement.style.setProperty('--nx-user-accent-border', `color-mix(in srgb, ${accent} 42%, transparent)`)
  if (saved.density) document.documentElement.dataset.nexusDensity = saved.density
  document.documentElement.dataset.nexusMotion = saved.reduceMotion ? 'reduced' : 'full'
} catch { /* Keep the default Nexus appearance when local preferences are unavailable. */ }

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)