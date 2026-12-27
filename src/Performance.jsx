import { useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase.js'
import { curriculum } from './Academy.jsx'

// Counts from the value last shown to the new one, so rising figures keep climbing.
function Count({ value, suffix = '' }) {
  const [shown, setShown] = useState(0); const last = useRef(0)
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.nexusMotion === 'reduced'
    const from = last.current, start = performance.now(); let frame
    const step = now => { const t = still ? 1 : Math.min(1, (now - start) / 1400); const v = from + (value - from) * (1 - (1 - t) ** 3); last.current = v; setShown(v); if (t < 1) frame = requestAnimationFrame(step) }
    frame = requestAnimationFrame(step); return () => cancelAnimationFrame(frame)
  }, [value])
  return <>{Math.round(shown)}{suffix}</>
}
const pct = (n, d) => d ? Math.round(n / d * 100) : 0
// Groups dated results into the last few days, weeks (Monday start) or months and returns the win rate of each.
function byPeriod(items, period) {
  const groups = {}
  for (const { date, win } of items) {
    const d = new Date(date); if (isNaN(d)) continue
    d.setHours(12, 0, 0, 0)
    if (period === 'Weekly') d.setDate(d.getDate() - (d.getDay() + 6) % 7)
    if (period === 'Monthly') d.setDate(1)
    const g = (groups[d.getTime()] ||= { n: 0, w: 0 }); g.n++; if (win) g.w++
  }
  return Object.keys(groups).map(Number).sort((a, b) => a - b).slice(-8).map(k => ({ label: new Date(k).toLocaleDateString(undefined, period === 'Monthly' ? { month: 'short' } : { day: 'numeric', month: 'short' }), value: pct(groups[k].w, groups[k].n), n: groups[k].n }))
}
const Columns = ({ title, items, period, empty }) => { const data = byPeriod(items, period); return <div className="nx-card"><strong>{title}</strong><small>{period} win rate. The small number is how many results.</small>{data.length ? <div className="nx-cols" key={period}>{data.map(d => <div key={d.label}><b><Count value={d.value} suffix="%" /></b><i><u style={{ height: d.value + '%' }} /></i><span>{d.label}</span><small>{d.n}</small></div>)}</div> : <p>{empty}</p>}</div> }
// Small figure card; the line and change badge compare the latest periods and appear only when there is data.
const Tile = ({ title, value, suffix = '', items, period }) => { const data = items ? byPeriod(items, period) : []; const diff = data.length > 1 ? data.at(-1).value - data.at(-2).value : null
  return <div className="nx-card nx-tile"><small>{title}</small><span className="nx-big"><Count value={value} suffix={suffix} /></span>{diff !== null && <em className={diff < 0 ? 'down' : ''}>{diff < 0 ? '▼' : '▲'} {Math.abs(diff)} points</em>}{data.length > 1 && <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline className="nx-line" points={data.map((d, i) => `${i / (data.length - 1) * 100},${28 - d.value * .26}`).join(' ')} /></svg>}</div> }
const Ring = ({ title, value, note }) => <div className="nx-card nx-ring-card"><span className="nx-ring nx-ring-anim" style={{ '--v': value }}><b><Count value={value} suffix="%" /></b></span><span><strong>{title}</strong><small>{note}</small></span></div>
const Stat = ({ title, value }) => <div className="nx-card"><small>{title}</small><span className="nx-big"><Count value={value} /></span></div>
const Bars = ({ title, rows, empty }) => <div className="nx-card"><strong>{title}</strong>{rows.length ? rows.map(([name, v]) => <div className="nx-bar" key={name}><span>{name}</span><i><u style={{ width: v + '%' }} /></i><b><Count value={v} suffix="%" /></b></div>) : <p>{empty}</p>}</div>

export default function Performance({ trades = [] }) {
  const [period, setPeriod] = useState('Weekly'); const [agent, setAgent] = useState('All')
  const [ai, setAi] = useState(null); const [aiError, setAiError] = useState('')
  useEffect(() => {
    let live = true
    async function load() {
      try {
        const { data } = await supabase.auth.getSession()
        const res = await fetch('/api/nexus/learning/summary', { headers: { Authorization: 'Bearer ' + data?.session?.access_token }, cache: 'no-store' })
        if (!res.ok) throw new Error()
        const body = await res.json(); if (live) { setAi(body); setAiError('') }
      } catch { if (live) setAiError('AI results could not be loaded. Retrying in a minute.') }
    }
    load(); const timer = setInterval(load, 60000); return () => { live = false; clearInterval(timer) }
  }, [])

  const closed = trades.filter(t => t.result && t.result !== 'Open')
  let run = 0
  const curve = [...closed].sort((a, b) => String(a.date).localeCompare(String(b.date))).map(t => (run += Number(t.profitLoss) || 0))
  const lo = Math.min(0, ...curve), hi = Math.max(0, ...curve), span = hi - lo || 1
  const points = [0, ...curve].map((v, i) => `${(i / Math.max(1, curve.length)) * 300},${90 - ((v - lo) / span) * 80}`).join(' ')
  let done = []; try { const v = JSON.parse(localStorage.getItem('nx-academy-progress-v1') || '[]'); if (Array.isArray(v)) done = v } catch { /* none saved */ }
  const total = curriculum.reduce((n, c) => n + c.lessons.length, 0)
  const tracks = curriculum.map(c => [c.title || c.id, pct(done.filter(k => k.startsWith(c.id + ':')).length, c.lessons.length)]).filter(r => r[1] > 0)
  const a = ai?.total

  return <section className="nx-dash nx-perf">
    <h1>Your <em>performance</em></h1>
    <div className="nx-tabs" role="group" aria-label="Graph period">{['Daily', 'Weekly', 'Monthly'].map(t => <button type="button" aria-pressed={period === t} key={t} onClick={() => setPeriod(t)}>{t}</button>)}</div>
    <div className="nx-tiles">
      <Tile title="Trading win rate" suffix="%" value={pct(closed.filter(t => t.result === 'Win').length, closed.length)} period={period} items={closed.map(t => ({ date: t.date, win: t.result === 'Win' }))} />
      <Tile title="Trades recorded" value={trades.length} />
      <Tile title="Learning completed" suffix="%" value={pct(done.length, total)} />
      <Tile title="AI win rate" suffix="%" value={Math.round(a?.winRatePct || 0)} period={period} items={(ai?.history || []).map(r => ({ date: r.closed_at, win: r.status === 'win' }))} />
    </div>
    <div className="nx-section nx-trade">
    <h2>Your trading: journal win rate</h2>

        <div className="nx-rings"><Ring title="Win rate" value={pct(closed.filter(t => t.result === 'Win').length, closed.length)} note={closed.length + ' closed trades'} /></div>
        <div className="nx-card nx-graph"><strong>Profit and loss over time</strong>{curve.length ? <svg viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label="Running profit and loss"><polyline className="nx-line" pathLength="1" points={points} /></svg> : <p>Close a trade in your journal to draw this graph.</p>}</div>
    <Columns title="Your trading win rate over time" period={period} items={closed.map(t => ({ date: t.date, win: t.result === 'Win' }))} empty="Close a trade in your journal to draw this graph." />
    </div>
    <div className="nx-section nx-learn">
    <h2>Your learning journey</h2>

        <div className="nx-rings"><Ring title="Academy completed" value={pct(done.length, total)} note={`${done.length} of ${total} lessons`} /></div>
        <Bars title="Progress by track" rows={tracks} empty="Finish a lesson to see each track fill in." />
    </div>
    <div className="nx-section nx-ai">
    <h2>AI agents: how they are performing</h2>
    {a ? <>

        <div className="nx-rings"><Ring title="AI win rate" value={Math.round(a.winRatePct || 0)} note={a.closedTrades < 30 ? `Only ${a.closedTrades} closed: too few to judge` : a.closedTrades + ' closed signals'} /><Stat title="Signals" value={a.signals} /><Stat title="Waiting" value={a.pending} /></div>
        <Bars title="Win rate by AI trader" rows={Object.entries(ai.byAgent || {}).filter(([, m]) => m.closedTrades).map(([k, m]) => [k, Math.round(m.winRatePct || 0)])} empty="No AI signals have closed yet." />
      <label className="nx-pick">Show agent <select value={agent} onChange={e => setAgent(e.target.value)}>{['All', ...Object.keys(ai.byAgent || {})].map(k => <option key={k}>{k}</option>)}</select></label>
      <Columns title={agent === 'All' ? 'All agents over time' : agent + ' over time'} period={period} items={(ai.history || []).filter(r => agent === 'All' || r.agent === agent).map(r => ({ date: r.closed_at, win: r.status === 'win' }))} empty="No AI signals have closed yet." />
    </> : <p className="nx-card">{aiError || 'Loading AI results…'}</p>}
    </div>
  </section>
}
