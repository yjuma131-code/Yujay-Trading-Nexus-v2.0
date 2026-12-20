import { useEffect, useMemo, useRef, useState } from 'react'
import { createChart, CandlestickSeries, HistogramSeries } from 'lightweight-charts'
import {
  Activity, ArrowLeft, ArrowRight, BookOpen, BrainCircuit, Check, ChevronDown, ChevronRight,
  CircleHelp, Clock3, Compass, GraduationCap, Layers3, LockKeyhole, Play, RotateCcw,
  Search, ShieldCheck, Sparkles, Target, TrendingUp, Trophy, Wallet, X
} from 'lucide-react'
import './academy.css'

const curriculum = [
  { id:'foundations', title:'Trading foundations', level:'FOUNDATION', lessons:[
    ['How financial markets work','Understand participants, instruments, exchanges, brokers and why prices change.'],
    ['Forex market essentials','Currency pairs, base and quote currencies, pips, lots, spreads and sessions.'],
    ['Understanding orders','Market, limit, stop, stop-loss and take-profit orders, plus execution risks.'],
    ['Reading a price chart','Price, time, scale, candles, volume and the difference between observation and prediction.']
  ]},
  { id:'candles', title:'Candlestick mastery', level:'FOUNDATION', lessons:[
    ['Anatomy of a candlestick','Open, high, low, close, real body, upper wick and lower wick.'],
    ['Single-candle formations','Doji, spinning top, hammer, hanging man, shooting star and inverted hammer.'],
    ['Two-candle formations','Bullish and bearish engulfing, harami, piercing line and dark cloud cover.'],
    ['Three-candle formations','Morning star, evening star, three white soldiers and three black crows.'],
    ['Context and confirmation','Location, trend, timeframe, candle close, invalidation and false signals.']
  ]},
  { id:'structure', title:'Market structure & price action', level:'CORE', lessons:[
    ['Trends, swings and ranges','Higher highs, higher lows, lower highs, lower lows and consolidation.'],
    ['Support and resistance','Zones, repeated reactions, role reversal, breakouts and retests.'],
    ['Trendlines and channels','Consistent swing selection, channel boundaries and failed breaks.'],
    ['Supply, demand and imbalance','Areas of strong movement, revisit behaviour and limits of interpretation.'],
    ['Liquidity concepts','Equal highs and lows, stop clusters, sweeps and the risk of hindsight bias.']
  ]},
  { id:'patterns', title:'Chart patterns', level:'CORE', lessons:[
    ['Double tops and bottoms','Structure, neckline, confirmation and measured-move limitations.'],
    ['Head and shoulders','Shoulders, head, neckline, inverse formation and failure cases.'],
    ['Triangles and wedges','Ascending, descending, symmetrical triangles, rising and falling wedges.'],
    ['Flags, pennants and rectangles','Consolidation structures, continuation hypotheses and invalidation.']
  ]},
  { id:'indicators', title:'Indicators & tools', level:'CORE', lessons:[
    ['Moving averages','SMA, EMA, trend context, lag and whipsaw conditions.'],
    ['RSI and momentum','Calculation intuition, divergence, extreme readings and trend context.'],
    ['MACD and volatility tools','Signal lines, histogram, ATR and Bollinger Bands.'],
    ['Fibonacci tools','Swing selection, retracement, extension and subjectivity.']
  ]},
  { id:'fundamentals', title:'Fundamental & macro analysis', level:'ADVANCED', lessons:[
    ['Interest rates and central banks','Policy rates, expectations, statements and repricing.'],
    ['Inflation, employment and growth','CPI, PCE, labour data, GDP and market expectations.'],
    ['Economic calendar and news risk','Event impact, spread expansion, slippage and no-trade windows.'],
    ['Crypto market structure','Blockchain basics, token supply, exchanges, custody and market cycles.'],
    ['Stocks, indices and commodities','Company fundamentals, index construction, gold and macro drivers.']
  ]},
  { id:'risk', title:'Risk & money management', level:'ESSENTIAL', lessons:[
    ['Risk before entry','Define invalidation, maximum loss and conditions to stand aside.'],
    ['Position sizing','Calculate size from account risk, stop distance and contract specifications.'],
    ['Risk-to-reward and expectancy','Win rate, average win/loss, costs, expectancy and sample size.'],
    ['Drawdown and capital protection','Losing streaks, exposure, correlation and recovery mathematics.']
  ]},
  { id:'psychology', title:'Trading psychology & process', level:'ADVANCED', lessons:[
    ['Decision-making under uncertainty','Probabilities, patience, loss acceptance and avoiding prediction traps.'],
    ['Common behavioural traps','FOMO, revenge trading, overconfidence and confirmation bias.'],
    ['Build a written trading plan','Setups, filters, entry rules, invalidation, sizing and review cadence.'],
    ['Journal and performance review','Process adherence, screenshots, statistics and meaningful samples.']
  ]},
  { id:'strategy', title:'Strategy development & testing', level:'PRO', lessons:[
    ['Turn an idea into testable rules','Define conditions precisely enough for another person to reproduce.'],
    ['Backtesting responsibly','Look-ahead bias, survivorship bias, overfitting and transaction costs.'],
    ['Forward testing and demo practice','Out-of-sample validation, execution logs and rule discipline.'],
    ['Build a complete playbook','Setup library, risk limits, review process and stop conditions.']
  ]}
]

const patterns = [
  { name:'Doji', type:'Indecision', body:'Open and close are very close together.', context:'Can show hesitation. Its location and the next candles matter more than the name.' },
  { name:'Hammer', type:'Potential bullish rejection', body:'Small real body near the top with a long lower wick.', context:'Most meaningful after a decline and near a level; wait for confirmation.' },
  { name:'Shooting star', type:'Potential bearish rejection', body:'Small real body near the bottom with a long upper wick.', context:'Most meaningful after a rise and near resistance; it is not a standalone sell signal.' },
  { name:'Bullish engulfing', type:'Two-candle shift', body:'A bullish body fully covers the prior bearish body.', context:'Look for it at a relevant area after a decline; account for spread and invalidation.' },
  { name:'Bearish engulfing', type:'Two-candle shift', body:'A bearish body fully covers the prior bullish body.', context:'Look for it at a relevant area after a rise; context is essential.' },
  { name:'Morning star', type:'Three-candle reversal idea', body:'Bearish candle, small middle candle, then a strong bullish candle.', context:'A possible shift after a decline, not a promise of a reversal.' },
  { name:'Evening star', type:'Three-candle reversal idea', body:'Bullish candle, small middle candle, then a strong bearish candle.', context:'A possible shift after a rise; check the larger structure.' }
]

const sampleBars = (count=90, seed=0) => {
  let value = 1.084 + seed * 0.003
  return Array.from({length:count}, (_,i) => {
    const drift = Math.sin(i/8)*0.00035 + Math.cos(i/17)*0.00018
    const move = (Math.sin(i*2.31 + seed)*0.00065) + (Math.cos(i*.71)*0.00038) + drift
    const open = value
    const close = Math.max(.9, open + move)
    const high = Math.max(open,close) + Math.abs(Math.sin(i*1.7))*0.00042
    const low = Math.min(open,close) - Math.abs(Math.cos(i*1.3))*0.0004
    value = close
    return { time: Math.floor(Date.UTC(2025,0,1)/1000) + i*86400, open, high, low, close }
  })
}

function LearningChart({ compact=false, replay=false }) {
  const host = useRef(null)
  const chart = useRef(null)
  const series = useRef(null)
  const [visible, setVisible] = useState(90)
  const [playing, setPlaying] = useState(false)
  const bars = useMemo(() => sampleBars(120), [])
  useEffect(() => {
    if (!host.current) return
    const instance = createChart(host.current, {
      width: host.current.clientWidth, height: compact ? 250 : 330,
      layout:{ background:{ color:'#0b1119' }, textColor:'#8494a8', fontFamily:'Inter, system-ui, sans-serif' },
      grid:{ vertLines:{color:'rgba(132,148,168,.08)'}, horzLines:{color:'rgba(132,148,168,.08)'} },
      rightPriceScale:{ borderColor:'rgba(132,148,168,.16)' },
      timeScale:{ borderColor:'rgba(132,148,168,.16)', timeVisible:false },
      crosshair:{ vertLine:{color:'rgba(95,180,255,.4)'}, horzLine:{color:'rgba(95,180,255,.4)'} }
    })
    const candle = instance.addSeries(CandlestickSeries, {
      upColor:'#36c99a', downColor:'#f06b78', borderUpColor:'#36c99a',
      borderDownColor:'#f06b78', wickUpColor:'#36c99a', wickDownColor:'#f06b78'
    })
    candle.setData(bars.slice(0, visible))
    instance.timeScale().fitContent()
    chart.current = instance
    series.current = candle
    const resize = () => instance.applyOptions({width:host.current?.clientWidth || 300})
    const observer = new ResizeObserver(resize)
    observer.observe(host.current)
    return () => { observer.disconnect(); instance.remove(); chart.current=null; series.current=null }
  }, [bars, compact])
  useEffect(() => { if (series.current) { series.current.setData(bars.slice(0,visible)); chart.current?.timeScale().fitContent() } }, [bars,visible])
  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => setVisible(v => v >= bars.length ? 12 : v+1), 650)
    return () => window.clearInterval(id)
  }, [playing,bars.length])
  return <div className="nx-chart-wrap">
    <div className="nx-chart-toolbar">
      <span className="nx-chart-symbol">EUR / USD <small>ILLUSTRATIVE DATA</small></span>
      <div className="nx-chart-actions">
        <button onClick={()=>setVisible(90)} aria-label="Show full chart">1D</button>
        {replay && <button onClick={()=>setPlaying(v=>!v)}><Play size={13}/>{playing?'Pause':'Replay'}</button>}
        <button onClick={()=>{setPlaying(false);setVisible(12)}} aria-label="Reset chart"><RotateCcw size={13}/></button>
      </div>
    </div>
    <div ref={host} className="nx-chart-canvas"/>
    {replay && <div className="nx-replay-slider"><span>Replay progress</span><input aria-label="Replay progress" type="range" min="12" max={bars.length} value={visible} onChange={e=>{setPlaying(false);setVisible(Number(e.target.value))}}/><strong>{Math.round(visible/bars.length*100)}%</strong></div>}
  </div>
}

function CandleAnatomy() {
  const [kind,setKind] = useState('hammer')
  const [showLabels,setShowLabels] = useState(true)
  const data = patterns.find(p=>p.name.toLowerCase().replaceAll(' ','-')===kind) || patterns[1]
  const bullish = kind === 'hammer' || kind === 'bullish-engulfing' || kind === 'morning-star'
  return <div className="nx-lab-grid">
    <div className="nx-lab-visual">
      <div className="nx-lab-visual-head"><span>LIVE CANDLE MODEL</span><button onClick={()=>setShowLabels(v=>!v)}>{showLabels?'Hide labels':'Show labels'}</button></div>
      <svg viewBox="0 0 360 260" role="img" aria-label={data.name+' candlestick anatomy'}>
        <defs><linearGradient id="nxCandleGlow" x1="0" x2="1"><stop offset="0" stopColor="#36c99a"/><stop offset="1" stopColor="#82f0cb"/></linearGradient></defs>
        {kind === 'doji' ? <>
          <path d="M180 35V225" stroke="#36c99a" strokeWidth="3" strokeLinecap="round"/>
          <path d="M145 128H215" stroke="#36c99a" strokeWidth="8" strokeLinecap="round"/>
        </> : kind === 'shooting-star' ? <>
          <path d="M180 25V215" stroke="#f06b78" strokeWidth="3" strokeLinecap="round"/>
          <rect x="142" y="143" width="76" height="42" rx="4" fill="#f06b78" stroke="#ff9da6"/>
        </> : kind === 'bullish-engulfing' ? <>
          <path d="M125 70V205" stroke="#f06b78" strokeWidth="3"/><rect x="97" y="105" width="56" height="58" rx="3" fill="#f06b78"/>
          <path d="M235 48V220" stroke="#36c99a" strokeWidth="3"/><rect x="198" y="80" width="74" height="104" rx="4" fill="#36c99a"/>
        </> : kind === 'bearish-engulfing' ? <>
          <path d="M125 55V210" stroke="#36c99a" strokeWidth="3"/><rect x="97" y="92" width="56" height="65" rx="3" fill="#36c99a"/>
          <path d="M235 30V225" stroke="#f06b78" strokeWidth="3"/><rect x="198" y="65" width="74" height="112" rx="4" fill="#f06b78"/>
        </> : kind === 'morning-star' || kind === 'evening-star' ? <>
          <path d="M95 45V205" stroke={kind==='morning-star'?'#f06b78':'#36c99a'} strokeWidth="3"/><rect x="75" y="75" width="40" height="85" rx="3" fill={kind==='morning-star'?'#f06b78':'#36c99a'}/>
          <path d="M180 105V190" stroke="#9aaabd" strokeWidth="3"/><rect x="160" y="130" width="40" height="25" rx="3" fill="#9aaabd"/>
          <path d="M265 25V215" stroke={kind==='morning-star'?'#36c99a':'#f06b78'} strokeWidth="3"/><rect x="245" y="65" width="40" height="100" rx="3" fill={kind==='morning-star'?'#36c99a':'#f06b78'}/>
        </> : <>
          <path d="M180 30V225" stroke="#36c99a" strokeWidth="3" strokeLinecap="round"/>
          <rect x="142" y="105" width="76" height="48" rx="5" fill="url(#nxCandleGlow)" stroke="#8df2d2"/>
        </>}
        {showLabels && <>
          <path d="M220 108H278L292 94" fill="none" stroke="#9aaabd" strokeDasharray="3 4"/><text x="296" y="92" fill="#b7c5d6" fontSize="10">Open / Close</text>
          <path d="M183 25H105L91 39" fill="none" stroke="#9aaabd" strokeDasharray="3 4"/><text x="25" y="35" fill="#b7c5d6" fontSize="10">High / wick</text>
          <path d="M183 235H105L91 220" fill="none" stroke="#9aaabd" strokeDasharray="3 4"/><text x="25" y="218" fill="#b7c5d6" fontSize="10">Low / wick</text>
          <text x="180" y="178" textAnchor="middle" fill="#b7c5d6" fontSize="11">Real body</text>
        </>}
      </svg>
      <div className="nx-candle-controls">{patterns.map(p=><button key={p.name} className={kind===p.name.toLowerCase().replaceAll(' ','-')?'active':''} onClick={()=>setKind(p.name.toLowerCase().replaceAll(' ','-'))}>{p.name}</button>)}</div>
    </div>
    <div className="nx-lab-explain">
      <span className="nx-kicker">PATTERN EXPLORER</span><h3>{data.name}</h3><p>{data.body}</p>
      <div className="nx-insight"><strong>What it may communicate</strong><span>{data.context}</span></div>
      <div className="nx-note"><ShieldCheck size={16}/> A candle pattern describes price behaviour; it does not predict the next move with certainty.</div>
    </div>
  </div>
}

const chartPatterns = [
  {id:'double-top',name:'Double top',type:'Potential bearish reversal',shape:'M70 180 C100 175 112 65 145 65 C175 65 178 150 210 150 C242 150 255 65 285 65 C315 65 320 165 345 190',notes:'Two swing highs form near a similar area, separated by a reaction low. A break below the neckline is commonly used as confirmation, but failed breaks occur.'},
  {id:'double-bottom',name:'Double bottom',type:'Potential bullish reversal',shape:'M70 65 C100 70 112 190 145 190 C175 190 178 105 210 105 C242 105 255 190 285 190 C315 190 320 85 345 65',notes:'Two lows form near a similar area, separated by a reaction high. Traders often watch the intervening high as a neckline; confirmation is not guaranteed.'},
  {id:'head-shoulders',name:'Head and shoulders',type:'Potential bearish reversal',shape:'M55 160 C80 150 82 85 110 85 C137 85 140 145 165 145 C190 145 195 35 225 35 C255 35 258 145 285 145 C310 145 315 85 345 85',notes:'A left shoulder, higher head and right shoulder form around a neckline. The structure is only a hypothesis until price confirms; the neckline can be drawn with some subjectivity.'},
  {id:'ascending-triangle',name:'Ascending triangle',type:'Compression pattern',shape:'M60 65 L330 65 M60 210 L105 180 L150 155 L195 125 L240 100 L285 82 L330 65',notes:'A relatively flat upper boundary and rising lows show compression. Breakouts can fail, and the pattern does not tell you when or in which direction price must break.'}
]
function PatternLab() {
  const [selected,setSelected]=useState('double-top')
  const pattern=chartPatterns.find(p=>p.id===selected)||chartPatterns[0]
  return <div className="nx-pattern-lab">
    <div className="nx-pattern-buttons">{chartPatterns.map(p=><button key={p.id} className={selected===p.id?'active':''} onClick={()=>setSelected(p.id)}>{p.name}</button>)}</div>
    <div className="nx-pattern-stage">
      <svg viewBox="0 0 400 250" role="img" aria-label={pattern.name+' illustrative chart pattern'}>
        <path d="M35 30V215H375" stroke="#50667b" strokeWidth="1.2" fill="none"/>
        {[65,105,145,185].map(y=><path key={y} d={'M35 '+y+'H375'} stroke="#52687b" opacity=".18" strokeDasharray="3 5"/>)}
        <path d={pattern.shape} fill="none" stroke="#83c8ff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M70 225H345" stroke="#83c8ff" opacity=".18" strokeDasharray="4 5"/>
      </svg>
      <div className="nx-pattern-description"><span className="nx-kicker">{pattern.type}</span><h4>{pattern.name}</h4><p>{pattern.notes}</p><small>Illustrative geometry only · Not a trade signal</small></div>
    </div>
  </div>
}

function RiskLab() {
  const [balance,setBalance]=useState('1000')
  const [risk,setRisk]=useState('1')
  const [stop,setStop]=useState('25')
  const [reward,setReward]=useState('2')
  const result=useMemo(()=>{
    const b=Number(balance),r=Number(risk),s=Number(stop),rr=Number(reward)
    if (![b,r,s,rr].every(Number.isFinite)||b<=0||r<=0||s<=0||rr<=0) return null
    const amount=b*r/100
    return {amount, target:amount*rr, ratio:rr}
  },[balance,risk,stop,reward])
  return <div className="nx-risk-lab">
    <div className="nx-risk-fields">
      <label>Account balance <span><input type="number" min="0" value={balance} onChange={e=>setBalance(e.target.value)}/><small>USD</small></span></label>
      <label>Risk per trade <span><input type="number" min=".01" max="100" step=".1" value={risk} onChange={e=>setRisk(e.target.value)}/><small>%</small></span></label>
      <label>Stop distance <span><input type="number" min=".01" value={stop} onChange={e=>setStop(e.target.value)}/><small>pips / points</small></span></label>
      <label>Reward multiple <span><input type="number" min=".1" step=".1" value={reward} onChange={e=>setReward(e.target.value)}/><small>R</small></span></label>
    </div>
    <div className="nx-risk-result">
      <span className="nx-kicker">ILLUSTRATIVE RISK PLAN</span>
      {result ? <>
        <div><small>Planned risk amount</small><strong>${result.amount.toFixed(2)}</strong></div>
        <div><small>Potential target amount</small><strong>${result.target.toFixed(2)}</strong></div>
        <div><small>Risk / reward</small><strong>1 : {result.ratio.toFixed(2)}</strong></div>
        <p>Position size still requires the instrument's contract size, tick or pip value, account currency and broker specifications. This tool does not guess those values.</p>
      </>:<p>Enter positive numbers to calculate an example.</p>}
    </div>
  </div>
}

export default function Academy() {
  const [section,setSection]=useState('home')
  const [activeCourse,setActiveCourse]=useState('foundations')
  const [activeLesson,setActiveLesson]=useState(0)
  const [query,setQuery]=useState('')
  const [completed,setCompleted]=useState(()=>{try{return JSON.parse(localStorage.getItem('nx-academy-progress-v1')||'[]')}catch{return []}})
  const [answer,setAnswer]=useState('')
  const [quizChecked,setQuizChecked]=useState(false)
  const [simBalance,setSimBalance]=useState(10000)
  const [simSide,setSimSide]=useState('BUY')
  const [simRisk,setSimRisk]=useState('1')
  const [simLog,setSimLog]=useState([])
  const [notice,setNotice]=useState('')
  const course=curriculum.find(c=>c.id===activeCourse)||curriculum[0]
  const lesson=course.lessons[activeLesson]||course.lessons[0]
  const totalLessons=curriculum.reduce((n,c)=>n+c.lessons.length,0)
  const progress=Math.round(completed.length/totalLessons*100)
  const filtered=curriculum.flatMap(c=>c.lessons.map((l,i)=>({course:c,lesson:l,index:i}))).filter(x=>(x.lesson[0]+' '+x.lesson[1]+' '+x.course.title).toLowerCase().includes(query.toLowerCase()))
  useEffect(()=>{localStorage.setItem('nx-academy-progress-v1',JSON.stringify(completed))},[completed])
  const lessonKey=course.id+':'+activeLesson
  const markComplete=()=>{
    setCompleted(v=>v.includes(lessonKey)?v:[...v,lessonKey])
    setNotice('Lesson marked complete. Keep practising the concept.')
  }
  const openLesson=(c,i)=>{setActiveCourse(c.id);setActiveLesson(i);setSection('lesson');setAnswer('');setQuizChecked(false);setNotice('')}
  const executePaperTrade=()=>{
    const riskAmount=simBalance*(Number(simRisk)/100)
    if(!Number.isFinite(riskAmount)||riskAmount<=0||riskAmount>=simBalance){setNotice('Choose a valid risk percentage below 100%.');return}
    const trade={id:Date.now(),side:simSide,risk:riskAmount,balance:simBalance}
    setSimLog(v=>[trade,...v].slice(0,8))
    setNotice('Paper-trade scenario recorded. No order was sent to a broker.')
  }
  return <div className="nx-academy">
    <div className="nx-academy-topline"><div className="nx-academy-brand"><div className="nx-academy-mark">N</div><div><span>YUJAY TRADING NEXUS</span><strong>ACADEMY <i> / LEARNING SYSTEM</i></strong></div></div><div className="nx-academy-status"><span/><small>LEARNING ENVIRONMENT ONLINE</small></div></div>
    <header className="nx-academy-hero">
      <div className="nx-hero-copy"><span className="nx-kicker"><Sparkles size={14}/> INTERACTIVE TRADING EDUCATION</span><h1>Understand the market.<br/><em>Master your process.</em></h1><p>A practical learning environment built around clear explanations, visual laboratories and realistic decision-making practice.</p><div className="nx-hero-actions"><button className="nx-primary" onClick={()=>setSection('curriculum')}>Explore curriculum <ArrowRight size={16}/></button><button className="nx-secondary" onClick={()=>setSection('laboratory')}><Activity size={16}/> Enter laboratories</button></div><div className="nx-hero-meta"><span><BookOpen size={14}/> 9 learning tracks</span><span><Layers3 size={14}/> {totalLessons} lessons</span><span><ShieldCheck size={14}/> Practice-first learning</span></div></div>
      <div className="nx-hero-visual"><div className="nx-orbit nx-orbit-one"/><div className="nx-orbit nx-orbit-two"/><div className="nx-hero-core"><div className="nx-core-cross">N</div><span>KNOWLEDGE<br/>IN MOTION</span></div><div className="nx-float-stat nx-float-top"><small>YOUR PROGRESS</small><strong>{progress}%</strong><span>Learning journey</span></div><div className="nx-float-stat nx-float-bottom"><small>TRAINING MODE</small><strong>SIMULATED</strong><span>No live orders</span></div></div>
    </header>
    <nav className="nx-academy-nav" aria-label="Academy sections">
      {[['home','Overview',Compass],['curriculum','Curriculum',BookOpen],['laboratory','Laboratories',Activity],['simulator','Trading simulator',TrendingUp],['assessment','Knowledge check',CircleHelp]].map(([id,label,Icon])=><button key={id} className={section===id||section==='lesson'&&id==='curriculum'?'active':''} onClick={()=>setSection(id)}><Icon size={16}/>{label}</button>)}
    </nav>
    {notice&&<div className="nx-academy-notice"><Check size={15}/>{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss"><X size={14}/></button></div>}
    {section==='home'&&<main className="nx-academy-content">
      <div className="nx-section-heading"><div><span className="nx-kicker">YOUR LEARNING COMMAND</span><h2>Welcome to your training ground.</h2><p>Build knowledge in sequence, then apply it in the laboratories.</p></div><div className="nx-progress-ring" style={{'--progress':progress+'%'}}><strong>{progress}%</strong><small>COMPLETE</small></div></div>
      <div className="nx-overview-grid">
        <button className="nx-feature-card nx-feature-main" onClick={()=>setSection('curriculum')}><span className="nx-card-icon"><GraduationCap/></span><small>STRUCTURED LEARNING</small><h3>Explore the complete curriculum</h3><p>From your first chart to strategy testing, follow a structured learning path.</p><span className="nx-card-link">View all learning tracks <ArrowRight size={15}/></span></button>
        <button className="nx-feature-card" onClick={()=>setSection('laboratory')}><span className="nx-card-icon"><Activity/></span><small>VISUAL PRACTICE</small><h3>Interactive laboratories</h3><p>Explore chart behaviour, candles and risk through hands-on tools.</p><span className="nx-card-link">Open laboratories <ArrowRight size={15}/></span></button>
        <button className="nx-feature-card" onClick={()=>setSection('simulator')}><span className="nx-card-icon"><TrendingUp/></span><small>DECISION TRAINING</small><h3>Paper trading simulator</h3><p>Practise planning and recording hypothetical trades without broker execution.</p><span className="nx-card-link">Enter simulator <ArrowRight size={15}/></span></button>
      </div>
      <div className="nx-section-heading nx-track-heading"><div><span className="nx-kicker">LEARNING PATHWAYS</span><h2>Choose your next subject.</h2></div><button className="nx-text-button" onClick={()=>setSection('curriculum')}>Full curriculum <ArrowRight size={15}/></button></div>
      <div className="nx-track-grid">{curriculum.slice(0,6).map((c,i)=><button className="nx-track-card" key={c.id} onClick={()=>{setActiveCourse(c.id);setSection('curriculum')}}><span className="nx-track-number">0{i+1}</span><span className="nx-track-level">{c.level}</span><strong>{c.title}</strong><small>{c.lessons.length} lessons <ChevronRight size={13}/></small></button>)}</div>
      <div className="nx-disclaimer"><ShieldCheck size={17}/><span><strong>Education, not financial advice.</strong> All chart data and simulated outcomes in this Academy are illustrative. Trading involves substantial risk, and no pattern or strategy guarantees results.</span></div>
    </main>}
    {section==='curriculum'&&<main className="nx-academy-content">
      <div className="nx-section-heading"><div><span className="nx-kicker">THE LEARNING LIBRARY</span><h2>Build your trading knowledge.</h2><p>Open a track to study each topic in sequence. Your progress is saved on this device.</p></div></div>
      <div className="nx-search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search lessons, concepts and topics..."/>{query&&<button onClick={()=>setQuery('')}><X size={14}/></button>}</div>
      {query?<div className="nx-search-results">{filtered.map(x=><button key={x.course.id+x.index} onClick={()=>openLesson(x.course,x.index)}><span>{x.course.title}</span><strong>{x.lesson[0]}</strong><small>{x.lesson[1]}</small><ChevronRight size={16}/></button>)}</div>:<div className="nx-curriculum-list">{curriculum.map((c,i)=><section className="nx-course-block" key={c.id}><div className="nx-course-index">0{i+1}</div><div className="nx-course-info"><div><span className="nx-track-level">{c.level}</span><h3>{c.title}</h3><p>{c.lessons.length} lessons · Concept explanations and practical checkpoints</p></div><div className="nx-course-progress">{c.lessons.filter((_,j)=>completed.includes(c.id+':'+j)).length}/{c.lessons.length} complete</div><div className="nx-lesson-list">{c.lessons.map((l,j)=><button key={j} onClick={()=>openLesson(c,j)}><span className={completed.includes(c.id+':'+j)?'nx-lesson-done':'nx-lesson-dot'}>{completed.includes(c.id+':'+j)?<Check size={13}/>:String(j+1).padStart(2,'0')}</span><span><strong>{l[0]}</strong><small>{l[1]}</small></span><ChevronRight size={16}/></button>)}</div></div></section>)}</div>}
    </main>}
    {section==='lesson'&&<main className="nx-academy-content nx-lesson-view"><button className="nx-back-button" onClick={()=>setSection('curriculum')}><ArrowLeft size={15}/> Back to curriculum</button><div className="nx-lesson-header"><span className="nx-kicker">{course.level} / {course.title}</span><h2>{lesson[0]}</h2><p>{lesson[1]}</p></div><div className="nx-lesson-body"><LearningChart compact/><article><h3>Core concept</h3><p>{lesson[1]} This lesson focuses on building a repeatable way to observe the market, describe what is happening and identify what would prove your idea wrong.</p><h3>How to study this topic</h3><ol><li>Start with the definition and identify the key terms.</li><li>Find examples across more than one market condition.</li><li>Record what you observe without assuming the next price movement.</li><li>Write down the conditions that would invalidate your interpretation.</li></ol><div className="nx-note"><BrainCircuit size={17}/> Ask yourself: can you explain this concept in your own words and recognise when it does not apply?</div><button className="nx-primary" onClick={markComplete}>{completed.includes(lessonKey)?'Completed':'Mark lesson complete'} <Check size={16}/></button></article></div><div className="nx-lesson-switch"><button disabled={activeLesson===0} onClick={()=>openLesson(course,activeLesson-1)}><ArrowLeft size={15}/> Previous lesson</button><button disabled={activeLesson===course.lessons.length-1} onClick={()=>openLesson(course,activeLesson+1)}>Next lesson <ArrowRight size={15}/></button></div></main>}
    {section==='laboratory'&&<main className="nx-academy-content"><div className="nx-section-heading"><div><span className="nx-kicker">HANDS-ON EXPLORATION</span><h2>Interactive laboratories.</h2><p>Explore the mechanics behind common chart concepts. All examples are illustrative, not live market feeds.</p></div></div><section className="nx-lab-section"><div className="nx-lab-title"><div><span className="nx-kicker">01 / CANDLESTICK LAB</span><h3>Explore candle anatomy and formations.</h3></div><span className="nx-live-tag">INTERACTIVE MODEL</span></div><CandleAnatomy/></section><section className="nx-lab-section"><div className="nx-lab-title"><div><span className="nx-kicker">02 / CHART PATTERN LAB</span><h3>Explore common chart formations.</h3></div></div><PatternLab/></section><section className="nx-lab-section"><div className="nx-lab-title"><div><span className="nx-kicker">03 / PRICE ACTION LAB</span><h3>Watch price develop over time.</h3></div></div><LearningChart replay/></section><section className="nx-lab-section"><div className="nx-lab-title"><div><span className="nx-kicker">03 / RISK LAB</span><h3>Understand the mathematics of risk.</h3></div></div><RiskLab/></section></main>}
    {section==='simulator'&&<main className="nx-academy-content"><div className="nx-section-heading"><div><span className="nx-kicker">PAPER TRADING / TRAINING ONLY</span><h2>Practise the decision, not the deposit.</h2><p>Build a hypothetical trade plan and record the risk you would be taking. No broker connection or real order execution.</p></div></div><div className="nx-sim-grid"><div className="nx-sim-panel"><div className="nx-sim-balance"><span>SIMULATED ACCOUNT BALANCE</span><strong>${simBalance.toLocaleString('en-US',{minimumFractionDigits:2})}</strong><small>Virtual training funds</small></div><LearningChart compact/><div className="nx-sim-controls"><span>Trade direction</span><div className="nx-side-toggle"><button className={simSide==='BUY'?'buy active':''} onClick={()=>setSimSide('BUY')}>BUY / LONG</button><button className={simSide==='SELL'?'sell active':''} onClick={()=>setSimSide('SELL')}>SELL / SHORT</button></div><label>Risk per hypothetical trade (%)<input type="number" min=".1" max="5" step=".1" value={simRisk} onChange={e=>setSimRisk(e.target.value)}/></label><button className="nx-primary" onClick={executePaperTrade}>Record paper-trade plan <ArrowRight size={15}/></button></div></div><aside className="nx-sim-history"><span className="nx-kicker">PRACTICE LOG</span><h3>Recent scenarios</h3>{simLog.length?simLog.map(t=><div className="nx-sim-log-row" key={t.id}><span className={t.side==='BUY'?'buy':'sell'}>{t.side}</span><div><strong>Risk plan recorded</strong><small>Virtual balance: ${t.balance.toFixed(2)}</small></div><b>${t.risk.toFixed(2)}</b></div>):<div className="nx-empty-state"><Wallet size={28}/><strong>No practice scenarios yet</strong><span>Record a hypothetical plan to see it here.</span></div>}<button className="nx-secondary nx-reset-sim" onClick={()=>{setSimLog([]);setSimBalance(10000);setNotice('Practice log reset.')}}><RotateCcw size={14}/> Reset practice log</button></aside></div></main>}
    {section==='assessment'&&<main className="nx-academy-content"><div className="nx-section-heading"><div><span className="nx-kicker">KNOWLEDGE CHECK</span><h2>Test your understanding.</h2><p>Use this short checkpoint to practise reasoning rather than memorising labels.</p></div></div><div className="nx-quiz-card"><span className="nx-kicker">QUESTION 01 / CANDLESTICKS</span><h3>A long lower wick forms after a sustained decline. What is the most responsible interpretation?</h3>{[['a','It guarantees that price will reverse upward.'],['b','It may show rejection of lower prices; context and confirmation are still needed.'],['c','It means the market is oversold on every timeframe.'],['d','It is always a bullish signal regardless of location.']].map(([v,label])=><button key={v} className={'nx-quiz-option '+(answer===v?'selected ':'')+(quizChecked&&v==='b'?'correct':'')} onClick={()=>{setAnswer(v);setQuizChecked(false)}}><span>{v.toUpperCase()}</span>{label}{quizChecked&&v==='b'&&<Check size={16}/>}</button>)}<button className="nx-primary" disabled={!answer} onClick={()=>setQuizChecked(true)}>Check answer <ArrowRight size={15}/></button>{quizChecked&&<div className={'nx-quiz-feedback '+(answer==='b'?'correct':'')}><strong>{answer==='b'?'Correct reasoning.':'Not quite. Revisit the context.'}</strong><p>A long lower wick can indicate that lower prices were rejected during that candle. It does not guarantee a reversal; trend, location, candle close and subsequent price action matter.</p></div>}</div></main>}
    <footer className="nx-academy-footer"><div><strong>NEXUS ACADEMY</strong><span>LEARN WITH CURIOSITY. PRACTISE WITH DISCIPLINE.</span></div><small>Illustrative educational environment · Not investment advice</small></footer>
  </div>
}
