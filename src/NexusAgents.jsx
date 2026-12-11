import { useEffect, useMemo, useState } from 'react'
import { Activity, Bot, ShieldCheck, Zap, Clock3, TrendingUp, LockKeyhole, Save, Radio, AlertTriangle } from 'lucide-react'

const DEFAULT_AGENTS = [
  { id: 'scalper', name: 'Nexus Scalper', subtitle: 'Short-duration setups', style: 'Scalping', timeframe: '1m', instruments: 'XAU/USD, EUR/USD', risk: '0.25', maxTrades: '3', maxLoss: '1.0', enabled: false, accent: 'blue' },
  { id: 'swing', name: 'Nexus Swing', subtitle: 'Multi-session market moves', style: 'Swing trading', timeframe: '4h', instruments: 'XAU/USD, GBP/USD', risk: '0.50', maxTrades: '2', maxLoss: '1.5', enabled: false, accent: 'silver' },
  { id: 'day', name: 'Nexus Day', subtitle: 'Intraday opportunities', style: 'Day trading', timeframe: '15m', instruments: 'XAU/USD, EUR/USD', risk: '0.25', maxTrades: '3', maxLoss: '1.0', enabled: false, accent: 'cyan' }
]
const STORE_KEY = 'yujay-nexus-agent-config-v1'

export default function NexusAgents() {
  const [accountType, setAccountType] = useState('demo')
  const [authority, setAuthority] = useState('autonomous')
  const [agents, setAgents] = useState(DEFAULT_AGENTS)
  const [saved, setSaved] = useState(false)
  const [activeAgent, setActiveAgent] = useState('scalper')

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORE_KEY) || 'null')
      if (stored) {
        if (['demo', 'live'].includes(stored.accountType)) setAccountType(stored.accountType)
        if (stored.authority === 'autonomous') setAuthority(stored.authority)
        if (Array.isArray(stored.agents)) setAgents(DEFAULT_AGENTS.map(base => ({ ...base, ...(stored.agents.find(item => item.id === base.id) || {}), enabled: false })))
      }
    } catch { /* Ignore invalid local settings and use safe defaults. */ }
  }, [])

  const selected = useMemo(() => agents.find(agent => agent.id === activeAgent) || agents[0], [agents, activeAgent])
  const updateAgent = (id, key, value) => {
    setAgents(current => current.map(agent => agent.id === id ? { ...agent, [key]: value, enabled: false } : agent))
    setSaved(false)
  }
  function saveSettings() {
    const safeAgents = agents.map(agent => ({ ...agent, enabled: false }))
    localStorage.setItem(STORE_KEY, JSON.stringify({ accountType, authority, agents: safeAgents, savedAt: new Date().toISOString() }))
    setAgents(safeAgents)
    setSaved(true)
  }

  return <section className="panel nexus-agents">
    <style>{`
      .nexus-agents{--na-blue:#1687ff;--na-muted:#9ba8b8}
      .na-hero{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;padding:18px;border:1px solid #35465b;border-radius:13px;background:linear-gradient(120deg,rgba(22,135,255,.13),rgba(180,195,215,.035))}
      .na-hero h2{margin:5px 0 7px}.na-hero p{max-width:650px}
      .na-hero-icon{display:grid;place-items:center;flex:0 0 48px;height:48px;border:1px solid #3b5876;border-radius:13px;color:#6dbdff;background:#10243a}
      .na-status{display:flex;align-items:flex-start;gap:9px;margin:14px 0;padding:12px 13px;border:1px solid #6a5230;border-radius:10px;background:rgba(140,98,30,.10);color:#e4c98f;font-size:11px;line-height:1.55}
      .na-status svg{flex:none;margin-top:1px}
      .na-toolbar{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:18px 0}
      .na-field{display:grid;gap:7px;color:#aab6c5;font-size:11px}
      .na-field select,.na-field input{width:100%;min-width:0;background:#0b1017;border:1px solid #344253;border-radius:8px;padding:11px 12px;color:#e5e9ef;outline:none}
      .na-field select:focus,.na-field input:focus{border-color:#1687ff;box-shadow:0 0 0 2px rgba(22,135,255,.14)}
      .na-agent-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px;margin:16px 0}
      .na-agent-card{min-width:0;padding:14px;border:1px solid #354253;border-radius:11px;background:linear-gradient(145deg,#151c26,#0e131a);text-align:left;color:#e5e9ef;cursor:pointer}
      .na-agent-card.selected{border-color:#1687ff;box-shadow:inset 0 0 0 1px rgba(22,135,255,.22);background:linear-gradient(145deg,#17283b,#0e151e)}
      .na-agent-top{display:flex;justify-content:space-between;gap:7px;align-items:center;color:#6dbdff}
      .na-agent-card h3{font-size:14px;margin:12px 0 4px}.na-agent-card p{font-size:10px;color:#9ba8b8;margin:0;line-height:1.5}
      .na-agent-card small{display:block;margin-top:12px;color:#b9c5d3;font-size:10px}
      .na-config{padding:16px;border:1px solid #354253;border-radius:11px;background:#0d1219}
      .na-config-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px}
      .na-config-head h3{margin:0;font-size:16px}.na-config-head small{color:#9ba8b8;font-size:10px}
      .na-config-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
      .na-footnote{font-size:10px;color:#9ba8b8;line-height:1.6;margin:13px 0 0}
      .na-save-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:16px}
      .na-save{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:11px 15px;border:1px solid #d6e0ea;border-radius:8px;background:linear-gradient(110deg,#e4e9ef,#aebccc);color:#101721;font-size:11px;font-weight:750}
      .na-saved{font-size:10px;color:#9acbff}
      .na-locked{display:flex;gap:8px;align-items:center;color:#d9c18b;font-size:10px;margin-top:12px}
      .na-risk-note{margin-top:14px;padding:12px;border:1px solid #3b4a5b;border-radius:9px;color:#aab6c5;font-size:10px;line-height:1.6}
      @media(max-width:720px){.na-agent-grid{grid-template-columns:1fr}.na-agent-card{display:grid;grid-template-columns:1fr auto;align-items:center}.na-agent-card h3{margin:8px 0 3px}.na-agent-card small{grid-column:1/-1;margin-top:7px}.na-toolbar{grid-template-columns:1fr}.na-hero{padding:14px}}
      @media(max-width:420px){.na-config{padding:12px}.na-config-grid{grid-template-columns:1fr}.na-hero-icon{display:none}}
    `}</style>
    <div className="na-hero">
      <div><span className="eyebrow">NEXUS AUTONOMOUS TRADING</span><h2>Meet your AI trading desk</h2><p className="muted">Configure three specialised agents from one control centre. Each agent will have its own strategy profile and risk limits.</p></div>
      <div className="na-hero-icon"><Bot size={25}/></div>
    </div>
    <div className="na-status"><AlertTriangle size={17}/><span><b>MT5 execution bridge not connected.</b> Settings can be prepared now, but no agent can place or manage real trades until the secure MT5 bridge is installed, authenticated and tested. Live trading will remain locked until demo validation is completed.</span></div>
    <div className="na-toolbar">
      <label className="na-field">MT5 account profile
        <select value={accountType} onChange={e => {setAccountType(e.target.value);setSaved(false)}}>
          <option value="demo">Demo account · testing first</option>
          <option value="live">Live account · protected / locked</option>
        </select>
      </label>
      <label className="na-field">Trading authority
        <select value={authority} onChange={e => {setAuthority(e.target.value);setSaved(false)}}>
          <option value="autonomous">Fully autonomous · within risk limits</option>
        </select>
      </label>
    </div>
    <div className="na-agent-grid">
      {agents.map(agent => <button type="button" key={agent.id} className={'na-agent-card '+(activeAgent===agent.id?'selected':'')} onClick={()=>setActiveAgent(agent.id)}>
        <div className="na-agent-top"><Bot size={20}/><span><Activity size={14}/></span></div>
        <h3>{agent.name}</h3><p>{agent.subtitle}</p><small>{agent.style} · {agent.timeframe} chart</small>
      </button>)}
    </div>
    <div className="na-config">
      <div className="na-config-head"><div><h3>{selected.name} settings</h3><small>Configure this agent's trading boundaries</small></div><span className="eyebrow">AGENT PROFILE</span></div>
      <div className="na-config-grid">
        <label className="na-field">Primary timeframe
          <select value={selected.timeframe} onChange={e=>updateAgent(selected.id,'timeframe',e.target.value)}>
            {(selected.id==='scalper'?['1m','5m','15m']:selected.id==='swing'?['1h','4h','1d']:['5m','15m','30m','1h']).map(v=><option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <label className="na-field">Allowed instruments
          <input value={selected.instruments} onChange={e=>updateAgent(selected.id,'instruments',e.target.value)} maxLength={120}/>
        </label>
        <label className="na-field">Risk per trade (%)
          <input type="number" min="0.1" max="1" step="0.05" value={selected.risk} onChange={e=>updateAgent(selected.id,'risk',e.target.value)}/>
        </label>
        <label className="na-field">Maximum open trades
          <input type="number" min="1" max="5" step="1" value={selected.maxTrades} onChange={e=>updateAgent(selected.id,'maxTrades',e.target.value)}/>
        </label>
        <label className="na-field">Daily loss limit (%)
          <input type="number" min="0.25" max="3" step="0.25" value={selected.maxLoss} onChange={e=>updateAgent(selected.id,'maxLoss',e.target.value)}/>
        </label>
        <label className="na-field">Agent trading style
          <input value={selected.style} readOnly/>
        </label>
      </div>
      <div className="na-locked"><LockKeyhole size={14}/> Agent activation is unavailable until the MT5 bridge and risk checks are online.</div>
      <p className="na-footnote">Risk values are configurable limits, not promises of maximum realised loss. Slippage, gaps, rejected orders and broker conditions can affect outcomes.</p>
    </div>
    <div className="na-risk-note"><ShieldCheck size={16} style={{verticalAlign:'-3px',marginRight:6,color:'#6dbdff'}}/> <b>Safety defaults:</b> all agents start disabled, no order execution is enabled from this page, and switching to a live profile does not unlock trading.</div>
    <div className="na-save-row"><button type="button" className="na-save" onClick={saveSettings}><Save size={15}/> Save agent setup</button>{saved&&<span className="na-saved" role="status">Settings saved on this device.</span>}</div>
  </section>
}
