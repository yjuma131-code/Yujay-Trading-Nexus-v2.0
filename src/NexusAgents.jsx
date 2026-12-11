import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowLeft, Bot, ShieldCheck, LockKeyhole, Save, AlertTriangle, TrendingUp, Gauge, CheckCircle2 } from 'lucide-react'

const AGENTS = [
  { id:'scalper', name:'Nexus Scalper', tag:'SCALPING AGENT', subtitle:'Short-term setups and fast position management', description:'Focuses on short timeframes, disciplined entries and tightly controlled trade duration.', timeframe:'1m', options:['1m','5m','15m'], accent:'blue' },
  { id:'swing', name:'Nexus Swing', tag:'SWING TRADING AGENT', subtitle:'Multi-session market opportunities', description:'Looks for broader market moves and manages positions across multiple sessions.', timeframe:'4h', options:['1h','4h','1d'], accent:'silver' },
  { id:'day', name:'Nexus Day', tag:'DAY TRADING AGENT', subtitle:'Intraday analysis and execution', description:'Finds and manages opportunities during the trading day, with session-aware risk controls.', timeframe:'15m', options:['5m','15m','30m','1h'], accent:'cyan' }
]
const INSTRUMENTS = ['XAU/USD','XAG/USD','EUR/USD','GBP/USD','USD/JPY','AUD/USD','USD/CAD','USD/CHF','NZD/USD','EUR/GBP','EUR/JPY','GBP/JPY','BTC/USDT','ETH/USDT','US30','US500','US100','UK100','GER40']
const KEY = 'yujay-nexus-agent-config-v2'
const defaults = Object.fromEntries(AGENTS.map(a => [a.id,{ timeframe:a.timeframe, instrument:'XAU/USD', balance:'100', riskAmount:'1', stopDistance:'5', valuePerLot:'1', maxTrades:'3', dailyLoss:'3', growthStep:'10', brokerServer:'', accountLogin:'', enabled:false }]))

export default function NexusAgents() {
  const [page,setPage] = useState('home')
  const [account,setAccount] = useState('demo')
  const [configs,setConfigs] = useState(defaults)
  const [saved,setSaved] = useState(false)
  const [confirmed,setConfirmed] = useState({})
  useEffect(() => {
    try {
      const data=JSON.parse(localStorage.getItem(KEY)||'null')
      if(data){ if(['demo','live'].includes(data.account))setAccount(data.account); if(data.configs)setConfigs(old=>Object.fromEntries(AGENTS.map(a=>[a.id,{...old[a.id],...(data.configs[a.id]||{}),enabled:false}]))); }
    } catch {}
  },[])
  const agent=AGENTS.find(a=>a.id===page)
  const config=agent?configs[agent.id]:null
  const update=(key,value)=>{setConfigs(old=>({...old,[agent.id]:{...old[agent.id],[key]:value,enabled:false}}));setSaved(false);setConfirmed(old=>({...old,[agent.id]:false}))}
  const calculation=useMemo(()=>{
    if(!config)return null
    const risk=Number(config.riskAmount), distance=Number(config.stopDistance), tick=Number(config.valuePerLot)
    const lot=risk/(distance*tick)
    return {lot:Number.isFinite(lot)&&lot>0?lot:null, balance:Number(config.balance), riskPct:Number(config.balance)>0?risk/Number(config.balance)*100:null}
  },[config])
  function save(){localStorage.setItem(KEY,JSON.stringify({account,configs,savedAt:new Date().toISOString()}));setSaved(true)}
  const css = `
    .nax{color:var(--text,#e7edf5)}.nax-hero{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding:20px;border:1px solid #34475d;border-radius:15px;background:linear-gradient(120deg,rgba(24,135,255,.16),rgba(190,205,220,.035))}
    .nax-hero h2{margin:7px 0}.nax-hero p{margin:0;max-width:660px;color:#aab8c8;line-height:1.6;font-size:12px}.nax-icon{display:grid;place-items:center;flex:none;width:48px;height:48px;border:1px solid #45627f;border-radius:13px;background:#10243a;color:#79c2ff}
    .nax-warning{display:flex;gap:9px;align-items:flex-start;margin:14px 0;padding:12px;border:1px solid #70572f;border-radius:10px;background:rgba(140,98,30,.1);color:#e6ca91;font-size:11px;line-height:1.6}.nax-warning svg{flex:none}
    .nax-account{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:17px 0}.nax-account label{font-size:11px;color:#aab8c8}.nax select,.nax input{width:100%;min-width:0;padding:11px 12px;border:1px solid #344253;border-radius:9px;background:#0b1017;color:#e7edf5;outline:none}.nax-account select{width:auto;min-width:190px}.nax-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin:15px 0}
    .nax-card{display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-height:190px;padding:17px;border:1px solid #35465b;border-radius:13px;background:linear-gradient(145deg,#151e29,#0d131b);color:#e7edf5;text-align:left;cursor:pointer;transition:border-color .15s,transform .15s}.nax-card:hover{border-color:#398fe0;transform:translateY(-2px)}.nax-card .top{display:flex;justify-content:space-between;width:100%;color:#75bdff}.nax-card h3{font-size:16px;margin:3px 0 0}.nax-card p{font-size:11px;line-height:1.55;color:#aab8c8;margin:0}.nax-card small{margin-top:auto;color:#8ebce7;font-size:10px;letter-spacing:.08em}
    .nax-back{display:inline-flex;gap:7px;align-items:center;padding:8px 0;margin:0 0 12px;border:0;background:none;color:#a9cfff;font-size:12px;cursor:pointer}.nax-subhead{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:15px}.nax-subhead h2{margin:5px 0}.nax-subhead p{margin:0;color:#aab8c8;font-size:12px;line-height:1.55}.nax-tag{font-size:9px;letter-spacing:.12em;color:#82c5ff}
    .nax-panel{padding:17px;border:1px solid #344253;border-radius:12px;background:#0d131b;margin:14px 0}.nax-panel h3{margin:0 0 14px;font-size:15px}.nax-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}.nax-field{display:grid;gap:7px;color:#b5c1cf;font-size:11px}.nax-field small{color:#8392a4;font-size:9px;line-height:1.45}.nax-result{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}.nax-metric{padding:13px;border:1px solid #31475e;border-radius:10px;background:rgba(28,91,145,.12)}.nax-metric small{display:block;color:#9eafc2;font-size:10px}.nax-metric strong{display:block;margin-top:5px;color:#d9ecff;font-size:17px;overflow-wrap:anywhere}.nax-confirm{display:flex;align-items:flex-start;gap:9px;margin-top:14px;padding:12px;border:1px solid #3a5268;border-radius:10px;color:#b9c9d9;font-size:11px;line-height:1.55}.nax-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:15px}.nax-primary{display:inline-flex;align-items:center;gap:8px;padding:11px 15px;border:1px solid #dce7f2;border-radius:9px;background:linear-gradient(110deg,#e4eaf1,#aebdce);color:#111a25;font-size:11px;font-weight:750;cursor:pointer}.nax-primary:disabled{opacity:.45;cursor:not-allowed}.nax-secondary{padding:10px 13px;border:1px solid #40546a;border-radius:9px;background:#121d29;color:#c8d6e5;font-size:11px;cursor:pointer}.nax-muted{font-size:10px;line-height:1.6;color:#94a4b6}.nax-locked{display:flex;gap:8px;align-items:center;margin-top:12px;color:#dfc58d;font-size:10px}.nax-ok{color:#9dd6ae;font-size:11px}.nax-agent-state{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.nax-state-pill{padding:6px 9px;border:1px solid #53677d;border-radius:99px;font-size:10px;color:#b9c9d9}.nax-state-pill.on{border-color:#397c5a;color:#a8e3bb;background:rgba(40,130,75,.12)}.nax-toggle{padding:9px 12px;border:1px solid #47627c;border-radius:9px;background:#122235;color:#d7eaff;font-size:11px;font-weight:700;cursor:pointer}.nax-toggle.stop{border-color:#8c5555;background:#291719;color:#ffd1d1}
    .nax-paper-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.nax-paper-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.nax-paper-status{padding:10px 12px;border:1px solid #344b62;border-radius:9px;background:#101d2a;color:#bcd8f2;font-size:11px;line-height:1.5}.nax-paper-history{display:grid;gap:8px;margin-top:12px}.nax-paper-row{display:flex;justify-content:space-between;gap:10px;padding:10px;border:1px solid #2d3c4d;border-radius:9px;font-size:11px}.nax-paper-row small{display:block;color:#93a5b8;margin-top:4px}.nax-paper-positive{color:#9dd6ae}.nax-paper-negative{color:#ffaaaa}
    @media(max-width:440px){.nax-paper-grid{grid-template-columns:1fr}}
    @media(max-width:760px){.nax-grid{grid-template-columns:1fr}.nax-card{min-height:145px}.nax-hero{padding:15px}.nax-result{grid-template-columns:1fr 1fr}}@media(max-width:440px){.nax-fields{grid-template-columns:1fr}.nax-icon{display:none}.nax-panel{padding:13px}.nax-result{grid-template-columns:1fr 1fr}}
  `
  return <section className="panel nax"><style>{css}</style>
    {page==='home'?<>
      <div className="nax-hero"><div><span className="eyebrow">NEXUS AUTONOMOUS TRADING</span><h2>Your AI trading desk</h2><p>Choose a specialist agent to open its own workspace. Each agent has its own instrument selection, risk amount, position sizing, account profile and activity area.</p></div><div className="nax-icon"><Bot size={25}/></div></div>
      <div className="nax-warning"><AlertTriangle size={17}/><span><b>MT5 bridge not connected.</b> You can configure and review each agent now. No live or demo orders can be placed until the secure MT5 connection and server-side risk checks are implemented and tested.</span></div>
      <div className="nax-account"><label htmlFor="nax-account">Account environment</label><select id="nax-account" value={account} onChange={e=>{setAccount(e.target.value);setSaved(false)}}><option value="demo">Demo account · test first</option><option value="live">Live account · protected</option></select><span className="nax-muted">Both environments are supported in the design; execution is not active yet.</span></div>
      <div className="nax-grid">{AGENTS.map(a=><button type="button" className="nax-card" key={a.id} onClick={()=>setPage(a.id)}><div className="top"><Bot size={22}/><Activity size={16}/></div><small>{a.tag}</small><h3>{a.name}</h3><p>{a.subtitle}</p><span className="nax-muted">Open {a.name} workspace →</span></button>)}</div>
      <div className="nax-actions"><button type="button" className="nax-primary" onClick={save}><Save size={15}/> Save account and agent setup</button>{saved&&<span className="nax-ok">Saved on this device.</span>}</div>
    </>:<>
      <button type="button" className="nax-back" onClick={()=>setPage('home')}><ArrowLeft size={16}/> All AI agents</button>
      <div className="nax-subhead"><div><span className="nax-tag">{agent.tag}</span><h2>{agent.name}</h2><p>{agent.description}</p></div><div className="nax-agent-state"><span className={'nax-state-pill'+(config.enabled?' on':'')}>{config.enabled?'ENABLED · WAITING FOR MT5':'STOPPED'}</span><button type="button" className={'nax-toggle'+(config.enabled?' stop':'')} onClick={()=>{setConfigs(old=>({...old,[agent.id]:{...old[agent.id],enabled:!old[agent.id].enabled}}));setSaved(false)}}>{config.enabled?'Stop agent':'Enable agent'}</button></div></div>
      <div className="nax-warning"><AlertTriangle size={17}/><span>This is the <b>{agent.name}</b> workspace. Settings and calculations are preparation only until MT5 supplies verified account and instrument contract data.</span></div>
      <div className="nax-panel"><h3><Bot size={16} style={{verticalAlign:'-3px',marginRight:7}}/>Broker connection profile · {agent.name}</h3><div className="nax-fields"><label className="nax-field">Broker server name<input type="text" autoComplete="off" placeholder="Exact server name from MT5" value={config.brokerServer||''} onChange={e=>update('brokerServer',e.target.value)}/><small>Enter the exact server name shown in your MT5 login screen.</small></label><label className="nax-field">MT5 account number / login<input type="text" inputMode="numeric" autoComplete="off" placeholder="Your MT5 login number" value={config.accountLogin||''} onChange={e=>update('accountLogin',e.target.value)}/><small>Each agent has its own connection profile. These details are currently saved only as non-secret settings.</small></label></div><div className="nax-warning"><LockKeyhole size={16}/><span><b>Password entry is intentionally not enabled yet.</b> We must finish secure server-side credential storage and the MT5 bridge before accepting MT5 passwords. Do not enter or send your password in chat.</span></div></div>
      <div className="nax-panel"><h3><Gauge size={16} style={{verticalAlign:'-3px',marginRight:7}}/>Account and trade instructions</h3><div className="nax-fields">
        <label className="nax-field">Account environment<select value={account} onChange={e=>{setAccount(e.target.value);setSaved(false)}}><option value="demo">Demo account</option><option value="live">Live account · locked pending validation</option></select></label>
        <label className="nax-field">Account balance ({account==='demo'?'demo':'live'} currency units)<input type="number" min="0" step="0.01" value={config.balance} onChange={e=>update('balance',e.target.value)}/><small>Temporary manual value. MT5 will provide the verified balance after connection.</small></label>
        <label className="nax-field">Instrument<select value={config.instrument} onChange={e=>update('instrument',e.target.value)}>{INSTRUMENTS.map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="nax-field">Amount to risk per trade<input type="number" min="0.01" step="0.01" value={config.riskAmount} onChange={e=>update('riskAmount',e.target.value)}/><small>You choose the cash amount you are willing to risk. The agent must never exceed it.</small></label>
        <label className="nax-field">Stop-loss distance (price units / points)<input type="number" min="0.00001" step="any" value={config.stopDistance} onChange={e=>update('stopDistance',e.target.value)}/><small>Position sizing needs the planned stop distance.</small></label>
        <label className="nax-field">Value per 1.00 lot for this stop distance<input type="number" min="0.00001" step="any" value={config.valuePerLot} onChange={e=>update('valuePerLot',e.target.value)}/><small>Temporary contract-value input. The MT5 bridge must fetch broker-specific tick/contract values before a real calculation.</small></label>
        <label className="nax-field">Analysis timeframe<select value={config.timeframe} onChange={e=>update('timeframe',e.target.value)}>{agent.options.map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="nax-field">Maximum simultaneous positions<input type="number" min="1" max="10" step="1" value={config.maxTrades} onChange={e=>update('maxTrades',e.target.value)}/></label>
        <label className="nax-field">Daily loss stop (% of starting daily equity)<input type="number" min="0.1" max="5" step="0.1" value={config.dailyLoss} onChange={e=>update('dailyLoss',e.target.value)}/></label>
        <label className="nax-field">Balance growth step for gradual sizing (%)<input type="number" min="1" max="50" step="1" value={config.growthStep} onChange={e=>update('growthStep',e.target.value)}/><small>Lot sizing will recalculate from the risk amount and current equity; increases must be gradual and capped by risk limits.</small></label>
      </div>
      <div className="nax-result"><div className="nax-metric"><small>Estimated position size</small><strong>{calculation?.lot?calculation.lot.toFixed(3)+' lots':'—'}</strong></div><div className="nax-metric"><small>Risk as % of balance</small><strong>{calculation?.riskPct!=null&&Number.isFinite(calculation.riskPct)?calculation.riskPct.toFixed(2)+'%':'—'}</strong></div><div className="nax-metric"><small>Chosen instrument</small><strong>{config.instrument}</strong></div></div>
      <p className="nax-muted">Illustrative sizing only: risk amount ÷ (stop distance × value per lot). Actual lot sizing must use the broker's live tick size, tick value, contract size, account currency, volume step and minimum/maximum volume from MT5, then round down to a permitted volume. The agent must skip a trade if it cannot keep risk within your chosen amount.</p>
      </div>
      <div className="nax-panel"><h3><TrendingUp size={16} style={{verticalAlign:'-3px',marginRight:7}}/>Gradual account growth policy</h3><p className="nax-muted">The agent recalculates size from current account equity and your fixed cash-risk rule. As equity grows, position size may rise in small broker-valid increments; it must not jump to arbitrary large lots. If equity falls, size decreases automatically. A hard maximum lot cap and daily loss stop are required.</p><div className="nax-confirm"><ShieldCheck size={17}/><span>Before any order, the agent will present the instrument, direction, entry, stop-loss, take-profit, cash risk, calculated lot size and account balance for your confirmation settings. Automatic execution is enabled only after all pre-trade checks pass.</span></div></div>
      <PaperTradingDesk agent={agent} config={config}/>
      <div className="nax-actions"><button type="button" className="nax-primary" onClick={()=>{save();setConfirmed(old=>({...old,[agent.id]:true}))}}><Save size={15}/> Save {agent.name} setup</button><button type="button" className="nax-secondary" onClick={()=>setPage('home')}>Back to agents</button>{confirmed[agent.id]&&<span className="nax-ok"><CheckCircle2 size={14} style={{verticalAlign:'-3px'}}/> Configuration saved for review.</span>}</div>
      <div className="nax-locked"><LockKeyhole size={14}/> {config.enabled?'Agent enable request saved. It is NOT trading yet; it will wait until a secure MT5 bridge is connected and validated.':'Agent is stopped. No trade decisions or orders will be sent.'}</div><p className="nax-muted">The Enable / Stop control currently records your requested state only. It does not execute trades until the backend bridge is implemented.</p>
    </>}
  </section>
}

function PaperTradingDesk({agent,config}) {
  const key='yujay-paper-'+agent.id+'-v1'
  const [entry,setEntry]=useState('')
  const [stop,setStop]=useState('')
  const [target,setTarget]=useState('')
  const [direction,setDirection]=useState('BUY')
  const [exitPrice,setExitPrice]=useState('')
  const [position,setPosition]=useState(null)
  const [history,setHistory]=useState([])
  const [message,setMessage]=useState('')
  useEffect(()=>{
    try {
      const saved=JSON.parse(localStorage.getItem(key)||'{}')
      setPosition(saved.position||null)
      setHistory(Array.isArray(saved.history)?saved.history:[])
    } catch {}
  },[key])
  useEffect(()=>{
    try { localStorage.setItem(key,JSON.stringify({position,history})) } catch {}
  },[key,position,history])
  function openPaperTrade(){
    const e=Number(entry), sl=Number(stop), tp=Number(target), risk=Number(config.riskAmount)
    if(![e,sl,tp,risk].every(Number.isFinite)||e<=0||risk<=0||sl<=0||tp<=0||sl===e||tp===e||(direction==='BUY'?(sl>=e||tp<=e):(sl<=e||tp>=e))){
      setMessage('Check entry, stop-loss, target and risk amount. Stop and target must be on the correct sides of entry.')
      return
    }
    if(position){setMessage('Close the current simulated position before opening another.');return}
    setPosition({direction,entry:e,stop:sl,target:tp,risk,openedAt:new Date().toISOString()})
    setExitPrice(String(e))
    setMessage('Paper position opened. No broker order was sent.')
  }
  function closePaperTrade(price,label='Manual close'){
    if(!position)return
    const exit=Number(price)
    if(!Number.isFinite(exit)||exit<=0){setMessage('Enter a valid simulated exit price.');return}
    const stopDistance=Math.abs(position.entry-position.stop)
    const sign=position.direction==='BUY'?1:-1
    const pnl=((exit-position.entry)*sign/stopDistance)*position.risk
    const record={...position,exit,pnl,closeReason:label,closedAt:new Date().toISOString()}
    setHistory(old=>[record,...old].slice(0,30))
    setPosition(null)
    setExitPrice(String(exit))
    setMessage('Simulated position closed. Estimated paper P/L: '+(pnl>=0?'+':'')+pnl.toFixed(2)+' (same currency units as configured risk).')
  }
  const total=history.reduce((sum,t)=>sum+t.pnl,0)
  return <div className="nax-panel">
    <h3><Activity size={16} style={{verticalAlign:'-3px',marginRight:7}}/>Paper trading simulator · {agent.name}</h3>
    <div className="nax-paper-status"><b>SIMULATION ONLY</b> · Uses prices you enter manually. No live market feed, AI signal, broker connection or real order execution is active. This lets us test trade sizing and trade-record behaviour safely.</div>
    {!position?<>
      <div className="nax-paper-grid" style={{marginTop:13}}>
        <label className="nax-field">Direction<select value={direction} onChange={e=>setDirection(e.target.value)}><option value="BUY">BUY</option><option value="SELL">SELL</option></select></label>
        <label className="nax-field">Simulated entry price<input type="number" min="0" step="any" value={entry} onChange={e=>setEntry(e.target.value)} placeholder="e.g. 2650.00"/></label>
        <label className="nax-field">Stop-loss price<input type="number" min="0" step="any" value={stop} onChange={e=>setStop(e.target.value)} placeholder="e.g. 2645.00"/></label>
        <label className="nax-field">Take-profit price<input type="number" min="0" step="any" value={target} onChange={e=>setTarget(e.target.value)} placeholder="e.g. 2660.00"/></label>
      </div>
      <div className="nax-paper-actions"><button type="button" className="nax-primary" onClick={openPaperTrade}>Open simulated {direction} position</button></div>
    </>:<>
      <div className="nax-paper-status" style={{marginTop:12}}><b>OPEN PAPER POSITION · {position.direction}</b><br/>{agent.name} · {config.instrument} · Entry {position.entry} · SL {position.stop} · TP {position.target} · Risk limit {position.risk}</div>
      <div className="nax-paper-grid" style={{marginTop:12}}>
        <label className="nax-field">Simulated exit price<input type="number" min="0" step="any" value={exitPrice} onChange={e=>setExitPrice(e.target.value)}/></label>
        <div className="nax-field"><span>Close position</span><div className="nax-paper-actions"><button type="button" className="nax-secondary" onClick={()=>closePaperTrade(position.stop,'Simulated stop-loss')}>At stop-loss</button><button type="button" className="nax-secondary" onClick={()=>closePaperTrade(position.target,'Simulated take-profit')}>At take-profit</button></div></div>
      </div>
      <div className="nax-paper-actions"><button type="button" className="nax-primary" onClick={()=>closePaperTrade(exitPrice)}>Close at entered price</button></div>
    </>}
    {message&&<p className="nax-muted" role="status">{message}</p>}
    <div className="nax-result"><div className="nax-metric"><small>Closed paper trades</small><strong>{history.length}</strong></div><div className="nax-metric"><small>Paper net P/L</small><strong className={total>=0?'nax-paper-positive':'nax-paper-negative'}>{total>=0?'+':''}{total.toFixed(2)}</strong></div><div className="nax-metric"><small>Current position</small><strong>{position?'OPEN':'NONE'}</strong></div></div>
    {history.length>0&&<div className="nax-paper-history"><b style={{fontSize:12}}>Recent simulated trades</b>{history.map((trade,i)=><div className="nax-paper-row" key={trade.closedAt+i}><span><b>{trade.direction} · {config.instrument}</b><small>Entry {trade.entry} → Exit {trade.exit} · {trade.closeReason}</small></span><b className={trade.pnl>=0?'nax-paper-positive':'nax-paper-negative'}>{trade.pnl>=0?'+':''}{trade.pnl.toFixed(2)}</b></div>)}</div>}
    <p className="nax-muted">P/L is estimated by scaling price movement against configured cash risk and stop distance. It excludes spread, commission, swap, slippage and broker contract specifications; it is not a broker-accurate statement.</p>
  </div>
}

