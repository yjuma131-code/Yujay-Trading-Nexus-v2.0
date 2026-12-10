import { useMemo, useState } from 'react'
import { ClipboardCheck, Save, Trash2, Target, ShieldCheck } from 'lucide-react'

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

export default function TradePlanner() {
  const [plans, setPlans] = useState(readPlans)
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

  const metrics = useMemo(() => {
    const e = Number(entry), s = Number(stop), t = Number(target)
    if (![e, s, t].every(Number.isFinite) || e <= 0 || s <= 0 || t <= 0) return null
    const risk = Math.abs(e - s)
    const reward = Math.abs(t - e)
    const directionValid = direction === 'Buy' ? s < e && t > e : s > e && t < e
    if (!risk || !reward || !directionValid) return { invalid: true }
    return { risk, reward, rr: reward / risk }
  }, [entry, stop, target, direction])

  function persist(next) {
    setPlans(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  function savePlan(event) {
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
    persist([plan, ...plans].slice(0, 50))
    setNotice('Trade plan saved on this device.')
  }

  function removePlan(id) {
    persist(plans.filter(plan => plan.id !== id))
  }

  return <section className="panel trade-planner">
    <span className="eyebrow">NEXUS LABS / PRE-TRADE WORKFLOW</span>
    <h2>Trade planner</h2>
    <p className="muted">Build a written plan before entering a position. Plans are stored locally on this device and are not yet synced to your account.</p>
    <form className="planner-form" onSubmit={savePlan}>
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
      <button className="primary-button" type="submit" disabled={!metrics || metrics.invalid}><Save size={16} /> Save trade plan</button>
    </form>
    <div className="planner-saved">
      <div className="module-section-title"><h3>Saved plans</h3><span>{plans.length} saved on this device</span></div>
      {plans.length ? plans.map(plan => <article className="planner-plan" key={plan.id}>
        <div><b>{plan.symbol} · {plan.direction}</b><small>{plan.timeframe} · {plan.setup} · {new Date(plan.createdAt).toLocaleString()}</small></div>
        <strong>{Number(plan.rr).toFixed(2)}R</strong>
        <button type="button" className="icon-button" aria-label={'Delete ' + plan.symbol + ' plan'} onClick={() => removePlan(plan.id)}><Trash2 size={16} /></button>
        {plan.thesis && <p>{plan.thesis}</p>}
        <small className="planner-prices">Entry {plan.entry} · Stop {plan.stop} · Target {plan.target}</small>
      </article>) : <div className="empty-state">Your saved trade plans will appear here.</div>}
    </div>
    <p className="disclaimer"><ShieldCheck size={16} /> A checklist does not make a trade safe or profitable. This tool is for planning and discipline, not a trade signal or guarantee.</p>
  </section>
}
