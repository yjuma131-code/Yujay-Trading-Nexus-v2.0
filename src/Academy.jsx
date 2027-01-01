import { useMemo, useRef, useState } from 'react'
import { supabase } from './lib/supabase.js'
import {
  ArrowLeft, ArrowRight, BookOpen, Bot, Check, ChevronRight, GraduationCap,
  Lightbulb, MessageCircle, Search, Send, ShieldCheck, Sparkles, TrendingUp
} from 'lucide-react'
import './academy-coach.css'
import LessonGuide from './academy-lesson-guide.jsx'
import { curriculum as legacyCurriculum } from './academy-curriculum.js'

export const curriculum = legacyCurriculum

// Reuse the complete preserved curriculum so the redesign does not discard courses or lessons.
const sections = legacyCurriculum.map(course => ({
  id: course.id,
  title: course.title,
  level: course.level,
  icon: 'book',
  originalCourse: course,
  lessons: course.lessons.map((lesson, index) => ({
    raw: lesson,
    title: lesson[0],
    summary: lesson[1],
    points: [
      lesson[1],
      'Study the idea in the context of the wider market structure and timeframe.',
      'Look for confirmation, define invalidation, and consider risk before acting.'
    ],
    coach: lesson[0].toLowerCase()
  }))
}))

const candles = [
  [30,100,32,24,44],[72,116,28,16,40],[114,132,30,14,45],[156,146,27,13,42],
  [198,134,30,18,48],[240,112,28,12,42],[282,91,34,16,52],[324,68,32,14,44],
  [366,48,30,16,48],[408,35,26,12,38],[450,48,30,13,44],[492,29,35,14,48]
]

function LessonChart() {
  return <div className="ac-chart" aria-label="Illustrative candlestick price action chart, not live market data">
    <div className="ac-chart-tag">ILLUSTRATIVE PRICE ACTION</div>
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
  const [completedLessons,setCompletedLessons] = useState(()=>{try{return JSON.parse(localStorage.getItem('nexusel-academy-completed-v1')||'[]')}catch{return []}})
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
      const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({message:contextualMessage,mode:'academy',history:messages.slice(-8).map(item=>({role:item.role==='assistant'?'model':'user',text:item.text}))})})
      const payload=await response.json().catch(()=>({}))
      if (!response.ok) throw new Error(payload.error||'The coach could not respond. Please try again.')
      setMessages(current=>[...current,{role:'assistant',text:payload.answer||'I could not prepare an answer just now.'}])
      requestAnimationFrame(()=>conversationRef.current?.scrollTo({top:conversationRef.current.scrollHeight,behavior:'smooth'}))
    } catch(e) { setError(e.message||'Something went wrong. Please try again.') }
    finally { setLoading(false) }
  }

  function changeSection(id) { setSectionId(id); setLessonIndex(0); setMessages([]); setError('') }
  function completeLesson() { const key=sectionId+':'+lessonIndex; setCompletedLessons(current=>{const next=current.includes(key)?current:[...current,key]; try{localStorage.setItem('nexusel-academy-completed-v1',JSON.stringify(next))}catch{} return next}) }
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
          <LessonGuide key={sectionId+':'+lessonIndex} course={section.originalCourse} lesson={lesson.raw} onComplete={completeLesson} completed={completedLessons.includes(sectionId+':'+lessonIndex)}/>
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
