import { useEffect, useMemo, useRef, useState } from 'react'
import { createChart, CandlestickSeries, HistogramSeries } from 'lightweight-charts'
import {
  Activity, ArrowLeft, ArrowRight, BookOpen, BrainCircuit, Check, ChevronDown, ChevronRight,
  CircleHelp, Clock3, Compass, GraduationCap, Layers3, LockKeyhole, Play, RotateCcw,
  Search, ShieldCheck, Sparkles, Target, TrendingUp, Trophy, Wallet, X
} from 'lucide-react'
import './academy.css'
import './academy-expansion.css'
import { extraCurriculum, StudyTools, KnowledgeExam, PaperTradingLab, StructureLab, LessonGuide } from './academy-expansion.jsx'

const curriculum = [
  { id:'foundations', title:'Trading foundations', level:'START HERE', lessons:[
    ['What is trading?','Understand how traders exchange financial instruments, why prices move and what a trade actually represents.'],
    ['Forex market essentials','Learn what the foreign exchange market is, how currencies are quoted and why exchange rates change.'],
    ['Currency pairs, pips and lots','Understand base and quote currencies, major/minor pairs, pip values, lot sizes and leverage.'],
    ['Brokers, spreads and trading sessions','Learn how brokers connect traders to markets, what spreads and commissions cost, and when major sessions operate.'],
    ['How orders work','Market, limit, stop, stop-loss and take-profit orders, plus execution and slippage risks.']
  ]},
  { id:'charts', title:'Understanding trading charts', level:'FOUNDATION', lessons:[
    ['How to read a price chart','Understand the relationship between price, time, axes, candles and the chart window.'],
    ['Candlestick, line and bar charts','Compare the three common chart types and learn what information each one reveals or hides.'],
    ['Timeframes and chart navigation','Understand minutes, hours, daily and weekly charts, and how the same market looks across timeframes.'],
    ['Reading a chart from left to right','Practise identifying direction, swings, pauses and the difference between observation and prediction.']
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
  { id:'strategy', title:'Strategy development & testing', level:'PRO', lessons:[
    ['Turn an idea into testable rules','Define conditions precisely enough for another person to reproduce.'],
    ['Backtesting responsibly','Look-ahead bias, survivorship bias, overfitting and transaction costs.'],
    ['Forward testing and demo practice','Out-of-sample validation, execution logs and rule discipline.'],
    ['Build a complete playbook','Setup library, risk limits, review process and stop conditions.']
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
  { id:'fundamentals', title:'Fundamental & macro analysis', level:'ADVANCED', lessons:[
    ['Interest rates and central banks','Policy rates, expectations, statements and repricing.'],
    ['Inflation, employment and growth','CPI, PCE, labour data, GDP and market expectations.'],
    ['Economic calendar and news risk','Event impact, spread expansion, slippage and no-trade windows.'],
    ['Crypto market structure','Blockchain basics, token supply, exchanges, custody and market cycles.'],
    ['Stocks, indices and commodities','Company fundamentals, index construction, gold and macro drivers.']
  ]}

]

curriculum.push(...extraCurriculum)

const patterns = [
  { name:'Doji', type:'Indecision', body:'Open and close are very close together.', context:'Can show hesitation. Its location and the next candles matter more than the name.' },
  { name:'Hammer', type:'Potential bullish rejection', body:'Small real body near the top with a long lower wick.', context:'Most meaningful after a decline and near a level; wait for confirmation.' },
  { name:'Shooting star', type:'Potential bearish rejection', body:'Small real body near the bottom with a long upper wick.', context:'Most meaningful after a rise and near resistance; it is not a standalone sell signal.' },
  { name:'Bullish engulfing', type:'Two-candle shift', body:'A bullish body fully covers the prior bearish body.', context:'Look for it at a relevant area after a decline; account for spread and invalidation.' },
  { name:'Bearish engulfing', type:'Two-candle shift', body:'A bearish body fully covers the prior bullish body.', context:'Look for it at a relevant area after a rise; context is essential.' },
  { name:'Morning star', type:'Three-candle reversal idea', body:'Bearish candle, small middle candle, then a strong bullish candle.', context:'A possible shift after a decline, not a promise of a reversal.' },
  { name:'Evening star', type:'Three-candle reversal idea', body:'Bullish candle, small middle candle, then a strong bearish candle.', context:'A possible shift after a rise; check the larger structure.' },
  { name:'Spinning top', type:'Indecision', body:'Small real body with upper and lower shadows.', context:'Shows two-sided price exploration. It can appear in trends and ranges; context is essential.' },
  { name:'Hanging man', type:'Potential bearish warning', body:'Small body near the top with a long lower shadow after an advance.', context:'Resembles a hammer but appears after a rise. Wait for bearish follow-through; it is not a sell signal by itself.' },
  { name:'Inverted hammer', type:'Potential bullish warning', body:'Small body near the lower end with a long upper shadow after a decline.', context:'Can show buyers tested higher prices. A later bullish confirmation is commonly sought.' },
  { name:'Bullish harami', type:'Two-candle pause', body:'A small bullish body sits within the prior larger bearish body.', context:'Suggests a pause in selling pressure, not a confirmed reversal. Location and follow-through matter.' },
  { name:'Bearish harami', type:'Two-candle pause', body:'A small bearish body sits within the prior larger bullish body.', context:'Suggests a pause in buying pressure. It can fail and should be read with structure.' },
  { name:'Piercing line', type:'Two-candle bullish pattern', body:'A bullish candle closes well into the prior bearish real body.', context:'Often studied after a decline. The close location and next candles help assess the signal.' },
  { name:'Dark cloud cover', type:'Two-candle bearish pattern', body:'A bearish candle closes well into the prior bullish real body.', context:'Often studied after an advance. It is a warning to assess, not a prediction.' },
  { name:'Three white soldiers', type:'Three-candle bullish sequence', body:'Three consecutive strong bullish candles with progressively higher closes.', context:'Can show sustained buying pressure, but a stretched move may be vulnerable to a pause or pullback.' },
  { name:'Three black crows', type:'Three-candle bearish sequence', body:'Three consecutive strong bearish candles with progressively lower closes.', context:'Can show sustained selling pressure. Consider support zones and whether the move is already extended.' }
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
  const [timeframe,setTimeframe] = useState('1D')
  const [playing, setPlaying] = useState(false)
  const bars = useMemo(() => sampleBars(260), [])
  const displayBars = useMemo(() => {
    const size=timeframe==='1W'?5:timeframe==='1M'?20:1
    const source=bars.slice(0,visible)
    const grouped=[]
    for(let i=0;i<source.length;i+=size){const part=source.slice(i,i+size);if(!part.length)continue;grouped.push({time:part[0].time,open:part[0].open,high:Math.max(...part.map(x=>x.high)),low:Math.min(...part.map(x=>x.low)),close:part[part.length-1].close})}
    return grouped
  },[bars,visible,timeframe])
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
    candle.setData(displayBars)
    instance.timeScale().fitContent()
    chart.current = instance
    series.current = candle
    const resize = () => instance.applyOptions({width:host.current?.clientWidth || 300})
    const observer = new ResizeObserver(resize)
    observer.observe(host.current)
    return () => { observer.disconnect(); instance.remove(); chart.current=null; series.current=null }
  }, [compact])
  useEffect(() => { if (series.current) { series.current.setData(displayBars); chart.current?.timeScale().fitContent() } }, [displayBars])
  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => setVisible(v => v >= bars.length ? 12 : v+1), 650)
    return () => window.clearInterval(id)
  }, [playing,bars.length])
  return <div className="nx-chart-wrap">
    <div className="nx-chart-toolbar">
      <span className="nx-chart-symbol">EUR / USD <small>ILLUSTRATIVE DATA</small></span>
      <div className="nx-chart-actions">
        <button className={timeframe==='1D'?'active':''} onClick={()=>setTimeframe('1D')} aria-label="Daily timeframe">1D</button><button className={timeframe==='1W'?'active':''} onClick={()=>setTimeframe('1W')} aria-label="Weekly timeframe">1W</button><button className={timeframe==='1M'?'active':''} onClick={()=>setTimeframe('1M')} aria-label="Monthly timeframe">1M</button>
        {replay && <button onClick={()=>setPlaying(v=>!v)}><Play size={13}/>{playing?'Pause':'Replay'}</button>}
        <button onClick={()=>{setPlaying(false);setVisible(90);setTimeframe('1D')}} aria-label="Reset chart"><RotateCcw size={13}/></button>
      </div>
    </div>
    <div ref={host} className="nx-chart-canvas"/>
    {replay && <div className="nx-replay-slider"><span>Replay progress</span><input aria-label="Replay progress" type="range" min="12" max={bars.length} value={visible} onChange={e=>{setPlaying(false);setVisible(Number(e.target.value))}}/><strong>{Math.round(visible/bars.length*100)}%</strong></div>}
  </div>
}

function CandleAnatomy() {
  const [upper,setUpper] = useState(78)
  const [lower,setLower] = useState(188)
  const [bodyTop,setBodyTop] = useState(112)
  const [bodyBottom,setBodyBottom] = useState(142)
  const [bullish,setBullish] = useState(true)
  const [drag,setDrag] = useState('')
  const [showLabels,setShowLabels] = useState(true)
  const color = bullish ? '#36c99a' : '#f06b78'
  const bodyHeight = Math.max(5,bodyBottom-bodyTop)
  const upperWick = Math.max(0,bodyTop-upper)
  const lowerWick = Math.max(0,lower-bodyBottom)
  const ratio = Math.max(upperWick,lowerWick)/Math.max(1,bodyHeight)
  const name = bodyHeight<=9 && upperWick+lowerWick>18 ? 'Doji' : lowerWick>bodyHeight*2 && upperWick<bodyHeight*.8 ? 'Hammer-shaped candle' : upperWick>bodyHeight*2 && lowerWick<bodyHeight*.8 ? 'Shooting-star-shaped candle' : upperWick>bodyHeight*1.5 && lowerWick>bodyHeight*1.5 ? 'Spinning top' : bodyHeight>upperWick*2 && bodyHeight>lowerWick*2 ? 'Marubozu-like candle' : 'Standard candle'
  const explanation = name==='Hammer-shaped candle' ? 'The long lower shadow shows price traded much lower before recovering toward the candle close. After a decline and near support, this shape can suggest rejection of lower prices. Wait for context and confirmation.' : name==='Shooting-star-shaped candle' ? 'The long upper shadow shows price traded much higher before falling back toward the candle close. After an advance and near resistance, it can suggest rejection of higher prices.' : name==='Doji' ? 'Open and close are very close. Neither side made much net progress during this candle. A doji signals hesitation, not an automatic reversal.' : name==='Spinning top' ? 'Both sides explored beyond the small real body. Buyers and sellers were active, but neither held a decisive advantage by the close.' : name==='Marubozu-like candle' ? 'A relatively large body with short shadows shows strong directional movement during this period. It can reflect momentum, but context still matters.' : 'The real body shows the distance between open and close. The shadows show the highest and lowest prices reached during the period.'
  const moveHandle = (event) => {
    if(!drag) return
    const rect=event.currentTarget.getBoundingClientRect()
    const y=Math.max(24,Math.min(232,(event.clientY-rect.top)*260/rect.height))
    if(drag==='upper') setUpper(Math.min(y,bodyTop-3))
    if(drag==='lower') setLower(Math.max(y,bodyBottom+3))
    if(drag==='bodyTop') setBodyTop(Math.max(upper+3,Math.min(y,bodyBottom-5)))
    if(drag==='bodyBottom') setBodyBottom(Math.min(lower-3,Math.max(y,bodyTop+5)))
  }
  const reset=()=>{setUpper(78);setLower(188);setBodyTop(112);setBodyBottom(142);setBullish(true);setDrag('')}
  return <div className="nx-candle-studio">
    <div className="nx-candle-stage">
      <div className="nx-candle-stage-head"><div><span className="nx-kicker">BUILD A CANDLE · DRAG THE HANDLES</span><strong>{name}</strong></div><button onClick={reset}><RotateCcw size={13}/> Reset</button></div>
      <svg viewBox="0 0 360 260" role="img" aria-label="Draggable candlestick builder" onPointerMove={moveHandle} onPointerUp={()=>setDrag('')} onPointerCancel={()=>setDrag('')} onPointerLeave={()=>setDrag('')}>
        <defs><filter id="nxCandleShadow"><feGaussianBlur stdDeviation="5"/></filter></defs>
        {[50,100,150,200].map(y=><path key={y} d={'M35 '+y+'H325'} stroke="#52687b" opacity=".22" strokeDasharray="3 6"/>)}
        <path d="M180 20V240" stroke="#52687b" opacity=".18" strokeDasharray="2 6"/>
        <path d={'M180 '+upper+'V'+lower} stroke={color} strokeWidth="5" strokeLinecap="round"/>
        <rect x="145" y={bodyTop} width="70" height={bodyHeight} rx="4" fill={color} opacity=".18" filter="url(#nxCandleShadow)"/>
        <rect x="145" y={bodyTop} width="70" height={bodyHeight} rx="4" fill={color} stroke={bullish?'#8af0cd':'#ffadb5'} strokeWidth="1.5"/>
        <g className="nx-candle-drag-handle" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setDrag('upper')}}><circle cx="180" cy={upper} r="9" fill={color} stroke="#eaf5ff" strokeWidth="2"/><text x="198" y={upper+4} fill="#c6d7e7" fontSize="10">Drag high</text></g>
        <g className="nx-candle-drag-handle" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setDrag('lower')}}><circle cx="180" cy={lower} r="9" fill={color} stroke="#eaf5ff" strokeWidth="2"/><text x="198" y={lower+4} fill="#c6d7e7" fontSize="10">Drag low</text></g>
        <g className="nx-candle-drag-handle" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setDrag('bodyTop')}}><circle cx="145" cy={bodyTop} r="7" fill="#eaf5ff" stroke={color} strokeWidth="3"/><text x="42" y={bodyTop+4} fill="#c6d7e7" fontSize="10">Body top</text></g>
        <g className="nx-candle-drag-handle" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setDrag('bodyBottom')}}><circle cx="215" cy={bodyBottom} r="7" fill="#eaf5ff" stroke={color} strokeWidth="3"/><text x="224" y={bodyBottom+4} fill="#c6d7e7" fontSize="10">Body bottom</text></g>
        {showLabels&&<><text x="24" y="18" fill="#91a7bb" fontSize="9">HIGH</text><text x="24" y="252" fill="#91a7bb" fontSize="9">LOW</text></>}
      </svg>
      <div className="nx-candle-stage-actions"><button className={bullish?'active':''} onClick={()=>setBullish(true)}><span className="nx-color-dot bullish"/> Bullish close</button><button className={!bullish?'active':''} onClick={()=>setBullish(false)}><span className="nx-color-dot bearish"/> Bearish close</button><button onClick={()=>setShowLabels(v=>!v)}>{showLabels?'Hide labels':'Show labels'}</button></div>
      <small className="nx-candle-hint">Touch and drag the round handles on the candle. You can also use the colour controls to change its direction.</small>
    </div>
    <div className="nx-candle-live-info"><span className="nx-kicker">LIVE INTERPRETATION</span><h3>{name}</h3><p>{explanation}</p><div className="nx-candle-metrics"><div><small>Upper wick</small><strong>{Math.round(upperWick)} units</strong></div><div><small>Real body</small><strong>{Math.round(bodyHeight)} units</strong></div><div><small>Lower wick</small><strong>{Math.round(lowerWick)} units</strong></div></div><div className="nx-insight"><strong>What the colour means</strong><span>{bullish?'Bullish candle: the close is above the open.':'Bearish candle: the close is below the open.'} Colour alone does not tell you whether the market will continue.</span></div><div className="nx-note"><ShieldCheck size={15}/> The shape is classified from its proportions. Pattern names are descriptive, not trade signals.</div></div>
  </div>
}

const chartPatterns = [
  {id:'double-top',name:'Double top',type:'Potential bearish reversal',shape:'M70 180 C100 175 112 65 145 65 C175 65 178 150 210 150 C242 150 255 65 285 65 C315 65 320 165 345 190',notes:'Two swing highs form near a similar area, separated by a reaction low. A break below the neckline is commonly used as confirmation, but failed breaks occur.'},
  {id:'double-bottom',name:'Double bottom',type:'Potential bullish reversal',shape:'M70 65 C100 70 112 190 145 190 C175 190 178 105 210 105 C242 105 255 190 285 190 C315 190 320 85 345 65',notes:'Two lows form near a similar area, separated by a reaction high. Traders often watch the intervening high as a neckline; confirmation is not guaranteed.'},
  {id:'head-shoulders',name:'Head and shoulders',type:'Potential bearish reversal',shape:'M55 160 C80 150 82 85 110 85 C137 85 140 145 165 145 C190 145 195 35 225 35 C255 35 258 145 285 145 C310 145 315 85 345 85',notes:'A left shoulder, higher head and right shoulder form around a neckline. The structure is only a hypothesis until price confirms; the neckline can be drawn with some subjectivity.'},
  {id:'ascending-triangle',name:'Ascending triangle',type:'Compression pattern',shape:'M60 65 L330 65 M60 210 L105 180 L150 155 L195 125 L240 100 L285 82 L330 65',notes:'A relatively flat upper boundary and rising lows show compression. Breakouts can fail, and the pattern does not tell you when or in which direction price must break.'},
  {id:'descending-triangle',name:'Descending triangle',type:'Compression pattern',shape:'M60 65 L105 90 L150 115 L195 140 L240 165 L285 190 L330 210 M60 210 L330 210',notes:'A relatively flat lower boundary and declining highs show compression. A break can fail; wait for pre-defined confirmation and invalidation.'},
  {id:'symmetrical-triangle',name:'Symmetrical triangle',type:'Compression pattern',shape:'M60 55 L330 205 M60 205 L330 55',notes:'Lower highs and higher lows converge. Direction is not guaranteed by the shape; a confirmed break and risk plan are needed.'},
  {id:'rising-wedge',name:'Rising wedge',type:'Potential reversal or continuation',shape:'M60 205 L330 35 M60 170 L330 10',notes:'Both boundaries slope upward and converge. The pattern can appear in different contexts; a breakdown is not guaranteed.'},
  {id:'falling-wedge',name:'Falling wedge',type:'Potential reversal or continuation',shape:'M60 35 L330 205 M60 10 L330 170',notes:'Both boundaries slope downward and converge. Traders watch for a break, but context and confirmation matter.'},
  {id:'bull-flag',name:'Bull flag',type:'Potential continuation',shape:'M55 200 L145 45 M145 65 L180 100 L215 80 L250 115 L285 95 L330 130',notes:'A sharp advance followed by a compact pullback or consolidation. Continuation is only a hypothesis until price confirms.'},
  {id:'bear-flag',name:'Bear flag',type:'Potential continuation',shape:'M55 40 L145 195 M145 175 L180 140 L215 160 L250 125 L285 145 L330 110',notes:'A sharp decline followed by a compact upward or sideways pause. A downside break can fail; define risk before interpreting it.'},
  {id:'rectangle',name:'Rectangle range',type:'Consolidation',shape:'M60 65 L330 65 M60 205 L330 205 M60 65 L60 205 M330 65 L330 205',notes:'Price repeatedly trades between broadly horizontal boundaries. Range trading and breakouts both carry false-move risk.'},
  {id:'inverse-head-shoulders',name:'Inverse head and shoulders',type:'Potential bullish reversal',shape:'M55 75 C80 85 82 165 110 165 C137 165 140 105 165 105 C190 105 195 205 225 205 C255 205 258 105 285 105 C310 105 315 165 345 165',notes:'A left shoulder, lower head and right shoulder form below a neckline. The structure requires confirmation and may fail.'}
  ,{id:'triple-top',name:'Triple top',type:'Potential bearish reversal',shape:'M55 180 C85 175 95 65 125 65 C150 65 155 160 185 160 C215 160 220 65 250 65 C275 65 280 160 310 160 C335 160 340 80 365 80',notes:'Three tests near a similar resistance area can show repeated rejection. A break below the reaction lows is watched for confirmation; repeated tests can also precede a breakout.'}
  ,{id:'triple-bottom',name:'Triple bottom',type:'Potential bullish reversal',shape:'M55 65 C85 70 95 180 125 180 C150 180 155 85 185 85 C215 85 220 180 250 180 C275 180 280 85 310 85 C335 85 340 170 365 170',notes:'Three tests near a similar support area can show repeated buying interest. A move above the reaction highs may confirm the idea, but support can still fail.'}
  ,{id:'bull-pennant',name:'Bull pennant',type:'Potential continuation',shape:'M50 195 L135 45 M135 55 L330 105 M135 55 L330 15 M135 55 L330 105',notes:'A sharp upward impulse is followed by a small converging pause. A continuation break is one possible outcome, not a guarantee.'}
  ,{id:'bear-pennant',name:'Bear pennant',type:'Potential continuation',shape:'M50 35 L135 205 M135 195 L330 145 M135 195 L330 235',notes:'A sharp downward impulse is followed by a compact converging pause. Watch for a confirmed break and define invalidation before considering a trade.'}
  ,{id:'cup-handle',name:'Cup and handle',type:'Potential bullish continuation',shape:'M50 55 C80 55 90 180 155 190 C220 200 245 55 290 55 M290 55 C315 55 320 95 345 95',notes:'A rounded recovery forms the cup, followed by a smaller pullback called the handle. The pattern is subjective and only becomes actionable to some traders after a confirmed breakout.'}
  ,{id:'rounding-bottom',name:'Rounding bottom',type:'Potential bullish reversal',shape:'M50 65 C95 70 100 190 200 195 C300 200 315 75 365 65',notes:'Price gradually transitions from a decline into a flatter base and recovery. It develops over time and does not provide a precise entry by itself.'}
  ,{id:'broadening-top',name:'Broadening formation',type:'Expanding volatility',shape:'M55 115 L110 45 L165 165 L220 25 L275 195 L350 10',notes:'Swing highs and lows expand outward, reflecting increasing volatility and disagreement. Direction is uncertain; avoid assuming a predictable breakout.'}
  ,{id:'ascending-channel',name:'Ascending channel',type:'Rising market structure',shape:'M55 185 L350 75 M55 115 L350 5 M55 185 L95 145 L135 155 L175 105 L215 125 L255 75 L295 95 L350 45',notes:'Price makes rising swings between roughly parallel boundaries. The lower line can act as dynamic support and the upper line as resistance, but neither is exact.'}
]
function PatternLab() {
  const [index,setIndex]=useState(0)
  const [stage,setStage]=useState(0)
  const [playing,setPlaying]=useState(false)
  const pattern=chartPatterns[index]||chartPatterns[0]
  const total=chartPatterns.length
  useEffect(()=>{
    if(!playing)return
    const timer=window.setInterval(()=>setStage(v=>{
      if(v>=4){setPlaying(false);return 4}
      return v+1
    }),1050)
    return ()=>window.clearInterval(timer)
  },[playing,index])
  const select=(next)=>{setIndex((next+total)%total);setStage(0);setPlaying(false)}
  const play=()=>{if(stage>=4)setStage(0);setPlaying(v=>!v)}
  const progress=stage/4*100
  return <div className="nx-pattern-course">
    <div className="nx-pattern-course-top">
      <div><span className="nx-kicker">GUIDED CHART READING</span><h3>{pattern.name}</h3><p>{pattern.type}</p></div>
      <span className="nx-pattern-count">{index+1} / {total}</span>
    </div>
    <div className="nx-pattern-canvas">
      <div className="nx-pattern-chart-labels"><span>EUR / USD · EXAMPLE</span><span>ILLUSTRATIVE PRICE ACTION</span></div>
      <svg viewBox="0 0 400 250" role="img" aria-label={pattern.name+' pre-analysed candlestick chart'}>
        {[45,85,125,165,205].map(y=><path key={y} d={'M34 '+y+'H380'} stroke="#6d8297" opacity=".18" strokeDasharray="3 6"/>)}
        <path d="M34 20V220H380" stroke="#63788c" opacity=".55" fill="none"/>
        {Array.from({length:32},(_,i)=>{
          const x=45+i*10.1
          const base=pattern.id.includes('bottom')||pattern.id.includes('inverse')?155:pattern.id.includes('top')||pattern.id.includes('head')?95:125
          const wave=Math.sin(i*.48)*25+Math.cos(i*.19)*13
          let close=base+wave
          if(pattern.id.includes('triangle')) close=125+Math.sin(i*.8)*(55-i*1.15)
          if(pattern.id.includes('flag')||pattern.id.includes('pennant')) close= i<9?190-i*13:75+Math.sin(i*.9)*10+i*.8
          if(pattern.id.includes('wedge')) close=125+Math.sin(i*.65)*(60-i*.9)+(pattern.id.includes('falling')?i*.7:-i*.7)
          const open=close+(Math.sin(i*2.4)*9)
          const high=Math.min(215,Math.max(open,close)+5+Math.abs(Math.cos(i))*4)
          const low=Math.max(28,Math.min(open,close)-5-Math.abs(Math.sin(i))*4)
          const up=close<open
          const color=up?'#36c99a':'#f06b78'
          return <g key={i} opacity={i>8+stage*6?.95:.55}>
            <path d={'M'+x+' '+high+'V'+low} stroke={color} strokeWidth="1.5"/>
            <rect x={x-2.8} y={Math.min(open,close)} width="5.6" height={Math.max(3,Math.abs(open-close))} rx="1" fill={color}/>
          </g>
        })}
        {stage>=1&&<g><path d={pattern.shape} fill="none" stroke="#e6b86f" strokeWidth="2.5" strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round"/><text x="42" y="18" fill="#e6c58f" fontSize="10">KEY SWING POINTS</text></g>}
        {stage>=2&&<g><path d="M55 76H355" stroke="#83c8ff" strokeWidth="2.2"/><path d="M55 184L355 110" stroke="#83c8ff" strokeWidth="2.2"/><text x="360" y="72" fill="#a9d9ff" fontSize="9" textAnchor="end">TREND / BOUNDARY</text></g>}
        {stage>=3&&<g><rect x="45" y="70" width="310" height="12" rx="3" fill="#e6b86f" opacity=".16"/><path d="M45 76H355" stroke="#e6b86f" strokeWidth="2.2" strokeDasharray="6 4"/><text x="350" y="65" fill="#f0ce98" fontSize="10" textAnchor="end">RESISTANCE / NECKLINE</text><rect x="45" y="178" width="310" height="12" rx="3" fill="#83c8ff" opacity=".12"/></g>}
        {stage>=4&&<g><path d="M345 72L375 35" stroke="#36c99a" strokeWidth="2.5" strokeLinecap="round"/><path d="M367 37L375 35L374 44" stroke="#36c99a" strokeWidth="2.5" fill="none"/><rect x="235" y="20" width="135" height="22" rx="5" fill="#173b32"/><text x="302" y="35" fill="#8fe3c2" fontSize="9" textAnchor="middle">POSSIBLE BREAKOUT</text></g>}
      </svg>
    </div>
    <div className="nx-pattern-progress"><div><span>ANALYSIS PLAYBACK</span><strong>{stage}/4</strong></div><div className="nx-pattern-progress-track"><i style={{width:progress+'%'}}/></div></div>
    <div className="nx-pattern-player">
      <button onClick={()=>select(index-1)} disabled={index===0}><ArrowLeft size={16}/> Previous</button>
      <button className="nx-pattern-play" onClick={play}><Play size={15}/>{playing?'Pause':stage===4?'Replay analysis':'Play analysis'}</button>
      <button onClick={()=>{setPlaying(false);setStage(0)}}><RotateCcw size={15}/> Reset</button>
      <button onClick={()=>select(index+1)} disabled={index===total-1}>Next pattern <ArrowRight size={16}/></button>
    </div>
    <div className="nx-pattern-explanation">
      <span className="nx-kicker">{['PRICE MOVEMENT','SWING POINTS','STRUCTURE LINES','KEY PRICE ZONES','POSSIBLE CONFIRMATION'][stage]}</span>
      <p>{pattern.notes}</p>
      <strong>{['First observe how price moves. No drawing knowledge is needed.','Notice where price repeatedly turns. Those turns help define the structure.','The guide lines connect meaningful swings and show the pattern boundaries.','The highlighted area marks a zone traders may monitor, not an exact price wall.','A breakout is only one possible outcome. Wait for confirmation and always define invalidation.'][stage]}</strong>
    </div>
    <div className="nx-pattern-foot"><span>One pattern at a time · No manual drawing required</span><span>{total} patterns in this lesson</span></div>
  </div>
}
function ChartSimulationStudio() {
  const scenarios = [
    {id:'support',name:'Support break',level:112,description:'Price tests a support zone several times. Watch for a decisive close beneath it, then observe whether the move continues or returns.'},
    {id:'resistance',name:'Resistance break',level:86,description:'Price presses against resistance. The simulation shows a push through the level and the uncertainty that follows a breakout.'},
    {id:'trendline',name:'Trendline break',level:0,description:'An upward trendline connects rising swing lows. Watch price approach and cross the diagonal guide; a break still needs context.'},
    {id:'false',name:'False breakout',level:92,description:'Price briefly moves beyond a boundary, then falls back inside the range. A wick beyond a level is not the same as a confirmed close.'},
    {id:'triangle',name:'Triangle breakout',level:0,description:'Lower highs and higher lows compress into a narrowing range. The simulated break illustrates one possible outcome, not a prediction.'}
  ]
  const [scenario,setScenario]=useState('support')
  const [chartType,setChartType]=useState('candles')
  const [progress,setProgress]=useState(18)
  const [playing,setPlaying]=useState(false)
  const [speed,setSpeed]=useState(1)
  const active=scenarios.find(x=>x.id===scenario)||scenarios[0]
  const points=useMemo(()=>Array.from({length:64},(_,i)=>{
    let v=118+Math.sin(i*.48)*5+Math.cos(i*.19)*4+(i*.08)
    if(i>37){const t=i-37;v+=scenario==='resistance'?-t*1.05:scenario==='false'?(i<47?t*1.1:(47-i)*.8):t*1.05}
    if(scenario==='trendline')v=142-i*.62+Math.sin(i*.55)*4+(i>39?(i-39)*1.3:0)
    if(scenario==='triangle')v=115+Math.sin(i*.9)*(22-i*.27)+(i>43?(i-43)*1.2:0)
    if(scenario==='false'&&i>47)v+=-8
    return v
  }),[scenario])
  const shown=points.slice(0,Math.max(3,progress))
  const min=Math.min(...points)-8,max=Math.max(...points)+8
  const y=v=>220-(v-min)/(max-min)*175
  const path=shown.map((v,i)=>(i?'L':'M')+(42+i*5.1)+' '+y(v)).join(' ')
  const eventAt=scenario==='false'?47:scenario==='triangle'?44:39
  const crossed=progress>eventAt
  useEffect(()=>{if(!playing)return;const id=window.setInterval(()=>setProgress(v=>{if(v>=points.length){setPlaying(false);return points.length}return v+1}),Math.max(65,360/speed));return()=>window.clearInterval(id)},[playing,points.length,speed])
  const reset=()=>{setPlaying(false);setProgress(18)}
  return <div className="nx-chart-cinema">
    <div className="nx-cinema-toolbar"><div><span className="nx-kicker">MARKET REPLAY · SIMULATED PRICE ACTION</span><strong>{active.name}</strong></div><div className="nx-cinema-toggles"><button className={chartType==='candles'?'active':''} onClick={()=>setChartType('candles')}>Candles</button><button className={chartType==='bars'?'active':''} onClick={()=>setChartType('bars')}>Bars</button><button className={chartType==='line'?'active':''} onClick={()=>setChartType('line')}>Line</button><button className={chartType==='area'?'active':''} onClick={()=>setChartType('area')}>Area</button></div></div>
    <div className="nx-cinema-screen">
      <div className="nx-cinema-screen-top"><span>EUR / USD · DEMONSTRATION</span><span>1H · SIMULATED</span></div>
      <svg viewBox="0 0 390 250" role="img" aria-label={active.name+' animated simulated chart'}>
        {[55,95,135,175,215].map(v=><path key={v} d={'M34 '+v+'H374'} stroke="#71869a" opacity=".15" strokeDasharray="3 5"/>)}
        {scenario==='trendline'?<path d="M38 112L365 190" stroke="#e7b66c" strokeWidth="1.6" strokeDasharray="6 5"/>:scenario==='triangle'?<><path d="M38 65L365 112" stroke="#e7b66c" strokeWidth="1.6" strokeDasharray="6 5"/><path d="M38 210L365 112" stroke="#e7b66c" strokeWidth="1.6" strokeDasharray="6 5"/></>:<path d={'M34 '+y(active.level||112)+'H374'} stroke="#e7b66c" strokeWidth="1.5" strokeDasharray="6 5"/>}
        {chartType==='line'?<path d={path} fill="none" stroke="#83c8ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>:chartType==='area'?<><path d={path+' L'+(42+(shown.length-1)*5.1)+' 225 L42 225 Z'} fill="#83c8ff" opacity=".16"/><path d={path} fill="none" stroke="#83c8ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></>:shown.map((v,i)=>{const prev=shown[Math.max(0,i-1)],open=y(prev),close=y(v),top=Math.min(open,close),height=Math.max(3,Math.abs(close-open)),color=v>=prev?'#36c99a':'#f06b78',x=42+i*5.1;return <g key={i}><path d={chartType==='bars'?'M'+x+' '+(y(v)-5)+'V'+(y(v)+5)+' M'+(x-3)+' '+open+'H'+x+' M'+x+' '+close+'H'+(x+3):'M'+x+' '+(y(v)-4)+'V'+(y(v)+4)} stroke={color} strokeWidth="1.4"/>{chartType==='candles'&&<rect x={x-3} y={top} width="6" height={height} rx="1" fill={color}/>}</g>})}
        {crossed&&<g><path d={'M'+(42+eventAt*5.1)+' 25V225'} stroke="#f0c27b" strokeDasharray="3 4" opacity=".8"/><rect x="230" y="18" width="135" height="24" rx="6" fill="#263a4b"/><text x="297" y="34" fill="#f4d6a4" textAnchor="middle" fontSize="9">{scenario==='false'?'FALSE BREAKOUT':'LEVEL CROSSED'}</text></g>}
      </svg>
      <div className="nx-cinema-caption"><span className={crossed?'crossed':''}>{crossed?(scenario==='false'?'Price returned inside the range':'Price crossed the marked boundary'):'Watch price approach the marked boundary'}</span><small>{Math.round(progress/points.length*100)}% played</small></div>
    </div>
    <div className="nx-cinema-controls"><button className="nx-cinema-play" onClick={()=>{if(progress>=points.length)setProgress(3);setPlaying(v=>!v)}}><Play size={15}/>{playing?'Pause':progress>=points.length?'Replay':'Play lesson'}</button><button onClick={reset}><RotateCcw size={14}/> Reset</button><label>Speed <select value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option></select></label></div>
    <div className="nx-cinema-scrub"><span>START</span><input aria-label="Simulation playback position" type="range" min="3" max={points.length} value={progress} onChange={e=>{setPlaying(false);setProgress(Number(e.target.value))}}/><span>END</span></div>
    <div className="nx-cinema-scenarios">{scenarios.map(item=><button key={item.id} className={scenario===item.id?'active':''} onClick={()=>{setScenario(item.id);setProgress(18);setPlaying(false)}}>{item.name}</button>)}</div>
    <div className="nx-cinema-explain"><span className="nx-kicker">WHAT TO NOTICE</span><p>{active.description}</p><strong>{crossed?'Pause here: did price close beyond the boundary, or only move through it?':'As the simulation plays, watch the candle closes relative to the marked area.'}</strong></div>
  </div>
}

function RiskLab() {
  const [balance,setBalance]=useState('1000')
  const [risk,setRisk]=useState('1')
  const [stop,setStop]=useState('25')
  const [reward,setReward]=useState('2')
  const [pipValue,setPipValue]=useState('10')
  const result=useMemo(()=>{
    const b=Number(balance),r=Number(risk),s=Number(stop),rr=Number(reward),pv=Number(pipValue)
    if (![b,r,s,rr,pv].every(Number.isFinite)||b<=0||r<=0||r>5||s<=0||rr<=0||pv<=0) return null
    const amount=b*r/100
    const lots=amount/(s*pv)
    return {amount, target:amount*rr, ratio:rr, lots, units:lots*100000}
  },[balance,risk,stop,reward,pipValue])
  return <div className="nx-risk-lab">
    <div className="nx-risk-fields">
      <label>Account balance <span><input type="number" min="0" value={balance} onChange={e=>setBalance(e.target.value)}/><small>USD</small></span></label>
      <label>Risk per trade <span><input type="number" min=".01" max="100" step=".1" value={risk} onChange={e=>setRisk(e.target.value)}/><small>%</small></span></label>
      <label>Stop distance <span><input type="number" min=".01" value={stop} onChange={e=>setStop(e.target.value)}/><small>pips / points</small></span></label>
      <label>Reward multiple <span><input type="number" min=".1" step=".1" value={reward} onChange={e=>setReward(e.target.value)}/><small>R</small></span></label>
      <label>Value per pip per standard lot <span><input type="number" min=".01" step=".1" value={pipValue} onChange={e=>setPipValue(e.target.value)}/><small>USD</small></span></label>
    </div>
    <div className="nx-risk-result">
      <span className="nx-kicker">ILLUSTRATIVE RISK PLAN</span>
      {result ? <>
        <div><small>Planned risk amount</small><strong>${result.amount.toFixed(2)}</strong></div>
        <div><small>Potential target amount</small><strong>${result.target.toFixed(2)}</strong></div>
        <div><small>Illustrative position size</small><strong>{result.lots.toFixed(3)} lots</strong></div>
        <div><small>Approximate units (100,000 per lot)</small><strong>{Math.round(result.units).toLocaleString('en-US')}</strong></div>
        <div><small>Risk / reward</small><strong>1 : {result.ratio.toFixed(2)}</strong></div>
        <p>Lot estimate assumes the pip value entered is USD per pip for one standard lot and a 100,000-unit contract. Actual values differ by pair, account currency, broker and CFD contract. Verify specifications before use. Risk is capped at 5% in this teaching calculator.</p>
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
  const [bestExamScore,setBestExamScore]=useState(()=>{try{return Number(localStorage.getItem('nx-academy-exam-best-v1')||0)}catch{return 0}})
  const course=curriculum.find(c=>c.id===activeCourse)||curriculum[0]
  const lesson=course.lessons[activeLesson]||course.lessons[0]
  const totalLessons=curriculum.reduce((n,c)=>n+c.lessons.length,0)
  const validCompleted=completed.filter(key=>curriculum.some(c=>c.lessons.some((_,i)=>key===c.id+':'+i)))
  const progress=Math.round(validCompleted.length/totalLessons*100)
  const filtered=curriculum.flatMap(c=>c.lessons.map((l,i)=>({course:c,lesson:l,index:i}))).filter(x=>(x.lesson[0]+' '+x.lesson[1]+' '+x.course.title).toLowerCase().includes(query.toLowerCase()))
  useEffect(()=>{localStorage.setItem('nx-academy-progress-v1',JSON.stringify(completed))},[completed])
  const lessonKey=course.id+':'+activeLesson
  const markComplete=()=>{
    const now=new Date().toISOString()
    try { const dates=JSON.parse(localStorage.getItem('nx-academy-review-dates-v1')||'{}'); if(!dates[lessonKey]){dates[lessonKey]={completedAt:now,interval:0};localStorage.setItem('nx-academy-review-dates-v1',JSON.stringify(dates))} } catch {}
    setCompleted(v=>v.includes(lessonKey)?v:[...v,lessonKey])
    setNotice('Lesson marked complete. Your 1, 3, 7 and 14-day revision cycle is ready.')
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
      <div className="nx-hero-copy"><span className="nx-kicker"><Sparkles size={14}/> INTERACTIVE TRADING EDUCATION</span><h1>Understand the market.<br/><em>Master your process.</em></h1><p>A practical learning environment built around clear explanations, visual laboratories and realistic decision-making practice.</p><div className="nx-hero-actions"><button className="nx-primary" onClick={()=>setSection('curriculum')}>Explore curriculum <ArrowRight size={16}/></button><button className="nx-secondary" onClick={()=>setSection('laboratory')}><Activity size={16}/> Enter laboratories</button></div><div className="nx-hero-meta"><span><BookOpen size={14}/> {curriculum.length} learning tracks</span><span><Layers3 size={14}/> {totalLessons} lessons</span><span><ShieldCheck size={14}/> Practice-first learning</span></div></div>
      <div className="nx-hero-visual"><div className="nx-orbit nx-orbit-one"/><div className="nx-orbit nx-orbit-two"/><div className="nx-hero-core"><div className="nx-core-cross">N</div><span>KNOWLEDGE<br/>IN MOTION</span></div><div className="nx-float-stat nx-float-top"><small>YOUR PROGRESS</small><strong>{progress}%</strong><span>Learning journey</span></div><div className="nx-float-stat nx-float-bottom"><small>TRAINING MODE</small><strong>SIMULATED</strong><span>No live orders</span></div></div>
    </header>
    <nav className="nx-academy-nav" aria-label="Academy sections">
      {[['home','Overview',Compass],['curriculum','Curriculum',BookOpen],['laboratory','Laboratories',Activity],['simulator','Trading simulator',TrendingUp],['study','Study tools',BrainCircuit],['assessment','Knowledge exam',Trophy]].map(([id,label,Icon])=><button key={id} className={section===id||section==='lesson'&&id==='curriculum'?'active':''} onClick={()=>setSection(id)}><Icon size={16}/>{label}</button>)}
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
      <div className="nx-track-grid">{curriculum.map((c,i)=><button className="nx-track-card" key={c.id} onClick={()=>{setActiveCourse(c.id);setSection('curriculum')}}><span className="nx-track-number">{String(i+1).padStart(2,'0')}</span><span className="nx-track-level">{c.level}</span><strong>{c.title}</strong><small>{c.lessons.length} lessons <ChevronRight size={13}/></small></button>)}</div>
      <section className="nx-achievement-panel"><div className="nx-achievement-heading"><div><span className="nx-kicker">STUDENT DEVELOPMENT</span><h3>Your learning milestones.</h3><p>{validCompleted.length} of {totalLessons} lessons completed · Best exam score {bestExamScore*10}%</p></div><Trophy size={25}/></div><div className="nx-achievement-grid">{[['First Steps',validCompleted.length>=1,'Complete your first lesson'],['Knowledge Explorer',validCompleted.length>=10,'Complete 10 lessons'],['Market Practitioner',validCompleted.length>=30,'Complete 30 lessons'],['Nexus Scholar',validCompleted.length>=totalLessons&&bestExamScore>=8,'Complete every lesson and score at least 80%']].map(([name,unlocked,desc])=><article key={name} className={unlocked?'unlocked':''}><span>{unlocked?'UNLOCKED':'LOCKED'}</span><strong>{name}</strong><small>{desc}</small></article>)}</div>{completed.length>=totalLessons&&bestExamScore>=8?<div className="nx-certificate-ready"><Check size={16}/> Academy completion certificate criteria achieved. This is an in-platform learning milestone, not an accredited qualification.</div>:<p className="nx-certificate-hint">Complete all learning topics and achieve at least 80% in the knowledge exam to unlock the Academy completion milestone.</p>}</section>
      <div className="nx-disclaimer"><ShieldCheck size={17}/><span><strong>Education, not financial advice.</strong> All chart data and simulated outcomes in this Academy are illustrative. Trading involves substantial risk, and no pattern or strategy guarantees results.</span></div>
    </main>}
    {section==='curriculum'&&<main className="nx-academy-content">
      <div className="nx-section-heading"><div><span className="nx-kicker">THE LEARNING LIBRARY</span><h2>Build your trading knowledge.</h2><p>Open a track to study each topic in sequence. Your progress is saved on this device.</p></div></div>
      <div className="nx-search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search lessons, concepts and topics..."/>{query&&<button onClick={()=>setQuery('')}><X size={14}/></button>}</div>
      {query?<div className="nx-search-results">{filtered.map(x=><button key={x.course.id+x.index} onClick={()=>openLesson(x.course,x.index)}><span>{x.course.title}</span><strong>{x.lesson[0]}</strong><small>{x.lesson[1]}</small><ChevronRight size={16}/></button>)}</div>:<div className="nx-curriculum-list">{curriculum.map((c,i)=><section className="nx-course-block" key={c.id}><div className="nx-course-index">0{i+1}</div><div className="nx-course-info"><div><span className="nx-track-level">{c.level}</span><h3>{c.title}</h3><p>{c.lessons.length} lessons · Concept explanations and practical checkpoints</p></div><div className="nx-course-progress">{c.lessons.filter((_,j)=>completed.includes(c.id+':'+j)).length}/{c.lessons.length} complete</div><div className="nx-lesson-list">{c.lessons.map((l,j)=><button key={j} onClick={()=>openLesson(c,j)}><span className={completed.includes(c.id+':'+j)?'nx-lesson-done':'nx-lesson-dot'}>{completed.includes(c.id+':'+j)?<Check size={13}/>:String(j+1).padStart(2,'0')}</span><span><strong>{l[0]}</strong><small>{l[1]}</small></span><ChevronRight size={16}/></button>)}</div></div></section>)}</div>}
    </main>}
    {section==='lesson'&&<main className="nx-academy-content nx-lesson-view"><button className="nx-back-button" onClick={()=>setSection('curriculum')}><ArrowLeft size={15}/> Back to curriculum</button><div className="nx-lesson-header"><span className="nx-kicker">{course.level} / {course.title}</span><h2>{lesson[0]}</h2><p>{lesson[1]}</p></div><div className="nx-lesson-body nx-deep-lesson"><LearningChart compact/><div className="nx-lesson-header nx-lesson-outcome"><span className="nx-kicker">LESSON CHECKPOINT</span><h3>Observe before you interpret.</h3><p>Use the chart as a visual prompt. The example data is simulated and should not be treated as a market forecast.</p></div></div><LessonGuide course={course} lesson={lesson} onComplete={markComplete} completed={completed.includes(lessonKey)}/><div className="nx-lesson-switch"><button disabled={activeLesson===0} onClick={()=>openLesson(course,activeLesson-1)}><ArrowLeft size={15}/> Previous lesson</button><button disabled={activeLesson===course.lessons.length-1} onClick={()=>openLesson(course,activeLesson+1)}>Next lesson <ArrowRight size={15}/></button></div></main>}
    {section==='laboratory'&&<main className="nx-academy-content"><div className="nx-section-heading"><div><span className="nx-kicker">HANDS-ON EXPLORATION</span><h2>Interactive laboratories.</h2><p>Explore the mechanics behind common chart concepts. All examples are illustrative, not live market feeds.</p></div></div><section className="nx-lab-section nx-video-learning-section"><div className="nx-lab-title"><div><span className="nx-kicker">01 / CHART SIMULATION STUDIO</span><h3>Watch price action unfold, step by step.</h3><p>Choose a setup, press play and see how price behaves around important chart levels.</p></div><span className="nx-live-tag">VIDEO-STYLE REPLAY</span></div><ChartSimulationStudio/></section><section className="nx-lab-section"><div className="nx-lab-title"><div><span className="nx-kicker">02 / CANDLESTICK LAB</span><h3>Build and reshape one candle yourself.</h3><p>Drag its wick and body. The explanation changes as the candle changes.</p></div><span className="nx-live-tag">DRAG TO EXPLORE</span></div><CandleAnatomy/></section><section className="nx-lab-section"><div className="nx-lab-title"><div><span className="nx-kicker">03 / CHART PATTERN LAB</span><h3>Explore common chart formations.</h3></div></div><PatternLab/></section><section className="nx-lab-section"><div className="nx-lab-title"><div><span className="nx-kicker">04 / PRICE ACTION LAB</span><h3>Watch price develop over time.</h3></div></div><LearningChart replay/></section><section className="nx-lab-section"><div className="nx-lab-title"><div><span className="nx-kicker">04 / MARKET STRUCTURE LAB</span><h3>Explore trends, ranges and breakouts.</h3></div></div><StructureLab/></section><section className="nx-lab-section"><div className="nx-lab-title"><div><span className="nx-kicker">05 / RISK LAB</span><h3>Understand the mathematics of risk.</h3></div></div><RiskLab/></section></main>}
    {section==='simulator'&&<PaperTradingLab/>}
    {section==='study'&&<StudyTools curriculum={curriculum}/>}
    {section==='assessment'&&<KnowledgeExam onScore={setBestExamScore}/>}
    <footer className="nx-academy-footer"><div><strong>NEXUS ACADEMY</strong><span>LEARN WITH CURIOSITY. PRACTISE WITH DISCIPLINE.</span></div><small>Illustrative educational environment · Not investment advice</small></footer>
  </div>
}
