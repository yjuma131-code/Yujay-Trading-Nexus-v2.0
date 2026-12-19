import { useEffect, useMemo, useState } from 'react'
import { ClipboardCheck, Save, Trash2, ShieldCheck, Cloud, CloudOff, ChevronRight } from 'lucide-react'
import { supabase } from './lib/supabase.js'

const STORAGE_KEY = 'yujay-trade-plans-v1'
const checks = [
  'Higher-timeframe direction reviewed',
  'Key support / resistance marked',
  'Entry trigger is clearly defined',
  'Stop-loss is beyond invalidation',
  'Risk is within my daily limit',
  'Economic news checked',
  'I am calm and not chasing the market'
]

function readPlans() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch { return [] }
}

export default function TradePlanner({ userId }) {
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [syncStatus, setSyncStatus] = useState('connecting')
  const [symbol, setSymbol] = useState('XAU/USD')
  const [direction, setDirection] = useState('Buy')
  const [timeframe, setTimeframe] = useState('1H')
  const [entry, setEntry] = useState('')
  const [stop, setStop] = useState('')
  const [target, setTarget] = useState('')
  const [setup, setSetup] = useState('Support / resistance')
  const [thesis, setThesis] = useState('')
  const [invalidation, setInvalidation] = useState('')
  const [checked, setChecked] = useState([])
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    async function loadPlans() {
      if (!userId) { setLoading(false); setSyncStatus('offline'); return }
      setLoading(true)
      try {
        const { data, error } = await supabase.from('trade_plans')
          .select('id, plan_data, created_at').eq('user_id', userId)
          .order('created_at', { ascending: false }).limit(100)
        if (error) throw error
        let rows = data || []
        // One-time migration of plans previously saved only in this browser.
        if (rows.length === 0) {
          const legacy = readPlans()
          if (legacy.length) {
            const payload = legacy.map(plan => ({ user_id: userId, plan_data: plan }))
            const { data: migrated, error: migrationError } = await supabase.from('trade_plans')
              .insert(payload).select('id, plan_data, created_at')
            if (migrationError) throw migrationError
            rows = migrated || []
            localStorage.removeItem(STORAGE_KEY)
          }
        }
        if (!active) return
        setPlans(rows.map(row => ({ ...row.plan_data, cloudId: row.id, createdAt: row.plan_data.createdAt || row.created_at })))
        setSyncStatus('synced')
      } catch (error) {
        if (!active) return
        setSyncStatus('error')
        setNotice('Cloud sync is unavailable: ' + (error.message || 'Please try again later.'))
        setPlans(readPlans())
      } finally {
        if (active) setLoading(false)
      }
    }
    loadPlans()
    return () => { active = false }
  }, [userId])

  const metrics = useMemo(() => {
    const e = Number(entry), s = Number(stop), t = Number(target)
    if (![e, s, t].every(Number.isFinite) || e <= 0 || s <= 0 || t <= 0) return null
    const risk = Math.abs(e - s)
    const reward = Math.abs(t - e)
    const directionValid = direction === 'Buy' ? s < e && t > e : s > e && t < e
    if (!risk || !reward || !directionValid) return { invalid: true }
    return { risk, reward, rr: reward / risk }
  }, [entry, stop, target, direction])

  async function savePlan(event) {
    event.preventDefault()
    if (!metrics || metrics.invalid) {
      setNotice('Check your entry, stop-loss and target. Their order must match your trade direction.')
      return
    }
    const plan = {
      id: Date.now(), symbol, direction, timeframe, entry: Number(entry),
      stop: Number(stop), target: Number(target), setup, thesis: thesis.trim(),
      invalidation: invalidation.trim(), rr: metrics.rr, checked,
      createdAt: new Date().toISOString()
    }
    setSaving(true)
    setNotice('')
    try {
      if (!userId) throw new Error('Please sign in again to save plans to your account.')
      const { data, error } = await supabase.from('trade_plans')
        .insert({ user_id: userId, plan_data: plan }).select('id').single()
      if (error) throw error
      setPlans(current => [{ ...plan, cloudId: data.id }, ...current].slice(0, 100))
      setSyncStatus('synced')
      setNotice('Trade plan saved securely to your account.')
    } catch (error) {
      const next = [{ ...plan, localOnly: true }, ...plans].slice(0, 50)
      setPlans(next)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next.filter(item => item.localOnly)))
      setSyncStatus('error')
      setNotice('Could not sync to your account. A local copy was kept on this device. ' + (error.message || ''))
    } finally { setSaving(false) }
  }

  async function removePlan(plan) {
    if (plan.cloudId) {
      const { error } = await supabase.from('trade_plans').delete().eq('id', plan.cloudId).eq('user_id', userId)
      if (error) { setNotice('Could not delete this cloud plan: ' + error.message); return }
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(plans.filter(item => item.id !== plan.id && item.localOnly)))
    }
    setPlans(current => current.filter(item => item.id !== plan.id))
    setNotice('Trade plan deleted.')
  }

  return <section className="panel trade-planner">
    <span className="eyebrow">NEXUS LABS / PRE-TRADE WORKFLOW</span>
    <h2>Trade planner</h2>
    <p className="muted">Create a written plan before entering a position. Saved plans sync to your signed-in account and can be opened on another device.</p>
    <div className="planner-sync-status" role="status">
      {syncStatus === 'synced' ? <><Cloud size={16} /> Cloud sync connected</> : syncStatus === 'connecting' ? <><Cloud size={16} /> Connecting to your account…</> : <><CloudOff size={16} /> Local backup mode · cloud sync needs attention</>}
    </div>
    <details className="planner-disclosure" open><summary><b>Build a trade plan</b><small>Setup, risk and pre-trade checklist</small><ChevronRight size={16}/></summary><form className="planner-form" onSubmit={savePlan}>
      <div className="planner-grid">
        <label>Instrument<input value={symbol} onChange={e => setSymbol(e.target.value.toUpperCase())} maxLength={20} required /></label>
        <label>Direction<select value={direction} onChange={e => setDirection(e.target.value)}><option>Buy</option><option>Sell</option></select></label>
        <label>Timeframe<select value={timeframe} onChange={e => setTimeframe(e.target.value)}>{['1m','5m','15m','30m','1H','4H','1D','1W'].map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Setup<select value={setup} onChange={e => setSetup(e.target.value)}>{['Support / resistance','Trendline retest','Breakout / retest','Trend continuation','Range reversal','Other'].map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Planned entry<input type="number" step="any" min="0" value={entry} onChange={e => setEntry(e.target.value)} required /></label>
        <label>Stop-loss<input type="number" step="any" min="0" value={stop} onChange={e => setStop(e.target.value)} required /></label>
        <label>Take-profit target<input type="number" step="any" min="0" value={target} onChange={e => setTarget(e.target.value)} required /></label>
      </div>
      {metrics && !metrics.invalid && <div className="planner-metrics">
        <div><small>Price risk distance</small><b>{metrics.risk.toFixed(5)}</b></div>
        <div><small>Potential reward distance</small><b>{metrics.reward.toFixed(5)}</b></div>
        <div><small>Risk / reward</small><b>{metrics.rr.toFixed(2)}R</b></div>
      </div>}
      {metrics?.invalid && <p className="planner-warning">Invalid price order for a {direction.toLowerCase()} setup. Check your stop-loss and target.</p>}
      <label className="planner-wide">Why am I taking this trade?<textarea rows="3" value={thesis} onChange={e => setThesis(e.target.value)} maxLength={1200} placeholder="Describe the market structure, level and entry confirmation…" /></label>
      <label className="planner-wide">What would invalidate the idea?<textarea rows="2" value={invalidation} onChange={e => setInvalidation(e.target.value)} maxLength={600} placeholder="State what must happen for this setup to no longer be valid…" /></label>
      <div className="planner-checklist">
        <div><b><ClipboardCheck size={17} /> Pre-trade checklist</b><small>{checked.length} of {checks.length} completed</small></div>
        <div className="planner-checks">{checks.map((item, index) => <label key={item}><input type="checkbox" checked={checked.includes(index)} onChange={e => setChecked(current => e.target.checked ? [...current, index] : current.filter(x => x !== index))} /><span>{item}</span></label>)}</div>
      </div>
      {notice && <p className="planner-notice" role="status">{notice}</p>}
      <button className="primary-button" type="submit" disabled={!metrics || metrics.invalid || saving || loading}><Save size={16} /> {saving ? 'Saving…' : 'Save trade plan'}</button>
    </form></details>
    <details className="planner-disclosure" open><summary><b>Saved plans</b><small>{plans.length} plans · {loading ? "loading" : "account"}</small><ChevronRight size={16}/></summary><div className="planner-saved">
      <div className="module-section-title"><h3>Saved plans</h3><span>{plans.length} saved · {loading ? 'loading' : 'account'}</span></div>
      {plans.length ? plans.map(plan => <article className="planner-plan" key={plan.cloudId || plan.id}>
        <div><b>{plan.symbol} · {plan.direction}</b><small>{plan.timeframe} · {plan.setup} · {new Date(plan.createdAt).toLocaleString()}</small></div>
        <strong>{Number(plan.rr).toFixed(2)}R</strong>
        <button type="button" className="icon-button" aria-label={'Delete ' + plan.symbol + ' plan'} onClick={() => removePlan(plan)}><Trash2 size={16} /></button>
        {plan.thesis && <p>{plan.thesis}</p>}
        <small className="planner-prices">Entry {plan.entry} · Stop {plan.stop} · Target {plan.target}</small>
      </article>) : <div className="empty-state">{loading ? 'Loading your saved plans…' : 'Your saved trade plans will appear here.'}</div>}
    </div></details>
    <p className="disclaimer"><ShieldCheck size={16} /> A checklist does not make a trade safe or profitable. This tool is for planning and discipline, not a trade signal or guarantee.</p>
  </section>
}
