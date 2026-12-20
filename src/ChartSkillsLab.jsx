import { useEffect, useMemo, useRef, useState } from 'react'
import { createChart, CandlestickSeries, LineSeries } from 'lightweight-charts'
import { RotateCcw, Crosshair, Minus, TrendingUp, Layers3, Info } from 'lucide-react'
import './chart-skills-lab.css'

const makeBars = (count=150) => {
  let price=1.0842
  return Array.from({length:count},(_,i)=>{
    const drift=Math.sin(i/11)*0.00016 + Math.cos(i/23)*0.0001
    const impulse=Math.sin(i*1.73)*0.00038 + Math.cos(i*.49)*0.00022 + drift
    const open=price
    const close=Math.max(.8,open+impulse)
    const high=Math.max(open,close)+Math.abs(Math.sin(i*1.21))*.00023
    const low=Math.min(open,close)-Math.abs(Math.cos(i*1.37))*.00021
    price=close
    return {time:Math.floor(Date.UTC(2025,0,1)/1000)+i*86400,open,high,low,close}
  })
}

function CandleAnatomy() {
  const [open,setOpen]=useState(50)
  const [close,setClose]=useState(72)
  const [high,setHigh]=useState(94)
  const [low,setLow]=useState(18)
  const [drag,setDrag]=useState(null)
  const svgRef=useRef(null)
  const bullish=close>=open
  const color=bullish?'#27c997':'#f16d7b'
  const top=Math.max(open,close),bottom=Math.min(open,close)
  const bodyHeight=Math.max(3,Math.abs(open-close))
  const upperWick=high-top,lowerWick=bottom-low
  const name=bodyHeight<=5?'Doji':lowerWick>bodyHeight*1.8&&upperWick<bodyHeight?'Hammer':upperWick>bodyHeight*1.8&&lowerWick<bodyHeight?'Shooting star':bullish?'Bullish candle':'Bearish candle'
  const explanation=bodyHeight<=5?'The opening and closing prices are almost equal. Buyers and sellers finished the period near balance.':name==='Hammer'?'The lower wick is much longer than the body. Sellers pushed price down, but buyers recovered before the candle closed.':name==='Shooting star'?'The upper wick is much longer than the body. Buyers pushed price higher, but sellers forced price back before the close.':bullish?'The close is above the open. Buyers moved price higher during this period.':'The close is below the open. Sellers moved price lower during this period.'
  const y=value=>210-(value*1.8)
  const change=(event)=>{
    if(!drag||!svgRef.current)return
    const rect=svgRef.current.getBoundingClientRect()
    const scale=360/rect.width
    const localY=(event.clientY-rect.top)*scale
    const value=Math.max(5,Math.min(98,(210-localY)/1.8))
    if(drag==='open')setOpen(Math.min(high,Math.max(low,value)))
    if(drag==='close')setClose(Math.min(high,Math.max(low,value)))
    if(drag==='high')setHigh(Math.max(value,open,close))
    if(drag==='low')setLow(Math.min(value,open,close))
  }
  const start=(which)=>(event)=>{event.preventDefault();setDrag(which);event.currentTarget.setPointerCapture?.(event.pointerId)}
  return <section className="nx-csl-panel nx-csl-anatomy">
    <div className="nx-csl-panel-title"><div><span>01 · INTERACTIVE CANDLE</span><h3>Move the prices. Build the candle.</h3><p>Drag the labelled handles on the candle. Its direction, shape, name and explanation update as you move them.</p></div></div>
    <div className="nx-csl-anatomy-grid">
      <div className="nx-csl-candle-stage">
        <div className="nx-csl-stage-label"><span>LIVE CANDLE MODEL</span><small>DRAG THE PRICE HANDLES</small></div>
        <svg ref={svgRef} viewBox="0 0 360 230" role="img" aria-label="Interactive candlestick with draggable open, close, high and low price markers" onPointerMove={change} onPointerUp={()=>setDrag(null)} onPointerCancel={()=>setDrag(null)}>
          {[30,70,110,150,190].map(v=><g key={v}><path d={'M20 '+v+'H340'} stroke="#31465a" strokeDasharray="3 6"/><text x="24" y={v-5} fill="#91a7bb" fontSize="8">{(1.080+v*.0001).toFixed(4)}</text></g>)}
          <line x1="180" x2="180" y1={y(high)} y2={y(low)} stroke={color} strokeWidth="5" strokeLinecap="round"/>
          <rect x="151" y={y(top)} width="58" height={Math.max(4,bodyHeight*1.8)} rx="3" fill={color}/>
          <line x1="180" x2="270" y1={y(open)} y2={y(open)} stroke="#e6c27c" strokeWidth="1.5" strokeDasharray="4 4"/>
          <line x1="180" x2="270" y1={y(close)} y2={y(close)} stroke="#78c4ff" strokeWidth="1.5" strokeDasharray="4 4"/>
          <text x="276" y={y(open)+3} fill="#e6c27c" fontSize="10">OPEN</text>
          <text x="276" y={y(close)+3} fill="#78c4ff" fontSize="10">CLOSE</text>
          <text x="180" y={Math.max(12,y(high)-8)} textAnchor="middle" fill="#c9d7e5" fontSize="9">UPPER WICK</text>
          <text x="180" y={Math.min(222,y(low)+16)} textAnchor="middle" fill="#c9d7e5" fontSize="9">LOWER WICK</text>
          <text x="180" y={(y(top)+y(bottom))/2+3} textAnchor="middle" fill="#07131c" fontSize="10" fontWeight="700">BODY</text>
          {[
            ['high',high,'#e6c27c'],['open',open,'#e6c27c'],['close',close,'#78c4ff'],['low',low,'#e6c27c']
          ].map(([key,value,fill])=><g key={key} onPointerDown={start(key)} style={{cursor:'ns-resize',touchAction:'none'}}>
            <circle cx="180" cy={y(value)} r="9" fill={fill} stroke="#07131c" strokeWidth="2"/>
            <circle cx="180" cy={y(value)} r="16" fill="transparent"/>
          </g>)}
        </svg>
        <div className="nx-csl-price-readout"><span>OPEN <b>{(1.080+open*.0001).toFixed(5)}</b></span><span>HIGH <b>{(1.080+high*.0001).toFixed(5)}</b></span><span>LOW <b>{(1.080+low*.0001).toFixed(5)}</b></span><span>CLOSE <b>{(1.080+close*.0001).toFixed(5)}</b></span></div>
        <div className="nx-csl-anatomy-legend"><span><i className="open-dot"/> Open handle</span><span><i className="close-dot"/> Close handle</span><span>↕ Drag a handle vertically</span></div>
      </div>
      <div className="nx-csl-candle-explanation">
        <span className="nx-csl-live-state" style={{color}}>{bullish?'BULLISH CANDLE':'BEARISH CANDLE'}</span>
        <h3>{name}</h3><p>{explanation}</p>
        <div className="nx-csl-price-facts"><div><small>REAL BODY</small><b>{bodyHeight.toFixed(0)} units</b></div><div><small>UPPER WICK</small><b>{upperWick.toFixed(0)} units</b></div><div><small>LOWER WICK</small><b>{lowerWick.toFixed(0)} units</b></div></div>
        <div className="nx-csl-instruction"><Info size={16}/><span>Try dragging CLOSE below OPEN. The candle will turn bearish automatically. Drag it back above OPEN to make it bullish again.</span></div>
        <button className="nx-csl-reset" onClick={()=>{setOpen(50);setClose(72);setHigh(94);setLow(18);setDrag(null)}}><RotateCcw size={14}/> Reset candle</button>
      </div>
    </div>
  </section>
}

function TechnicalChart() {
  const host=useRef(null)
  const chartRef=useRef(null)
  const candleRef=useRef(null)
  const lineRefs=useRef([])
  const bars=useMemo(()=>makeBars(),[])
  const [tool,setTool]=useState('cursor')
  const toolRef=useRef('cursor')
  const averageRef=useRef(null)
  toolRef.current=tool
  const [levels,setLevels]=useState([])
  const [trendPoints,setTrendPoints]=useState([])
  const [timeframe,setTimeframe]=useState('1D')
  const [showAverage,setShowAverage]=useState(true)
  const [selectedInfo,setSelectedInfo]=useState('Select a drawing tool, then click the chart to add your own analysis.')
  const display=useMemo(()=>{
    const group=timeframe==='1W'?5:timeframe==='1M'?20:1
    const output=[]
    for(let i=0;i<bars.length;i+=group){const chunk=bars.slice(i,i+group);output.push({time:chunk[0].time,open:chunk[0].open,high:Math.max(...chunk.map(x=>x.high)),low:Math.min(...chunk.map(x=>x.low)),close:chunk[chunk.length-1].close})}
    return output
  },[bars,timeframe])
  useEffect(()=>{
    if(!host.current)return
    const chart=createChart(host.current,{width:host.current.clientWidth,height:390,layout:{background:{color:'#080f18'},textColor:'#c0cedb',fontFamily:'Inter,system-ui,sans-serif'},grid:{vertLines:{color:'rgba(164,190,214,.12)'},horzLines:{color:'rgba(164,190,214,.12)'}},rightPriceScale:{borderColor:'#53677b'},timeScale:{borderColor:'#53677b',timeVisible:false},crosshair:{vertLine:{color:'#78c4ff88'},horzLine:{color:'#78c4ff88'}}})
    const candles=chart.addSeries(CandlestickSeries,{upColor:'#27c997',downColor:'#f16d7b',borderUpColor:'#27c997',borderDownColor:'#f16d7b',wickUpColor:'#27c997',wickDownColor:'#f16d7b'})
    candles.setData(display)
    chartRef.current=chart;candleRef.current=candles
    const resize=()=>chart.applyOptions({width:host.current?.clientWidth||320})
    const observer=new ResizeObserver(resize);observer.observe(host.current)
    const click=param=>{
      if(!param.point||!param.time)return
      const price=candles.coordinateToPrice(param.point.y)
      if(price===null)return
      const activeTool=toolRef.current
      if(activeTool==='support'||activeTool==='resistance'){
        const id=Date.now()+Math.random()
        const color=activeTool==='support'?'#39c99b':'#f0bd68'
        const line=candles.createPriceLine({price,color,lineWidth:2,lineStyle:2,axisLabelVisible:true,title:activeTool==='support'?'Support':'Resistance'})
        setLevels(v=>[...v,{id,tool:activeTool,price,line}])
        setSelectedInfo((activeTool==='support'?'Support':'Resistance')+' marked at '+price.toFixed(5)+'. Watch how price reacts when it revisits this level.')
      }else if(activeTool==='trendline'){
        setTrendPoints(v=>{
          if(v.length===0){setSelectedInfo('First anchor set. Click a second point to finish your trendline.');return [{time:param.time,price}]}
          const points=[...v,{time:param.time,price}]
          const series=chart.addSeries(LineSeries,{color:'#78c4ff',lineWidth:2,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:true})
          series.setData(points.sort((a,b)=>a.time-b.time))
          lineRefs.current.push(series)
          setSelectedInfo('Trendline added. It connects two selected swing points. Add another trendline to compare the market structure.')
          return []
        })
      }else if(activeTool==='cursor')setSelectedInfo('Chart price: '+price.toFixed(5)+'. Move the crosshair across candles to inspect price and time.')
    }
    chart.subscribeClick(click)
    chart.timeScale().fitContent()
    return ()=>{observer.disconnect();chart.unsubscribeClick(click);chart.remove();chartRef.current=null;candleRef.current=null;lineRefs.current=[]}
  },[])
  useEffect(()=>{
    if(candleRef.current){candleRef.current.setData(display);chartRef.current?.timeScale().fitContent()}
  },[display])
  useEffect(()=>{
    if(!chartRef.current)return
    if(showAverage){
      if(!averageRef.current)averageRef.current=chartRef.current.addSeries(LineSeries,{color:'#d7a9ff',lineWidth:2,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false})
      let sum=0
      averageRef.current.setData(display.map((bar,i)=>{sum+=bar.close;if(i>=9)sum-=display[i-9].close;return {time:bar.time,value:sum/Math.min(i+1,10)}}))
    }else if(averageRef.current){
      chartRef.current.removeSeries(averageRef.current)
      averageRef.current=null
    }
  },[display,showAverage])
  const clear=()=>{setLevels(v=>{v.forEach(x=>{try{candleRef.current?.removePriceLine(x.line)}catch{}});return []});lineRefs.current.forEach(x=>{try{chartRef.current?.removeSeries(x)}catch{}});lineRefs.current=[];setTrendPoints([]);setSelectedInfo('All drawings cleared. Start a fresh analysis.')}
  return <section className="nx-csl-panel nx-csl-market">
    <div className="nx-csl-panel-title"><div><span>02 · TECHNICAL ANALYSIS CHART</span><h3>Study price. Draw your analysis.</h3><p>Real OHLC candlesticks with a simulated training price series. Practise identifying structure and marking levels. This is not a live market feed.</p></div></div>
    <div className="nx-csl-chart-toolbar">
      <strong>EUR / USD <small>SIMULATED OHLC · TRAINING DATA</small></strong>
      <div className="nx-csl-timeframes">{['1D','1W','1M'].map(x=><button key={x} className={timeframe===x?'active':''} onClick={()=>setTimeframe(x)}>{x}</button>)}</div>
    </div>
    <div className="nx-csl-drawing-tools">
      <button className={tool==='cursor'?'active':''} onClick={()=>setTool('cursor')}><Crosshair size={15}/> Inspect</button>
      <button className={tool==='support'?'active':''} onClick={()=>setTool('support')}><Minus size={15}/> Support</button>
      <button className={tool==='resistance'?'active':''} onClick={()=>setTool('resistance')}><Minus size={15}/> Resistance</button>
      <button className={tool==='trendline'?'active':''} onClick={()=>{setTool('trendline');setTrendPoints([])}}><TrendingUp size={15}/> Trendline</button>
      <button className="nx-csl-clear" onClick={clear}><RotateCcw size={14}/> Clear drawings</button>
    </div>
    <div ref={host} className="nx-csl-real-chart" />
    <div className="nx-csl-chart-footer"><label><input type="checkbox" checked={showAverage} onChange={e=>setShowAverage(e.target.checked)}/> Show 10-candle moving average</label><span>{levels.length} horizontal levels · {lineRefs.current.length} drawn lines</span></div>
    <div className="nx-csl-analysis-note"><Info size={16}/><span>{selectedInfo}{trendPoints.length?' Select the second anchor point on the chart.':''}</span></div>
    <div className="nx-csl-tool-guide"><div><b>Support</b><span>A price area where buying interest has previously slowed or stopped a decline.</span></div><div><b>Resistance</b><span>A price area where selling interest has previously slowed or stopped a rise.</span></div><div><b>Trendline</b><span>A diagonal line connecting meaningful swing lows or swing highs to study direction and structure.</span></div><div><b>Moving average</b><span>A smoothed view of recent closing prices. It follows price and can lag or give false signals.</span></div></div>
  </section>
}

const chartPatterns=[
  {name:'Bullish trend',detail:'Higher highs and higher lows suggest buyers are controlling the recent structure. A broken swing low can weaken that view.'},
  {name:'Bearish trend',detail:'Lower highs and lower lows suggest sellers are controlling the recent structure. A break above a key swing high can weaken that view.'},
  {name:'Range',detail:'Price is moving between a support area and a resistance area. Avoid assuming a breakout before it happens.'},
  {name:'Break and retest',detail:'Price closes beyond a level, then revisits it. A retest may hold or fail; define invalidation before acting.'}
]
function StructurePractice(){
 const [active,setActive]=useState(0)
 return <section className="nx-csl-panel"><div className="nx-csl-panel-title"><div><span>03 · READING MARKET STRUCTURE</span><h3>Understand what price is doing.</h3><p>Use the candlestick chart above to practise identifying these structures.</p></div></div><div className="nx-csl-structure-tabs">{chartPatterns.map((x,i)=><button key={x.name} className={active===i?'active':''} onClick={()=>setActive(i)}>{x.name}</button>)}</div><div className="nx-csl-structure-copy"><b>{chartPatterns[active].name}</b><p>{chartPatterns[active].detail}</p></div></section>
}

export default function ChartSkillsLab(){
 return <main className="nx-chart-skills"><header className="nx-csl-intro"><span>YUJAY NEXUS ACADEMY · CHART</span><h2>Chart & Technical Analysis</h2><p>One place to learn candle anatomy, read price action and practise technical analysis using interactive OHLC candlestick charts.</p></header><CandleAnatomy/><TechnicalChart/><StructurePractice/></main>
}
