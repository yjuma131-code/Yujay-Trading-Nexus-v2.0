import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CHART_PATTERN_DATA } from './chart-pattern-data'
import { Play, Pause, RotateCcw, ChevronRight, CircleHelp, CheckCircle2 } from 'lucide-react'
import './chart-pattern-theatre.css'

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function buildBars(p,bearish){
  const points=p.w.map(([i,v])=>[i,bearish?100-v:v]),out=[]
  for(let i=0;i<50;i++){
    let k=0;while(k<points.length-2&&i>points[k+1][0])k++
    const [a,av]=points[k],[b,bv]=points[k+1],t=clamp((i-a)/Math.max(1,b-a),0,1)
    const base=av+(bv-av)*t,close=base+Math.sin(i*2.17)*.8+Math.cos(i*.83)*.5
    const prev=i?out[i-1].close:close-1,open=prev+Math.sin(i*1.71)*.7
    out.push({open,close,high:Math.max(open,close)+1+Math.abs(Math.sin(i*1.31))*1.3,low:Math.min(open,close)-1-Math.abs(Math.cos(i*1.19))*1.2})
  }
  return out
}
export default function ChartPatternTheatre(){
  const [patternIndex,setPatternIndex]=useState(0),[bearish,setBearish]=useState(false)
  const [frame,setFrame]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(1)
  const [answer,setAnswer]=useState(''),[feedback,setFeedback]=useState('')
  const canvasRef=useRef(null),hostRef=useRef(null),frameRef=useRef(0),rafRef=useRef(0),lastRef=useRef(0)
  const pattern=CHART_PATTERN_DATA[patternIndex],bars=useMemo(()=>buildBars(pattern,bearish),[pattern,bearish])
  const brk=pattern.brk,rt=pattern.rt,en=pattern.en
  const setAt=v=>{const n=clamp(v,0,49);frameRef.current=n;setFrame(n)}
  const draw=useCallback(()=>{
    const canvas=canvasRef.current,host=hostRef.current;if(!canvas||!host)return
    const w=Math.max(300,host.clientWidth),h=Math.max(270,Math.min(420,host.clientHeight||350)),dpr=Math.min(2,window.devicePixelRatio||1)
    canvas.width=w*dpr;canvas.height=h*dpr;canvas.style.width=w+'px';canvas.style.height=h+'px'
    const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#0b121c';c.fillRect(0,0,w,h)
    const pad={l:43,r:58,t:20,b:28},pw=w-pad.l-pad.r,ph=h-pad.t-pad.b
    const shown=bars.slice(0,Math.max(2,Math.floor(frame)+1))
    const flip=v=>bearish?100-v:v
    const extra=[pattern.stop,pattern.tgt,...pattern.lines.flatMap(l=>[l[1],l[3]])].map(flip)
    const lo=Math.min(...bars.slice(0,Math.max(frame+1,brk+1)).map(b=>b.low),...extra)-5
    const hi=Math.max(...bars.slice(0,Math.max(frame+1,brk+1)).map(b=>b.high),...extra)+5
    const span=Math.max(1,hi-lo),x=i=>pad.l+i/49*pw,y=v=>pad.t+(hi-v)/span*ph
    c.strokeStyle='rgba(148,163,184,.14)';for(let j=0;j<5;j++){const yy=pad.t+j*ph/4;c.beginPath();c.moveTo(pad.l,yy);c.lineTo(w-pad.r,yy);c.stroke()}
    c.font='10px system-ui';c.fillStyle='#94a3b8';c.textAlign='right';for(let j=0;j<5;j++)c.fillText((hi-j*span/4).toFixed(1),pad.l-6,pad.t+j*ph/4+3)
    const cw=Math.max(3,Math.min(10,pw/54))
    shown.forEach((b,i)=>{const xx=x(i),o=y(b.open),cl=y(b.close),up=b.close>=b.open;c.strokeStyle=up?'#29c99a':'#f16d7b';c.fillStyle=c.strokeStyle;c.beginPath();c.moveTo(xx,y(b.high));c.lineTo(xx,y(b.low));c.stroke();c.fillRect(xx-cw/2,Math.min(o,cl),cw,Math.max(2,Math.abs(cl-o)))})
    pattern.marks.forEach(i=>{if(frame>=i){const b=bars[i];c.strokeStyle='#f2c879';c.lineWidth=1.5;c.beginPath();c.arc(x(i),y((b.high+b.low)/2),7,0,Math.PI*2);c.stroke()}})
    if(frame>=Math.min(...pattern.marks)+3)pattern.lines.forEach((l,i)=>{c.strokeStyle=i?'#d9a96d':'#79baff';c.lineWidth=1.7;c.setLineDash(i?[5,4]:[]);c.beginPath();c.moveTo(x(l[0]),y(flip(l[1])));c.lineTo(x(l[2]),y(flip(l[3])));c.stroke();c.setLineDash([]);if(!i){c.fillStyle='#a9d2ff';c.textAlign='left';c.fillText('BREAKOUT LINE',x(l[0]+1),y(flip(l[1]))-7)}})
    if(frame>=brk){const level=flip(pattern.lines[0][1]);c.strokeStyle='#79baff';c.setLineDash([4,4]);c.beginPath();c.moveTo(pad.l,y(level));c.lineTo(w-pad.r,y(level));c.stroke();c.setLineDash([]);c.fillStyle='#79baff';c.textAlign='left';c.fillText('BREAKOUT',x(brk)+4,y(bars[brk].close)-10)}
    if(frame>=rt){const level=flip(pattern.lines[0][1]);c.fillStyle='rgba(121,186,255,.13)';c.fillRect(x(rt)-4,y(level)-8,w-pad.r-x(rt)+4,16);c.fillStyle='#a9d2ff';c.textAlign='left';c.fillText('RETEST AREA',x(rt)+5,y(level)-12)}
    if(frame>=en){const level=(v,color,label)=>{c.strokeStyle=color;c.setLineDash([5,4]);c.beginPath();c.moveTo(pad.l,y(v));c.lineTo(w-pad.r,y(v));c.stroke();c.setLineDash([]);c.fillStyle=color;c.textAlign='right';c.fillText(label,w-pad.r-3,y(v)-5)};level(bars[en].close,'#f2c879','ENTRY');level(flip(pattern.stop),'#f16d7b','STOP');level(flip(pattern.tgt),'#29c99a','TARGET')}
    c.fillStyle='#9aaabd';c.textAlign='left';c.fillText(pattern.n[bearish?1:0],pad.l,h-8)
  },[bars,bearish,brk,en,frame,pattern])
  useEffect(()=>{draw();const ro=new ResizeObserver(draw);if(hostRef.current)ro.observe(hostRef.current);return()=>ro.disconnect()},[draw])
  useEffect(()=>{if(!playing)return;lastRef.current=0;const tick=now=>{if(!lastRef.current)lastRef.current=now;const delta=now-lastRef.current;lastRef.current=now;const next=frameRef.current+delta*speed*.018;if(next>=brk&&frameRef.current<brk){setAt(brk);setPlaying(false);setAnswer('');setFeedback('');return}if(next>=49){setAt(49);setPlaying(false);return}setAt(next);rafRef.current=requestAnimationFrame(tick)};rafRef.current=requestAnimationFrame(tick);return()=>cancelAnimationFrame(rafRef.current)},[playing,speed,brk])
  useEffect(()=>{setPlaying(false);setAt(0);setAnswer('');setFeedback('')},[patternIndex,bearish])
  const reset=()=>{setPlaying(false);setAt(0);setAnswer('');setFeedback('')}
  const choose=v=>{setAnswer(v);setFeedback(v==='retest'?'Correct. A retest can provide another point to assess, but it can also fail or never occur.':'Not quite. This lesson asks you to wait and assess whether the broken level holds on a retest.')}
  const continueLesson=()=>{if(answer==='retest'){setAt(brk+.1);setPlaying(true)}}
  const phase=frame<brk?'01 · FORMATION':frame===brk?'03 · BREAKOUT PAUSE':frame<rt?'04 · RETEST APPROACH':frame<en?'04 · RETEST':'05 · TRADE PLAN'
  const caption=frame<brk?'Follow the swing points as the formation develops. The circles identify key reactions.':frame===brk?'A candle has closed beyond the breakout boundary. Pause and decide what you would do next.':frame<en?'Price is revisiting the broken boundary. Assess whether it holds; retests are not guaranteed.':'The chart now marks an illustrative entry, invalidation level and target.'
  return <div className="nx-theatre">
    <div className="nx-theatre-heading"><div><span>GUIDED PATTERN LESSON</span><h3>{pattern.n[bearish?1:0]}</h3><p>Watch the structure form, then study its breakout, retest and trade plan.</p></div><label>Pattern<select value={patternIndex} onChange={e=>{setPatternIndex(Number(e.target.value));setBearish(false)}}>{CHART_PATTERN_DATA.map((p,i)=><option key={p.n[0]} value={i}>{p.n[0]} / {p.n[1]}</option>)}</select></label></div>
    <div className="nx-theatre-direction"><button className={!bearish?'active':''} onClick={()=>setBearish(false)}>Bullish</button><button className={bearish?'active':''} onClick={()=>setBearish(true)}>Bearish</button><small>{CHART_PATTERN_DATA.length*2} pattern lessons · illustrative prices</small></div>
    <div className="nx-theatre-canvas" ref={hostRef}><canvas ref={canvasRef} aria-label={pattern.n[bearish?1:0]+' animated candlestick chart'}/></div>
    <div className="nx-theatre-controls"><button onClick={reset}><RotateCcw size={15}/> Reset</button><button className="primary" disabled={frame===brk&&answer!=='retest'||frame>=49} onClick={()=>setPlaying(v=>!v)}>{playing?<Pause size={15}/>:<Play size={15}/>} {playing?'Pause':'Play'}</button><label>Speed<select value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value=".5">0.5×</option><option value="1">1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label></div>
    <label className="nx-theatre-timeline"><span>Timeline</span><input type="range" min="0" max="49" step=".1" value={frame} onChange={e=>{setPlaying(false);setAt(Number(e.target.value))}}/><b>{Math.round(frame/49*100)}%</b></label>
    <div className="nx-theatre-caption"><span>{phase}</span><p>{caption}</p></div>
    {frame>=brk&&frame<rt&&<div className="nx-theatre-quiz"><div><CircleHelp size={18}/><b>What would you do after this breakout close?</b></div><div className="nx-theatre-answers"><button className={answer==='now'?'chosen':''} onClick={()=>choose('now')}>Enter immediately</button><button className={answer==='retest'?'chosen':''} onClick={()=>choose('retest')}>Wait for the retest</button></div>{feedback&&<p className={answer==='retest'?'correct':'incorrect'}>{answer==='retest'&&<CheckCircle2 size={15}/>} {feedback}</p>}{answer==='retest'&&<button className="primary continue" onClick={continueLesson}>Continue lesson <ChevronRight size={15}/></button>}</div>}
    {frame>=en&&<div className="nx-theatre-levels"><span><i className="entry"/> Entry <b>Retest follow-through</b></span><span><i className="stop"/> Stop loss <b>Invalidation level</b></span><span><i className="target"/> Target <b>Illustrative objective</b></span></div>}
    <p className="nx-theatre-disclaimer">Simplified teaching examples with made-up prices. Patterns can fail; breakouts and retests are never guaranteed. This is education, not financial advice.</p>
  </div>
}
