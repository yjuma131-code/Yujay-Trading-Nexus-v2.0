import { useEffect, useState } from 'react'
import { Activity, BookOpen, BrainCircuit, Play, Square, TrendingUp, Trophy } from 'lucide-react'

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage unavailable */ } }
const dayKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const shift = (date, days) => { const d = new Date(date); d.setDate(d.getDate() + days); return d }
const LENGTH = 45 * 60

export default function AcademyHome({ curriculum, completed, progress, bestScore, openLesson, setSection }) {
  const today = new Date()
  const [minutes, setMinutes] = useState(() => read('nx-academy-focus-v1', {}))
  const [visits] = useState(() => [...new Set([...read('nx-academy-visits-v1', []), dayKey(new Date())])].slice(-400))
  const [endsAt, setEndsAt] = useState(() => read('nx-academy-timer-v1', 0))
  const [now, setNow] = useState(Date.now())
  useEffect(() => { write('nx-academy-visits-v1', visits) }, [visits])
  useEffect(() => {
    if (!endsAt) return
    const tick = () => {
      setNow(Date.now())
      if (Date.now() < endsAt) return
      const key = dayKey(new Date(endsAt))
      setMinutes(current => { const next = { ...current, [key]: (current[key] || 0) + LENGTH / 60 }; write('nx-academy-focus-v1', next); return next })
      write('nx-academy-timer-v1', 0)
      setEndsAt(0)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [endsAt])
  const toggle = () => { const next = endsAt ? 0 : Date.now() + LENGTH * 1000; write('nx-academy-timer-v1', next); setNow(Date.now()); setEndsAt(next) }

  const left = endsAt ? Math.max(0, Math.round((endsAt - now) / 1000)) : LENGTH
  const clock = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`
  let streak = 0
  while (visits.includes(dayKey(shift(today, -streak)))) streak++
  const week = Array.from({ length: 7 }, (_, i) => shift(today, i - 6))
  const studied = week.map(d => minutes[dayKey(d)] || 0)
  const top = Math.max(...studied, 45)
  const points = studied.map((m, i) => `${10 + i * 96.6},${130 - (m / top) * 115}`).join(' ')
  const monday = shift(today, -((today.getDay() + 6) % 7))
  const pending = curriculum.flatMap(c => c.lessons.map((lesson, index) => ({ course: c, lesson, index }))).filter(x => !completed.includes(x.course.id + ':' + x.index))
  const courses = curriculum.map(c => { const done = c.lessons.filter((_, i) => completed.includes(c.id + ':' + i)).length; return { c, done, percent: Math.round(done / c.lessons.length * 100), next: c.lessons.findIndex((_, i) => !completed.includes(c.id + ':' + i)) } })
  const mine = [...courses].sort((a, b) => (b.percent % 100) - (a.percent % 100)).slice(0, 4)
  const greeting = today.getHours() < 12 ? 'Good morning' : today.getHours() < 18 ? 'Good afternoon' : 'Good evening'

  return <main className="nx-academy-content nxa">
    <div className="nxa-hero"><p>{greeting}. Keep going.</p><h1>Your trading<br /><em>education.</em><br />One place.</h1><small>Learn. Practise. Review. Improve.</small></div>
    <article className="nxa-card nxa-upcoming">
      <h3>This week</h3>
      <div className="nxa-week">{Array.from({ length: 7 }, (_, i) => shift(monday, i)).map(d => <span key={dayKey(d)} className={dayKey(d) === dayKey(today) ? 'on' : ''}><small>{d.toLocaleDateString(undefined, { weekday: 'short' })}</small>{d.getDate()}</span>)}</div>
      <ul>{pending.slice(0, 3).map(x => <li key={x.course.id + x.index}><button type="button" onClick={() => openLesson(x.course, x.index)}><b>{x.lesson[0]}</b><small>{x.lesson[1]}</small></button></li>)}</ul>
    </article>
    <div className="nxa-stats">
      <article className="nxa-card"><span>Course progress</span><strong>{progress}%</strong><small>{completed.length} lessons done</small></article>
      <article className="nxa-card"><span>Lessons left</span><strong>{pending.length}</strong><small>{courses.filter(x => x.percent === 100).length} courses finished</small></article>
      <article className="nxa-card"><span>Study streak</span><strong>{streak}</strong><small>{streak === 1 ? 'day' : 'days'} in a row</small></article>
      <article className="nxa-card"><span>Study time</span><strong>{(studied.reduce((a, b) => a + b, 0) / 60).toFixed(1)}</strong><small>hours this week</small></article>
    </div>
    <article className="nxa-card nxa-courses">
      <div className="nxa-row"><h3>My courses</h3><button type="button" onClick={() => setSection('curriculum')}>View all</button></div>
      <ul>{mine.map(({ c, percent, next }) => <li key={c.id}><button type="button" onClick={() => openLesson(c, Math.max(next, 0))}><BookOpen size={18} /><span><b>{c.title}</b><small>{c.level}</small></span><em>{percent}%</em><i><i style={{ width: percent + '%' }} /></i></button></li>)}</ul>
    </article>
    <article className="nxa-card nxa-focus">
      <h3>Focus session</h3>
      <div className="nxa-ring" style={{ '--done': `${((LENGTH - left) / LENGTH) * 360}deg` }}><span>{clock}</span></div>
      <button type="button" className="nxa-primary" onClick={toggle}>{endsAt ? <><Square size={15} /> Stop</> : <><Play size={15} /> Start focus</>}</button>
    </article>
    <article className="nxa-card nxa-tasks">
      <h3>Up next</h3>
      <ul>{pending.slice(0, 4).map(x => <li key={x.course.id + x.index}><button type="button" onClick={() => openLesson(x.course, x.index)}><Square size={15} /><b>{x.lesson[0]}</b></button></li>)}</ul>
      {!pending.length && <p>All lessons complete.</p>}
    </article>
    <article className="nxa-card nxa-weekly">
      <div className="nxa-row"><h3>Weekly study</h3><span>{Math.round(studied.reduce((a, b) => a + b, 0))} min</span></div>
      <svg viewBox="0 0 600 140" role="img" aria-label="Focus minutes over the last seven days"><polyline points={points} fill="none" stroke="currentColor" strokeWidth="2.5" />{studied.map((m, i) => <circle key={i} cx={10 + i * 96.6} cy={130 - (m / top) * 115} r="4" fill="currentColor" />)}</svg>
      <div className="nxa-days">{week.map(d => <small key={dayKey(d)}>{d.toLocaleDateString(undefined, { weekday: 'short' })}</small>)}</div>
    </article>
    <article className="nxa-card nxa-quote"><p>“A good trader reviews before repeating.”</p><small>Best exam score: {bestScore}%</small></article>
    <article className="nxa-card nxa-quick">
      <h3>Quick access</h3>
      <div>{[['study', 'Flashcards', BrainCircuit], ['chart', 'Chart', Activity], ['simulator', 'Simulator', TrendingUp], ['assessment', 'Exam', Trophy]].map(([id, label, Icon]) => <button type="button" key={id} onClick={() => setSection(id)}><Icon size={22} />{label}</button>)}</div>
    </article>
    <p className="nxa-tip">Tip: one short lesson a day beats a long session once a week. Education only, not financial advice.</p>
  </main>
}
