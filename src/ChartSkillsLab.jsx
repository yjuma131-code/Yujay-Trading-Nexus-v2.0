import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight, Info, MoveVertical } from 'lucide-react'
import './chart-skills-lab.css'
import ChartPatternTheatre from './ChartPatternTheatre.jsx'

const STAGES = [
  { title: 'Candles', caption: 'Start with the raw candles. Compare each open, high, low and close. Notice where price is moving before adding interpretation.' },
  { title: 'Price path', caption: 'Follow the sequence of closes. The path makes the direction and rhythm of the move easier to see.' },
  { title: 'Swings & zigzag', caption: 'Mark meaningful swing highs and lows. The sequence helps reveal whether structure is advancing or weakening.' },
  { title: 'Trendlines & S/R zones', caption: 'Connect relevant swing points and mark horizontal reaction areas. Treat support and resistance as zones, not exact magic prices.' },
  { title: 'Pattern box', caption: 'Frame the developing formation. A pattern is a working hypothesis until price confirms or invalidates it.' },
  { title: 'Breakout / fakeout', caption: 'Watch for a decisive close beyond the boundary. A brief wick outside the range can be a fakeout rather than confirmation.' },
  { title: 'Retest & rationale', caption: 'Price revisits the broken area. Check whether it holds, where the idea is invalidated, and why the setup is or is not actionable.' },
]

const SETUPS = [
  ['Ascending triangle','Bullish continuation','Higher lows press into a relatively flat resistance zone.'],
  ['Descending triangle','Bearish continuation','Lower highs press into a relatively flat support zone.'],
  ['Symmetrical triangle','Compression','Lower highs and higher lows show contraction before resolution.'],
  ['Bull flag','Bullish continuation','A sharp advance pauses in a contained, gently declining channel.'],
  ['Bear flag','Bearish continuation','A sharp decline pauses in a contained, gently rising channel.'],
  ['Double bottom','Potential bullish reversal','Two lows test a similar demand area, separated by a reaction high.'],
  ['Double top','Potential bearish reversal','Two highs test a similar supply area, separated by a reaction low.'],
  ['Head and shoulders','Potential bearish reversal','A central higher peak is framed by two lower shoulders.'],
  ['Inverse head and shoulders','Potential bullish reversal','A central lower trough is framed by two higher shoulders.'],
  ['Rising wedge','Potential bearish break','Both boundaries rise while the range narrows.'],
  ['Falling wedge','Potential bullish break','Both boundaries fall while the range narrows.'],
  ['Rectangle range','Range','Price repeatedly reacts between horizontal support and resistance.'],
  ['Breakout and retest','Continuation','Price closes beyond a level and revisits it from the other side.'],
  ['False breakout','Failed move','Price briefly leaves a range but closes back inside it.'],
  ['Bullish engulfing','Bullish reversal clue','A bullish body overtakes the prior bearish body near a reaction area.'],
  ['Bearish engulfing','Bearish reversal clue','A bearish body overtakes the prior bullish body near a reaction area.'],
  ['Morning star','Bullish reversal clue','A strong bearish candle, small pause and bullish recovery form a three-candle sequence.'],
  ['Evening star','Bearish reversal clue','A strong bullish candle, small pause and bearish reversal form a three-candle sequence.'],
  ['Hammer at support','Bullish rejection clue','A long lower wick shows rejection of lower prices near support.'],
  ['Shooting star at resistance','Bearish rejection clue','A long upper wick shows rejection of higher prices near resistance.'],
  ['Channel continuation','Trend continuation','Price oscillates between parallel boundaries while maintaining direction.'],
  ['Range expansion','Volatility expansion','Candle ranges widen after a quieter consolidation.'],
  ['Pullback to trendline','Trend continuation','Price returns to a rising or falling guide before attempting continuation.'],
  ['Support breakdown','Bearish continuation','Price closes below a previously defended support zone.'],
]

const PATTERNS = [
  { name:'Doji', o:52,c:51,h:91,l:13, note:'Open and close are almost equal. This shows temporary balance, not a reversal by itself.' },
  { name:'Hammer', o:65,c:72,h:84,l:12, note:'A long lower wick shows rejection of lower prices. Context near support matters.' },
  { name:'Shooting star', o:38,c:31,h:94,l:18, note:'A long upper wick shows rejection of higher prices. Context near resistance matters.' },
  { name:'Bullish engulfing', o:35,c:76,h:88,l:20, note:'The bullish body overtakes the prior bearish body. Look for it after a decline.' },
  { name:'Bearish engulfing', o:76,c:34,h:89,l:19, note:'The bearish body overtakes the prior bullish body. Look for it after a rise.' },
  { name:'Marubozu', o:25,c:82,h:87,l:19, note:'A large body with very small wicks shows strong directional control during the period.' },
  { name:'Spinning top', o:48,c:53,h:91,l:10, note:'A small body with wicks on both sides shows indecision and two-sided trade.' },
  { name:'Inverted hammer', o:34,c:43,h:94,l:22, note:'A long upper wick after a decline can signal a possible shift, but needs confirmation.' },
  { name:'Hanging man', o:68,c:62,h:83,l:10, note:'A long lower wick after an advance can warn of selling pressure; confirmation is essential.' },
  { name:'Dragonfly doji', o:65,c:64,h:67,l:9, note:'Open and close sit near the high with a long lower wick, showing rejection below.' },
  { name:'Gravestone doji', o:32,c:33,h:94,l:30, note:'Open and close sit near the low with a long upper wick, showing rejection above.' },
  { name:'Long-legged doji', o:51,c:50,h:97,l:6, note:'Long wicks on both sides show substantial movement but little net progress.' },
]

function classifyCandle(o,h,l,c) {
  const range=Math.max(0.0001,h-l), body=Math.abs(c-o), upper=h-Math.max(o,c), lower=Math.min(o,c)-l
  const small=body/range<0.12
  let name, explanation
  if(small && upper/range<0.12) { name='Dragonfly doji'; explanation='The open and close sit near the high. Sellers pushed price lower, but it recovered.' }
  else if(small && lower/range<0.12) { name='Gravestone doji'; explanation='The open and close sit near the low. Buyers pushed price higher, but price retreated.' }
  else if(small) { name='Doji'; explanation='Open and close are close together. Neither side secured much net progress.' }
  else if(lower>body*1.8 && upper<body*.8) { name='Hammer / lower-wick rejection'; explanation='A long lower wick shows that lower prices were rejected before the close.' }
  else if(upper>body*1.8 && lower<body*.8) { name='Shooting star / upper-wick rejection'; explanation='A long upper wick shows that higher prices were rejected before the close.' }
  else if(body/range>.78) { name=c>=o?'Bullish marubozu-style candle':'Bearish marubozu-style candle'; explanation='A large body dominates the range, showing strong directional control.' }
  else { name=c>=o?'Bullish candle':'Bearish candle'; explanation=c>=o?'The close is above the open, so buyers made net progress.':'The close is below the open, so sellers made net progress.' }
  return {name,explanation,body,upper,lower,range,bullish:c>=o}
}

function makeBars(index,count=48) {
  const name=SETUPS[index]?.[0]||'Market structure';
  const rand=(()=>{let seed=(index+11)*7919;return()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646}})();
  const wave=(t)=>Math.sin(t* Math.PI*6)*.035+Math.sin(t*Math.PI*13)*.018;
  const shape=(t)=>{
    if(name==='Double bottom') return t<.27?1-.34*Math.sin(t/.27*Math.PI/2):t<.48?.66+.27*(t-.27)/.21:t<.72?.93-.27*Math.sin((t-.48)/.24*Math.PI/2):.66+.30*(t-.72)/.28;
    if(name==='Double top') return t<.27?.10+.34*Math.sin(t/.27*Math.PI/2):t<.48?.44-.27*(t-.27)/.21:t<.72?.17+.27*Math.sin((t-.48)/.24*Math.PI/2):.44-.30*(t-.72)/.28;
    if(name==='Head and shoulders') return .25+.27*Math.exp(-Math.pow((t-.24)/.12,2))+.48*Math.exp(-Math.pow((t-.51)/.13,2))+.26*Math.exp(-Math.pow((t-.77)/.12,2))-.16*t;
    if(name==='Inverse head and shoulders') return .75-.27*Math.exp(-Math.pow((t-.24)/.12,2))-.48*Math.exp(-Math.pow((t-.51)/.13,2))-.26*Math.exp(-Math.pow((t-.77)/.12,2))+.16*t;
    if(name.includes('triangle')) {const center=.52+(name==='Ascending triangle'?.10:name==='Descending triangle'?-.10:0)*t;const amp=.36*(1-t)+.025;return center+amp*Math.sin(t*Math.PI*10);}
    if(name.includes('flag')) return name==='Bull flag' ? (t<.28?.22+1.45*t: .63-.25*(t-.28)+.045*Math.sin(t*42)) : (t<.28?.82-1.45*t:.41+.25*(t-.28)+.045*Math.sin(t*42));
    if(name.includes('wedge')) return .55+(name==='Rising wedge'?.20:-.20)*t+(.35*(1-t)+.03)*Math.sin(t*Math.PI*8);
    if(name==='Rectangle range') return .50+.24*Math.sin(t*Math.PI*9);
    if(name==='False breakout') return .48+.17*Math.sin(t*Math.PI*7)+(t>.78?.18*Math.sin((t-.78)/.22*Math.PI):0);
    if(name==='Breakout and retest') return .28+.32*t+(t>.62?.20*Math.min(1,(t-.62)/.12)-.12*Math.max(0,1-(t-.74)/.12):0)+.06*Math.sin(t*24);
    if(name==='Support breakdown') return .72-.22*t-(t>.72?.30*(t-.72)/.28:0)+.05*Math.sin(t*25);
    if(name==='Channel continuation') return .28+.43*t+.13*Math.sin(t*Math.PI*8);
    if(name==='Pullback to trendline') return .22+.56*t-.18*Math.exp(-Math.pow((t-.68)/.09,2))+.035*Math.sin(t*25);
    return .30+.40*t+.13*Math.sin(t*Math.PI*5)+.055*Math.sin(t*Math.PI*17);
  };
  const closes=Array.from({length:count},(_,i)=>100+shape(i/(count-1))*7+wave(i/(count-1))*7);
  return closes.map((target,i)=>{
    const previous=i?closes[i-1]:target+(rand()-.5)*.7;
    const open=previous+(rand()-.5)*.55;
    const close=target+(rand()-.5)*.38;
    const upper=.18+rand()*.72,lower=.18+rand()*.72;
    return {open,high:Math.max(open,close)+upper,low:Math.min(open,close)-lower,close};
  });
}

const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))

export default function ChartSkillsLab() {
  const [tab,setTab]=useState('examples')
  const [exampleIndex,setExampleIndex]=useState(0)
  const [showMorePatterns,setShowMorePatterns]=useState(false)
  const [strategy,setStrategy]=useState('none')
  const [progress,setProgress]=useState(0)
  const [playing,setPlaying]=useState(false)
  const [speed,setSpeed]=useState(1)
  const [timeframe,setTimeframe]=useState('H1')
  const [selectedCandle,setSelectedCandle]=useState(30)
  const [editedBars,setEditedBars]=useState(null)
  const [patternIndex,setPatternIndex]=useState(0)
  const [bodySize,setBodySize]=useState(2)
  const [upperWick,setUpperWick]=useState(70)
  const [lowerWick,setLowerWick]=useState(68)
  const [drag,setDrag]=useState(null)
  const canvasRef=useRef(null)
  const hostRef=useRef(null)
  const sizeRef=useRef({width:900,height:390,dpr:1})
  const progressRef=useRef(progress)
  const baseBars=useMemo(()=>makeBars(exampleIndex),[exampleIndex])
  const interactiveBars=useMemo(()=>{if(editedBars)return editedBars;const group=timeframe==='H4'?4:timeframe==='D1'?12:1;const out=[];for(let i=0;i<baseBars.length;i+=group){const chunk=baseBars.slice(i,i+group);out.push({open:chunk[0].open,high:Math.max(...chunk.map(v=>v.high)),low:Math.min(...chunk.map(v=>v.low)),close:chunk[chunk.length-1].close})}return out},[baseBars,editedBars,timeframe])
  const stageIndex=Math.min(6,Math.floor(progress/100*7))
  const activeSetup=SETUPS[exampleIndex]
  const pattern=PATTERNS[patternIndex]
  const patternOHLC=useMemo(()=>{
    const mid=50,body=bodySize*.55,upper=upperWick*.55,lower=lowerWick*.55
    const o=mid+body/2,c=mid-body/2
    return {o,h:o+upper,l:c-lower,c}
  },[bodySize,upperWick,lowerWick])
  const patternClass=classifyCandle(patternOHLC.o,patternOHLC.h,patternOHLC.l,patternOHLC.c)

  useEffect(()=>{progressRef.current=progress},[progress])

  const draw=useCallback(()=>{
    const canvas=canvasRef.current, host=hostRef.current
    if(!canvas||!host)return
    const width=Math.max(320,host.clientWidth),height=Math.max(280,Math.min(440,host.clientHeight||390))
    const dpr=Math.max(1,Math.min(3,window.devicePixelRatio||1))
    sizeRef.current={width,height,dpr}
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
    canvas.style.width=width+'px';canvas.style.height=height+'px'
    const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0)
    ctx.clearRect(0,0,width,height)
    ctx.fillStyle='#09131f';ctx.fillRect(0,0,width,height)
    const pad={left:42,right:18,top:20,bottom:30},plotW=width-pad.left-pad.right,plotH=height-pad.top-pad.bottom
    const source=tab==='patterns'?[{open:patternOHLC.o,high:patternOHLC.h,low:patternOHLC.l,close:patternOHLC.c}]:tab==='interactive'?interactiveBars:baseBars
    const visible=tab==='examples'?Math.max(3,Math.ceil(source.length*clamp(progress/100,0.02,1))):source.length
    const data=source.slice(0,visible)
    const min=Math.min(...data.map(x=>x.low))-1,max=Math.max(...data.map(x=>x.high))+1,span=Math.max(.001,max-min)
    const x=i=>pad.left+(i/Math.max(1,data.length-1))*plotW
    const y=v=>pad.top+(max-v)/span*plotH
    ctx.strokeStyle='rgba(155,180,204,.13)';ctx.lineWidth=1
    for(let i=0;i<5;i++){const yy=pad.top+i*plotH/4;ctx.beginPath();ctx.moveTo(pad.left,yy);ctx.lineTo(width-pad.right,yy);ctx.stroke()}
    ctx.font='10px system-ui';ctx.fillStyle='#93a8bb';ctx.textAlign='right'
    for(let i=0;i<5;i++){const val=max-i*span/4;ctx.fillText(val.toFixed(2),pad.left-7,pad.top+i*plotH/4+3)}
    const candleW=tab==='patterns'?Math.min(52,plotW*.24):Math.max(3,Math.min(11,plotW/data.length*.55))
    if(tab==='patterns'){
      const b=data[0],xx=width/2,yo=y(b.open),yc=y(b.close),yh=y(b.high),yl=y(b.low),bull=b.close>=b.open
      ctx.strokeStyle=bull?'#28c99a':'#f16d7b';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(xx,yh);ctx.lineTo(xx,yl);ctx.stroke()
      ctx.fillStyle=bull?'#28c99a':'#f16d7b';ctx.fillRect(xx-candleW/2,Math.min(yo,yc),candleW,Math.max(3,Math.abs(yc-yo)))
      ctx.fillStyle='#e8c77e';ctx.font='11px system-ui';ctx.textAlign='left';ctx.fillText('HIGH',xx+candleW/2+10,yh+3);ctx.fillText('OPEN',xx+candleW/2+10,yo+3);ctx.fillText('CLOSE',xx+candleW/2+10,yc+3);ctx.fillText('LOW',xx+candleW/2+10,yl+3)
    } else {
      data.forEach((b,i)=>{
        const xx=x(i),yo=y(b.open),yc=y(b.close),bull=b.close>=b.open;
        ctx.strokeStyle=bull?'#28c99a':'#f16d7b';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=1.15;
        ctx.beginPath();ctx.moveTo(xx,y(b.high));ctx.lineTo(xx,y(b.low));ctx.stroke();
        ctx.fillRect(xx-candleW/2,Math.min(yo,yc),candleW,Math.max(2,Math.abs(yc-yo)));
      });
      if(tab==='examples'&&stageIndex>=4&&activeSetup[0]==='Double bottom'){
        const support=Math.min(...data.slice(Math.floor(data.length*.20),Math.floor(data.length*.34)).map(b=>b.low),...data.slice(Math.floor(data.length*.62),Math.floor(data.length*.78)).map(b=>b.low));
        const neckline=Math.max(...data.slice(Math.floor(data.length*.35),Math.floor(data.length*.58)).map(b=>b.high));
        ctx.save();ctx.setLineDash([5,5]);ctx.lineWidth=1;
        ctx.strokeStyle='rgba(231,189,114,.78)';ctx.beginPath();ctx.moveTo(pad.left,y(support));ctx.lineTo(width-pad.right,y(support));ctx.stroke();
        ctx.strokeStyle='rgba(120,196,255,.72)';ctx.beginPath();ctx.moveTo(pad.left+plotW*.28,y(neckline));ctx.lineTo(width-pad.right,y(neckline));ctx.stroke();
        ctx.setLineDash([]);ctx.font='10px system-ui';ctx.textAlign='right';ctx.fillStyle='#e7bd72';ctx.fillText('DOUBLE-BOTTOM SUPPORT',width-pad.right-5,y(support)-6);
        ctx.fillStyle='#78c4ff';ctx.fillText('NECKLINE',width-pad.right-5,y(neckline)-6);ctx.restore();
      }
      if(tab==='interactive'){
        const idx=clamp(selectedCandle,0,data.length-1),b=data[idx],xx=x(idx)
        ctx.strokeStyle='#f5d58d';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(xx,pad.top);ctx.lineTo(xx,pad.top+plotH);ctx.stroke();ctx.setLineDash([])
        ctx.strokeStyle='#f5d58d';ctx.lineWidth=2;ctx.strokeRect(xx-candleW*.85,Math.min(y(b.open),y(b.close))-5,candleW*1.7,Math.max(10,Math.abs(y(b.close)-y(b.open))+10))
      }
      // Strategy annotations are independent of indicator overlays. Manual-style
      // price-action drawings remain available even when no strategy is selected.
      if(tab!=='patterns' && strategy!=='none' && data.length>5){
        const lows=data.map((b,i)=>({i,v:b.low})), highs=data.map((b,i)=>({i,v:b.high}));
        const lowPoint=lows.reduce((a,b)=>b.v<a.v?b:a), highPoint=highs.reduce((a,b)=>b.v>a.v?b:a);
        const drawLine=(x1,y1,x2,y2,color,label,dash=true)=>{
          ctx.save();ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.setLineDash(dash?[6,4]:[]);
          ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
          ctx.setLineDash([]);ctx.fillStyle=color;ctx.font='10px system-ui';ctx.textAlign='left';ctx.fillText(label,Math.min(width-pad.right-130,x2+5),y2-6);ctx.restore();
        };
        if(strategy==='trendline'){
          const firstLow=lows[Math.floor(lows.length*.18)],lastLow=lows[Math.floor(lows.length*.82)];
          const firstHigh=highs[Math.floor(highs.length*.18)],lastHigh=highs[Math.floor(highs.length*.82)];
          drawLine(x(firstLow.i),y(firstLow.v),x(lastLow.i),y(lastLow.v),'#78c4ff','UPTREND GUIDE');
          drawLine(x(firstHigh.i),y(firstHigh.v),x(lastHigh.i),y(lastHigh.v),'#e7bd72','RESISTANCE GUIDE');
        } else if(strategy==='support-resistance'){
          drawLine(pad.left,y(lowPoint.v),width-pad.right,y(lowPoint.v),'#e7bd72','SUPPORT ZONE',false);
          drawLine(pad.left,y(highPoint.v),width-pad.right,y(highPoint.v),'#78c4ff','RESISTANCE ZONE',false);
        } else if(strategy==='breakout'){
          const level= min+span*.68;
          drawLine(pad.left,y(level),width-pad.right,y(level),'#e7bd72','BREAKOUT LEVEL');
          if(data.length>8){
            const retestX=x(Math.floor(data.length*.78));
            ctx.save();ctx.fillStyle='rgba(120,196,255,.12)';ctx.fillRect(retestX,y(level)-9,width-pad.right-retestX,18);
            ctx.fillStyle='#a9d8ff';ctx.font='10px system-ui';ctx.fillText('RETEST AREA',retestX+5,y(level)-14);ctx.restore();
          }
        } else if(strategy==='supply-demand'){
          const zoneH=Math.max(8,plotH*.045);
          ctx.save();ctx.fillStyle='rgba(40,201,154,.13)';ctx.fillRect(pad.left,y(lowPoint.v)-zoneH/2,plotW,zoneH);
          ctx.fillStyle='rgba(241,109,123,.12)';ctx.fillRect(pad.left,y(highPoint.v)-zoneH/2,plotW,zoneH);
          ctx.strokeStyle='rgba(40,201,154,.7)';ctx.strokeRect(pad.left,y(lowPoint.v)-zoneH/2,plotW,zoneH);
          ctx.strokeStyle='rgba(241,109,123,.7)';ctx.strokeRect(pad.left,y(highPoint.v)-zoneH/2,plotW,zoneH);
          ctx.fillStyle='#8ee5c7';ctx.font='10px system-ui';ctx.textAlign='left';ctx.fillText('DEMAND ZONE',pad.left+6,y(lowPoint.v)-zoneH/2-5);
          ctx.fillStyle='#ff9ba5';ctx.fillText('SUPPLY ZONE',pad.left+6,y(highPoint.v)-zoneH/2-5);ctx.restore();
        }
      }
    }
    ctx.textAlign='left';ctx.fillStyle='#8ea5ba';ctx.font='10px system-ui';ctx.fillText(tab==='patterns'?pattern.name:tab==='examples'?activeSetup[0]:'Interactive training chart',pad.left,height-9)
  },[tab,baseBars,interactiveBars,progress,stageIndex,selectedCandle,patternOHLC,pattern.name,activeSetup,strategy])

  useEffect(()=>{
    draw()
    const observer=new ResizeObserver(()=>draw())
    if(hostRef.current)observer.observe(hostRef.current)
    return ()=>observer.disconnect()
  },[draw])

  useEffect(()=>{
    if(!playing)return undefined
    let frame=0,last=0
    const tick=now=>{
      if(!last)last=now
      const delta=now-last;last=now
      const next=progressRef.current+delta*speed*.006
      if(next>=100){progressRef.current=100;setProgress(100);setPlaying(false);return}
      progressRef.current=next;setProgress(next)
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[playing,speed])

  useEffect(()=>{setPlaying(false);setProgress(0);progressRef.current=0;setEditedBars(null)},[exampleIndex])

  const selectExample=value=>{setPlaying(false);setExampleIndex(Number(value));setProgress(0);progressRef.current=0}
  const pointerDown=e=>{
    if(tab!=='interactive'||!canvasRef.current)return
    const rect=canvasRef.current.getBoundingClientRect(),px=e.clientX-rect.left,py=e.clientY-rect.top
    const width=sizeRef.current.width,height=sizeRef.current.height,pad={left:42,right:18,top:20,bottom:30}
    const plotW=width-pad.left-pad.right,plotH=height-pad.top-pad.bottom
    const data=interactiveBars,idx=clamp(Math.round((px-pad.left)/plotW*(data.length-1)),0,data.length-1),b=data[idx]
    const min=Math.min(...data.map(v=>v.low))-1,max=Math.max(...data.map(v=>v.high))+1,span=max-min
    const yy=v=>pad.top+(max-v)/span*plotH
    const top=Math.min(yy(b.open),yy(b.close)),bottom=Math.max(yy(b.open),yy(b.close))
    const part=Math.abs(py-yy(b.high))<Math.abs(py-yy(b.low))&&Math.abs(py-yy(b.high))<22?'high':Math.abs(py-yy(b.low))<22?'low':py>=top-8&&py<=bottom+8?'body':Math.abs(py-yy(b.high))<32?'high':'low'
    setSelectedCandle(idx);setDrag({idx,part,startY:py,original:{...b}});e.currentTarget.setPointerCapture(e.pointerId)
  }
  const pointerMove=e=>{
    if(!drag)return
    const rect=canvasRef.current.getBoundingClientRect(),height=sizeRef.current.height,pad={top:20,bottom:30}
    const data=interactiveBars,min=Math.min(...data.map(v=>v.low))-1,max=Math.max(...data.map(v=>v.high))+1
    const value=max-(e.clientY-rect.top-pad.top)/(height-pad.top-pad.bottom)*(max-min)
    const delta=(drag.startY-e.clientY)/(height-pad.top-pad.bottom)*(max-min)
    setEditedBars(current=>{
      const next=[...(current||interactiveBars)]
      const b={...drag.original}
      if(drag.part==='high')b.high=Math.max(b.open,b.close,clamp(value,min,max))
      if(drag.part==='low')b.low=Math.min(b.open,b.close,clamp(value,min,max))
      if(drag.part==='body'){const d=clamp(delta,min-drag.original.low,max-drag.original.high);b.open=drag.original.open+d;b.close=drag.original.close+d;b.high=drag.original.high+d;b.low=drag.original.low+d}
      next[drag.idx]=b;return next
    })
  }
  const pointerUp=()=>setDrag(null)
  const stageCaption=STAGES[stageIndex]

  return <main className="nx-chart-skills">
    <header className="nx-csl-intro"><span>YUJAY NEXUS · CHART</span><h2>Chart & Technical Analysis</h2><p>Explore annotated market examples, practise editing price action and learn how candle shapes communicate buyer and seller behaviour.</p></header>
    <nav className="nx-chart-tabs" role="tablist" aria-label="Chart workspace">
      {[['examples','Chart Pattern Lessons'],['interactive','Interactive Chart'],['patterns','Candlestick Patterns']].map(([id,label])=><button key={id} role="tab" aria-selected={tab===id} className={tab===id?'active':''} onClick={()=>{setTab(id);setPlaying(false);setDrag(null)}}>{label}</button>)}
    </nav>
    <section className="nx-csl-panel">
      {tab==='examples'&&<ChartPatternTheatre/>}
      {tab!=='examples'&&<>
      {tab==='examples'&&<>
        <div className="nx-csl-panel-title"><div><span>01 · GUIDED MARKET READ</span><h3>{activeSetup[0]}</h3><p>{activeSetup[2]}</p></div></div>
        <div className="nx-csl-chart-toolbar"><label>Chart pattern<select value={exampleIndex} onChange={e=>selectExample(e.target.value)}>{SETUPS.slice(0,showMorePatterns?SETUPS.length:6).map((s,i)=><option key={s[0]} value={i}>{String(i+1).padStart(2,'0')} · {s[0]}</option>)}</select></label><button type="button" className="nx-csl-more-patterns" aria-expanded={showMorePatterns} onClick={()=>setShowMorePatterns(v=>!v)}>{showMorePatterns?'Show fewer patterns':'See more chart patterns'} <ChevronRight size={15}/></button><span className="nx-csl-stage-count">STAGE {stageIndex+1} / 7</span></div>
      </>}
      {tab==='interactive'&&<>
        <div className="nx-csl-panel-title"><div><span>02 · HANDS-ON PRICE ACTION</span><h3>Move a candle. See the explanation change.</h3><p>Drag the selected candle's high, low or body. The chart and OHLC explanation update together.</p></div></div>
        <div className="nx-csl-chart-toolbar">
          <label>Timeframe<select value={timeframe} onChange={e=>{setEditedBars(null);setSelectedCandle(0);setTimeframe(e.target.value)}}>{['M15','H1','H4','D1'].map(x=><option key={x}>{x}</option>)}</select></label>
        </div>
      </>}
      {tab==='patterns'&&<>
        <div className="nx-csl-panel-title"><div><span>03 · CANDLE FORMATION BUILDER</span><h3>{pattern.name}</h3><p>Adjust the body and wick lengths to see how the candle's classification changes.</p></div></div>
        <div className="nx-csl-chart-toolbar"><label>Formation<select value={patternIndex} onChange={e=>{const i=Number(e.target.value),p=PATTERNS[i];setPatternIndex(i);setBodySize(Math.abs(p.c-p.o)*1.8);setUpperWick((p.h-Math.max(p.o,p.c))*1.8);setLowerWick((Math.min(p.o,p.c)-p.l)*1.8)}}>{PATTERNS.map((p,i)=><option key={p.name} value={i}>{p.name}</option>)}</select></label><span className="nx-csl-stage-count">{PATTERNS.length} PRESETS</span></div>
      </>}
      <div className="nx-csl-strategy-toolbar">
        <label htmlFor="nx-csl-strategy">Strategy overlay</label>
        <select id="nx-csl-strategy" value={strategy} onChange={e=>setStrategy(e.target.value)}>
          <option value="none">No strategy · Chart patterns only</option>
          <option value="trendline">Trendline strategy</option>
          <option value="support-resistance">Support &amp; Resistance</option>
          <option value="breakout">Breakout &amp; Retest</option>
          <option value="supply-demand">Supply &amp; Demand Zones</option>
        </select>
        <small>{strategy==='none'?'Focus on identifying the pattern, its boundaries and breakout confirmation.':'The selected price-action drawings are shown directly on the chart. Select No strategy to hide this strategy overlay.'}</small>
      </div>
      <div className="nx-csl-canvas-host" ref={hostRef}>
        <canvas ref={canvasRef} aria-label="Interactive candlestick chart" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} style={{display:'block',maxWidth:'100%',touchAction:tab==='interactive'?'none':'pan-y',cursor:tab==='interactive'?'ns-resize':'default'}} />
      </div>
      {tab==='examples'&&<>
        <div className="nx-csl-playback">
          <button onClick={()=>selectExample((exampleIndex+SETUPS.length-1)%SETUPS.length)} aria-label="Previous setup"><ChevronLeft size={17}/> Back</button>
          <button onClick={()=>setPlaying(v=>!v)}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'Pause':'Play'}</button>
          <button onClick={()=>{setPlaying(false);setProgress(0);progressRef.current=0}}> <RotateCcw size={15}/> Replay</button>
          <button onClick={()=>selectExample((exampleIndex+1)%SETUPS.length)}>Next <ChevronRight size={17}/></button>
          <label>Speed<select value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value="0.5">0.5×</option><option value="0.75">0.75×</option><option value="1">1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>
        </div>
        <label className="nx-csl-scrubber"><span>Progress</span><input type="range" min="0" max="100" value={Math.round(progress)} onChange={e=>{setPlaying(false);setProgress(Number(e.target.value));progressRef.current=Number(e.target.value)}}/><b>{Math.round(progress)}%</b></label>
        <div className="nx-csl-stage-copy"><span>{stageIndex+1} / 7 · {stageCaption.title}</span><p>{stageCaption.caption}</p><small>{activeSetup[1]} · Training example, not a live trading signal.</small></div>
      </>}
      {tab==='interactive'&&(()=>{
        const b=interactiveBars[selectedCandle]||interactiveBars[0],c=classifyCandle(b.open,b.high,b.low,b.close)
        return <div className="nx-csl-live-readout"><div className="nx-csl-ohcl">{[['OPEN',b.open],['HIGH',b.high],['LOW',b.low],['CLOSE',b.close]].map(([k,v])=><span key={k}>{k}<b>{Number(v).toFixed(2)}</b></span>)}</div><h4>{c.name}</h4><p>{c.explanation}</p><small>Body {c.body.toFixed(2)} · Upper wick {c.upper.toFixed(2)} · Lower wick {c.lower.toFixed(2)} · {timeframe}</small><span className="nx-csl-drag-hint"><MoveVertical size={14}/> Drag near the candle's top wick, bottom wick or body.</span></div>
      })()}
      {tab==='patterns'&&<>
        <div className="nx-csl-pattern-sliders">{[['Body Size',bodySize,setBodySize],['Upper Wick',upperWick,setUpperWick],['Lower Wick',lowerWick,setLowerWick]].map(([label,value,setter])=><label key={label}>{label}<input type="range" min="2" max="90" value={value} onChange={e=>setter(Number(e.target.value))}/><b>{Math.round(value)}</b></label>)}</div>
        <div className="nx-csl-live-readout"><h4>{patternClass.name}</h4><p>{pattern.note} {patternClass.explanation}</p><div className="nx-csl-pattern-checks"><b>Formation checklist</b><span>✓ Body direction: {patternClass.bullish?'Bullish':'Bearish'}</span><span>✓ Body size: {patternClass.body.toFixed(1)} relative units</span><span>✓ Upper wick: {patternClass.upper.toFixed(1)} · Lower wick: {patternClass.lower.toFixed(1)}</span><span>✓ Context and confirmation still need to be checked.</span></div></div>
      </>}
      </>}
    </section>
    <p className="nx-csl-disclaimer"><Info size={14}/> Examples use simulated training prices. They are educational illustrations, not live data or guaranteed signals.</p>
  </main>
}
