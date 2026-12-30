import { useState } from 'react'
import { Check, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { supabase } from './lib/supabase.js'

// Always return production authentication flows to the deployed Render origin,
// never to a temporary Codespaces preview URL.
const AUTH_REDIRECT_URL = 'https://yujay-trading-nexus.onrender.com'

export default function Auth({ message: initialMessage = '' }) {
  const [mode, setMode] = useState('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState(initialMessage)
  const [error, setError] = useState('')

  async function continueWithGoogle() {
    setBusy(true); setError(''); setMessage('')
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: AUTH_REDIRECT_URL } })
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
          options: { data: { full_name: name.trim() }, emailRedirectTo: AUTH_REDIRECT_URL }
        })
        if (error) throw error
        if (!data.session) setMessage('Account created. Check your email to confirm your address, then sign in.')
        else setMessage('Your account is ready.')
      } else if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: AUTH_REDIRECT_URL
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
    <aside className="auth-brand">
      <h2>Learn the market.<br />Plan the trade.<br />Review the result.</h2>
      <ul>
        <li><Check size={18} /> Structured Academy lessons</li>
        <li><Check size={18} /> Risk calculator and trade planner</li>
        <li><Check size={18} /> A private trading journal</li>
      </ul>
    </aside>
    <section className="auth-card">
      <img className="auth-logo" src="/logo.webp" alt="NEXUSEL" />
      <h1>{mode === 'signup' ? 'Create your free account' : mode === 'login' ? 'Welcome back' : 'Reset your password'}</h1>
      <p className="muted">Your account and journal are private to you.</p>
      <button className="google-auth-button" type="button" onClick={continueWithGoogle} disabled={busy}><svg className="google-mark" viewBox="0 0 48 48" role="img" aria-label="Google" xmlns="http://www.w3.org/2000/svg"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.9 6.1-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z"/><path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12Z"/></svg> Continue with Google</button>
      <div className="auth-divider"><span>OR CONTINUE WITH EMAIL</span></div>
      <form className="auth-form" onSubmit={submit}>
        {mode === 'signup' && <label><span><UserRound size={16} /> Full name</span><input value={name} onChange={e => setName(e.target.value)} autoComplete="name" required minLength={2} placeholder="Your name" /></label>}
        <label><span><Mail size={16} /> Email address</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com" /></label>
        {mode !== 'reset' && <label><span><LockKeyhole size={16} /> Password</span><span className="auth-password"><input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} placeholder="At least 8 characters" /><button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>}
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
