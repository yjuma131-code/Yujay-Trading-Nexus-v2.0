import { useState } from 'react'
import { Activity, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { supabase } from './lib/supabase.js'

export default function Auth({ message: initialMessage = '' }) {
  const [mode, setMode] = useState('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(initialMessage)
  const [error, setError] = useState('')

  async function continueWithGoogle() {
    setBusy(true); setError(''); setMessage('')
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
      if (error) throw error
    } catch (err) {
      setError(err.message || 'Google sign-in could not be started.')
      setBusy(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true); setError(''); setMessage('')
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin }
        })
        if (error) throw error
        if (!data.session) setMessage('Account created. Check your email to confirm your address, then sign in.')
        else setMessage('Your account is ready.')
      } else if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin
        })
        if (error) throw error
        setMessage('If this email has an account, a password reset link has been sent.')
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="auth-page">
    <section className="auth-card">
      <div className="auth-brand"><span><Activity size={25} /></span><div><b>YUJAY</b><small>TRADING NEXUS 2.0</small></div></div>
      <span className="eyebrow">YOUR TRADING WORKSPACE</span>
      <h1>{mode === 'signup' ? 'Create your free account' : mode === 'login' ? 'Welcome back' : 'Reset your password'}</h1>
      <p className="muted">Join traders using YUJAY Trading Nexus. Your account and journal are private to you.</p>
      <button className="google-auth-button" type="button" onClick={continueWithGoogle} disabled={busy}><span className="google-mark" aria-hidden="true">G</span> Continue with Google</button>
      <div className="auth-divider"><span>OR CONTINUE WITH EMAIL</span></div>
      <form className="auth-form" onSubmit={submit}>
        {mode === 'signup' && <label><span><UserRound size={16} /> Full name</span><input value={name} onChange={e => setName(e.target.value)} autoComplete="name" required minLength={2} placeholder="Your name" /></label>}
        <label><span><Mail size={16} /> Email address</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com" /></label>
        {mode !== 'reset' && <label><span><LockKeyhole size={16} /> Password</span><input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} placeholder="At least 8 characters" /></label>}
        {error && <p className="auth-error" role="alert">{error}</p>}
        {message && <p className="auth-message" role="status">{message}</p>}
        <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'login' ? 'Sign in' : 'Send reset link'}</button>
      </form>
      <div className="auth-links">
        {mode === 'signup' ? <><span>Already registered?</span><button onClick={() => { setMode('login'); setError(''); setMessage('') }}>Sign in</button></> :
          mode === 'login' ? <><button onClick={() => { setMode('reset'); setError(''); setMessage('') }}>Forgot password?</button><span>New to Nexus?</span><button onClick={() => { setMode('signup'); setError(''); setMessage('') }}>Create account</button></> :
          <button onClick={() => { setMode('login'); setError(''); setMessage('') }}>Back to sign in</button>}
      </div>
      <small className="auth-footnote">Free access to start · Trading involves risk.</small>
    </section>
  </main>
}
