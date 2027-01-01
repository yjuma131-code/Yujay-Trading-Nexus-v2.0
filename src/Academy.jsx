import { useMemo, useRef, useState } from 'react'
import { supabase } from './lib/supabase.js'
import {
  ArrowLeft, ArrowRight, BookOpen, Bot, Check, ChevronRight, GraduationCap,
  Lightbulb, MessageCircle, Search, Send, ShieldCheck, Sparkles, TrendingUp
} from 'lucide-react'
import './academy-coach.css'

const sections = [
  { id:'candles', title:'Candlestick Patterns', icon:'candles', lessons:[
    { title:'Bullish Engulfing Pattern', summary:'A two-candle formation that can signal a shift in buying pressure after a decline.', points:['A bullish candle body fully covers the previous bearish candle body.','It is more meaningful near a relevant support area after a decline.','Wait for the candle to close and assess follow-through; the pattern can fail.'], coach:'bullish engulfing candlestick pattern' },
    { title:'Bearish Engulfing Pattern', summary:'A two-candle formation that can warn of increasing selling pressure after an advance.', points:['A bearish candle body fully covers the previous bullish candle body.','Context near resistance and the wider trend matters.','It is a warning to assess, not an automatic sell instruction.'], coach:'bearish engulfing candlestick pattern' },
    { title:'Doji Candlestick', summary:'A candle with a very small real body, showing that open and close prices were close.', points:['A doji reflects a balance or pause during that candle.','Its meaning depends on where it forms.','Look for confirmation from later price action.'], coach:'doji candlestick' },
    { title:'Hammer', summary:'A candle with a small body near the top and a long lower shadow.', points:['Often studied after a decline.','The lower shadow shows price traded lower before recovering.','A later bullish confirmation is commonly sought.'], coach:'hammer candlestick' }
  ]},
  { id:'levels', title:'Support & Resistance', icon:'levels', lessons:[
    { title:'Understanding Support', summary:'A price area where demand has previously interrupted or slowed a decline.', points:['Treat support as a zone, not an exact magic price.','Look for repeated reactions and clear context.','A level can break; plan invalidation before acting.'], coach:'support in technical analysis' },
    { title:'Understanding Resistance', summary:'A price area where selling pressure has previously interrupted or slowed an advance.', points:['Treat resistance as a zone.','Repeated reactions can make an area worth watching.','A breakout can fail, so confirmation and risk limits matter.'], coach:'resistance in technical analysis' }
  ]},
  { id:'charts', title:'Chart Patterns', icon:'chart', lessons:[
    { title:'Double Top', summary:'A potential reversal structure with two highs around a similar price area.', points:['Identify the two swing highs and the intervening low.','The neckline break is commonly used as confirmation.','The pattern can fail or form in a range.'], coach:'double top chart pattern' },
    { title:'Head and Shoulders', summary:'A three-peak structure often studied as a possible reversal after an uptrend.', points:['The middle peak is the head; the outer peaks are shoulders.','The neckline may slope rather than remain horizontal.','Wait for confirmation and define invalidation.'], coach:'head and shoulders chart pattern' }
  ]},
  { id:'strategy', title:'Trading Strategies', icon:'strategy', lessons:[
    { title:'Build a Trading Plan', summary:'Turn a trading idea into clear, repeatable rules that can be reviewed.', points:['Define market, timeframe and setup conditions.','Write entry, exit and invalidation rules before a trade.','Record results and review a meaningful sample.'], coach:'building a trading plan' }
  ]},
  { id:'risk', title:'Risk Management', icon:'risk', lessons:[
    { title:'Risk Before Entry', summary:'Decide what would prove the idea wrong and how much could be lost before entering.', points:['Set a maximum account risk before entry.','Calculate position size from stop distance and contract specifications.','Never assume a stop guarantees its exact execution price.'], coach:'risk management before entering a trade' }
  ]},
  { id:'basics', title:'Market Basics', icon:'basics', lessons:[
    { title:'How Financial Markets Work', summary:'Learn why markets exist, who participates and how prices change.', points:['Markets connect buyers and sellers.','Prices respond to changing supply, demand and expectations.','Different instruments have different trading hours and risks.'], coach:'how financial markets work' }
  ]}
]

const candles = [
  [30,100,32,24,44],[72,116,28,16,40],[114,132,30,14,45],[156,146,27,13,42],
  [198,134,30,18,48],[240,112,28,12,42],[282,91,34,16,52],[324,68,32,14,44],
  [366,48,30,16,48],[408,35,26,12,38],[450,48,30,13,44],[492,29,35,14,48]
]

function LessonChart() {
  return <div className="ac-chart" aria-label="Illustrative candlestick chart showing a bullish engulfing pattern">
    <div className="ac-chart-tag">BULLISH ENGULFING</div>
    <svg viewBox="0 0 540 220" role="img" aria-hidden="true">
      {Array.from({length:5},(_,i)=><line key={'h'+i} x1="0" x2="540" y1={25+i*42} y2={25+i*42} className="ac-gridline"/>)}
      {Array.from({length:9},(_,i)=><line key={'v'+i} y1="0" y2="220" x1={i*67.5} x2={i*67.5} className="ac-gridline"/>)}
      {candles.map(([x,y,h,wick,body],i)=>{
        const up=i>5
        return <g key={x}>
          <line x1={x} x2={x} y1={y-wick} y2={y+h+wick} stroke={up?'#10cda0':'#f14c69'} strokeWidth="2"/>
          <rect x={x-8} y={y} width="16" height={body} rx="2" fill={up?'#10cda0':'#f14c69'}/>
        </g>
      })}
      <rect x="214" y="90" width="62" height="96" rx="9" fill="rgba(124,58,237,.12)" stroke="#9b45ff" strokeWidth="2"/>
      <path d="M245 73 L245 88 M238 81 L245 89 L252 81" fill="none" stroke="#b44cff" strokeWidth="3" strokeLinecap="round"/>
      <path d="M420 70 L465 28 M449 29 L465 28 L463 44" fill="none" stroke="#10cda0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
    <span className="ac-chart-note">Illustrative price action · not a live market feed</span>
  </div>
}

export default function Academy() {
  const [sectionId,setSectionId] = useState('candles')
  const [lessonIndex,setLessonIndex] = useState(0)
  const [query,setQuery] = useState('')
  const [question,setQuestion] = useState('')
  const [messages,setMessages] = useState([])
  const [loading,setLoading] = useState(false)
  const [error,setError] = useState('')
  const conversationRef = useRef(null)
  const section = sections.find(item=>item.id===sectionId) || sections[0]
  const lesson = section.lessons[Math.min(lessonIndex,section.lessons.length-1)]
  const allLessons = useMemo(()=>sections.flatMap(item=>item.lessons.map((entry,index)=>({...entry,sectionId:item.id,sectionTitle:item.title,index}))),[])
  const matches = query.trim() ? allLessons.filter(item=>(item.title+' '+item.sectionTitle+' '+item.summary).toLowerCase().includes(query.toLowerCase())).slice(0,6) : []

  function selectLesson(item) {
    const nextSection=sections.find(s=>s.id===item.sectionId)
    setSectionId(item.sectionId); setLessonIndex(item.index); setQuery('')
    setMessages([]); setError('')
  }

  async function askCoach(text) {
    const prompt=String(text||question).trim()
    if (!prompt || loading) return
    setQuestion('')
    setError('')
    const next=[...messages,{role:'user',text:prompt}]
    setMessages(next)
    setLoading(true)
    try {
      const {data:{session}}=await supabase.auth.getSession()
      if (!session?.access_token) throw new Error('Please sign in again to use your learning coach.')
      const contextualMessage = 'I am a student in the free NEXUSEL Trading Academy. Current section: '+section.title+'. Current lesson: '+lesson.title+'. Lesson summary: '+lesson.summary+'. Key points: '+lesson.points.join(' ')+' Student question: '+prompt+' Please teach clearly, use simple language, give a practical example where useful, and explain uncertainty. Do not present educational content as a guaranteed trading signal or personalized financial advice.'
      const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({message:contextualMessage,history:next.slice(-8)})})
      const payload=await response.json().catch(()=>({}))
      if (!response.ok) throw new Error(payload.error||'The coach could not respond. Please try again.')
      setMessages(current=>[...current,{role:'assistant',text:payload.answer||'I could not prepare an answer just now.'}])
      requestAnimationFrame(()=>conversationRef.current?.scrollTo({top:conversationRef.current.scrollHeight,behavior:'smooth'}))
    } catch(e) { setError(e.message||'Something went wrong. Please try again.') }
    finally { setLoading(false) }
  }

  function changeSection(id) { setSectionId(id); setLessonIndex(0); setMessages([]); setError('') }
  function moveLesson(direction) {
    const next=lessonIndex+direction
    if(next>=0&&next<section.lessons.length){setLessonIndex(next);setMessages([]);setError('')}
  }

  return <main className="ac-page">
    <header className="ac-topline">
      <div className="ac-search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search lessons, patterns, or topics..."/>{matches.length>0&&<div className="ac-search-results">{matches.map(item=><button key={item.sectionId+item.title} onClick={()=>selectLesson(item)}><b>{item.title}</b><small>{item.sectionTitle}</small></button>)}</div>}</div>
      <div className="ac-top-actions"><span className="ac-free-pill"><ShieldCheck size={15}/> Free education</span></div>
    </header>

    <section className="ac-hero">
      <div className="ac-hero-copy"><span className="ac-eyebrow">LEARN · PRACTICE · GROW</span><h1><GraduationCap/> Trading Academy</h1><p>Free education. Practical guidance. Build your trading knowledge one lesson at a time.</p></div>
      <div className="ac-free-banner"><span>🏆</span><div><b>Learn for Free</b><small>Build your knowledge. Trade with confidence.</small></div></div>
      <nav className="ac-section-tabs" aria-label="Learning categories">{sections.map(item=><button key={item.id} className={sectionId===item.id?'active':''} onClick={()=>changeSection(item.id)}>{item.title}</button>)}</nav>
    </section>

    <div className="ac-workspace">
      <section className="ac-lesson-column">
        <article className="ac-lesson-card">
          <div className="ac-lesson-top"><span className="ac-lesson-count">LESSON {lessonIndex+1} OF {section.lessons.length}</span><span className="ac-topic-label">{section.title}</span></div>
          <h2>{lesson.title}</h2><p className="ac-summary">{lesson.summary}</p>
          <div className="ac-learning-grid">
            <div className="ac-keypoints"><h3><Lightbulb size={19}/> Key points</h3>{lesson.points.map(point=><p key={point}><Check size={16}/>{point}</p>)}</div>
            <LessonChart/>
          </div>
          <div className="ac-example"><div className="ac-example-title"><TrendingUp size={18}/> Practical chart example</div><p>Use the chart as a visual study aid. Identify the pattern, describe the surrounding trend, and ask what would invalidate the idea before drawing a conclusion.</p></div>
          <div className="ac-lesson-footer"><button disabled={lessonIndex===0} onClick={()=>moveLesson(-1)}><ArrowLeft size={16}/> Previous lesson</button><button onClick={()=>moveLesson(1)} disabled={lessonIndex===section.lessons.length-1}>Next lesson <ArrowRight size={16}/></button></div>
        </article>
      </section>

      <aside className="ac-coach-card">
        <div className="ac-coach-head"><div className="ac-coach-avatar"><Bot size={31}/><span/></div><div><h2>Ask the Coach</h2><p>Your AI Trading Coach</p><small>Ask anything about this lesson.</small></div></div>
        <div className="ac-coach-context"><Sparkles size={15}/> Lesson context: <b>{lesson.title}</b></div>
        <div className="ac-conversation" ref={conversationRef}>
          {messages.length===0?<div className="ac-coach-welcome"><MessageCircle size={27}/><b>Let's learn together.</b><p>Ask a question about <strong>{lesson.title}</strong>. I'll use this lesson's context to guide the explanation.</p></div>:messages.map((item,index)=><div key={index} className={'ac-message '+item.role}><span>{item.role==='assistant'?'COACH':'YOU'}</span><p>{item.text}</p></div>)}
          {loading&&<div className="ac-message assistant"><span>COACH</span><p className="ac-thinking">Thinking through your question…</p></div>}
        </div>
        <div className="ac-suggestions">{['Show me an example','What mistakes should I avoid?','How can I confirm it?'].map(item=><button key={item} onClick={()=>askCoach(item)} disabled={loading}>{item}</button>)}</div>
        {error&&<p className="ac-error" role="alert">{error}</p>}
        <form className="ac-compose" onSubmit={e=>{e.preventDefault();askCoach()}}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Type your question here..." aria-label="Ask the trading coach"/><button type="submit" disabled={!question.trim()||loading} aria-label="Send question"><Send size={18}/></button></form>
        <p className="ac-coach-footnote">Educational support only. Always make your own decisions and manage risk.</p>
      </aside>
    </div>
    <footer className="ac-footer"><BookOpen size={15}/> NEXUSEL Academy · Free learning for everyone <span>•</span> <ChevronRight size={14}/> Keep building your knowledge.</footer>
  </main>
}
