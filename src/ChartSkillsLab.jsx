import { useMemo, useState } from 'react'
import { RotateCcw, MoveHorizontal, CandlestickChart, Activity, Info } from 'lucide-react'
import './chart-skills-lab.css'

const candleTypes = [
  { id:'doji', name:'Doji', note:'Open and close are almost equal. It signals indecision, not an automatic reversal.', body:5, upper:48, lower:46, color:'neutral' },
  { id:'hammer', name:'Hammer', note:'A small body near the top with a long lower wick. Look for it after a decline and wait for confirmation.', body:24, upper:10, lower:72, color:'up' },
  { id:'shooting', name:'Shooting star', note:'A small body near the bottom with a long upper wick. It can warn of rejection after a rise.', body:24, upper:72, lower:10, color:'down' },
  { id:'hanging', name:'Hanging man', note:'Hammer-like shape after an advance. Context and bearish follow-through matter.', body:24, upper:10, lower:72, color:'down' },
  { id:'inverted', name:'Inverted hammer', note:'Long upper wick after a decline. It suggests buyers tested higher prices; confirmation is needed.', body:24, upper:72, lower:10, color:'up' },
  { id:'spinning', name:'Spinning top', note:'Small real body with wicks on both sides. It shows two-sided price exploration.', body:18, upper:38, lower:38, color:'neutral' }
]
const patterns = [
  { id:'breakout', name:'Breakout', type:'Continuation / reversal possibility', note:'Price closes beyond a defined support or resistance zone. A close is more meaningful than a brief wick through the level.', level:115, points:'30,175 75,155 120,165 165,125 205,140 245,105 280,112 315,65 355,38' },
  { id:'fakeout', name:'False breakout (fakeout)', type:'Failed break', note:'Price moves beyond a level but returns inside the range. Watch for a close back within the range; the move can trap breakout traders.', level:105, points:'30,155 75,135 120,150 165,95 205,65 240,118 275,142 315,128 355,150' },
  { id:'retest', name:'Break and retest', type:'Potential confirmation', note:'After breaking a level, price revisits it and holds from the other side. A retest can fail, so define invalidation.', level:118, points:'30,190 75,170 120,175 165,130 205,78 245,100 280,118 315,90 355,60' },
  { id:'double', name:'Double top', type:'Potential bearish reversal', note:'Two highs form near a similar price with a reaction low between them. A neckline break is commonly watched for confirmation.', level:145, points:'30,175 75,125 115,70 150,115 185,150 220,112 255,72 290,120 325,155 355,170' },
  { id:'head', name:'Head and shoulders', type:'Potential bearish reversal', note:'A left shoulder, higher head and lower right shoulder form around a neckline. A neckline break is a possible confirmation, not a guarantee.', level:155, points:'25,170 65,100 100,145 155,55 205,145 250,105 290,150 330,180 355,190' }
]

export default function ChartSkillsLab() {
  const [candleId,setCandleId] = useState('doji')
  const [body,setBody] = useState(5)
  const [upper,setUpper] = useState(48)
  const [lower,setLower] = useState(46)
  const [patternId,setPatternId] = useState('breakout')
  const [showSteps,setShowSteps] = useState(false)
  const candle = candleTypes.find(x=>x.id===candleId) || candleTypes[0]
  const pattern = patterns.find(x=>x.id===patternId) || patterns[0]
  const candleColor = candleId==='doji'||candleId==='spinning' ? '#91a4b8' : candle.color==='down' ? '#f07883' : '#42c99b'
  const closeGap = Math.max(2,Math.round(body/2))
  const candleShape = useMemo(()=>({body,upper,lower}),[body,upper,lower])
  const chooseCandle = item => {setCandleId(item.id);setBody(item.body);setUpper(item.upper);setLower(item.lower)}
  const reset = () => chooseCandle(candleTypes[0])
  return <main className="nx-chart-skills">
    <header className="nx-csl-intro"><span>HANDS-ON CHART TRAINING</span><h2>Build it. Move it. Understand it.</h2><p>Change the candle's body and wicks, then study how price behaves around important chart levels. These are learning simulations, not live market signals.</p></header>
    <section className="nx-csl-panel">
      <div className="nx-csl-panel-title"><div><span>01 · CANDLE CONSTRUCTION</span><h3>Build a candlestick yourself</h3><p>Choose a shape or move the controls to create your own candle.</p></div><CandlestickChart size={22}/></div>
      <div className="nx-csl-candle-grid">
        <div className="nx-csl-stage">
          <div className="nx-csl-stage-label"><span>LIVE CANDLE PREVIEW</span><small>OHLC MODEL</small></div>
          <svg viewBox="0 0 320 300" role="img" aria-label={'Adjustable '+candle.name+' candlestick'}>
            {[45,95,145,195,245].map(y=><path key={y} d={'M20 '+y+'H300'} stroke="#25384a" strokeDasharray="3 6"/>)}
            <path d="M160 32V268" stroke="#53687b" strokeDasharray="3 5"/>
            <line x1="160" x2="160" y1={150-upper*1.7} y2={150+lower*1.7} stroke={candleColor} strokeWidth="5" strokeLinecap="round"/>
            <rect x="125" y={150-closeGap-body/2} width="70" height={Math.max(5,body)} rx="4" fill={candleColor} stroke={candleColor}/>
            <path d="M195 150H235" stroke="#8da2b6" strokeDasharray="3 4"/><text x="240" y="154" fill="#b7c6d5" fontSize="10">Body</text>
            <path d="M160 45H90L80 35" stroke="#8da2b6" strokeDasharray="3 4" fill="none"/><text x="25" y="30" fill="#b7c6d5" fontSize="10">Upper wick</text>
            <path d="M160 255H90L80 265" stroke="#8da2b6" strokeDasharray="3 4" fill="none"/><text x="25" y="282" fill="#b7c6d5" fontSize="10">Lower wick</text>
          </svg>
          <div className="nx-csl-readout"><span>OPEN <b>1.08420</b></span><span>HIGH <b>1.08510</b></span><span>LOW <b>1.08310</b></span><span>CLOSE <b>1.084{String(20+closeGap).padStart(2,'0')}</b></span></div>
        </div>
        <div className="nx-csl-controls">
          <div className="nx-csl-presets">{candleTypes.map(item=><button key={item.id} className={candleId===item.id?'active':''} onClick={()=>chooseCandle(item)}>{item.name}</button>)}</div>
          <label>Real body size <b>{body}</b><input type="range" min="4" max="90" value={body} onChange={e=>setBody(Number(e.target.value))}/></label>
          <label>Upper wick length <b>{upper}</b><input type="range" min="2" max="90" value={upper} onChange={e=>setUpper(Number(e.target.value))}/></label>
          <label>Lower wick length <b>{lower}</b><input type="range" min="2" max="90" value={lower} onChange={e=>setLower(Number(e.target.value))}/></label>
          <div className="nx-csl-explain"><strong>{candle.name}</strong><p>{candle.note}</p><small>Tip: the same shape can mean different things depending on trend, location and confirmation.</small></div>
          <button className="nx-csl-reset" onClick={reset}><RotateCcw size={14}/> Reset candle</button>
        </div>
      </div>
    </section>
    <section className="nx-csl-panel">
      <div className="nx-csl-panel-title"><div><span>02 · PRICE ACTION & CHART PATTERNS</span><h3>Read the level, not just the shape</h3><p>Select a scenario to see the important price level and what a trader watches next.</p></div><Activity size={22}/></div>
      <div className="nx-csl-pattern-tabs">{patterns.map(item=><button key={item.id} className={patternId===item.id?'active':''} onClick={()=>{setPatternId(item.id);setShowSteps(false)}}>{item.name}</button>)}</div>
      <div className="nx-csl-pattern-grid">
        <div className="nx-csl-chart">
          <div className="nx-csl-chart-top"><span>ILLUSTRATIVE PRICE MOVEMENT</span><small>NOT LIVE DATA</small></div>
          <svg viewBox="0 0 390 230" role="img" aria-label={pattern.name+' chart example'}>
            {[35,80,125,170,215].map(y=><path key={y} d={'M18 '+y+'H375'} stroke="#25384a" strokeDasharray="3 6"/>)}
            <path d={'M18 '+pattern.level+'H375'} stroke="#e4b968" strokeWidth="1.5" strokeDasharray="7 5"/>
            <text x="22" y={pattern.level-8} fill="#e4c47f" fontSize="10">KEY LEVEL</text>
            <polyline points={pattern.points} fill="none" stroke="#72bfff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="355" cy={Number(pattern.points.split(' ').at(-1).split(',')[1])} r="5" fill="#72bfff"/>
            {patternId==='fakeout'&&<path d="M205 62L230 30L252 30" stroke="#f07883" strokeWidth="1.5" fill="none"/ >}
          </svg>
          <div className="nx-csl-legend"><span><i/> Price path</span><span><i/> Support / resistance level</span></div>
        </div>
        <div className="nx-csl-pattern-copy"><span>{pattern.type}</span><h4>{pattern.name}</h4><p>{pattern.note}</p><button onClick={()=>setShowSteps(v=>!v)}>{showSteps?'Hide reading steps':'Show me how to read it'}</button>{showSteps&&<ol><li>Mark the important swing high, swing low or horizontal level.</li><li>Wait for the candle to close; a wick alone may be a false break.</li><li>Look for follow-through or a retest instead of chasing the first move.</li><li>Set an invalidation point and manage risk before considering an entry.</li></ol>}<div className="nx-csl-warning"><Info size={15}/> Patterns describe possible behaviour. They do not guarantee direction or profit.</div></div>
      </div>
    </section>
  </main>
}
