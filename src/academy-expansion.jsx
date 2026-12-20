import { useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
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
    ['Platform and account security','Two-factor authentication, device security, permissions and withdrawal checks.'],
    ['Verify regulation and legal entities','Match the contracting entity to the regulator register, licence permissions, warnings and client jurisdiction.'],
    ['Broker execution models and conflicts','Understand agency, principal, dealing-desk and hybrid models; assess execution disclosures rather than relying on labels.'],
    ['Account types and contract specifications','Compare standard, raw-spread, commission, swap-free and professional accounts; verify contract size and margin rules.'],
    ['Leverage, margin and negative balance risk','Understand initial and maintenance margin, margin calls, stop-out levels and protections that vary by jurisdiction.'],
    ['Broker due diligence and withdrawal testing','Check ownership, financial disclosures where available, complaints history, payment methods and withdrawal terms.'],
    ['Disputes, complaints and recovery scams','Keep records, use official complaint channels and recognise fake recovery agents and impersonation attempts.']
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
  ]},
  { id:'geopolitics', title:'Geopolitics & global market events', level:'ADVANCED', lessons:[
    ['How geopolitics moves markets','How political decisions and uncertainty change expectations, trade, supply and risk pricing.'],
    ['Wars, conflicts and energy supply','Supply disruption, shipping routes, sanctions, inventories and safe-haven assumptions.'],
    ['Sanctions, tariffs and trade restrictions','How restrictions alter trade flows, costs, currencies, company earnings and supply chains.'],
    ['Elections, policy shifts and political risk','Assess policy proposals, fiscal plans, regulation and uncertainty without treating polls as certainties.'],
    ['Diplomacy, alliances and trade agreements','How treaties, regional blocs and diplomatic changes influence commerce and investment.'],
    ['Build a geopolitical event analysis','Use scenarios, transmission channels, expectations and invalidation rather than headline trading.']
  ]},
  { id:'central-banks', title:'Central banks & the monetary system', level:'ADVANCED', lessons:[
    ['What central banks do','Mandates, policy tools, independence, credibility and differences between jurisdictions.'],
    ['Federal Reserve and the US dollar','FOMC decisions, statements, projections, press conferences and global dollar transmission.'],
    ['ECB, Bank of England and other major banks','Compare policy frameworks and understand why central-bank paths can diverge.'],
    ['Monetary policy and interest-rate expectations','Policy rates, yield curves, forward guidance, tightening, easing and repricing.'],
    ['Banking system, credit and liquidity','Commercial bank balance sheets, deposits, lending, reserves and credit conditions.'],
    ['Quantitative easing, tightening and money markets','Asset purchases, balance-sheet reduction, repo markets and liquidity effects.']
  ]},
  { id:'institutions', title:'Institutions, capital flows & market plumbing', level:'PRO', lessons:[
    ['Who participates in global markets','Commercial banks, asset managers, hedge funds, insurers, pension funds, corporates and sovereign entities.'],
    ['Institutional order flow and liquidity','Execution, market impact, order splitting, liquidity provision and why no single group controls every move.'],
    ['Hedge funds, asset managers and mandates','Objectives, constraints, leverage, benchmarks and different investment horizons.'],
    ['Sovereign wealth funds and reserve managers','Foreign-exchange reserves, diversification, strategic allocation and public disclosures.'],
    ['Interbank markets and currency funding','Spot, forwards, swaps, funding currencies, basis and cross-border financing.'],
    ['Reading positioning and flow data carefully','COT reports, fund flows, open interest and positioning limitations.']
  ]},
  { id:'global-economy', title:'Global economics & cross-market relationships', level:'ADVANCED', lessons:[
    ['Economic growth and business cycles','Expansion, slowdown, recession, leading indicators and limits of forecasting.'],
    ['Inflation, wages and purchasing power','CPI, PCE, producer prices, wage growth, inflation expectations and real income.'],
    ['Employment, productivity and output','Labour-market measures, participation, productivity, GDP components and revisions.'],
    ['Currencies, bonds, yields and equities','Rate differentials, bond prices, equity discount rates and changing correlations.'],
    ['Global trade, supply chains and current accounts','Imports, exports, trade balances, capital accounts and currency pressure channels.'],
    ['Build a multi-asset macro dashboard','Combine economic calendars, yield curves, currencies, commodities and risk measures.']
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
  ['Volatility','The degree of variation in price over a period; high volatility is not the same as direction.'],
  ['CPI','Consumer Price Index, a measure of changes in prices paid by households for a basket of goods and services.'],
  ['GDP','Gross Domestic Product, a measure of the value of goods and services produced in an economy.'],
  ['Leverage','Using borrowed or broker-provided exposure so a position is larger than the capital committed.'],
  ['Lot','A standardised quantity used to describe trade size; contract definitions vary by instrument and broker.'],
  ['Funding rate','A periodic payment mechanism used by some perpetual futures markets to help align contract and spot prices.'],
  ['Open interest','The number of outstanding derivative contracts that have not been closed or settled.'],
  ['Market capitalisation','An asset or company price multiplied by the relevant circulating or outstanding unit count.'],
  ['Token unlock','The release of previously restricted tokens into transferable supply, which can affect available supply and market expectations.'],
  ['Depeg','A stablecoin or pegged asset trading away from its intended reference value.'],
  ['ETF','Exchange-traded fund: a fund whose shares trade on an exchange and represent exposure to its holdings or index.'],
  ['Stop out','A broker-defined process that may automatically close positions when margin requirements are breached.'],
  ['Real yield','A nominal yield adjusted for inflation expectations or realised inflation, depending on the measure used.'],
  ['Economic consensus','The average or median forecast of economists or analysts before a scheduled data release.'],
  ['Expectancy','The average result a strategy may produce per trade over a meaningful sample, after relevant costs.'],
  ['Basis point','One hundredth of one percentage point; commonly used to describe changes in interest rates and yields.'],
  ['Yield curve','A graph of bond yields across maturities for a given issuer and credit risk.'],
  ['Real interest rate','An interest rate adjusted for inflation; the exact measure depends on whether expected or realised inflation is used.'],
  ['Quantitative easing','Central-bank asset purchases intended to influence financial conditions and longer-term yields.'],
  ['Quantitative tightening','A reduction in a central bank balance sheet, often through asset runoff or sales.'],
  ['Safe-haven asset','An asset some investors seek during stress; its behaviour depends on rates, liquidity, currency and the type of shock.'],
  ['Sanctions','Government restrictions on trade, finance, individuals or entities that can alter economic flows and market risk.'],
  ['Capital flow','Movement of investment funds across assets or countries, influenced by returns, risk, funding and policy.'],
  ['COT report','A periodic regulatory report showing categories of futures market positions; it is delayed and does not cover all global activity.'],
  ['Counterparty risk','The possibility that the other party to a financial agreement fails to meet its obligations.'],
  ['Stop-out level','A broker-defined margin threshold at which positions may be automatically closed.']
]

const cards = [
  ['What is a spread?','The difference between the bid and ask. It is one of the costs of entering and exiting a trade.'],
  ['What does a stop-loss do?','It defines a planned exit level, but gaps and slippage can cause the fill to differ from that level.'],
  ['What is position sizing?','Choosing trade size from the amount you are prepared to lose, stop distance and instrument specifications.'],
  ['What is expectancy?','The average expected result per trade over a sufficiently large and relevant sample, after costs.'],
  ['What is a drawdown?','The fall from a previous equity peak. A 20% loss requires a 25% gain to recover to the starting value.'],
  ['What does a doji show?','A candle with open and close near one another. It can show indecision, not a guaranteed reversal.'],
  ['What is slippage?','The difference between the price you expected and the price at which an order actually executes.'],
  ['Why backtest out of sample?','To test whether rules remain useful on data not used to design or tune the strategy.'],
  ['Why do markets react to expectations?','Prices reflect what participants already anticipate. A result can be positive in isolation but disappointing relative to consensus.'],
  ['Does war always make gold rise?','No. Real yields, the dollar, liquidity, positioning and the type of shock can outweigh safe-haven demand.'],
  ['What is a central-bank forward guidance?','Communication about the likely future policy path; markets reassess it alongside incoming data.'],
  ['Why verify a broker legal entity?','A brand may operate through multiple companies with different licences, protections and client terms.'],
  ['What does a COT report show?','A delayed snapshot of reported futures positions by participant categories, not a complete real-time order-flow feed.']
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

export function StudyTools({curriculum}) {
  const [tab,setTab]=useState('glossary')
  const [search,setSearch]=useState('')
  const [card,setCard]=useState(0)
  const [revealed,setRevealed]=useState(false)
  const [plan,setPlan]=useState(()=>{try{return JSON.parse(localStorage.getItem('nx-study-plan-v1')||'{}')}catch{return {}}})
  const visible=useMemo(()=>glossary.filter(([term,def])=>(term+' '+def).toLowerCase().includes(search.toLowerCase())),[search])
  const tasks=['Read one lesson and write a five-line summary.','Identify the concept on three historical chart examples.','Complete a practice exercise without looking at the answer.','Record one mistake or uncertainty in your journal.','Review the topic again after 1, 3 and 7 days.']
  const toggle=(i)=>setPlan(v=>{const next={...v,[i]:!v[i]};localStorage.setItem('nx-study-plan-v1',JSON.stringify(next));return next})
  return <main className="nx-academy-content"><div className="nx-section-heading"><div><span className="nx-kicker">PERSONAL LEARNING TOOLKIT</span><h2>Study, remember and revise.</h2><p>A glossary, active-recall cards and a repeatable study routine.</p></div></div>
    <div className="nx-study-tabs">{[['glossary','Glossary'],['flashcards','Flashcards'],['planner','Study plan'],['review','Revision queue'],['tutor','AI tutor']].map(([id,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{label}</button>)}</div>
    {tab==='glossary'&&<><div className="nx-search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search a trading term..."/>{search&&<button onClick={()=>setSearch('')}><X size={14}/></button>}</div><div className="nx-glossary-grid">{visible.map(([term,def])=><article key={term}><strong>{term}</strong><p>{def}</p></article>)}{!visible.length&&<p>No matching term. Try a shorter search.</p>}</div></>}
    {tab==='flashcards'&&<div className="nx-flashcard"><span className="nx-kicker">ACTIVE RECALL / CARD {card+1} OF {cards.length}</span><h3>{cards[card][0]}</h3>{revealed?<p>{cards[card][1]}</p>:<p className="nx-flashcard-hidden">Think of your answer, then reveal the explanation.</p>}<button className="nx-primary" onClick={()=>setRevealed(v=>!v)}>{revealed?'Hide answer':'Reveal answer'}</button><div className="nx-flashcard-controls"><button onClick={()=>{setCard(v=>(v+cards.length-1)%cards.length);setRevealed(false)}}><ChevronLeft size={15}/> Previous</button><button onClick={()=>{setCard(v=>(v+1)%cards.length);setRevealed(false)}}>Next card <ChevronRight size={15}/></button></div></div>}
    {tab==='review'&&<ReviewPlanner curriculum={curriculum}/>}
    {tab==='tutor'&&<NexusTutor/>}
    {tab==='planner'&&<div className="nx-study-plan"><div className="nx-plan-progress"><strong>{tasks.filter((_,i)=>plan[i]).length}/{tasks.length}</strong><span>STUDY ROUTINE COMPLETE</span></div>{tasks.map((task,i)=><label key={i}><input type="checkbox" checked={!!plan[i]} onChange={()=>toggle(i)}/><span>{task}</span></label>)}<button className="nx-secondary" onClick={()=>{setPlan({});localStorage.removeItem('nx-study-plan-v1')}}><RotateCcw size={14}/> Reset routine</button></div>}
  </main>
}

export function KnowledgeExam({onScore}) {
  const [index,setIndex]=useState(0)
  const [answers,setAnswers]=useState({})
  const [submitted,setSubmitted]=useState(false)
  const q=questions[index]
  const score=questions.filter((item,i)=>answers[i]===item.correct).length
  const choose=(i)=>setAnswers(v=>({...v,[index]:i}))
  const reset=()=>{setIndex(0);setAnswers({});setSubmitted(false)}
  return <main className="nx-academy-content"><div className="nx-section-heading"><div><span className="nx-kicker">ACADEMY KNOWLEDGE EXAM</span><h2>Test your understanding.</h2><p>Ten questions across markets, chart reading, execution and risk. Review explanations after submission.</p></div><div className="nx-progress-ring" style={{'--progress':(Object.keys(answers).length/questions.length*100)+'%'}}><strong>{Object.keys(answers).length}/{questions.length}</strong><small>ANSWERED</small></div></div>
    {!submitted?<div className="nx-quiz-card"><span className="nx-kicker">QUESTION {String(index+1).padStart(2,'0')} / {questions.length}</span><h3>{q.q}</h3>{q.a.map((a,i)=><button key={i} className={'nx-quiz-option '+(answers[index]===i?'selected':'')} onClick={()=>choose(i)}><span>{String.fromCharCode(65+i)}</span>{a}</button>)}<div className="nx-quiz-navigation"><button className="nx-secondary" disabled={index===0} onClick={()=>setIndex(v=>v-1)}><ChevronLeft size={15}/> Previous</button>{index<questions.length-1?<button className="nx-primary" disabled={answers[index]===undefined} onClick={()=>setIndex(v=>v+1)}>Next question <ChevronRight size={15}/></button>:<button className="nx-primary" disabled={Object.keys(answers).length!==questions.length} onClick={()=>{const best=Math.max(Number(localStorage.getItem('nx-academy-exam-best-v1')||0),score);localStorage.setItem('nx-academy-exam-best-v1',String(best));onScore?.(best);setSubmitted(true)}}>Submit exam <Check size={15}/></button>}</div></div>:<div className="nx-exam-results"><Trophy size={32}/><span className="nx-kicker">ASSESSMENT RESULT</span><strong>{score}/{questions.length}</strong><h3>{score>=8?'Strong understanding':score>=6?'Good progress':'Keep learning and retry'}</h3><p>{Math.round(score/questions.length*100)}% score. Review the explanations below and revisit any topics that need more practice.</p>{questions.map((item,i)=><article key={i}><strong>{i+1}. {item.q}</strong><span className={answers[i]===item.correct?'nx-answer-correct':'nx-answer-wrong'}>{answers[i]===item.correct?'Correct':'Review'} · {item.a[item.correct]}</span><p>{item.why}</p></article>)}<button className="nx-primary" onClick={reset}><RotateCcw size={15}/> Retake exam</button></div>}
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

export function LessonGuide({course,lesson,onComplete,completed}) {
  const title=lesson[0],summary=lesson[1],topic=(course.title+' '+title).toLowerCase()
  let explain='Treat this subject as a framework for describing evidence, not a shortcut for predicting the next price movement. Define the terms, observe the behaviour on more than one example, and record the conditions that would make your interpretation invalid.'
  let steps=['Write the concept in one sentence using your own words.','Find at least three historical examples, including one that does not fit the textbook picture.','Record the market, timeframe, location and surrounding conditions.','Write down what would invalidate your interpretation before considering an action.']
  let pitfalls=['Treating one example as a universal rule.','Ignoring costs, liquidity, timeframe or market context.','Changing the explanation after seeing the outcome.']
  let drill='Choose a historical chart and annotate the relevant area. Explain what you can observe, what remains uncertain and what evidence you would need next.'
  if(topic.includes('candle')||topic.includes('doji')||topic.includes('hammer')||topic.includes('engulf')) {
    explain='A candlestick compresses four prices into one time interval: open, high, low and close. The real body shows the distance between open and close; the shadows show the extremes reached. A candle name describes its shape, not a guaranteed future direction. The same hammer-like candle can have very different meaning in the middle of a range, after a sustained decline, or directly into a major resistance zone.'
    steps=['Identify the open and close to determine whether the body is bullish or bearish for that interval.','Compare body size with the full high-to-low range.','Describe the upper and lower shadows and what they suggest about rejected prices.','Check the preceding trend, nearby levels and the candle close.','Wait for later price action to confirm or invalidate the idea.']
    pitfalls=['Calling every small-body candle a reversal.','Ignoring where the candle formed.','Treating an unfinished candle as a confirmed pattern.']
    drill='Find one example of the named formation after a trend and one inside a sideways range. Compare what happened next without assuming either outcome was certain.'
  } else if(topic.includes('risk')||topic.includes('position siz')||topic.includes('drawdown')||topic.includes('expectancy')) {
    explain='Risk planning starts with the maximum acceptable loss, not the profit target. First define the price level that invalidates the trade idea. Then calculate the monetary risk and position size using the stop distance and the instrument’s contract or tick value. Include spread, commission, swaps and possible slippage. A percentage risk rule does not guarantee a safe outcome, especially when several correlated positions are open.'
    steps=['Set an account-level risk budget and a maximum loss limit.','Choose the technical invalidation point before calculating size.','Calculate monetary risk from balance or equity and the chosen percentage.','Convert stop distance into monetary value using verified contract specifications.','Check combined exposure, costs and the effect of a losing streak.']
    pitfalls=['Moving a stop farther away to avoid taking a loss.','Using a generic pip value for every instrument or account currency.','Increasing size to recover previous losses.']
    drill='Use the risk calculator with three different stop distances while keeping the monetary risk fixed. Observe how the permitted size changes.'
  } else if(topic.includes('market structure')||topic.includes('trend')||topic.includes('support')||topic.includes('resistance')||topic.includes('liquidity')||topic.includes('price action')) {
    explain='Market structure is a description of how price swings relate to one another. An uptrend is commonly described by successive higher highs and higher lows; a downtrend by lower highs and lower lows. Support and resistance are better treated as zones where reactions have occurred, not exact lines that must hold. Structure can change, overlap and become unclear. When the evidence is mixed, “range” or “uncertain” is a valid analysis.'
    steps=['Mark clear swing highs and swing lows without forcing a pattern.','Classify the current condition as trend, range or unclear.','Mark reaction zones and note how often price has revisited them.','Wait for a close or other pre-defined confirmation rather than reacting to a brief wick.','Define the level that would invalidate your structural reading.']
    pitfalls=['Redrawing swing points after the outcome is known.','Assuming every support or resistance zone must hold.','Using too many lines until every movement appears meaningful.']
    drill='Use the market-structure laboratory to compare an uptrend, downtrend and range. Then label a real historical chart and explain where your classification becomes uncertain.'
  } else if(topic.includes('crypto')||topic.includes('blockchain')||topic.includes('bitcoin')||topic.includes('token')||topic.includes('defi')||topic.includes('stablecoin')) {
    explain='Crypto assets operate across networks with different security, governance, supply and economic designs. A token price chart alone does not explain custody risk, smart-contract risk, token unlocks, liquidity, bridge dependencies or the ability to redeem a stablecoin. Separate the network, the asset, the exchange and the custody provider when assessing risk. Verify claims from primary documentation and understand that protocol design does not remove market risk.'
    steps=['Identify the network and the exact asset contract or ticker.','Review supply, issuance, unlocks and concentration of ownership.','Understand custody, private-key and recovery responsibilities.','Check liquidity, exchange and protocol dependencies.','Consider regulatory, operational, smart-contract and depeg risks.']
    pitfalls=['Assuming a popular token is safe because it is widely discussed.','Confusing a stablecoin target with a guaranteed redemption value.','Sending assets to an unverified address or network.']
    drill='Choose a well-known crypto asset and create a one-page risk map covering supply, custody, liquidity, network and counterparty dependencies.'
  } else if(topic.includes('macro')||topic.includes('inflation')||topic.includes('interest rate')||topic.includes('economic calendar')||topic.includes('central bank')) {
    explain='Markets respond not only to economic data but also to how the result compares with expectations and what it may mean for future policy. A strong data release can produce different reactions depending on positioning, prior expectations, revisions and central-bank communication. During major releases, spreads can widen and execution can deteriorate. Learn the event, the consensus, the prior reading and the possible scenarios before interpreting a price move.'
    steps=['Identify the indicator and what it measures.','Check the release time, consensus and previous value.','Understand which currencies, yields or assets may be sensitive.','Observe the actual release and revisions without assuming a one-way reaction.','Review the market response and execution conditions after volatility settles.']
    pitfalls=['Trading a headline without understanding expectations.','Ignoring revisions and secondary details.','Assuming the same data always causes the same market reaction.']
    drill='Pick one past central-bank or inflation release. Write down the consensus, actual result, initial price reaction and what happened later.'
  } else if(topic.includes('broker')||topic.includes('execution')||topic.includes('spread')||topic.includes('order')||topic.includes('slippage')||topic.includes('swap')) {
    explain='A trading idea is only one part of the result. The broker, legal entity, order type, liquidity, spread, commission, financing and execution conditions affect what happens when you submit an order. A stop order may execute at a different price during a gap or fast market. Verify the broker’s legal entity and regulatory status directly with the relevant regulator; never rely only on an advertisement or a brand name.'
    steps=['Confirm the exact legal entity and regulator register entry.','Read the fee schedule, including spreads, commissions and overnight financing.','Understand order triggers, execution policy and stop-out rules.','Test platform operation and withdrawals with small amounts before relying on a service.','Protect credentials with unique passwords and multi-factor authentication.']
    pitfalls=['Assuming a brand is regulated in every country.','Comparing brokers only by their advertised minimum spread.','Sharing passwords, one-time codes or remote access.']
    drill='Compare two broker fee schedules and write down the legal entity, regulator, spread model, commission, swap and withdrawal conditions.'
  } else if(topic.includes('backtest')||topic.includes('strategy')||topic.includes('forward test')||topic.includes('playbook')) {
    explain='A strategy should be a set of observable rules that another person could apply and obtain a similar decision. Define the market, timeframe, setup, entry trigger, invalidation, exit, sizing and conditions to stand aside. A backtest is only as reliable as its data and assumptions. Include spread, commission and slippage; separate development data from out-of-sample data; then forward-test before considering any real capital.'
    steps=['Write objective rules before inspecting results.','Use clean data and document the assumptions and costs.','Separate development, validation and out-of-sample periods.','Track every eligible signal, including skipped and losing cases.','Forward-test without changing rules mid-sample, then review the evidence.']
    pitfalls=['Tuning rules repeatedly until the historical curve looks perfect.','Ignoring costs and unfilled orders.','Reporting only the best market or timeframe.']
    drill='Write a one-page strategy card with exact entry, invalidation, exit and no-trade rules. Ask someone else whether they can apply it consistently.'
  } else if(topic.includes('indicator')||topic.includes('moving average')||topic.includes('rsi')||topic.includes('macd')||topic.includes('fibonacci')||topic.includes('bollinger')) {
    explain='Indicators transform price or volume data into a simplified measurement. A moving average smooths past prices and therefore lags; RSI measures recent momentum rather than proving that a market must reverse; MACD compares moving averages; ATR estimates recent range and does not show direction. Indicators can disagree, become noisy in ranges or trends, and should be tested as part of a defined process.'
    steps=['Understand what inputs the indicator uses and what it measures.','Keep the chart clean and start with one tool at a time.','Compare indicator behaviour in trends, ranges and volatile periods.','Define the signal and invalidation in objective terms.','Test whether the tool adds information beyond price structure after costs.']
    pitfalls=['Treating overbought or oversold readings as automatic reversal signals.','Using several indicators that all measure similar momentum.','Changing settings until the historical chart looks perfect.']
    drill='Choose one indicator and record ten historical examples. Note where it helped, where it gave noise and whether price structure already showed the same information.'
  } else if(topic.includes('equity')||topic.includes('stock')||topic.includes('share')||topic.includes('etf')||topic.includes('index construction')||topic.includes('corporate action')) {
    explain='A share represents an ownership interest in a company, while an index measures a defined basket of securities and an ETF is a fund traded on an exchange. Understand how an index is weighted, what an ETF holds, its costs and tracking behaviour, and how earnings, dividends, splits and corporate actions affect prices. A ticker alone does not tell you the full exposure.'
    steps=['Identify the security, exchange, currency and underlying exposure.','Review the company or fund documents and its holdings or index methodology.','For companies, examine revenue, profitability, cash flow, debt and valuation.','Check earnings dates, dividends, splits and liquidity.','Compare concentration, fees and risk with the intended investment objective.']
    pitfalls=['Assuming an ETF is automatically diversified.','Confusing a share price with the value of the whole company.','Ignoring currency exposure, fees and corporate events.']
    drill='Compare one individual stock with an ETF that holds it. List the differences in diversification, concentration, fees and company-specific risk.'
  } else if(topic.includes('commodity')||topic.includes('gold')||topic.includes('energy')||topic.includes('futures')||topic.includes('oil')) {
    explain='Commodity prices can reflect physical supply and demand, inventories, production decisions, transport constraints, geopolitics, currency moves and interest rates. Gold can respond to real yields, currency strength and safe-haven demand, while energy markets are sensitive to inventories and supply disruptions. Futures contracts also have expiry and rollover characteristics, so a chart may not represent a single cash price.'
    steps=['Identify the exact benchmark or contract being quoted.','Check contract size, expiry, settlement and rollover method.','Review relevant inventory, supply and demand information.','Consider currency, rates and broader macro conditions.','Separate a short-term price reaction from a durable change in fundamentals.']
    pitfalls=['Assuming gold always rises when uncertainty rises.','Ignoring futures expiry and contract roll effects.','Treating correlation with another asset as permanent.']
    drill='Build a one-page driver map for gold or crude oil. Separate structural supply-demand drivers from short-term macro and sentiment factors.'
  } else if(topic.includes('forex')||topic.includes('currency pair')||topic.includes('pip')||topic.includes('lot')||topic.includes('trading session')) {
    explain='Forex quotes compare one currency with another. In EUR/USD, EUR is the base currency and USD is the quote currency; the quote expresses how many units of the quote currency are needed for one unit of the base. Pip conventions, contract sizes and pip values depend on the pair and account currency. Spreads and liquidity vary across sessions and around news.'
    steps=['Read the base and quote currencies in the correct order.','Learn the pair’s pip convention and the broker’s contract specification.','Calculate exposure and pip value in the account currency.','Compare spread and liquidity across the relevant trading session.','Include financing and execution costs when holding positions overnight.']
    pitfalls=['Confusing the base currency with the quote currency.','Assuming every pair has the same pip value.','Ignoring spreads, swaps or currency conversion.']
    drill='Use a demo specification sheet to calculate the value of a one-pip move for two different pairs. Explain why the values may differ.'
  } else if(topic.includes('chart pattern')||topic.includes('double top')||topic.includes('head and shoulders')||topic.includes('triangle')||topic.includes('wedge')||topic.includes('flag')||topic.includes('pennant')) {
    explain='Chart patterns are simplified descriptions of how price swings and consolidation develop. They can help organise observations, but their boundaries are subjective and the same formation can fail. A useful pattern definition includes its prior context, the boundaries, the confirmation condition, the invalidation level and the likely execution costs.'
    steps=['Identify the prior trend or range before naming the formation.','Mark the swing points that define the pattern.','State what price action would count as confirmation.','Mark the invalidation level and calculate risk before entry.','Record failed patterns as carefully as successful examples.']
    pitfalls=['Naming patterns after the breakout has already happened.','Forcing imperfect swings to fit a textbook drawing.','Assuming a measured move or breakout must complete.']
    drill='Use the pattern laboratory to inspect at least three formations. For each one, write its confirmation condition and one way it could fail.'
  } else if(topic.includes('psychology')||topic.includes('behaviour')||topic.includes('decision')) {
    explain='Trading decisions are made under uncertainty, and a profitable outcome does not prove that the process was sound. A losing outcome does not automatically prove that the process was poor. Separate process quality from outcome, define rules before entering, and use a journal to identify repeated behaviours such as FOMO, revenge trading and moving stops.'
    steps=['Write the reason for the trade before entry.','Record the emotional state and whether all rules were met.','Use a checklist to slow down impulsive decisions.','Review a group of trades rather than judging one outcome.','Define a break rule after a daily loss limit or emotional trigger.']
    pitfalls=['Changing rules after a single loss.','Confusing confidence with evidence.','Increasing risk to recover money quickly.']
    drill='Review five past decisions and grade rule adherence separately from profit or loss.'
  } else if(topic.includes('geopolitic')||topic.includes('sanction')||topic.includes('tariff')||topic.includes('election')||topic.includes('war')||topic.includes('conflict')||topic.includes('diplomacy')||topic.includes('trade agreement')||topic.includes('shipping route')) {
    explain='Geopolitical analysis asks how political events may change economic incentives, trade routes, energy availability, regulation, fiscal policy and expectations. Markets respond to what was expected, what changes in future cash flows or risk, how much is already priced in, and how investors are positioned. Map the transmission channel from event to affected economy or industry to asset price. Use scenarios and probabilities, not certainty; an apparent safe haven can fall if rates, liquidity or currency dynamics dominate.';
    steps=['Describe the event using verified facts and separate confirmed developments from speculation.','Identify the economic channel: supply, demand, trade, sanctions, fiscal policy, regulation, transport or risk appetite.','List directly exposed countries, industries, currencies and commodities.','Compare the development with prior expectations and assess what may already be priced in.','Build base, upside and downside scenarios with observable evidence that would change the assessment.','Define execution risks and avoid trading unverified breaking headlines.'];
    pitfalls=['Assuming every war or crisis automatically makes gold or the dollar rise.','Treating rumours or political rhetoric as confirmed policy.','Ignoring that markets may have anticipated the event.','Confusing a short volatility spike with a lasting fundamental change.'];
    drill='Choose a historical election, sanctions announcement or supply disruption. Map the verified event, transmission channels, affected markets, expected versus actual reaction and one alternative explanation.';
  } else if(topic.includes('central bank')||topic.includes('federal reserve')||topic.includes('fomc')||topic.includes('monetary policy')||topic.includes('quantitative easing')||topic.includes('quantitative tightening')||topic.includes('banking system')||topic.includes('money market')||topic.includes('interest-rate expectation')) {
    explain='Central banks influence financial conditions through policy rates, communication, liquidity operations and sometimes asset purchases or balance-sheet reduction. Markets price expected future policy, not just the current rate. A decision matching consensus can still move markets if the statement, projections, vote or press conference changes the expected path. Commercial banks transmit policy through lending, deposits, funding and risk appetite; these channels differ by country.';
    steps=['Identify the central bank, its mandate and the policy instrument.','Read the decision alongside the statement, projections, vote and press-conference details.','Compare the outcome with market expectations and the previous policy path.','Trace likely effects through yields, currency differentials, credit conditions and asset valuations.','Check whether liquidity operations or banking stress alter the normal transmission channel.','Record what future data or communication would confirm or challenge the interpretation.'];
    pitfalls=['Assuming a rate increase always strengthens a currency immediately.','Looking only at the headline rate and ignoring guidance.','Treating quantitative easing as a guarantee that asset prices must rise.','Assuming every country has the same central-bank mandate.'];
    drill='Compare two historical central-bank decisions. Record expected and actual decisions, guidance changes, yield and currency responses, and how the reaction evolved.';
  } else if(topic.includes('institution')||topic.includes('hedge fund')||topic.includes('asset manager')||topic.includes('sovereign wealth')||topic.includes('interbank')||topic.includes('capital flow')||topic.includes('order flow')||topic.includes('positioning')||topic.includes('cot report')) {
    explain='Markets bring together participants with different mandates, horizons, funding sources and constraints. Banks intermediate client flow and provide liquidity; asset managers allocate against mandates and benchmarks; hedge funds use varied strategies; pension funds and insurers manage long-term liabilities; corporates hedge commercial exposures; reserve managers manage official assets. No group is a single coordinated actor. Public positioning and flow reports are incomplete snapshots, not a complete view of every order or motive.';
    steps=['Identify the participant and its likely objective, horizon and constraints.','Distinguish investment, hedging, market-making and speculative activity.','Understand how funding, leverage, collateral and liquidity affect behaviour.','Use public positioning or fund-flow data with its reporting delay and coverage limitations.','Connect flows to price only when timing, market structure and alternative explanations support the hypothesis.'];
    pitfalls=['Claiming one institution or group controls the whole market.','Treating COT or open-interest data as complete real-time order flow.','Assuming a large position is speculation rather than a hedge.'];
    drill='Select one public positioning or fund-flow report. Explain who is represented, who is missing, when data was collected and what conclusions cannot safely be drawn.';
  } else if(topic.includes('global economy')||topic.includes('business cycle')||topic.includes('employment')||topic.includes('productivity')||topic.includes('current account')||topic.includes('cross-market')||topic.includes('macro dashboard')||topic.includes('global trade')||topic.includes('yield curve')) {
    explain='Global macro analysis links economic activity to prices through several channels: growth affects earnings and demand; inflation influences purchasing power and policy; employment and wages shape household income and costs; yields influence borrowing costs and asset valuations; trade and capital flows affect currencies and funding. Relationships are conditional, can change across regimes and may be overwhelmed by positioning or liquidity. A dashboard organises evidence; it does not mechanically predict prices.';
    steps=['Choose the economy and time horizon relevant to the market.','Track growth, inflation, labour conditions, policy expectations and trade data.','Compare releases with consensus, previous values and revisions.','Trace channels into bond yields, currencies, equities and relevant commodities.','Check correlations across periods and note when they break down.','Write a scenario with explicit evidence that would change your view.'];
    pitfalls=['Assuming one indicator explains an entire market move.','Treating historical correlation as a permanent causal relationship.','Ignoring revisions, base effects and seasonal adjustments.','Combining releases from different periods as if simultaneous.'];
    drill='Build a one-page dashboard for one major economy with growth, inflation, labour, policy, yields and currency measures; explain how each could affect one chosen market.';
  }
  const [page,setPage]=useState(0)
  const pages=[['VISUAL INTRODUCTION','See the idea'],['CORE READING','Understand the concept'],['PRACTICAL METHOD','Work through it'],['COMMON ERRORS','What to watch out for'],['FIELD EXERCISE','Put it into practice']]
  const current=pages[page]
  return <div className="nx-lesson-guide nx-lesson-paged">
    <div className="nx-lesson-step-head"><div><span className="nx-kicker">{current[0]}</span><h3>{current[1]}</h3></div><strong>{page+1}<i>/</i>{pages.length}</strong></div>
    <div className="nx-lesson-step-track">{pages.map((item,i)=><span key={item[0]} className={i<=page?'done':''}/>)}</div>
    {page===0&&<div className="nx-topic-visual"><div className="nx-topic-visual-top"><span>LESSON DIAGRAM</span><small>ILLUSTRATIVE EXAMPLE</small></div>
      <svg viewBox="0 0 720 270" role="img" aria-label={'Illustration for '+title}>
        {[48,94,140,186,232].map(y=><path key={y} d={'M22 '+y+'H698'} stroke="#294052" strokeDasharray="4 7" opacity=".55"/>)}
        {(topic.includes('risk')||topic.includes('position siz')||topic.includes('drawdown')||topic.includes('expectancy'))?<g>
          <rect x="35" y="67" width="170" height="112" rx="12" fill="#142a3b" stroke="#42637a"/><text x="120" y="105" fill="#9fc8e4" fontSize="13" textAnchor="middle">ACCOUNT</text><text x="120" y="139" fill="#f0f6fb" fontSize="25" fontWeight="700" textAnchor="middle">$1,000</text>
          <path d="M211 123H270M260 115L270 123L260 131" stroke="#8fd8ff" strokeWidth="3" fill="none"/><rect x="278" y="67" width="170" height="112" rx="12" fill="#142a3b" stroke="#42637a"/><text x="363" y="105" fill="#9fc8e4" fontSize="13" textAnchor="middle">1% RISK</text><text x="363" y="139" fill="#7ee0bd" fontSize="25" fontWeight="700" textAnchor="middle">$10</text>
          <path d="M454 123H513M503 115L513 123L503 131" stroke="#8fd8ff" strokeWidth="3" fill="none"/><rect x="521" y="67" width="164" height="112" rx="12" fill="#142a3b" stroke="#42637a"/><text x="603" y="105" fill="#9fc8e4" fontSize="13" textAnchor="middle">POSITION SIZE</text><text x="603" y="139" fill="#f0f6fb" fontSize="19" fontWeight="700" textAnchor="middle">Stop-based</text>
          <text x="360" y="220" fill="#91a8bb" fontSize="13" textAnchor="middle">Decide the acceptable loss before choosing trade size.</text>
        </g>:topic.includes('forex')||topic.includes('currency pair')||topic.includes('pip')||topic.includes('lot')?<g>
          <rect x="62" y="65" width="230" height="120" rx="13" fill="#142a3b" stroke="#42637a"/><text x="177" y="103" fill="#9fc8e4" fontSize="13" textAnchor="middle">BASE CURRENCY</text><text x="177" y="147" fill="#f0f6fb" fontSize="31" fontWeight="700" textAnchor="middle">EUR</text><text x="360" y="135" fill="#8fd8ff" fontSize="28" textAnchor="middle">/</text>
          <rect x="428" y="65" width="230" height="120" rx="13" fill="#142a3b" stroke="#42637a"/><text x="543" y="103" fill="#9fc8e4" fontSize="13" textAnchor="middle">QUOTE CURRENCY</text><text x="543" y="147" fill="#f0f6fb" fontSize="31" fontWeight="700" textAnchor="middle">USD</text><text x="360" y="225" fill="#91a8bb" fontSize="14" textAnchor="middle">EUR/USD = how many US dollars one euro is worth.</text>
        </g>:topic.includes('macro')||topic.includes('inflation')||topic.includes('interest rate')||topic.includes('central bank')||topic.includes('economic')?<g>
          {['Economic data','Expectations','Policy & yields','Market repricing'].map((label,i)=><g key={label}><rect x={22+i*174} y="88" width="150" height="88" rx="10" fill="#142a3b" stroke="#42637a"/><text x={97+i*174} y="137" fill="#d7e9f7" fontSize="13" textAnchor="middle">{label}</text>{i<3&&<path d={'M'+(172+i*174)+' 132H'+(194+i*174)} stroke="#8fd8ff" strokeWidth="2.5"/>}</g>)}
          <text x="360" y="225" fill="#91a8bb" fontSize="13" textAnchor="middle">Price responds to the result relative to what was expected.</text>
        </g>:<g>
          <path d="M38 216V28M38 216H685" stroke="#5a7185" fill="none"/>{[0,1,2,3].map(i=><path key={i} d={'M38 '+(65+i*42)+'H685'} stroke="#294052" strokeDasharray="3 6"/>)}
          <path d={topic.includes('downtrend')?'M55 55L145 98L225 83L315 145L405 122L495 190L585 166L665 210':topic.includes('range')?'M55 100L145 180L225 95L315 180L405 100L495 180L585 95L665 175':'M55 198L145 145L225 169L315 102L405 130L495 62L585 89L665 35'} fill="none" stroke="#83c8ff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
          <text x="360" y="252" fill="#91a8bb" fontSize="12" textAnchor="middle">Observe the structure, then describe the evidence and its limits.</text>
        </g>}
        {(topic.includes('candle')||topic.includes('doji')||topic.includes('hammer')||topic.includes('engulf'))&&<g>{[{x:270,y:76,h:100,c:'#ed7480'},{x:365,y:54,h:132,c:'#39c99a'},{x:460,y:96,h:84,c:'#39c99a'}].map((v,i)=><g key={i}><path d={'M'+(v.x+20)+' '+(v.y-30)+'V'+(v.y+v.h+30)} stroke={v.c} strokeWidth="3"/><rect x={v.x} y={v.y} width="40" height={v.h} rx="3" fill={v.c}/></g>)}</g>}
      </svg><p>{drill}</p></div>}
    {page===1&&<div className="nx-lesson-step-copy"><p>{explain}</p><p className="nx-guide-summary">{summary}</p></div>}
    {page===2&&<div className="nx-lesson-step-copy"><ol>{steps.map((item,i)=><li key={i}><span>{i+1}</span>{item}</li>)}</ol></div>}
    {page===3&&<div className="nx-lesson-step-copy"><ul>{pitfalls.map((item,i)=><li key={i}>{item}</li>)}</ul></div>}
    {page===4&&<div className="nx-lesson-step-copy"><p>{drill}</p><div className="nx-note"><ShieldCheck size={16}/> This exercise is educational. It does not create a trade recommendation or guarantee a market outcome.</div><button className="nx-primary nx-complete-lesson" onClick={onComplete}>{completed?'Lesson completed':'Mark lesson complete'} <Check size={16}/></button></div>}
    <div className="nx-lesson-pager"><button disabled={page===0} onClick={()=>setPage(v=>Math.max(0,v-1))}><ChevronLeft size={15}/> Previous</button><span>{page+1} of {pages.length}</span>{page<pages.length-1?<button className="nx-primary" onClick={()=>setPage(v=>Math.min(pages.length-1,v+1))}>Next step <ChevronRight size={15}/></button>:<button className="nx-primary" onClick={onComplete}>{completed?'Completed':'Finish lesson'} <Check size={15}/></button>}</div>
  </div>
}

export function ReviewPlanner({curriculum}) {
  const [refresh,setRefresh]=useState(0)
  const completed=useMemo(()=>{try{return JSON.parse(localStorage.getItem('nx-academy-progress-v1')||'[]')}catch{return []}},[refresh])
  const dates=useMemo(()=>{try{return JSON.parse(localStorage.getItem('nx-academy-review-dates-v1')||'{}')}catch{return {}}},[refresh])
  const intervals=[1,3,7,14]
  const now=Date.now()
  const items=curriculum.flatMap(course=>course.lessons.map((lesson,index)=>{
    const key=course.id+':'+index
    if(!completed.includes(key))return null
    const record=dates[key]||{completedAt:new Date().toISOString(),interval:0}
    const anchor=new Date(record.lastReviewed||record.completedAt).getTime()
    const days=intervals[Math.min(record.interval||0,3)]
    const dueAt=anchor+days*86400000
    return {key,title:lesson[0],course:course.title,days,dueAt,remaining:Math.ceil((dueAt-now)/86400000),interval:record.interval||0}
  })).filter(Boolean).sort((a,b)=>a.dueAt-b.dueAt)
  const due=items.filter(x=>x.remaining<=0)
  const markReviewed=(item)=>{
    const current=dates[item.key]||{completedAt:new Date().toISOString(),interval:0}
    const next={...dates,[item.key]:{...current,lastReviewed:new Date().toISOString(),interval:Math.min((current.interval||0)+1,3)}}
    localStorage.setItem('nx-academy-review-dates-v1',JSON.stringify(next));setRefresh(v=>v+1)
  }
  return <section className="nx-review-panel"><div className="nx-review-summary"><div><strong>{due.length}</strong><span>REVIEWS DUE</span></div><div><strong>{items.length}</strong><span>COMPLETED TOPICS</span></div><div><strong>1 · 3 · 7 · 14</strong><span>DAY REVIEW CYCLE</span></div></div>{items.length?items.map(item=><article key={item.key} className="nx-review-item"><div><strong>{item.title}</strong><small>{item.course} · {item.days}-day interval</small><span>{item.remaining<=0?'Due for revision':('Due in '+item.remaining+' day'+(item.remaining===1?'':'s'))}</span></div><button className="nx-secondary" onClick={()=>markReviewed(item)}>{item.remaining<=0?'Reviewed':'Review now'} <Check size={13}/></button></article>):<div className="nx-empty-state"><BookOpen size={25}/><strong>No completed lessons yet</strong><span>Complete lessons in the curriculum to build your revision queue.</span></div>}<p className="nx-review-footnote">A spaced-repetition guide: revisit a lesson after 1, 3, 7 and 14 days. Marking a review schedules the next interval. This schedule is saved on this device.</p></section>
}

export function NexusTutor() {
  const [messages,setMessages]=useState([{role:'model',text:'Welcome to Nexus Tutor. Ask me to explain a lesson, walk through a chart concept, create a practice question or clarify a trading term. I will teach the process and its limitations rather than promise market outcomes.'}])
  const [draft,setDraft]=useState('')
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const send=async()=>{
    const question=draft.trim()
    if(!question||loading)return
    setDraft('');setError('')
    const next=[...messages,{role:'user',text:question}]
    setMessages(next);setLoading(true)
    try {
      const {data:{session}}=await supabase.auth.getSession()
      if(!session?.access_token)throw new Error('Please sign in to use Nexus Tutor.')
      const history=messages.slice(-8).map(m=>({role:m.role==='model'?'model':'user',text:m.text}))
      const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({message:'You are the Nexus Academy tutor. This is an educational lesson question, not a request for live market analysis unless the student explicitly asks for current-market analysis. Explain step by step in plain language, use a small worked example where helpful, identify common mistakes and uncertainty, and end with one short practice question. Do not invent current prices or give guaranteed trade signals. Student question: '+question,instrument:'EUR/USD',interval:'1h',history})})
      const payload=await response.json().catch(()=>({}))
      if(!response.ok)throw new Error(payload.error||'Tutor service is temporarily unavailable.')
      setMessages(v=>[...v,{role:'model',text:payload.answer||'I could not prepare an answer. Please try again.'}])
    } catch(e) {setError(e.message||'Unable to reach Nexus Tutor.');}
    finally {setLoading(false)}
  }
  return <section className="nx-tutor"><div className="nx-tutor-header"><span className="nx-card-icon"><BrainCircuit/></span><div><strong>Nexus AI Tutor</strong><small>LESSON SUPPORT · SIGN-IN REQUIRED</small></div></div><div className="nx-tutor-messages">{messages.map((m,i)=><article key={i} className={'nx-tutor-message '+m.role}><span>{m.role==='model'?'NEXUS TUTOR':'YOU'}</span><p>{m.text}</p></article>)}{loading&&<article className="nx-tutor-message model"><span>NEXUS TUTOR</span><p>Preparing your explanation…</p></article>}</div>{error&&<div className="nx-tutor-error">{error}</div>}<div className="nx-tutor-compose"><textarea rows="2" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Ask about a lesson, chart pattern, risk concept or market term…" onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}}}/><button className="nx-primary" disabled={!draft.trim()||loading} onClick={send}>{loading?'Thinking…':'Ask tutor'}</button></div><small className="nx-tutor-note">AI explanations can be wrong. Verify important information and treat all examples as educational, not financial advice.</small></section>
}
