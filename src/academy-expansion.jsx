import { useMemo, useState } from 'react'
import { BookOpen, Check, ChevronLeft, ChevronRight, RotateCcw, Search, ShieldCheck, Target, Trophy, Wallet, X } from 'lucide-react'

export const extraCurriculum = [
  { id:'crypto', title:'Cryptocurrency markets', level:'SPECIALIST', lessons:[
    ['Blockchain foundations','Blocks, transactions, consensus, public ledgers and network fees.'],
    ['Bitcoin and monetary design','Issuance schedule, mining, halvings, nodes and monetary policy.'],
    ['Altcoins, tokens and tokenomics','Utility, governance, supply, vesting, unlocks and dilution.'],
    ['Exchanges, wallets and custody','Centralised and decentralised exchanges, keys, seed phrases and custody risk.'],
    ['DeFi, stablecoins and on-chain risk','Smart contracts, liquidity pools, depegs, bridges and protocol risk.'],
    ['Crypto cycles and market structure','Liquidity, narratives, funding, open interest and cycle uncertainty.']
  ]},
  { id:'equities', title:'Stocks, indices and ETFs', level:'SPECIALIST', lessons:[
    ['How stock markets work','Shares, exchanges, primary and secondary markets, bids and asks.'],
    ['Company fundamentals','Revenue, earnings, margins, cash flow, debt and valuation context.'],
    ['Indices and index construction','Market-cap weighting, equal weighting, rebalancing and concentration.'],
    ['ETFs and diversification','Expense ratios, tracking error, liquidity and underlying exposure.'],
    ['Corporate actions and earnings','Dividends, splits, buybacks, earnings releases and gap risk.']
  ]},
  { id:'commodities', title:'Gold, energy and commodities', level:'SPECIALIST', lessons:[
    ['Gold market drivers','Real yields, currency strength, central-bank demand and risk sentiment.'],
    ['Energy markets','Oil and gas benchmarks, inventories, supply shocks and seasonality.'],
    ['Commodity futures basics','Contract size, expiry, rollover, contango and backwardation.'],
    ['Macro relationships','Correlation, changing regimes and why relationships can break.']
  ]},
  { id:'execution', title:'Brokers, orders and execution', level:'CORE', lessons:[
    ['Choosing and evaluating a broker','Regulation, legal entity, fees, execution model and client protections.'],
    ['Spread, commission and swaps','Trading costs, overnight financing, rollover and spread variation.'],
    ['Order types and execution','Market, limit, stop, stop-limit, partial fills and rejected orders.'],
    ['Slippage, liquidity and gaps','Market depth, volatility, news gaps and execution uncertainty.'],
    ['Platform and account security','Two-factor authentication, device security, permissions and withdrawal checks.']
  ]},
  { id:'testing', title:'Trading plans and strategy testing', level:'PRO', lessons:[
    ['Write a complete trading plan','Market, timeframe, setup, trigger, invalidation, sizing and review rules.'],
    ['Define objective entry criteria','Translate subjective chart ideas into observable, repeatable conditions.'],
    ['Backtesting and data quality','Data cleaning, spread, commission, slippage and sample selection.'],
    ['Avoid overfitting and bias','Look-ahead, survivorship, selection bias and parameter mining.'],
    ['Forward testing and evaluation','Demo testing, out-of-sample results, journals and decision gates.'],
    ['Build a personal playbook','Setup cards, screenshots, metrics, checklists and periodic review.']
  ]},
  { id:'advanced-risk', title:'Advanced risk and portfolio thinking', level:'PRO', lessons:[
    ['Correlation and combined exposure','Currency overlap, correlated assets and hidden concentration.'],
    ['Volatility and position adjustment','ATR context, volatility regimes and consistent risk budgets.'],
    ['Drawdown mathematics','Compounding losses, recovery percentages and risk-of-ruin intuition.'],
    ['Portfolio-level risk limits','Daily loss limits, weekly limits, exposure caps and stop-trading rules.'],
    ['Performance statistics','Expectancy, profit factor, average R, sample size and uncertainty.']
  ]}
]

const glossary = [
  ['Ask price','The price at which a seller is willing to sell; a buyer generally pays the ask.'],
  ['ATR','Average True Range, a volatility measure based on recent price ranges; it does not indicate direction.'],
  ['Base currency','The first currency in a forex pair, such as EUR in EUR/USD.'],
  ['Bid price','The price at which a buyer is willing to buy; a seller generally receives the bid.'],
  ['Drawdown','A decline from an account or strategy equity peak to a later trough.'],
  ['Equity','Account value including open-position profit or loss, unlike balance which excludes it.'],
  ['Liquidity','How readily an asset can be traded without causing a large price impact.'],
  ['Margin','Collateral required to maintain a leveraged position; it is not the same as the maximum possible loss.'],
  ['Pip','A standardised unit of price movement in many forex pairs; conventions differ for some instruments.'],
  ['R multiple','A result expressed as a multiple of the initial amount risked.'],
  ['Slippage','The difference between an expected execution price and the actual fill price.'],
  ['Spread','The difference between the bid and ask prices.'],
  ['Stop loss','An order or instruction intended to exit when price reaches a defined level; execution can differ in fast markets.'],
  ['Swap','An overnight financing adjustment that may be charged or credited on some leveraged positions.'],
  ['Volatility','The degree of variation in price over a period; high volatility is not the same as direction.']
]

const cards = [
  ['What is a spread?','The difference between the bid and ask. It is one of the costs of entering and exiting a trade.'],
  ['What does a stop-loss do?','It defines a planned exit level, but gaps and slippage can cause the fill to differ from that level.'],
  ['What is position sizing?','Choosing trade size from the amount you are prepared to lose, stop distance and instrument specifications.'],
  ['What is expectancy?','The average expected result per trade over a sufficiently large and relevant sample, after costs.'],
  ['What is a drawdown?','The fall from a previous equity peak. A 20% loss requires a 25% gain to recover to the starting value.'],
  ['What does a doji show?','A candle with open and close near one another. It can show indecision, not a guaranteed reversal.'],
  ['What is slippage?','The difference between the price you expected and the price at which an order actually executes.'],
  ['Why backtest out of sample?','To test whether rules remain useful on data not used to design or tune the strategy.']
]

const questions = [
  {q:'Which statement best describes leverage?',a:['It removes the risk of loss.','It increases market exposure relative to deposited capital.','It guarantees a smaller spread.','It prevents slippage.'],correct:1,why:'Leverage magnifies exposure and can magnify both gains and losses. It does not remove execution or market risk.'},
  {q:'A long lower wick can suggest:',a:['Guaranteed bullish reversal.','Rejection of lower prices during that candle, requiring context.','A confirmed trend change on every timeframe.','No trading activity.'],correct:1,why:'Wicks describe the range explored and rejected within a candle. Context and confirmation matter.'},
  {q:'What should be decided before calculating position size?',a:['A social-media target.','The invalidation level and acceptable monetary risk.','The desired profit only.','The number of indicators.'],correct:1,why:'Position size depends on the amount at risk and the distance to the invalidation or stop level.'},
  {q:'What is a major danger of backtest overfitting?',a:['It makes charts load slowly.','Rules may fit historical noise and fail on unseen data.','It always reduces trade frequency.','It guarantees high returns.'],correct:1,why:'Too much tuning can make a strategy appear successful on the sample used to design it but fragile elsewhere.'},
  {q:'Which item is a trading cost?',a:['Spread.','A chart title.','A watchlist colour.','A candle name.'],correct:0,why:'Spread, commissions, swaps and slippage can all affect net performance.'},
  {q:'A breakout is most responsibly treated as:',a:['Certain continuation.','A hypothesis to assess with context, execution and invalidation.','A reason to remove risk limits.','Proof that support no longer matters.'],correct:1,why:'Breakouts can fail. A plan should define confirmation, invalidation and acceptable risk.'},
  {q:'What does diversification aim to do?',a:['Guarantee profits.','Reduce concentration in a single exposure or risk source.','Remove all market risk.','Increase leverage.'],correct:1,why:'Diversification can reduce some concentration risks, but correlated assets and systemic shocks remain possible.'},
  {q:'A stablecoin should be considered:',a:['Risk-free cash in every circumstance.','A crypto asset with issuer, reserve, liquidity and depeg risks.','A guaranteed bank deposit.','A share in a public company.'],correct:1,why:'Stablecoins can face reserve, redemption, operational, regulatory and market risks.'},
  {q:'What is slippage?',a:['A type of candlestick.','The difference between expected and actual execution price.','A broker licence.','A chart timeframe.'],correct:1,why:'Slippage can be positive or negative and may increase during volatility or low liquidity.'},
  {q:'Why keep a trading journal?',a:['To prove every trade was correct.','To review decisions, process adherence, costs and outcomes over time.','To avoid using a plan.','To predict the next candle.'],correct:1,why:'A journal helps separate decision quality from outcome and supports evidence-based improvement.'}
]

export function StructureLab() {
  const [mode,setMode]=useState('uptrend')
  const descriptions={
    uptrend:['Higher highs and higher lows','A rising sequence of swing highs and swing lows describes an uptrend. Mark the swings consistently and watch for a break in the sequence.'],
    downtrend:['Lower highs and lower lows','A falling sequence of swing highs and swing lows describes a downtrend. A single green candle does not automatically change the structure.'],
    range:['Sideways range','Price repeatedly reacts around an upper and lower boundary. A range can break, but false breaks are common.'],
    breakout:['Break and retest','A close beyond a well-observed boundary may be followed by a retest. Neither the break nor retest guarantees continuation.']
  }
  const [title,detail]=descriptions[mode]
  const paths={uptrend:'M35 205 L82 150 L125 175 L175 105 L218 135 L270 65 L315 90 L365 35',downtrend:'M35 35 L82 90 L125 65 L175 135 L218 105 L270 175 L315 150 L365 205',range:'M35 70 L82 180 L125 82 L175 175 L218 75 L270 180 L315 80 L365 170',breakout:'M35 165 L82 145 L125 160 L175 140 L218 150 L255 145 L280 75 L315 95 L365 35'}
  return <div className="nx-structure-lab">
    <div className="nx-pattern-buttons">{Object.keys(descriptions).map(k=><button key={k} className={mode===k?'active':''} onClick={()=>setMode(k)}>{k==='uptrend'?'Uptrend':k==='downtrend'?'Downtrend':k==='range'?'Range':'Breakout & retest'}</button>)}</div>
    <div className="nx-pattern-stage"><svg viewBox="0 0 400 240" role="img" aria-label={title+' price structure illustration'}><path d="M25 20V210H380" stroke="#50667b" fill="none"/>{[55,95,135,175].map(y=><path key={y} d={'M25 '+y+'H380'} stroke="#52687b" opacity=".2" strokeDasharray="3 5"/>)}{mode==='range'&&<rect x="25" y="62" width="355" height="126" fill="#83c8ff" opacity=".055" stroke="#83c8ff" strokeDasharray="5 5"/>}<path d={paths[mode]} stroke="#83c8ff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>{mode==='breakout'&&<path d="M25 145H380" stroke="#f0bc69" strokeDasharray="6 5" strokeWidth="2"/>}</svg><div className="nx-pattern-description"><span className="nx-kicker">MARKET STRUCTURE MODEL</span><h4>{title}</h4><p>{detail}</p><small>Conceptual example · Not a live chart or trade signal</small></div></div>
  </div>
}

export function StudyTools() {
  const [tab,setTab]=useState('glossary')
  const [search,setSearch]=useState('')
  const [card,setCard]=useState(0)
  const [revealed,setRevealed]=useState(false)
  const [plan,setPlan]=useState(()=>{try{return JSON.parse(localStorage.getItem('nx-study-plan-v1')||'{}')}catch{return {}}})
  const visible=useMemo(()=>glossary.filter(([term,def])=>(term+' '+def).toLowerCase().includes(search.toLowerCase())),[search])
  const tasks=['Read one lesson and write a five-line summary.','Identify the concept on three historical chart examples.','Complete a practice exercise without looking at the answer.','Record one mistake or uncertainty in your journal.','Review the topic again after 1, 3 and 7 days.']
  const toggle=(i)=>setPlan(v=>{const next={...v,[i]:!v[i]};localStorage.setItem('nx-study-plan-v1',JSON.stringify(next));return next})
  return <main className="nx-academy-content"><div className="nx-section-heading"><div><span className="nx-kicker">PERSONAL LEARNING TOOLKIT</span><h2>Study, remember and revise.</h2><p>A glossary, active-recall cards and a repeatable study routine.</p></div></div>
    <div className="nx-study-tabs">{[['glossary','Glossary'],['flashcards','Flashcards'],['planner','Study plan']].map(([id,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{label}</button>)}</div>
    {tab==='glossary'&&<><div className="nx-search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search a trading term..."/>{search&&<button onClick={()=>setSearch('')}><X size={14}/></button>}</div><div className="nx-glossary-grid">{visible.map(([term,def])=><article key={term}><strong>{term}</strong><p>{def}</p></article>)}{!visible.length&&<p>No matching term. Try a shorter search.</p>}</div></>}
    {tab==='flashcards'&&<div className="nx-flashcard"><span className="nx-kicker">ACTIVE RECALL / CARD {card+1} OF {cards.length}</span><h3>{cards[card][0]}</h3>{revealed?<p>{cards[card][1]}</p>:<p className="nx-flashcard-hidden">Think of your answer, then reveal the explanation.</p>}<button className="nx-primary" onClick={()=>setRevealed(v=>!v)}>{revealed?'Hide answer':'Reveal answer'}</button><div className="nx-flashcard-controls"><button onClick={()=>{setCard(v=>(v+cards.length-1)%cards.length);setRevealed(false)}}><ChevronLeft size={15}/> Previous</button><button onClick={()=>{setCard(v=>(v+1)%cards.length);setRevealed(false)}}>Next card <ChevronRight size={15}/></button></div></div>}
    {tab==='planner'&&<div className="nx-study-plan"><div className="nx-plan-progress"><strong>{tasks.filter((_,i)=>plan[i]).length}/{tasks.length}</strong><span>STUDY ROUTINE COMPLETE</span></div>{tasks.map((task,i)=><label key={i}><input type="checkbox" checked={!!plan[i]} onChange={()=>toggle(i)}/><span>{task}</span></label>)}<button className="nx-secondary" onClick={()=>{setPlan({});localStorage.removeItem('nx-study-plan-v1')}}><RotateCcw size={14}/> Reset routine</button></div>}
  </main>
}

export function KnowledgeExam() {
  const [index,setIndex]=useState(0)
  const [answers,setAnswers]=useState({})
  const [submitted,setSubmitted]=useState(false)
  const q=questions[index]
  const score=questions.filter((item,i)=>answers[i]===item.correct).length
  const choose=(i)=>setAnswers(v=>({...v,[index]:i}))
  const reset=()=>{setIndex(0);setAnswers({});setSubmitted(false)}
  return <main className="nx-academy-content"><div className="nx-section-heading"><div><span className="nx-kicker">ACADEMY KNOWLEDGE EXAM</span><h2>Test your understanding.</h2><p>Ten questions across markets, chart reading, execution and risk. Review explanations after submission.</p></div><div className="nx-progress-ring" style={{'--progress':(Object.keys(answers).length/questions.length*100)+'%'}}><strong>{Object.keys(answers).length}/{questions.length}</strong><small>ANSWERED</small></div></div>
    {!submitted?<div className="nx-quiz-card"><span className="nx-kicker">QUESTION {String(index+1).padStart(2,'0')} / {questions.length}</span><h3>{q.q}</h3>{q.a.map((a,i)=><button key={i} className={'nx-quiz-option '+(answers[index]===i?'selected':'')} onClick={()=>choose(i)}><span>{String.fromCharCode(65+i)}</span>{a}</button>)}<div className="nx-quiz-navigation"><button className="nx-secondary" disabled={index===0} onClick={()=>setIndex(v=>v-1)}><ChevronLeft size={15}/> Previous</button>{index<questions.length-1?<button className="nx-primary" disabled={answers[index]===undefined} onClick={()=>setIndex(v=>v+1)}>Next question <ChevronRight size={15}/></button>:<button className="nx-primary" disabled={Object.keys(answers).length!==questions.length} onClick={()=>setSubmitted(true)}>Submit exam <Check size={15}/></button>}</div></div>:<div className="nx-exam-results"><Trophy size={32}/><span className="nx-kicker">ASSESSMENT RESULT</span><strong>{score}/{questions.length}</strong><h3>{score>=8?'Strong understanding':score>=6?'Good progress':'Keep learning and retry'}</h3><p>{Math.round(score/questions.length*100)}% score. Review the explanations below and revisit any topics that need more practice.</p>{questions.map((item,i)=><article key={i}><strong>{i+1}. {item.q}</strong><span className={answers[i]===item.correct?'nx-answer-correct':'nx-answer-wrong'}>{answers[i]===item.correct?'Correct':'Review'} · {item.a[item.correct]}</span><p>{item.why}</p></article>)}<button className="nx-primary" onClick={reset}><RotateCcw size={15}/> Retake exam</button></div>}
  </main>
}

export function PaperTradingLab() {
  const [balance,setBalance]=useState('10000')
  const [symbol,setSymbol]=useState('EUR/USD')
  const [side,setSide]=useState('BUY')
  const [entry,setEntry]=useState('1.08500')
  const [stop,setStop]=useState('1.08250')
  const [target,setTarget]=useState('1.09000')
  const [riskPct,setRiskPct]=useState('1')
  const [journal,setJournal]=useState(()=>{try{return JSON.parse(localStorage.getItem('nx-paper-journal-v1')||'[]')}catch{return []}})
  const [notice,setNotice]=useState('')
  const [filter,setFilter]=useState('ALL')
  const plan=useMemo(()=>{
    const b=Number(balance),e=Number(entry),s=Number(stop),t=Number(target),r=Number(riskPct)
    const distance=Math.abs(e-s),reward=Math.abs(t-e)
    if(![b,e,s,t,r].every(Number.isFinite)||b<=0||e<=0||distance<=0||reward<=0||r<=0||r>5)return null
    if(side==='BUY'&&(s>=e||t<=e))return null
    if(side==='SELL'&&(s<=e||t>=e))return null
    const riskMoney=b*r/100
    return {riskMoney,rewardMoney:riskMoney*reward/distance,rr:reward/distance,entry:e,stop:s,target:t}
  },[balance,entry,stop,target,riskPct,side])
  const save=()=>{
    if(!plan){setNotice('Check the numbers and ensure the stop and target are on the correct side of entry.');return}
    const item={id:Date.now(),symbol,side,...plan,outcome:'OPEN',created:new Date().toISOString()}
    const next=[item,...journal].slice(0,50);setJournal(next);localStorage.setItem('nx-paper-journal-v1',JSON.stringify(next));setNotice('Practice plan saved. No broker order was sent.')
  }
  const close=(id,outcome)=>{
    const next=journal.map(t=>t.id!==id?t:{...t,outcome,pnl:outcome==='TP'?t.rewardMoney:outcome==='SL'?-t.riskMoney:0})
    setJournal(next);localStorage.setItem('nx-paper-journal-v1',JSON.stringify(next));setNotice('Practice scenario closed and journal updated.')
  }
  const filtered=journal.filter(t=>filter==='ALL'||t.outcome===filter)
  const total=journal.reduce((sum,t)=>sum+(t.pnl||0),0)
  return <main className="nx-academy-content"><div className="nx-section-heading"><div><span className="nx-kicker">SIMULATED EXECUTION / NO BROKER CONNECTION</span><h2>Build and review a trade plan.</h2><p>Define entry, invalidation, target and risk. Close the scenario hypothetically to study its R-multiple and process.</p></div></div>
    <div className="nx-sim-grid"><section className="nx-sim-panel"><div className="nx-sim-controls">
      <label>Virtual account balance (USD)<input type="number" min="1" value={balance} onChange={e=>setBalance(e.target.value)}/></label>
      <label>Instrument<select value={symbol} onChange={e=>setSymbol(e.target.value)}>{['EUR/USD','GBP/USD','USD/JPY','XAU/USD','BTC/USD','ETH/USD','US500','US30','AAPL'].map(s=><option key={s}>{s}</option>)}</select></label>
      <span>Trade direction</span><div className="nx-side-toggle"><button className={side==='BUY'?'buy active':''} onClick={()=>setSide('BUY')}>BUY / LONG</button><button className={side==='SELL'?'sell active':''} onClick={()=>setSide('SELL')}>SELL / SHORT</button></div>
      <div className="nx-trade-input-grid"><label>Entry price<input value={entry} onChange={e=>setEntry(e.target.value)}/></label><label>Stop-loss price<input value={stop} onChange={e=>setStop(e.target.value)}/></label><label>Target price<input value={target} onChange={e=>setTarget(e.target.value)}/></label><label>Risk (% balance)<input type="number" min=".1" max="5" step=".1" value={riskPct} onChange={e=>setRiskPct(e.target.value)}/></label></div>
      {plan?<div className="nx-risk-result"><span className="nx-kicker">PLAN PREVIEW</span><div><small>Maximum planned loss</small><strong>${plan.riskMoney.toFixed(2)}</strong></div><div><small>Potential reward (before costs)</small><strong>${plan.rewardMoney.toFixed(2)}</strong></div><div><small>Risk / reward</small><strong>1 : {plan.rr.toFixed(2)}</strong></div><p>Illustrative only. Exact position size and pip value require instrument contract specifications, account currency and broker details.</p></div>:<div className="nx-note"><ShieldCheck size={16}/> Check that your entry, stop and target are logically placed for the selected direction.</div>}
      <button className="nx-primary" onClick={save}>Save practice plan <Target size={15}/></button>
    </div></section><aside className="nx-sim-history"><span className="nx-kicker">STUDENT TRADE JOURNAL</span><h3>Practice history</h3><div className="nx-journal-summary"><span>Closed P/L (hypothetical)<strong>{total>=0?'+':''}${total.toFixed(2)}</strong></span><span>Scenarios<strong>{journal.length}</strong></span></div><div className="nx-study-tabs">{['ALL','OPEN','TP','SL','FLAT'].map(s=><button key={s} className={filter===s?'active':''} onClick={()=>setFilter(s)}>{s}</button>)}</div>{filtered.length?filtered.map(t=><article className="nx-journal-item" key={t.id}><div><strong>{t.symbol} · {t.side}</strong><small>Entry {t.entry} · SL {t.stop} · TP {t.target}</small><small>Risk ${t.riskMoney.toFixed(2)} · R:R 1:{t.rr.toFixed(2)}</small></div><span className={'nx-journal-status '+t.outcome.toLowerCase()}>{t.outcome}</span>{t.outcome==='OPEN'?<div className="nx-journal-actions"><button onClick={()=>close(t.id,'TP')}>Hit TP</button><button onClick={()=>close(t.id,'SL')}>Hit SL</button><button onClick={()=>close(t.id,'FLAT')}>Flat</button></div>:<b className={(t.pnl||0)>=0?'nx-answer-correct':'nx-answer-wrong'}>{t.pnl>0?'+':''}${(t.pnl||0).toFixed(2)}</b>}</article>):<div className="nx-empty-state"><Wallet size={26}/><strong>No scenarios in this filter</strong><span>Save a practice plan to start your journal.</span></div>}</aside></div>
  </main>
}
