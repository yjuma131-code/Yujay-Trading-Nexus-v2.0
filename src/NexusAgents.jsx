import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase.js'
import { calculateRiskPlan, NEXUS_DEMO_RISK_POLICY } from './lib/nexusRiskEngine.js'
import { Activity, ArrowLeft, Bot, ShieldCheck, LockKeyhole, Save, AlertTriangle, TrendingUp, Gauge, CheckCircle2, Link2, RefreshCw, Unplug, Copy, Clock3, ChevronRight } from 'lucide-react'

const AGENTS = [
  { id:'scalper', name:'Nexus Scalper', tag:'SCALPING AGENT', subtitle:'Short-term setups and fast position management', description:'Short-term signals follow the same active-position limit as the trading rules.', timeframe:'1m', options:['1m','5m','15m'], accent:'blue' },
  { id:'swing', name:'Nexus Swing', tag:'SWING TRADING AGENT', subtitle:'Multi-session market opportunities', description:'One active signal per instrument; the next becomes available only after take profit or stop loss.', timeframe:'4h', options:['1h','4h','1d','1w'], accent:'silver' },
  { id:'day', name:'Nexus Day', tag:'DAY TRADING AGENT', subtitle:'Intraday analysis and execution', description:'Maximum one signal per instrument per trading day, even if the trade closes early.', timeframe:'15m', options:['5m','15m','30m','1h','4h','1d','1w'], accent:'cyan' }
]
const INSTRUMENTS = ['XAU/USD','XAG/USD','EUR/USD','GBP/USD','USD/JPY','AUD/USD','USD/CAD','USD/CHF','NZD/USD','EUR/GBP','EUR/JPY','GBP/JPY','BTCUSDm','ETH/USDT','US30','US500','US100','UK100','GER40']
const KEY = 'yujay-nexus-agent-config-v2'
const defaults = Object.fromEntries(AGENTS.map(a => [a.id,{ timeframe:a.timeframe, instrument:a.id==='scalper'?'BTCUSDm':'XAU/USD', balance:'100', riskAmount:'0.5', stopDistance:'5', valuePerLot:'1', maxTrades:'1', dailyLoss:'2', growthStep:'10', brokerServer:'', accountLogin:'', enabled:false }]))

function getTradePipResult(trade) {
  const symbol = String(trade.symbol || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const fallback = symbol.endsWith('JPY') ? 0.01 :
    ['EURUSD','GBPUSD','AUDUSD','NZDUSD','USDCAD','USDCHF','EURGBP','EURAUD','GBPAUD','USDSGD'].includes(symbol) ? 0.0001 :
    symbol === 'XAUUSD' ? 0.01 : symbol === 'XAGUSD' ? 0.001 :
    ['BTCUSD','BTCUSDT'].includes(symbol) ? 1 :
    ['ETHUSD','ETHUSDT'].includes(symbol) ? 0.1 :
    ['SOLUSD','SOLUSDT'].includes(symbol) ? 0.01 : 1;
  const entry = Number(trade.entry_price ?? trade.signal_price);
  const exit = Number(trade.exit_price);
  const size = Number(trade.market_context?.pipSize) || fallback;
  if (!Number.isFinite(entry) || !Number.isFinite(exit) || size <= 0) return null;
  const move = trade.direction === 'SELL' ? entry - exit : exit - entry;
  return { value: Number((move / size).toFixed(1)), unit: trade.market_context?.pipUnit || (['BTCUSD','BTCUSDT','ETHUSD','ETHUSDT','SOLUSD','SOLUSDT'].includes(symbol) ? 'price points' : ['US30','US500','US100','UK100','GER40'].includes(symbol) ? 'points' : 'pips') };
}

export default function NexusAgents() {
  const [page,setPage] = useState('home')
  const [homeTab,setHomeTab] = useState('agents')
  const [account,setAccount] = useState('demo')
  const [configs,setConfigs] = useState(defaults)
  const [saved,setSaved] = useState(false)
  const [confirmed,setConfirmed] = useState({})
  const [learning,setLearning] = useState(null)
  const [learningLoading,setLearningLoading] = useState(false)
  const [learningError,setLearningError] = useState('')
  const [outcomeDrafts,setOutcomeDrafts] = useState({})
  const [savingOutcome,setSavingOutcome] = useState('')
  const [mt5Sessions,setMt5Sessions] = useState([])
  const [showAllBrokerAccounts,setShowAllBrokerAccounts] = useState(false)
  const [historyAgentId,setHistoryAgentId] = useState('scalper')
  const [mt5Loading,setMt5Loading] = useState(false)
  const [mt5Error,setMt5Error] = useState('')
  const [pairingCode,setPairingCode] = useState('')
  const [pairingLoading,setPairingLoading] = useState(false)
  const [revokingSession,setRevokingSession] = useState('')
  const [analysisResults,setAnalysisResults] = useState({})
  const [analysisLoading,setAnalysisLoading] = useState(false)
  const [analysisError,setAnalysisError] = useState('')
  const [queueingCommand,setQueueingCommand] = useState(false)
  const [commandQueueResult,setCommandQueueResult] = useState(null)
  const [commandQueueError,setCommandQueueError] = useState('')
  const [monitorStatus,setMonitorStatus] = useState('idle')
  const [monitorLastRun,setMonitorLastRun] = useState('')
  const [clearingTrades,setClearingTrades] = useState(false)
  const [showAgentAside,setShowAgentAside] = useState(true)
  useEffect(() => {
    try {
      const data=JSON.parse(localStorage.getItem(KEY)||'null')
      if(data){ setAccount('demo'); if(data.configs)setConfigs(old=>Object.fromEntries(AGENTS.map(a=>{const merged={...old[a.id],...(data.configs[a.id]||{}),enabled:false};if(['BTC/USDT','BTCUSDT','BTCUSD'].includes(merged.instrument))merged.instrument='BTCUSDm';const equity=Number(merged.balance);const maxCashRisk=Number.isFinite(equity)&&equity>0?equity*NEXUS_DEMO_RISK_POLICY.riskPerTradePct/100:0;merged.riskAmount=String(Math.min(Math.max(0,Number(merged.riskAmount)||0),maxCashRisk));merged.maxTrades=String(NEXUS_DEMO_RISK_POLICY.maxOpenPositions);merged.dailyLoss=String(Math.min(Math.max(0.1,Number(merged.dailyLoss)||NEXUS_DEMO_RISK_POLICY.maxDailyLossPct),NEXUS_DEMO_RISK_POLICY.maxDailyLossPct));return [a.id,merged]}))); }
    } catch {}
  },[])
  async function getAccessToken() {
    const { data: sessionData } = await supabase.auth.getSession()
    const token = sessionData?.session?.access_token
    if (!token) throw new Error('Please sign in to manage broker accounts.')
    return token
  }

  async function loadMt5Sessions() {
    setMt5Loading(true); setMt5Error('')
    try {
      const token = await getAccessToken()
      const response = await fetch('/api/mt5/status', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Broker connections could not be loaded.')
      setMt5Sessions(payload.sessions || [])
    } catch (error) {
      setMt5Error(error.message || 'Broker connections could not be loaded.')
    } finally {
      setMt5Loading(false)
    }
  }


  async function loadAgentConfigs() {
    try {
      const token = await getAccessToken()
      const response = await fetch('/api/nexus/agents/config', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Agent schedules could not be loaded.')
      if (Array.isArray(payload.configs)) {
        setConfigs(old => {
          const next = { ...old }
          for (const item of payload.configs) {
            if (!AGENTS.some(agent => agent.id === item.agent)) continue
            next[item.agent] = { ...next[item.agent], instrument: item.symbol, timeframe: item.timeframe, enabled: item.enabled === true }
          }
          return next
        })
      }
    } catch (error) {
      setAnalysisError(error.message || 'Agent schedules could not be loaded.')
    }
  }

  async function persistAgentConfig(agentId, cfg) {
    const token = await getAccessToken()
    const response = await fetch('/api/nexus/agents/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ agent: agentId, symbol: cfg.instrument, timeframe: cfg.timeframe, enabled: cfg.enabled === true })
    })
    const payload = await response.json()
    if (!response.ok) throw new Error(payload.error || 'Agent schedule could not be saved.')
    return payload
  }

  async function createPairingCode() {
    setPairingLoading(true); setMt5Error('')
    try {
      const token = await getAccessToken()
      const response = await fetch('/api/mt5/pairing/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({})
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'A pairing code could not be created.')
      setPairingCode(payload.code || '')
    } catch (error) {
      setMt5Error(error.message || 'A pairing code could not be created.')
    } finally {
      setPairingLoading(false)
    }
  }

  async function runAgentAnalysis({ recordLearning = true } = {}) {
    if (!agent || !config) return
    setAnalysisLoading(true); setAnalysisError('')
    try {
      const token = await getAccessToken()
      const response = await fetch('/api/nexus/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ agent: agent.id, symbol: config.instrument === 'BTCUSDm' ? 'BTCUSD' : config.instrument, timeframe: config.timeframe, recordLearning })
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Market analysis could not be completed.')
      setAnalysisResults(old => ({ ...old, [agent.id]: payload }))
    } catch (error) {
      setAnalysisError(error.message || 'Market analysis could not be completed.')
    } finally {
      setAnalysisLoading(false)
    }
  }

  async function queueDemoPreflight() {
    if (!agent || !config) return;
    const analysis = analysisResults[agent.id]?.analysis;
    const direction = String(analysis?.decision || '').toUpperCase();
    const setup = analysis?.setup || {};
    if (!['BUY', 'SELL'].includes(direction) || Number(analysis?.confluenceScore) < 4) {
      setCommandQueueError('Only BUY or SELL signals with at least 4/5 confluence can be queued for this test.');
      return;
    }
    setQueueingCommand(true); setCommandQueueError(''); setCommandQueueResult(null);
    try {
      const token = await getAccessToken();
      const response = await fetch('/api/mt5/commands/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          agent: agent.id,
          symbol: (() => { const brokerSymbol = String(config.instrument || '').split('/').join('').toUpperCase(); return ['BTCUSDT','BTCUSD'].includes(brokerSymbol) ? 'BTCUSDm' : brokerSymbol; })(),
          direction,
          entry: Number(setup.entryReference),
          stopLoss: Number(setup.stopLoss),
          takeProfit: Number(setup.takeProfit),
          idempotencyKey: 'nexus-' + crypto.randomUUID()
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'The demo preflight command could not be queued.');
      setCommandQueueResult(payload);
    } catch (error) {
      setCommandQueueError(error.message || 'The demo preflight command could not be queued.');
    } finally {
      setQueueingCommand(false);
    }
  }

  useEffect(() => {
    const activeAgents = AGENTS.filter(item => configs[item.id]?.enabled)
    if (!activeAgents.length) { setMonitorStatus('idle'); return undefined }
    let stopped = false
    let timer
    const refreshServerRuns = async () => {
      try {
        const token = await getAccessToken()
        const response = await fetch('/api/nexus/agents/runs', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' })
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error || 'Server agent status could not be loaded.')
        if (stopped) return
        const latest = {}
        for (const run of (payload.runs || [])) if (!latest[run.agent]) latest[run.agent] = run
        setAnalysisResults(old => {
          const next = { ...old }
          for (const [agentId, run] of Object.entries(latest)) {
            if (run.analysis && run.run_status !== 'error') next[agentId] = { analysis: run.analysis, market: { source: run.data_source, priceType: 'Indicative market data' } }
          }
          return next
        })
        const newest = payload.runs?.[0]?.created_at
        if (newest) setMonitorLastRun(newest)
        setMonitorStatus('running')
        setAnalysisError('')
      } catch (error) {
        if (!stopped) { setMonitorStatus('error'); setAnalysisError(error.message || 'Server agent status could not be loaded.') }
      }
    }
    refreshServerRuns()
    timer = setInterval(refreshServerRuns, 30_000)
    return () => { stopped = true; clearInterval(timer) }
  }, [
    configs.scalper.enabled, configs.day.enabled, configs.swing.enabled
  ]);

  async function revokeMt5Session(sessionRef) {
    if (!window.confirm('Disconnect this MT5 account from NEXUSEL? The terminal will need to be paired again to reconnect.')) return
    setRevokingSession(sessionRef); setMt5Error('')
    try {
      const token = await getAccessToken()
      const response = await fetch('/api/mt5/sessions/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ sessionRef })
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'The account could not be disconnected.')
      await loadMt5Sessions()
    } catch (error) {
      setMt5Error(error.message || 'The account could not be disconnected.')
    } finally {
      setRevokingSession('')
    }
  }

  async function loadLearning() {
    setLearningLoading(true); setLearningError('')
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData?.session?.access_token
      if (!token) throw new Error('Please sign in to view your private learning records.')
      const response = await fetch('/api/nexus/learning/summary', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Learning history could not be loaded.')
      setLearning(payload)
    } catch (error) {
      setLearningError(error.message || 'Learning history could not be loaded.')
    } finally {
      setLearningLoading(false)
    }
  }

  async function clearAllPaperTrades() {
    if (!window.confirm('Permanently delete all simulated AI trades from Scalper, Day and Swing history? This cannot be undone. Verified MT5 broker deals and other learning records will be kept.')) return;
    setClearingTrades(true); setLearningError('');
    try {
      const token = await getAccessToken();
      const response = await fetch('/api/nexus/learning/paper-trades', {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + token },
        cache: 'no-store'
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Trade history could not be cleared.');
      await loadLearning();
      setLearningError(payload.cleared ? '' : 'There were no simulated trades to clear.');
    } catch (error) {
      setLearningError(error.message || 'Trade history could not be cleared.');
    } finally {
      setClearingTrades(false);
    }
  }

  async function saveOutcome(recordId) {
    const draft = outcomeDrafts[recordId] || { status: 'win', pnlAmount: '', riskAmount: '' }
    setSavingOutcome(recordId); setLearningError('')
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const token = sessionData?.session?.access_token
      if (!token) throw new Error('Please sign in again.')
      const response = await fetch('/api/nexus/learning/close', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          recordId, status: draft.status,
          pnlAmount: draft.pnlAmount === '' ? null : Number(draft.pnlAmount),
          riskAmount: draft.riskAmount === '' ? null : Number(draft.riskAmount)
        })
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Outcome could not be saved.')
      await loadLearning()
    } catch (error) {
      setLearningError(error.message || 'Outcome could not be saved.')
    } finally {
      setSavingOutcome('')
    }
  }

  useEffect(() => {
    if (page === 'home') { loadLearning(); loadMt5Sessions(); loadAgentConfigs() }
    else if (['scalper','day','swing','history'].includes(page)) loadLearning()
  }, [page])

  const agent=AGENTS.find(a=>a.id===page)
  const config=agent?configs[agent.id]:null
  const update=(key,value)=>{
    let next=value
    const equity=key==='balance'?Number(value):Number(config.balance)
    if(key==='riskAmount'&&value!==''&&Number.isFinite(equity))next=String(Math.min(Math.max(0,Number(value)),equity*NEXUS_DEMO_RISK_POLICY.riskPerTradePct/100))
    if(key==='dailyLoss'&&value!=='')next=String(Math.min(Number(value),NEXUS_DEMO_RISK_POLICY.maxDailyLossPct))
    if(key==='maxTrades')next=String(NEXUS_DEMO_RISK_POLICY.maxOpenPositions)
    const nextConfig={...config,[key]:next,enabled:false}
    if(key==='balance'&&Number.isFinite(equity)&&equity>=0&&Number(config.riskAmount)>equity*NEXUS_DEMO_RISK_POLICY.riskPerTradePct/100)nextConfig.riskAmount=String(equity*NEXUS_DEMO_RISK_POLICY.riskPerTradePct/100)
    setConfigs(old=>({...old,[agent.id]:nextConfig}))
    setSaved(false)
    setConfirmed(old=>({...old,[agent.id]:false}))
    persistAgentConfig(agent.id,nextConfig).catch(error=>setAnalysisError(error.message||'Agent schedule could not be paused while settings changed.'))
  }
  const calculation=useMemo(()=>{
    if(!config)return null
    const risk=Number(config.riskAmount), balance=Number(config.balance)
    const plan=calculateRiskPlan({
      riskAmount:risk,
      stopDistance:Number(config.stopDistance),
      valuePerLot:Number(config.valuePerLot),
      minLot:0.01,
      maxLot:100,
      lotStep:0.01
    })
    return {
      lot:plan.valid?plan.lots:null,
      balance,
      riskPct:balance>0?risk/balance*100:null,
      estimatedRisk:plan.valid?plan.estimatedRisk:null,
      reason:plan.valid?'':plan.reason
    }
  },[config])
  async function save(){try{localStorage.setItem(KEY,JSON.stringify({account,configs,savedAt:new Date().toISOString()}));for(const item of AGENTS)await persistAgentConfig(item.id,configs[item.id]);setSaved(true);setAnalysisError('')}catch(error){setSaved(false);setAnalysisError(error.message||'Agent settings could not be saved to the server.')}}
  const css = `
    .nax{color:var(--text,#e7edf5)}.nax-hero{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding:20px;border:1px solid #34475d;border-radius:15px;background:linear-gradient(120deg,rgba(24,135,255,.16),rgba(190,205,220,.035))}
    .nax-hero h2{margin:7px 0}.nax-hero p{margin:0;max-width:660px;color:#aab8c8;line-height:1.6;font-size:12px}.nax-icon{display:grid;place-items:center;flex:none;width:48px;height:48px;border:1px solid #45627f;border-radius:13px;background:#10243a;color:#79c2ff}
    .nax-warning{display:flex;gap:9px;align-items:flex-start;margin:14px 0;padding:12px;border:1px solid rgba(148,163,184,.24);border-radius:10px;background:rgba(148,163,184,.055);color:#b8c5d4;font-size:11px;line-height:1.6}.nax-warning b{color:#e3ebf4}.nax-warning svg{flex:none;color:#a9bacb}.nax-warning[role="alert"]{border-color:rgba(248,113,113,.28);background:rgba(248,113,113,.07);color:#f0b7bd}
    .nax-account{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:17px 0}.nax-account label{font-size:11px;color:#aab8c8}.nax select,.nax input{width:100%;min-width:0;padding:11px 12px;border:1px solid #344253;border-radius:9px;background:#0b1017;color:#e7edf5;outline:none}.nax-account select{width:auto;min-width:190px}.nax-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:18px 0}
    .nax-card{display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-height:190px;padding:16px;border:1px solid #35465b;border-radius:13px;background:linear-gradient(145deg,#151e29,#0d131b);color:#e7edf5;text-align:left;cursor:pointer;transition:border-color .15s,transform .15s}.nax-card:hover{border-color:#398fe0;transform:translateY(-2px)}.nax-card .top{display:flex;justify-content:space-between;width:100%;color:#75bdff}.nax-card h3{font-size:16px;margin:3px 0 0}.nax-card p{font-size:11px;line-height:1.55;color:#aab8c8;margin:0}.nax-card small{margin-top:auto;color:#8ebce7;font-size:10px;letter-spacing:.08em}
    .nax-back{display:inline-flex;gap:7px;align-items:center;padding:8px 0;margin:0 0 12px;border:0;background:none;color:#a9cfff;font-size:12px;cursor:pointer}.nax-subhead{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:15px}.nax-subhead h2{margin:5px 0}.nax-subhead p{margin:0;color:#aab8c8;font-size:12px;line-height:1.55}.nax-tag{font-size:9px;letter-spacing:.12em;color:#82c5ff}
    .nax-panel{padding:17px;border:1px solid #344253;border-radius:12px;background:#0d131b;margin:14px 0}.nax-panel h3{margin:0 0 14px;font-size:15px}.nax-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}.nax-field{display:grid;gap:7px;color:#b5c1cf;font-size:11px}.nax-field small{color:#8392a4;font-size:9px;line-height:1.45}.nax-result{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}.nax-metric{padding:13px;border:1px solid #31475e;border-radius:10px;background:rgba(28,91,145,.12)}.nax-metric small{display:block;color:#9eafc2;font-size:10px}.nax-metric strong{display:block;margin-top:5px;color:#d9ecff;font-size:17px;overflow-wrap:anywhere}.nax-confirm{display:flex;align-items:flex-start;gap:9px;margin-top:14px;padding:12px;border:1px solid #3a5268;border-radius:10px;color:#b9c9d9;font-size:11px;line-height:1.55}.nax-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:15px}.nax-primary{display:inline-flex;align-items:center;gap:8px;padding:11px 15px;border:1px solid #dce7f2;border-radius:9px;background:linear-gradient(110deg,#e4eaf1,#aebdce);color:#111a25;font-size:11px;font-weight:750;cursor:pointer}.nax-primary:disabled{opacity:.45;cursor:not-allowed}.nax-secondary{padding:10px 13px;border:1px solid #40546a;border-radius:9px;background:#121d29;color:#c8d6e5;font-size:11px;cursor:pointer}.nax-muted{font-size:10px;line-height:1.6;color:#94a4b6}.nax-locked{display:flex;gap:8px;align-items:center;margin-top:12px;color:#b8c5d4;font-size:10px}.nax-ok{color:#9dd6ae;font-size:11px}.nax-code{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px;border:1px dashed #5d7894;border-radius:10px;background:#0b1724}.nax-code strong{font-size:23px;letter-spacing:.16em;color:#d9ecff}.nax-session{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:12px;border:1px solid #344253;border-radius:10px;background:#111a25}.nax-session strong{font-size:12px}.nax-session small{display:block;color:#91a3b7;font-size:10px;line-height:1.5;margin-top:4px}.nax-status{display:inline-flex;align-items:center;gap:6px;font-size:10px;color:#a9b8c8}.nax-status.online{color:#9dd6ae}.nax-disconnect{padding:8px 10px;border:1px solid #765151;border-radius:8px;background:#261719;color:#ffd0d0;font-size:10px;cursor:pointer}.nax-clear{padding:10px 13px;border:1px solid #8c5555;border-radius:9px;background:#291719;color:#ffd1d1;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap}.nax-clear:disabled{opacity:.5;cursor:wait}.nax-steps{margin:10px 0 0;padding-left:19px;color:#aab8c8;font-size:11px;line-height:1.8}.nax-agent-state{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.nax-state-pill{padding:6px 9px;border:1px solid #53677d;border-radius:99px;font-size:10px;color:#b9c9d9}.nax-state-pill.on{border-color:#397c5a;color:#a8e3bb;background:rgba(40,130,75,.12)}.nax-toggle{padding:9px 12px;border:1px solid #47627c;border-radius:9px;background:#122235;color:#d7eaff;font-size:11px;font-weight:700;cursor:pointer}.nax-toggle.stop{border-color:#8c5555;background:#291719;color:#ffd1d1}
    .nax-agent-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,310px);gap:18px;align-items:start}
    .nax-agent-main{min-width:0}.nax-agent-aside{position:sticky;top:82px;display:grid;gap:12px;min-width:0}
    .nax-aside-card{padding:16px;border:1px solid rgba(178,153,255,.22);border-radius:16px;background:linear-gradient(145deg,rgba(36,29,59,.96),rgba(15,12,27,.98));box-shadow:0 14px 36px rgba(0,0,0,.22)}
    .nax-aside-card h3{margin:0 0 12px;font-size:13px;color:#f2edff}.nax-aside-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    .nax-aside-metric{padding:10px;border-radius:10px;background:rgba(8,7,16,.55);border:1px solid rgba(178,153,255,.13);min-width:0}
    .nax-aside-metric small{display:block;color:#aaa0c5;font-size:9px}.nax-aside-metric b{display:block;margin-top:5px;color:#f3edff;font-size:16px;overflow-wrap:anywhere}
    .nax-agent-switcher{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 15px;padding:9px;border:1px solid rgba(178,153,255,.18);border-radius:14px;background:rgba(13,10,23,.72)}
    .nax-agent-switcher button{flex:1;min-width:120px;padding:10px 12px;border:1px solid rgba(178,153,255,.14);border-radius:10px;background:rgba(255,255,255,.025);color:#c9bfdf;font-size:11px;font-weight:700;cursor:pointer}
    .nax-agent-switcher button.active{background:rgba(139,92,246,.23);border-color:rgba(196,181,253,.4);color:#f5efff}
    .nax-aside-toggle{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:10px 12px;border:1px solid rgba(178,153,255,.2);border-radius:11px;background:rgba(139,92,246,.09);color:#d9ccf6;font-size:11px;cursor:pointer}
    @media(max-width:1050px){.nax-agent-layout{grid-template-columns:minmax(0,1fr) 250px}}
    @media(max-width:850px){.nax-agent-layout{grid-template-columns:1fr}.nax-agent-aside{position:static;grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:760px){.nax-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.nax-card{min-height:172px;padding:12px;gap:8px}.nax-card h3{font-size:14px}.nax-card p{font-size:10px;line-height:1.45}.nax-card small{font-size:8px;letter-spacing:.05em}.nax-card .top svg{width:17px;height:17px}.nax-hero{padding:15px}.nax-result{grid-template-columns:1fr 1fr}}
    @media(max-width:560px){.nax-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.nax-card{min-height:158px;padding:9px;gap:7px;border-radius:11px}.nax-card h3{font-size:12px;overflow-wrap:anywhere}.nax-card p{font-size:9px;line-height:1.4}.nax-card small{font-size:7px;line-height:1.35;overflow-wrap:anywhere}.nax-card .nax-muted{font-size:8px;line-height:1.3}.nax-agent-aside{grid-template-columns:1fr}.nax-agent-switcher button{min-width:100%}}
    @media(max-width:440px){.nax-fields{grid-template-columns:1fr}.nax-icon{display:none}.nax-panel{padding:13px}.nax-result{grid-template-columns:1fr 1fr}}
  `
  return <section className="panel nax"><style>{css}</style>
    {page==='home'?<>
      <div className="nax-hero"><div><span className="eyebrow">NEXUS AUTONOMOUS TRADING</span><h2>Your AI trading desk</h2><p>Choose a specialist agent to open its own workspace. Each agent has its own instrument selection, risk amount, position sizing, account profile and activity area.</p></div><div className="nax-icon"><Bot size={25}/></div></div>
      <div className="nx-tabs" role="tablist" aria-label="AI trading desk sections">{[['agents','Agents'],['accounts','Broker accounts'],['performance','Performance']].map(([id,label])=><button type="button" role="tab" className="nx-tab" key={id} aria-selected={homeTab===id} onClick={()=>setHomeTab(id)}>{label}</button>)}</div>
      {homeTab==='agents'&&<>
      <div className="nax-grid">{AGENTS.map(a=><button type="button" className="nax-card" key={a.id} onClick={()=>setPage(a.id)}><div className="top"><Bot size={22}/><Activity size={16}/></div><small>{a.tag}</small><h3>{a.name}</h3><p>{a.subtitle}</p><span className="nax-muted">Open {a.name} workspace →</span></button>)}</div>
      <div className="nax-warning"><AlertTriangle size={17}/><span><b>MT5 terminal connection detected; trading is not enabled.</b> The connector currently reports heartbeat status only. Verified account and broker contract data must be received and checked by the server before any agent can be considered ready. No live or demo orders can be placed.</span></div>
      <div className="nax-account"><label htmlFor="nax-account">Account environment</label><select id="nax-account" value={account} onChange={e=>{setAccount(e.target.value);setSaved(false)}}><option value="demo">Demo account · test first</option><option value="live">Live account · protected</option></select><span className="nax-muted">Both environments are supported in the design; execution is not active yet.</span></div>
      <div className="nax-actions"><button type="button" className="nax-primary" onClick={save}><Save size={15}/> Save account and agent setup</button>{saved&&<span className="nax-ok">Saved on this device.</span>}</div>
      </>}
      {homeTab==='accounts'&&<div className="nax-panel">
        <div className="nax-subhead"><div><span className="nax-tag">MULTI-BROKER CONNECTION MANAGER</span><h2>Your broker accounts</h2><p>Connect your own MT5 accounts from brokers that provide MetaTrader 5. Each connection belongs to your Nexus login.</p></div><button type="button" className="nax-secondary" onClick={loadMt5Sessions} disabled={mt5Loading}><RefreshCw size={13}/> {mt5Loading?'Checking…':'Refresh'}</button></div>
        {mt5Error&&<p className="nax-warning" role="alert">{mt5Error}</p>}
        <div className="nax-warning"><LockKeyhole size={16}/><span>Do not enter your broker password on this website or send it to anyone. Log in to your own broker account inside MT5 first. Nexus pairs with the running terminal using a one-time code; it does not need your MetaQuotes account.</span></div>
        <div className="nax-actions"><button type="button" className="nax-primary" onClick={createPairingCode} disabled={pairingLoading}><Link2 size={15}/>{pairingLoading?'Generating…':'Connect an MT5 account'}</button></div>
        {pairingCode&&<div style={{marginTop:13}}>
          <div className="nax-code"><div><small className="nax-muted">ONE-TIME PAIRING CODE · EXPIRES IN 5 MINUTES</small><strong>{pairingCode}</strong></div><button type="button" className="nax-secondary" onClick={()=>{navigator.clipboard?.writeText(pairingCode)}}><Copy size={13}/> Copy code</button></div>
          <ol className="nax-steps">
            <li>Open the MT5 desktop terminal already logged into the broker account you want to connect.</li>
            <li>Open the NEXUSEL Engine Expert Advisor settings and paste this code into <b>InpPairingCode</b>.</li>
            <li>In MT5, allow WebRequest to <b>https://yujay-trading-nexus.onrender.com</b>, then attach the EA to a chart.</li>
            <li>Return here and refresh. The account will appear when its terminal sends a heartbeat.</li>
          </ol>
          <p className="nax-muted">To connect another broker account, generate a separate code and pair a separate MT5 terminal instance. Keep order execution disabled while we test.</p>
        </div>}
        <h3 style={{marginTop:18}}>Connected accounts</h3>
        {mt5Loading&&mt5Sessions.length===0?<p className="nax-muted">Checking your broker connections…</p>:mt5Sessions.length===0?<p className="nax-muted">No broker accounts paired yet. Connect an MT5 account to get started.</p>:(()=>{
          const sortedSessions=[...mt5Sessions].sort((a,b)=>Date.parse(b.createdAt||b.lastSeenAt||0)-Date.parse(a.createdAt||a.lastSeenAt||0));
          const visibleSessions=showAllBrokerAccounts?sortedSessions:sortedSessions.slice(0,2);
          return <>
            <div style={{display:'grid',gap:9}}>
              {visibleSessions.map(session=><div className="nax-session" key={session.sessionRef}>
                <div><strong>{session.brokerServer||'MT5 broker'} · {session.accountLogin||'Account login pending'}</strong>
                  <small>{session.account?.company||'Broker'} · {session.environment||'unknown'} account · {session.account?.currency||'currency pending'}</small>
                  <span className={'nax-status'+(session.connected?' online':'')}><span>●</span>{session.connected?'Online · terminal heartbeat received':'Offline · terminal not recently seen'}</span>
                  {session.account?.balance!=null&&<small>Balance {Number(session.account.balance).toFixed(2)} · Equity {Number(session.account.equity??0).toFixed(2)}</small>}
                  {session.lastSeenAt&&<small><Clock3 size={10} style={{verticalAlign:'-2px'}}/> Last seen {new Date(session.lastSeenAt).toLocaleString()}</small>}
                </div>
                <button type="button" className="nax-disconnect" onClick={()=>revokeMt5Session(session.sessionRef)} disabled={revokingSession===session.sessionRef}><Unplug size={12}/> {revokingSession===session.sessionRef?'Disconnecting…':'Disconnect'}</button>
              </div>)}
            </div>
            {sortedSessions.length>2&&<div className="nax-actions" style={{marginTop:10}}>
              <button type="button" className="nax-secondary" onClick={()=>setShowAllBrokerAccounts(value=>!value)}>{showAllBrokerAccounts?'Show Less':`See More (${sortedSessions.length-2} more)`}</button>
            </div>}
          </>;
        })()}
        <p className="nax-muted">Current support: broker accounts that can log in through MT5. Direct broker APIs and cloud-hosted MT5 terminals are separate future integrations. A connection shown here does not mean automated trading is enabled.</p>
      </div>}
      {homeTab==='performance'&&<div className="nax-panel">
        <div className="nax-subhead"><div><span className="nax-tag">NEXUSEL LEARNING ENGINE</span><h2>Agent performance</h2><p>Recorded analysis and trade outcomes. These statistics do not predict future results.</p></div><button type="button" className="nax-secondary" onClick={loadLearning} disabled={learningLoading}>{learningLoading?'Refreshing…':'Refresh'}</button></div>
        {learningError&&<p className="nax-warning" role="alert">{learningError}</p>}
        {learningLoading&&!learning?<p className="nax-muted">Loading your private learning history…</p>:learning?<>
          <div className="nax-result">
            <div className="nax-metric"><small>Recorded signals</small><strong>{learning.total?.signals ?? 0}</strong></div>
            <div className="nax-metric"><small>Closed trades</small><strong>{learning.total?.closedTrades ?? 0}</strong></div>
            <div className="nax-metric"><small>Win rate</small><strong>{learning.total?.winRatePct == null ? '—' : learning.total.winRatePct.toFixed(1)+'%'}</strong></div>
            <div className="nax-metric"><small>Average R</small><strong>{learning.total?.averageR == null ? '—' : learning.total.averageR+'R'}</strong></div>
            <div className="nax-metric"><small>Profit factor</small><strong>{learning.total?.profitFactor == null ? '—' : learning.total.profitFactor}</strong></div>
            <div className="nax-metric"><small>Net P/L</small><strong>{Number(learning.total?.netPnl || 0).toFixed(2)}</strong></div>
          </div>
          <div className="nax-fields" style={{marginTop:14}}>
            {AGENTS.map(a=><div className="nax-metric" key={a.id}><small>{a.name} · closed / win rate</small><strong>{learning.byAgent?.[a.id]?.closedTrades ?? 0} / {learning.byAgent?.[a.id]?.winRatePct == null ? '—' : learning.byAgent[a.id].winRatePct+'%'}</strong></div>)}
          </div>
          <h3 style={{marginTop:18}}>Verified MT5 closed-deal history</h3>
          <p className="nax-muted">Imported from the paired MT5 terminal. These are actual broker-terminal deal records, shown separately from AI signal outcomes because a deal is not automatically matched to an AI signal.</p>
          <div className="nax-result">
            <div className="nax-metric"><small>Imported exit deals</small><strong>{learning.actualTradeHistory?.totalClosedDeals ?? 0}</strong></div>
            <div className="nax-metric"><small>Profitable deals</small><strong>{learning.actualTradeHistory?.wins ?? 0}</strong></div>
            <div className="nax-metric"><small>Negative deals</small><strong>{learning.actualTradeHistory?.losses ?? 0}</strong></div>
            <div className="nax-metric"><small>Actual deal win rate</small><strong>{learning.actualTradeHistory?.winRatePct == null ? '—' : learning.actualTradeHistory.winRatePct+'%'}</strong></div>
            <div className="nax-metric"><small>Net P/L · account currency</small><strong>{Number(learning.actualTradeHistory?.netPnl || 0).toFixed(2)}</strong></div>
          </div>
          {(learning.actualTradeHistory?.recentDeals||[]).length===0?<p className="nax-muted">No MT5 closed deals received yet. The terminal must be paired and online with the updated Expert Advisor.</p>:
            <div style={{display:'grid',gap:8,marginTop:10}}>
              {(learning.actualTradeHistory?.recentDeals||[]).slice(0,10).map(deal=><div className="nax-metric" key={deal.deal_ticket}>
                <div style={{display:'flex',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}><strong>{deal.symbol} · {deal.deal_type}</strong><strong>{Number(deal.net_pnl).toFixed(2)}</strong></div>
                <p className="nax-muted">Ticket {deal.deal_ticket} · Volume {deal.volume} · {new Date(deal.deal_time).toLocaleString()}</p>
              </div>)}
            </div>}
          <h3 style={{marginTop:18}}>Pending signals · record the result</h3>
          {(learning.recentRecords||[]).filter(record=>record.status==='pending' && record.market_context?.paperTrade !== true).length===0?<p className="nax-muted">No pending learning records yet. New analyses will appear here when saved.</p>:
            (learning.recentRecords||[]).filter(record=>record.status==='pending' && record.market_context?.paperTrade !== true).map(record=>{
              const draft=outcomeDrafts[record.id]||{status:'win',pnlAmount:'',riskAmount:''}
              return <div className="nax-metric" key={record.id} style={{marginTop:10}}>
                <div style={{display:'flex',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}><strong>{record.agent} · {record.symbol}</strong><small>{record.direction} · {record.timeframe}</small></div>
                <p className="nax-muted">Signal: {record.signal_price ?? '—'} · SL: {record.stop_loss ?? '—'} · TP: {record.take_profit ?? '—'}</p>
                <div className="nax-fields">
                  <label className="nax-field">Outcome<select value={draft.status} onChange={e=>setOutcomeDrafts(old=>({...old,[record.id]:{...draft,status:e.target.value}}))}><option value="win">Win</option><option value="loss">Loss</option><option value="breakeven">Break-even</option><option value="expired">Expired / no trade</option></select></label>
                  <label className="nax-field">Net P/L (account currency)<input type="number" step="any" value={draft.pnlAmount} onChange={e=>setOutcomeDrafts(old=>({...old,[record.id]:{...draft,pnlAmount:e.target.value}}))}/></label>
                  <label className="nax-field">Initial risk amount<input type="number" min="0" step="any" value={draft.riskAmount} onChange={e=>setOutcomeDrafts(old=>({...old,[record.id]:{...draft,riskAmount:e.target.value}}))}/></label>
                </div>
                <div className="nax-actions"><button type="button" className="nax-primary" disabled={savingOutcome===record.id} onClick={()=>saveOutcome(record.id)}>{savingOutcome===record.id?'Saving…':'Save outcome'}</button><span className="nax-muted">Enter actual net P/L and initial risk to calculate R.</span></div>
              </div>
            })}
          <p className="nax-muted">{learning.note} Minimum evidence before strategy review: {learning.learningPolicy?.minimumEvidenceBeforeReview ?? 30} closed outcomes. Rules are not changed automatically.</p>
        </>:<p className="nax-muted">Sign in and refresh to load your Learning Engine data.</p>}
      </div>}
    </>:page==='history'?<>
      <button type="button" className="nax-back" onClick={()=>setPage(historyAgentId)}><ArrowLeft size={16}/> Back to {AGENTS.find(item=>item.id===historyAgentId)?.name||'AI agent'}</button>
      <div className="nax-subhead"><div><span className="nax-tag">COMPLETE PAPER-TRADE RECORD</span><h2>{AGENTS.find(item=>item.id===historyAgentId)?.name||'AI Agent'} · Trade History</h2><p>All simulated trades for this agent, newest first. Records remain here after they leave the main five-trade view.</p></div><button type="button" className="nax-clear" onClick={clearAllPaperTrades} disabled={clearingTrades}>{clearingTrades?'Clearing…':'Clear all trades'}</button></div>
      {learningError&&<p className="nax-warning" role="alert">{learningError}</p>}
      {learningLoading&&!learning?<p className="nax-muted">Loading complete trade history…</p>:(()=>{
        const historyTrades=[...(learning?.paperTradeHistory?.records||learning?.recentRecords||[])].filter(record=>record.agent===historyAgentId&&record.market_context?.paperTrade===true).sort((a,b)=>Date.parse(b.created_at||0)-Date.parse(a.created_at||0));
        const wins=historyTrades.filter(trade=>trade.status==='win').length;
        const losses=historyTrades.filter(trade=>trade.status==='loss').length;
        const open=historyTrades.filter(trade=>trade.status==='pending').length;
        const closed=wins+losses;
        const winRate=closed?((wins/closed)*100).toFixed(1)+'%':'—';
        const netR=historyTrades.reduce((sum,trade)=>sum+(trade.outcome_r==null?0:Number(trade.outcome_r)||0),0);
        return <div style={{display:'grid',gap:12}}>
          <div className="nax-result"><div className="nax-metric"><small>Total simulated</small><strong>{historyTrades.length}</strong></div><div className="nax-metric"><small>Wins</small><strong>{wins}</strong></div><div className="nax-metric"><small>Losses</small><strong>{losses}</strong></div><div className="nax-metric"><small>Open</small><strong>{open}</strong></div><div className="nax-metric"><small>Win rate</small><strong>{winRate}</strong></div><div className="nax-metric"><small>Net result</small><strong>{netR.toFixed(2)}R</strong></div></div>
          {historyTrades.length===0?<p className="nax-muted">No simulated trades are recorded for this agent yet.</p>:<div style={{display:'grid',gap:9}}>{historyTrades.map(trade=>{
            const status=trade.status==='win'?'TAKE PROFIT':trade.status==='loss'?'STOP LOSS':'OPEN';
            const tone=trade.status==='win'?'#55d6a2':trade.status==='loss'?'#ff8585':'#f0c674';
            const pipResult=trade.market_context?.outcomePips!=null?{value:Number(trade.market_context.outcomePips),unit:trade.market_context?.pipUnit||'pips'}:getTradePipResult(trade);
            return <div className="nax-metric" key={trade.id}><div style={{display:'flex',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}><strong>{trade.direction} · {trade.symbol}</strong><strong style={{color:tone}}>{status}</strong></div><p className="nax-muted">Entry {trade.entry_price??trade.signal_price??'—'} · SL {trade.stop_loss??'—'} · TP {trade.take_profit??'—'}{trade.exit_price!=null?' · Exit '+trade.exit_price:''}</p>{pipResult&&<p className="nax-muted"><b>Movement: <span style={{color:pipResult.value>=0?'#55d6a2':'#ff8585'}}>{pipResult.value>0?'+':''}{pipResult.value.toFixed(1)} {pipResult.unit}</span></b></p>}<p className="nax-muted">Opened {trade.created_at?new Date(trade.created_at).toLocaleString():'—'}{trade.closed_at?' · Closed '+new Date(trade.closed_at).toLocaleString():''}{trade.outcome_r!=null?' · Result '+trade.outcome_r+'R':''}</p>{trade.outcome_notes&&<p className="nax-muted">{trade.outcome_notes}</p>}</div>;
          })}</div>}
          <div className="nax-actions"><button type="button" className="nax-secondary" onClick={loadLearning} disabled={learningLoading}>{learningLoading?'Refreshing…':'Refresh history'}</button><button type="button" className="nax-secondary" onClick={()=>setPage(historyAgentId)}>Back to agent</button></div>
        </div>;
      })()}
    </>:<>
      <div className="nax-agent-layout"><div className="nax-agent-main">
      <div className="nax-agent-switcher" aria-label="Choose AI agent">
        {AGENTS.map(item=><button type="button" key={item.id} className={page===item.id?'active':''} onClick={()=>setPage(item.id)}>{item.name}</button>)}
        <button type="button" onClick={()=>setShowAgentAside(value=>!value)}>{showAgentAside?'Hide':'Show'} details panel</button>
      </div>
      <button type="button" className="nax-back" onClick={()=>setPage('home')}><ArrowLeft size={16}/> All AI agents</button>
      <div className="nax-subhead"><div><span className="nax-tag">{agent.tag}</span><h2>{agent.name}</h2><p>{agent.description}</p></div><div className="nax-agent-state"><span className={'nax-state-pill'+(config.enabled?' on':'')}>{config.enabled?'AUTO-MONITORING':'STOPPED'}</span><button type="button" className={'nax-toggle'+(config.enabled?' stop':'')} onClick={async()=>{const next={...config,enabled:!config.enabled};setConfigs(old=>({...old,[agent.id]:next}));setSaved(false);try{await persistAgentConfig(agent.id,next);setAnalysisError('')}catch(error){setConfigs(old=>({...old,[agent.id]:{...old[agent.id],enabled:config.enabled}}));setAnalysisError(error.message||'Agent schedule could not be updated.')}}}>{config.enabled?'Stop monitoring':'Start monitoring'}</button></div></div>
      <div className="nax-warning"><AlertTriangle size={17}/><span>This is the <b>{agent.name}</b> workspace. Settings and calculations are preparation only until MT5 supplies verified account and instrument contract data.</span></div>
      <details className="nax-panel-disclosure"><summary>Broker assignment<ChevronRight size={16}/></summary><div className="nax-panel"><h3><Bot size={16} style={{verticalAlign:'-3px',marginRight:7}}/>Broker account assignment · {agent.name}</h3><div className="nax-fields"><label className="nax-field">Choose this agent's broker account<select value={config.sessionRef||''} onChange={e=>update('sessionRef',e.target.value)}><option value="">Select a connected MT5 account</option>{mt5Sessions.map(session=><option key={session.sessionRef} value={session.sessionRef}>{session.brokerServer||'MT5 broker'} · {session.accountLogin||'Account'} · {session.connected?'Online':'Offline'}</option>)}</select><small>Each AI agent can be assigned to one of your own connected broker accounts. This is an account display preference only. Analysis scheduling is server-side; no order routing or execution is enabled.</small></label><div className="nax-field"><span>Connection availability</span><small>{mt5Sessions.length===0?'No MT5 accounts are paired yet. Return to Your broker accounts and connect one.':'Your paired accounts appear in the selector. An offline terminal cannot receive broker-side orders.'}</small></div></div><div className="nax-warning"><LockKeyhole size={16}/><span>Never enter your broker password here. Log in through the broker's MT5 terminal and pair it with the one-time Nexus code. Order execution remains disabled.</span></div></div></details>
      <details className="nax-panel-disclosure"><summary>Native market analysis<ChevronRight size={16}/></summary><div className="nax-panel"><h3><Activity size={16} style={{verticalAlign:'-3px',marginRight:7}}/>Native market analysis · {agent.name}</h3>
        <div className="nax-metric" style={{marginBottom:12}}><small>Automatic monitoring · {agent.id==='scalper'?'every 60 seconds':agent.id==='day'?'every 5 minutes':'every 15 minutes'}</small><strong>{config.enabled?(monitorStatus==='error'?'NEEDS ATTENTION':'RUNNING'):'STOPPED'}</strong><p className="nax-muted">{monitorLastRun?'Last check: '+new Date(monitorLastRun).toLocaleString():'No automatic check yet.'} · Analysis runs on the server schedule and is recorded for this account. It uses indicative BiQuote candles, not broker-executable prices.</p></div>
        <p className="nax-muted">Run the NEXUSEL native strategy against recent closed market candles for this agent's selected instrument and timeframe. Manual analysis can be saved to learning history; automatic monitoring checks do not create repetitive records. No orders are placed or prepared.</p>
        <div className="nax-actions"><button type="button" className="nax-primary" onClick={runAgentAnalysis} disabled={analysisLoading}><Activity size={15}/>{analysisLoading?'Analysing market…':'Run market analysis'}</button><span className="nax-muted">Source: BiQuote indicative candles · 180-bar request</span></div>
        {analysisError&&<p className="nax-warning" role="alert">{analysisError}</p>}
        {analysisResults[agent.id]&&(()=>{const result=analysisResults[agent.id].analysis;return <div style={{marginTop:14}}>
          <div className="nax-result"><div className="nax-metric"><small>Decision</small><strong>{result.decision||'WAIT'}</strong></div><div className="nax-metric"><small>Confluence</small><strong>{result.confluenceScore??0}/{result.maxConfluenceScore??5}</strong></div><div className="nax-metric"><small>Last closed price</small><strong>{result.indicators?.lastClosedPrice??'—'}</strong></div></div>
          {result.setup&&<div className="nax-result"><div className="nax-metric"><small>Entry reference</small><strong>{result.setup.entryReference}</strong></div><div className="nax-metric"><small>Stop loss</small><strong>{result.setup.stopLoss}</strong></div><div className="nax-metric"><small>Take profit</small><strong>{result.setup.takeProfit}</strong></div></div>}
          <p className="nax-muted"><b>Analysis reasons</b></p><ul className="nax-steps">{(result.reasons||[]).map((reason,index)=><li key={index}>{reason}</li>)}</ul>
          <p className="nax-muted">{result.confidenceMeaning||'Confluence is not a probability of profit.'} · {analysisResults[agent.id].market?.priceType||'Indicative market data'} · {result.analysedAt?new Date(result.analysedAt).toLocaleString():''}</p>
          <p className="nax-warning"><LockKeyhole size={15}/><span>This is a research signal only. Verify it against your broker's MT5 prices. Spread, slippage, commission, news, contract specifications and margin are not yet validated. No order has been sent.</span></p>
          {['BUY','SELL'].includes(String(result.decision||'').toUpperCase()) && Number(result.confluenceScore)>=4 && result.setup && <div className="nax-panel" style={{marginTop:12}}>
            <h3><ShieldCheck size={16} style={{verticalAlign:'-3px',marginRight:7}}/>Demo command pipeline test</h3>
            <p className="nax-muted">This stores the signal in the demo command queue for integration testing only. The terminal may receive this command only for preflight checks. Order execution is disabled, so no broker order can be placed. The command expires after five minutes.</p>
            <button type="button" className="nax-secondary" onClick={queueDemoPreflight} disabled={queueingCommand}><LockKeyhole size={14}/>{queueingCommand?'Queueing test command…':'Queue demo preflight (no order)'}</button>
            {commandQueueError&&<p className="nax-warning" role="alert">{commandQueueError}</p>}
            {commandQueueResult&&<p className="nax-muted" role="status">Command {commandQueueResult.command?.status||'stored'} · {commandQueueResult.duplicate?'Existing command reused.':'New command created.'} · Preflight-only delivery · Execution disabled · No order sent.</p>}
          </div>}
          <div className="nax-panel" style={{marginTop:14}}>
            <h3><Activity size={16} style={{verticalAlign:'-3px',marginRight:7}}/>Simulated trade outcomes</h3>
            <p className="nax-muted">Automatic paper trades from strong BUY/SELL signals (4/5 or higher). Outcomes are checked against completed BiQuote candles, not Exness fills. If one candle touches both SL and TP, it is conservatively counted as a stop loss.</p>
            {learningLoading&&!learning?<p className="nax-muted">Loading simulated trade history…</p>:(()=>{
              const trades=[...(learning?.paperTradeHistory?.records||learning?.recentRecords||[])].filter(record=>record.agent===agent.id && record.market_context?.paperTrade===true).sort((a,b)=>Date.parse(b.created_at||0)-Date.parse(a.created_at||0));
              const wins=trades.filter(trade=>trade.status==='win').length;
              const losses=trades.filter(trade=>trade.status==='loss').length;
              const open=trades.filter(trade=>trade.status==='pending').length;
              const closed=wins+losses;
              const winRate=closed?((wins/closed)*100).toFixed(1)+'%':'—';
              const netR=trades.reduce((sum,trade)=>sum+(trade.outcome_r==null?0:Number(trade.outcome_r)||0),0);
              return <div style={{display:'grid',gap:10}}>
                <div className="nax-result">
                  <div className="nax-metric"><small>Total simulated</small><strong>{trades.length}</strong></div>
                  <div className="nax-metric"><small>Wins</small><strong>{wins}</strong></div>
                  <div className="nax-metric"><small>Losses</small><strong>{losses}</strong></div>
                  <div className="nax-metric"><small>Open</small><strong>{open}</strong></div>
                  <div className="nax-metric"><small>Win rate</small><strong>{winRate}</strong></div>
                  <div className="nax-metric"><small>Net result</small><strong>{netR.toFixed(2)}R</strong></div>
                </div>
                {trades.length===0?<p className="nax-muted">No simulated trades recorded yet. Keep automatic monitoring active; the next qualifying setup will be tracked.</p>:
                  <>
                  <div style={{display:'grid',gap:9}}>
                   {trades.slice(0,5).map(trade=>{
                      const status=trade.status==='win'?'TAKE PROFIT':trade.status==='loss'?'STOP LOSS':'OPEN';
                      const tone=trade.status==='win'?'#55d6a2':trade.status==='loss'?'#ff8585':'#f0c674';
                      const pipResult=trade.market_context?.outcomePips!=null
                        ? { value:Number(trade.market_context.outcomePips), unit:trade.market_context?.pipUnit||'pips' }
                        : getTradePipResult(trade);
                      return <div className="nax-metric" key={trade.id}>
                        <div style={{display:'flex',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}>
                          <strong>{trade.direction} · {trade.symbol}</strong>
                          <strong style={{color:tone}}>{status}</strong>
                        </div>
                        <p className="nax-muted">Entry {trade.entry_price??trade.signal_price??'—'} · SL {trade.stop_loss??'—'} · TP {trade.take_profit??'—'}{trade.exit_price!=null?' · Exit '+trade.exit_price:''}</p>
                        {pipResult&&<p className="nax-muted"><b>Movement: <span style={{color:pipResult.value>=0?'#55d6a2':'#ff8585'}}>{pipResult.value>0?'+':''}{pipResult.value.toFixed(1)} {pipResult.unit}</span></b></p>}
                        <p className="nax-muted">Opened {trade.created_at?new Date(trade.created_at).toLocaleString():'—'}{trade.closed_at?' · Closed '+new Date(trade.closed_at).toLocaleString():''}{trade.outcome_r!=null?' · Result '+trade.outcome_r+'R':''}</p>
                        {trade.outcome_notes&&<p className="nax-muted">{trade.outcome_notes}</p>}
                      </div>
                    })}
                  </div>
                  
                  </>}

              </div>;
            })()}
            <div className="nax-actions"><button type="button" className="nax-secondary" onClick={()=>{setHistoryAgentId(agent.id);setPage('history')}}>Open trade history <ArrowLeft size={13} style={{transform:'rotate(180deg)'}}/></button><button type="button" className="nax-secondary" onClick={loadLearning} disabled={learningLoading}>{learningLoading?'Refreshing…':'Refresh outcomes'}</button></div>
          </div>

        </div>})()}
      </div></details>
      <details className="nax-panel-disclosure"><summary>Account and trade instructions<ChevronRight size={16}/></summary><div className="nax-panel"><h3><Gauge size={16} style={{verticalAlign:'-3px',marginRight:7}}/>Account and trade instructions</h3><div className="nax-fields">
        <label className="nax-field">Account environment<select value={account} onChange={e=>{setAccount(e.target.value);setSaved(false)}}><option value="demo">Demo account</option><option value="live" disabled>Live account · locked pending validation</option></select></label>
        <label className="nax-field">Account balance ({account==='demo'?'demo':'live'} currency units)<input type="number" min="0" step="0.01" value={config.balance} onChange={e=>update('balance',e.target.value)}/><small>Temporary manual value. MT5 will provide the verified balance after connection.</small></label>
        <label className="nax-field">Instrument<select value={config.instrument} onChange={e=>update('instrument',e.target.value)}>{INSTRUMENTS.map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="nax-field">Amount to risk per trade<input type="number" min="0" max={Math.max(0,Number(config.balance)*NEXUS_DEMO_RISK_POLICY.riskPerTradePct/100)} step="0.01" value={config.riskAmount} onChange={e=>update('riskAmount',e.target.value)}/><small>Configuration ceiling: {NEXUS_DEMO_RISK_POLICY.riskPerTradePct}% of demo equity. MT5 must independently verify actual risk before execution.</small></label>
        <label className="nax-field">Stop-loss distance (price units / points)<input type="number" min="0.00001" step="any" value={config.stopDistance} onChange={e=>update('stopDistance',e.target.value)}/><small>Position sizing needs the planned stop distance.</small></label>
        <label className="nax-field">Value per 1.00 lot for this stop distance<input type="number" min="0.00001" step="any" value={config.valuePerLot} onChange={e=>update('valuePerLot',e.target.value)}/><small>Temporary contract-value input. The MT5 bridge must fetch broker-specific tick/contract values before a real calculation.</small></label>
        <label className="nax-field">Analysis timeframe<select value={config.timeframe} onChange={e=>update('timeframe',e.target.value)}>{agent.options.map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="nax-field">Maximum simultaneous positions<input type="number" min="1" max={NEXUS_DEMO_RISK_POLICY.maxOpenPositions} step="1" value={config.maxTrades} onChange={e=>update('maxTrades',e.target.value)}/><small>Configured to one position for this agent. The MT5 bridge must enforce the account-wide limit before execution.</small></label>
        <label className="nax-field">Daily loss stop (% of starting daily equity)<input type="number" min="0.1" max={NEXUS_DEMO_RISK_POLICY.maxDailyLossPct} step="0.1" value={config.dailyLoss} onChange={e=>update('dailyLoss',e.target.value)}/><small>Configuration ceiling: {NEXUS_DEMO_RISK_POLICY.maxDailyLossPct}%. MT5 must verify drawdown from the day's starting equity before execution.</small></label>
        <label className="nax-field">Balance growth step for gradual sizing (%)<input type="number" min="1" max="50" step="1" value={config.growthStep} onChange={e=>update('growthStep',e.target.value)}/><small>Lot sizing will recalculate from the risk amount and current equity; increases must be gradual and capped by risk limits.</small></label>
      </div>
      <div className="nax-result"><div className="nax-metric"><small>Estimated position size</small><strong>{calculation?.lot?calculation.lot.toFixed(3)+' lots':'—'}</strong></div><div className="nax-metric"><small>Risk as % of balance</small><strong>{calculation?.riskPct!=null&&Number.isFinite(calculation.riskPct)?calculation.riskPct.toFixed(2)+'%':'—'}</strong></div><div className="nax-metric"><small>Chosen instrument</small><strong>{config.instrument}</strong></div></div>
      <p className="nax-muted">Shared risk engine: the calculated volume is rounded down to the configured volume step so estimated loss does not exceed the cash-risk input. {calculation?.reason||''} These displayed contract limits are placeholders until MT5 reports the broker's actual tick size, tick value, contract size, account currency, volume step and minimum/maximum volume. No order is sent by this calculator.</p>
      </div></details>
      <details className="nax-panel-disclosure"><summary>Gradual account growth policy<ChevronRight size={16}/></summary><div className="nax-panel"><h3><TrendingUp size={16} style={{verticalAlign:'-3px',marginRight:7}}/>Gradual account growth policy</h3><p className="nax-muted">The agent recalculates size from current account equity and your fixed cash-risk rule. As equity grows, position size may rise in small broker-valid increments; it must not jump to arbitrary large lots. If equity falls, size decreases automatically. A hard maximum lot cap and daily loss stop are required.</p><div className="nax-confirm"><ShieldCheck size={17}/><span>Before any order, the agent will present the instrument, direction, entry, stop-loss, take-profit, cash risk, calculated lot size and account balance for your confirmation settings. Automatic broker execution is disabled. Passing analysis or risk checks never authorizes an order.</span></div></div></details>
      <div className="nax-actions"><button type="button" className="nax-primary" onClick={()=>{save();setConfirmed(old=>({...old,[agent.id]:true}))}}><Save size={15}/> Save {agent.name} setup</button><button type="button" className="nax-secondary" onClick={()=>setPage('home')}>Back to agents</button>{confirmed[agent.id]&&<span className="nax-ok"><CheckCircle2 size={14} style={{verticalAlign:'-3px'}}/> Configuration saved for review.</span>}</div>
      <div className="nax-locked"><LockKeyhole size={14}/> {config.enabled?'Server-side analysis monitoring is active. No broker orders are sent.':'Server-side analysis monitoring is stopped. No broker orders are sent.'}</div><p className="nax-muted">Server schedules run Scalper every minute, Day Trader every 5 minutes and Swing Trader every 15 minutes while the scheduled service is available. Every analysis is stored for review. Broker order execution remains disabled.</p>
      </div>
      {showAgentAside&&<aside className="nax-agent-aside">
        <div className="nax-aside-card"><h3>{agent.name} · Live overview</h3><div className="nax-aside-metrics">
          <div className="nax-aside-metric"><small>Monitoring</small><b>{config.enabled?'Active':'Stopped'}</b></div>
          <div className="nax-aside-metric"><small>Instrument</small><b>{config.instrument}</b></div>
          <div className="nax-aside-metric"><small>Timeframe</small><b>{config.timeframe}</b></div>
          <div className="nax-aside-metric"><small>Risk / trade</small><b>{config.riskAmount}</b></div>
        </div></div>
        <div className="nax-aside-card"><h3>Trade performance</h3>{(()=>{
          const records=(learning?.paperTradeHistory?.records||learning?.recentRecords||[]).filter(item=>item.agent===agent.id&&item.market_context?.paperTrade===true);
          const wins=records.filter(item=>item.status==='win').length,losses=records.filter(item=>item.status==='loss').length,open=records.filter(item=>item.status==='pending').length;
          const closed=wins+losses,rate=closed?(wins/closed*100).toFixed(1)+'%':'—',net=records.reduce((sum,item)=>sum+(Number(item.outcome_r)||0),0);
          return <div className="nax-aside-metrics">
            <div className="nax-aside-metric"><small>Total trades</small><b>{records.length}</b></div><div className="nax-aside-metric"><small>Open</small><b>{open}</b></div>
            <div className="nax-aside-metric"><small>Wins / losses</small><b>{wins} / {losses}</b></div><div className="nax-aside-metric"><small>Win rate</small><b>{rate}</b></div>
            <div className="nax-aside-metric"><small>Net result</small><b>{net.toFixed(2)}R</b></div><div className="nax-aside-metric"><small>Account</small><b>{account==='demo'?'Demo':'Live'}</b></div>
          </div>
        })()}<p className="nax-muted" style={{marginTop:10}}>Summary from recorded simulated outcomes.</p></div>
        <button type="button" className="nax-aside-toggle" onClick={()=>setShowAgentAside(false)}>Hide details panel <ChevronRight size={14}/></button>
      </aside>}
      </div>
    </>}
  </section>
}