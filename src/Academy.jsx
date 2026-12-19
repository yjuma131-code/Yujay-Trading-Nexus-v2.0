import { useState } from 'react'
import { ArrowLeft, BookOpen, CheckCircle2, ChevronRight, GraduationCap, PlayCircle, ShieldCheck } from 'lucide-react'

const levels = [
  {
    id: 'beginner', label: 'Beginner', subtitle: 'Build a strong foundation', description: 'Start with the language of markets, how charts work, and the habits that protect a new trader.',
    lessons: [
      { id: 'market-basics', title: 'How financial markets work', duration: '8 min read', summary: 'Understand what a market is, why prices move, and the main instruments traders follow.',
        sections: [
          ['What is a financial market?', 'A financial market is where participants exchange assets or contracts. In forex, one currency is quoted against another; in stocks, shares represent ownership in a company; in crypto, digital assets trade against currencies or stablecoins.'],
          ['Why do prices move?', 'Prices change as buyers and sellers react to new information, expectations, liquidity and risk. Economic releases, interest-rate decisions, company news and changes in sentiment can all affect demand and supply.'],
          ['Common market types', 'Forex pairs compare two currencies, commodities include assets such as gold and oil, indices track groups of shares, equities represent company shares, and cryptocurrencies are digital assets. Each market has different trading hours, costs and risks.'],
          ['Bid, ask and spread', 'The bid is the price at which a provider is willing to buy; the ask is the price at which it is willing to sell. The spread is the difference. Trading costs may also include commission, swaps and slippage.']
        ], takeaways: ['A market price is not guaranteed to remain available.', 'Learn the contract specifications and trading hours of each instrument.', 'Understand spread, commission and swap before placing a trade.'], videos: []
      },
      { id: 'candlesticks', title: 'Candlestick charts explained', duration: '15 min video', summary: 'Read candle bodies, wicks, open, high, low and close, and understand timeframes.',
        sections: [
          ['What one candle represents', 'A candlestick summarises price activity over one selected timeframe. A 1-hour candle represents one hour; a daily candle represents one trading day.'],
          ['Open, high, low and close (OHLC)', 'The open is the first recorded price in the period, the close is the last, the high is the highest price and the low is the lowest. Together they describe the period’s price range.'],
          ['Body and wicks', 'The body shows the distance between open and close. The upper and lower wicks (also called shadows) show how far price travelled beyond the body before the period ended.'],
          ['Bullish and bearish candles', 'A bullish candle closes above its open; a bearish candle closes below its open. Colours vary by chart settings, so read the open and close rather than relying only on colour.'],
          ['Timeframes and context', 'A candle pattern on a 5-minute chart may be noise on a daily chart. Always interpret candles alongside the broader trend, nearby levels and the timeframe of your plan.']
        ], takeaways: ['Never treat a candle pattern as a guarantee.', 'Wait for the candle to close before judging its final shape.', 'Use higher timeframes to understand broader context.'],
        videos: [{ title: 'How To Read Candlestick Charts (Trading For Beginners)', channel: 'Jason Graystone', id: 'F_NgSqUGY-4', note: 'Explains OHLC, bodies, wicks, timeframes and basic market structure.' }]
      },
      { id: 'market-structure', title: 'Trends, ranges and market structure', duration: '10 min read', summary: 'Recognise higher highs, higher lows, lower highs, lower lows and sideways conditions.',
        sections: [
          ['Uptrend', 'An uptrend generally forms a sequence of higher swing highs and higher swing lows. It suggests buyers have been more successful, but it can end or pause at any time.'],
          ['Downtrend', 'A downtrend generally forms lower swing highs and lower swing lows. It suggests sellers have been more successful. Avoid assuming every pullback is a reversal.'],
          ['Range or consolidation', 'A range forms when price moves between an upper and lower area without a clear sustained direction. Price can break out, reject the edges or continue ranging.'],
          ['Swing highs and swing lows', 'A swing high is a local peak with lower highs around it; a swing low is a local trough with higher lows around it. They help describe structure, but identification can vary with timeframe.']
        ], takeaways: ['Identify the market condition before choosing a setup.', 'Do not force trend strategies in sideways markets.', 'Structure is a framework, not a prediction.'], videos: []
      },
      { id: 'support-resistance', title: 'Support and resistance', duration: '9 min read', summary: 'Learn price zones, reactions, role reversal and why levels are areas rather than exact lines.',
        sections: [
          ['Support zones', 'Support is an area where falling price has previously attracted enough buying interest to pause or reverse. It is not a guaranteed floor.'],
          ['Resistance zones', 'Resistance is an area where rising price has previously met selling pressure. It is not a guaranteed ceiling.'],
          ['Zones, not magic lines', 'Markets are not precise. Mark areas around repeated reactions and avoid drawing so many levels that every price becomes important.'],
          ['Breakouts and retests', 'A breakout occurs when price moves beyond a watched area. Some breakouts continue; others fail. A retest can occur, but it is not required. Define what would invalidate the idea before entry.']
        ], takeaways: ['Use clear, meaningful zones.', 'Wait for confirmation that matches your written rules.', 'Plan stop-loss placement around invalidation, not hope.'], videos: []
      },
      { id: 'risk-first-steps', title: 'Risk management first steps', duration: '10 min video', summary: 'Learn why protecting capital, sizing positions and planning losses come before entries.',
        sections: [
          ['Risk is part of every trade', 'A stop-loss does not guarantee the exact exit price in fast or gapping markets. Slippage can make the realised loss larger than planned.'],
          ['Percentage risk', 'Many traders choose a small, pre-defined percentage of account equity to risk on one idea. There is no universally safe percentage; the right amount depends on the trader, instrument and circumstances.'],
          ['Position sizing', 'Position size should be calculated from the amount you are prepared to lose, the distance to the stop and the instrument’s contract and pip value. A generic calculator may not know your broker’s exact contract specifications.'],
          ['Risk-to-reward', 'Risk-to-reward compares the planned loss with the planned potential gain. A favourable ratio alone does not make a strategy profitable; win rate, costs and execution matter too.']
        ], takeaways: ['Decide the maximum loss before entry.', 'Never increase size just to recover a loss.', 'Verify pip value and contract size with your broker.'],
        videos: [{ title: 'Forex Risk Management: The Complete Beginner’s Guide', channel: 'Measured Trades', id: 'WG6Qu6Fx2yc', note: 'Position sizing, stop losses, risk-to-reward and loss limits.' }]
      }
    ]
  },
  {
    id: 'intermediate', label: 'Intermediate', subtitle: 'Develop a repeatable method', description: 'Combine price action, indicators, multiple timeframes and trade planning into a consistent process.',
    lessons: [
      { id: 'candlestick-patterns', title: 'Candlestick patterns in context', duration: '12 min read', summary: 'Study rejection, engulfing and indecision patterns without treating them as standalone signals.',
        sections: [
          ['Rejection candles', 'A long wick can show that price moved into an area and then moved away before the candle closed. Its meaning depends on where it forms and what happens next.'],
          ['Engulfing patterns', 'An engulfing candle has a body that covers the previous candle’s body. It can show a shift in short-term pressure, but it is not reliable in isolation.'],
          ['Doji and indecision', 'A doji has a small body relative to its range. It can reflect indecision, but it does not automatically mean a reversal.'],
          ['Context checklist', 'Ask: what is the higher-timeframe direction, where is the nearest key zone, has the candle closed, is there room to the next level, and where is the idea invalidated?']
        ], takeaways: ['Location matters more than memorising pattern names.', 'Confirm with structure and risk.', 'Backtest pattern rules before using real money.'], videos: []
      },
      { id: 'indicators', title: 'Technical indicators: RSI, MACD and moving averages', duration: '12 min read', summary: 'Understand what indicators calculate, how to interpret them and where they can mislead.',
        sections: [
          ['Moving averages (SMA and EMA)', 'A moving average smooths past prices. SMA weights observations equally; EMA gives more weight to recent observations. They can help describe trend direction but lag price and can whipsaw in ranges.'],
          ['Relative Strength Index (RSI)', 'RSI measures the speed and magnitude of recent price changes on a bounded scale. Readings often labelled overbought or oversold do not automatically predict reversals; strong trends can remain extreme.'],
          ['Moving Average Convergence Divergence (MACD)', 'MACD compares moving averages and includes a signal line and histogram. Traders use it to study momentum and possible shifts, but signals can lag and fail in choppy conditions.'],
          ['Bollinger Bands', 'Bollinger Bands place bands around a moving average using volatility. Band touches are not automatic buy or sell signals; price can walk a band during a strong trend.'],
          ['Avoid indicator overload', 'Indicators are derived from price or volume data and often repeat similar information. Start with one clear purpose per indicator and test whether it improves decisions after costs.']
        ], takeaways: ['Indicators describe past and current data; they do not know the future.', 'Use indicators as supporting evidence, not a substitute for a plan.', 'Test settings on the instrument and timeframe you actually trade.'],
        videos: [{ title: 'TradingView for Beginners (Complete Course)', channel: 'Michael Whitman', id: 'NEgq_RsJDaM', note: 'Includes a dedicated chapter on indicators, chart tools, alerts and replay.' }]
      },
      { id: 'trendlines-fibonacci', title: 'Trendlines, channels and Fibonacci', duration: '11 min read', summary: 'Use drawing tools consistently and understand retracement levels as reference areas, not guarantees.',
        sections: [
          ['Trendlines', 'A trendline connects meaningful swing points. It is a visual aid, not a law. Different traders may draw slightly different lines, so define a consistent rule.'],
          ['Channels', 'A channel uses parallel boundaries to describe price movement. It can help visualise a trend or range, but price can leave the channel at any time.'],
          ['Fibonacci retracement', 'Fibonacci retracement levels are commonly plotted between a selected swing low and swing high. Traders use them as potential areas of interest, not as objectively guaranteed support or resistance.'],
          ['Confluence', 'Confluence means several independent reasons point to the same area. Avoid counting multiple indicators that measure nearly the same thing as independent confirmation.']
        ], takeaways: ['Be consistent when choosing swing points.', 'Do not force a line or Fibonacci level to fit your preferred trade.', 'Always define invalidation and risk first.'], videos: []
      },
      { id: 'multi-timeframe', title: 'Multiple-timeframe analysis', duration: '9 min read', summary: 'Build a top-down view without letting lower-timeframe noise override your plan.',
        sections: [
          ['Higher timeframe', 'Use a higher timeframe to identify broad direction, major structure and important zones.'],
          ['Setup timeframe', 'Use a middle timeframe to look for the conditions your strategy requires, such as a pullback or range break.'],
          ['Entry timeframe', 'A lower timeframe may help refine execution, but it can also add noise and encourage overtrading.'],
          ['Keep the process aligned', 'Write down which timeframe answers each question before looking for an entry. If the timeframes disagree, waiting is a valid decision.']
        ], takeaways: ['Choose timeframes before analysing.', 'Do not switch timeframes just to justify a trade.', 'A missed trade is better than a forced trade.'], videos: []
      },
      { id: 'trade-plan-journal', title: 'Build a trade plan and journal', duration: '10 min read', summary: 'Turn a trading idea into testable rules and review results objectively.',
        sections: [
          ['Define the setup', 'Describe the market condition, location and exact conditions required before entry. Avoid vague rules such as “it looks strong.”'],
          ['Plan entry and invalidation', 'Write down the trigger, stop location, target logic and conditions that cancel the idea.'],
          ['Record the trade', 'Record instrument, timeframe, entry, stop, target, size, costs, result, screenshot and whether you followed your rules.'],
          ['Review a sample', 'Review a meaningful group of trades. Track expectancy, average win/loss, drawdown and rule adherence; do not judge a strategy from one outcome.']
        ], takeaways: ['Rules should be clear enough to test.', 'Separate process quality from profit or loss.', 'Include costs and losing trades in reviews.'], videos: []
      }
    ]
  },
  {
    id: 'expert', label: 'Expert', subtitle: 'Test, refine and manage complexity', description: 'Study advanced market behaviour, execution, statistics and the limits of strategy testing. Expert material is not a shortcut to guaranteed returns.',
    lessons: [
      { id: 'liquidity-volatility', title: 'Liquidity, volatility and market sessions', duration: '12 min read', summary: 'Understand spread, depth, volatility, session overlap and why execution quality changes.',
        sections: [
          ['Liquidity', 'Liquidity describes how readily an asset can be traded without causing a large price impact. It varies by instrument, session and market conditions.'],
          ['Volatility', 'Volatility measures how much prices vary. High volatility can create opportunity but also wider spreads, slippage and faster losses.'],
          ['Sessions and news', 'Activity differs across global sessions and around economic announcements. A calendar event can cause sudden repricing, gaps or temporary loss of liquidity.'],
          ['Execution quality', 'Monitor spread, slippage, rejected orders and fills. A strategy that looks profitable before execution costs may fail after realistic costs.']
        ], takeaways: ['Liquidity and volatility are different concepts.', 'Use broker-specific execution data when evaluating a strategy.', 'Avoid assuming historical spreads apply during news or illiquid periods.'], videos: []
      },
      { id: 'backtesting', title: 'Backtesting and forward testing', duration: '13 min read', summary: 'Design fair tests, avoid look-ahead bias and separate development data from validation data.',
        sections: [
          ['Write rules first', 'Define entries, exits, sizing, filters and costs before testing. Changing rules after seeing results makes the test less trustworthy.'],
          ['Avoid look-ahead bias', 'Only use information that would have been available at the time of the simulated decision. Do not let future candles influence past entries.'],
          ['Include realistic costs', 'Model spread, commission, swaps, slippage and execution constraints where possible. Check whether the data source matches the traded instrument.'],
          ['Out-of-sample testing', 'Develop rules on one dataset, then test them on a separate period that was not used to tune the strategy. Forward test in a demo environment before considering live use.'],
          ['Know the limitations', 'Historical performance is not a promise. Small samples, curve fitting, regime changes and poor data can make results misleading.']
        ], takeaways: ['Record all assumptions.', 'Keep a genuinely separate validation sample.', 'Treat backtests as evidence to investigate, not proof of future profit.'],
        videos: [{ title: 'TradingView for Beginners (Complete Course)', channel: 'Michael Whitman', id: 'NEgq_RsJDaM', note: 'Jump to the Strategy Tester and Bar Replay chapters to learn the platform workflow.' }]
      },
      { id: 'trade-management', title: 'Trade management and portfolio exposure', duration: '11 min read', summary: 'Think beyond one position: correlated exposure, partial exits, drawdown and risk limits.',
        sections: [
          ['Total exposure', 'Several positions can express nearly the same underlying risk. For example, correlated currency pairs may increase exposure to one currency even when they appear to be separate trades.'],
          ['Drawdown', 'Drawdown measures decline from a prior account peak. Larger losses require disproportionately larger gains to recover, so risk limits matter.'],
          ['Trade adjustments', 'Partial exits, trailing stops and moving to breakeven should be defined in advance and tested. Random adjustments can damage a strategy’s expectancy.'],
          ['Portfolio limits', 'Set limits for total open risk, daily loss and weekly loss. Stop trading when a pre-defined limit is reached rather than trying to win it back.']
        ], takeaways: ['Measure combined exposure, not just individual trades.', 'Define management rules before the trade.', 'A risk limit is only useful if you follow it.'], videos: []
      },
      { id: 'statistics-expectancy', title: 'Expectancy, sample size and performance statistics', duration: '12 min read', summary: 'Evaluate a strategy using more than win rate or a short winning streak.',
        sections: [
          ['Expectancy', 'Expectancy estimates the average result per trade: (win rate × average win) − (loss rate × average loss), with costs included. It is an estimate, not a guarantee.'],
          ['Win rate is not enough', 'A high win rate can still lose money if average losses are much larger than wins. A lower win rate can be profitable if average wins sufficiently exceed average losses and costs.'],
          ['Sample size and uncertainty', 'A small sample can be dominated by luck. More observations generally improve the stability of estimates, but market conditions may change and trades are not always independent.'],
          ['Track drawdown and consistency', 'Review net expectancy, profit factor, maximum drawdown, average R, losing streaks and adherence to rules. Compare performance across different market conditions.']
        ], takeaways: ['Include fees and slippage in results.', 'Avoid overconfidence from a small sample.', 'Keep a record of strategy changes and test periods.'], videos: []
      },
      { id: 'trading-psychology', title: 'Trading psychology and decision discipline', duration: '10 min read', summary: 'Recognise common decision traps and build a process that reduces impulsive behaviour.',
        sections: [
          ['FOMO and revenge trading', 'Fear of missing out can cause late entries; revenge trading can cause oversized or unplanned trades after a loss. Both break the trading plan.'],
          ['Pre-commitment', 'Write entry conditions, invalidation and daily loss limits before the session. A checklist makes it easier to pause when emotions rise.'],
          ['Process over outcome', 'A well-planned trade can lose; an impulsive trade can win. Judge whether the rules were followed separately from the financial result.'],
          ['Take a break', 'If you are tired, distressed or repeatedly breaking rules, stop and review later. There is no obligation to trade every day.']
        ], takeaways: ['Do not trade to recover a previous loss.', 'Use a written checklist and cooling-off rules.', 'Consistency is a process, not a promise of profit.'], videos: []
      }
    ]
  }
]

const visualGuides = {
  candlesticks: { title: 'Inside a candlestick: Open, High, Low and Close', description: 'A candle records four prices for one timeframe. This is a bullish example: the close is above the open.', kind: 'ohlc' },
  'candlestick-patterns': { title: 'Common candle shapes', description: 'Compare rejection wicks, engulfing bodies and doji candles. Context and candle close matter.', kind: 'patterns' },
  'market-structure': { title: 'Reading market structure', description: 'Compare swing highs and lows to recognise rising, falling and sideways price action.', kind: 'structure' },
  'support-resistance': { title: 'Support and resistance are zones', description: 'Price can react around an area more than once. Zones are not guaranteed floors or ceilings.', kind: 'zones' },
  'risk-first-steps': { title: 'A simple risk-to-reward example', description: 'An illustrative plan with entry, stop below invalidation and target above entry. Not a trade signal.', kind: 'risk' },
  indicators: { title: 'What indicators display', description: 'Moving averages smooth price, RSI displays bounded momentum, and MACD compares moving averages. Sketches only, not live readings.', kind: 'indicators' },
  'trendlines-fibonacci': { title: 'Trendline and Fibonacci reference', description: 'A rising trendline connects swing lows. Retracement levels are reference areas, not guaranteed turning points.', kind: 'fibonacci' },
  'multi-timeframe': { title: 'Top-down timeframe workflow', description: 'Use a higher timeframe for context, a middle timeframe for the setup and a lower timeframe for execution detail.', kind: 'timeframes' },
  'liquidity-volatility': { title: 'Liquidity and volatility are different', description: 'Liquidity concerns how easily orders can trade; volatility describes the size and speed of price changes.', kind: 'liquidity' },
  backtesting: { title: 'A fair strategy-testing workflow', description: 'Define rules, test historical data, validate on unseen data and forward-test in a demo environment.', kind: 'testing' },
  'statistics-expectancy': { title: 'Expectancy: average result over many trades', description: 'Win rate, average win, average loss and costs combine to shape a strategy’s estimated expectancy.', kind: 'expectancy' }
}

function AcademyVisualGuide({ guide }) {
  if (!guide) return null
  const grid = <g stroke="#29313b" strokeWidth="1"><path d="M25 40H575M25 90H575M25 140H575M25 190H575M25 240H575" /><path d="M25 25V250M160 25V250M295 25V250M430 25V250M575 25V250" opacity=".45" /></g>
  const candle = (x, high, open, close, low, bullish = true, width = 28) => <g key={x}><line x1={x + width / 2} y1={high} x2={x + width / 2} y2={low} stroke={bullish ? '#34d399' : '#fb7185'} strokeWidth="2.5" /><rect x={x} y={Math.min(open, close)} width={width} height={Math.max(5, Math.abs(close - open))} rx="2" fill={bullish ? '#34d399' : '#fb7185'} /></g>
  let art
  if (guide.kind === 'ohlc') art = <svg viewBox="0 0 600 280" role="img" aria-label="Candlestick diagram labelled high, low, open, close, body, upper wick and lower wick">{grid}{candle(250,35,105,175,235,true,44)}<g fill="#e5e7eb" fontSize="13"><text x="320" y="38">High</text><text x="320" y="108">Open</text><text x="320" y="178">Close</text><text x="320" y="239">Low</text><text x="105" y="61">Upper wick</text><text x="105" y="153">Body</text><text x="105" y="226">Lower wick</text></g><g stroke="#9ca3af" strokeWidth="1.3" fill="none"><path d="M312 34H275M312 104H296M312 174H296M312 235H275M200 57H271V62M200 149H249M200 222H271V215" /></g><text x="30" y="270" fill="#9ca3af" fontSize="11">Bullish candle example · close is above open</text></svg>
  else if (guide.kind === 'patterns') art = <svg viewBox="0 0 600 280" role="img" aria-label="Illustrations of rejection candle, engulfing pattern and doji">{grid}{candle(75,40,115,175,235,true,28)}{candle(155,35,95,165,220,false,28)}{candle(255,50,145,180,230,false,30)}{candle(295,35,190,90,225,true,30)}{candle(425,65,137,145,215,true,28)}<g fill="#e5e7eb" fontSize="12" textAnchor="middle"><text x="120" y="260">Rejection wick</text><text x="280" y="260">Engulfing bodies</text><text x="435" y="260">Doji / indecision</text></g></svg>
  else if (guide.kind === 'structure') art = <svg viewBox="0 0 600 280" role="img" aria-label="Uptrend, downtrend and sideways range price structure">{grid}<path d="M35 210L95 155L145 180L205 105L255 135L315 65" fill="none" stroke="#34d399" strokeWidth="3.5" strokeLinecap="round"/><path d="M330 65L385 115L430 95L485 170L555 195" fill="none" stroke="#fb7185" strokeWidth="3.5" strokeLinecap="round"/><path d="M35 90L95 135L155 95L215 145L275 100L315 135" fill="none" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round"/><g fill="#e5e7eb" fontSize="12"><text x="40" y="25">Higher highs / higher lows</text><text x="350" y="25">Lower highs / lower lows</text><text x="95" y="245">Uptrend</text><text x="425" y="245">Downtrend</text><text x="160" y="165">Range example</text></g></svg>
  else if (guide.kind === 'zones') art = <svg viewBox="0 0 600 280" role="img" aria-label="Price chart showing resistance and support zones">{grid}<rect x="30" y="55" width="540" height="30" fill="#fb7185" opacity=".16"/><rect x="30" y="190" width="540" height="30" fill="#34d399" opacity=".16"/><path d="M35 170L85 110L135 72L185 125L235 180L285 207L335 165L385 105L435 75L485 130L555 188" fill="none" stroke="#d1d5db" strokeWidth="3" strokeLinejoin="round"/><g fill="#e5e7eb" fontSize="12"><text x="40" y="47">Resistance area</text><text x="40" y="239">Support area</text></g></svg>
  else if (guide.kind === 'risk') art = <svg viewBox="0 0 600 280" role="img" aria-label="Risk reward chart with target above entry and stop below entry">{grid}<rect x="80" y="45" width="440" height="78" fill="#34d399" opacity=".13"/><rect x="80" y="123" width="440" height="90" fill="#fb7185" opacity=".13"/><path d="M80 123H520" stroke="#e5e7eb" strokeDasharray="6 5" strokeWidth="2"/><path d="M80 45H520" stroke="#34d399" strokeDasharray="5 5"/><path d="M80 213H520" stroke="#fb7185" strokeDasharray="5 5"/><g fill="#e5e7eb" fontSize="13"><text x="92" y="35">Target / planned reward</text><text x="92" y="116">Entry</text><text x="92" y="234">Stop / planned risk</text><text x="390" y="84" fill="#34d399">Potential reward</text><text x="390" y="177" fill="#fb7185">Potential loss</text></g></svg>
  else if (guide.kind === 'indicators') art = <svg viewBox="0 0 600 300" role="img" aria-label="Illustrative price line with moving average and MACD histogram">{grid}<path d="M35 110L75 90L115 135L155 70L195 105L235 55L275 95L315 45L355 85L395 58L435 105L475 66L525 80L565 40" fill="none" stroke="#d1d5db" strokeWidth="2.5"/><path d="M35 125C100 110 120 113 165 105S245 95 285 90S365 82 405 80S500 75 565 67" fill="none" stroke="#fbbf24" strokeWidth="3"/><g fill="#9ca3af" fontSize="11"><text x="35" y="20">Price + moving average (illustrative)</text><text x="35" y="175">MACD histogram around a zero line</text></g><path d="M35 220H565" stroke="#64748b" strokeDasharray="4 4"/>{[18,30,14,-12,-25,-9,16,27,10,-14,-22,-6,13,21].map((v,i)=><rect key={i} x={45+i*36} y={220-Math.max(0,v)} width="17" height={Math.abs(v)} fill={v>=0?'#34d399':'#fb7185'} opacity=".8"/>)}</svg>
  else if (guide.kind === 'fibonacci') art = <svg viewBox="0 0 600 280" role="img" aria-label="Rising trendline and Fibonacci retracement reference levels">{grid}<path d="M45 215L145 170L225 190L335 95L430 125L550 45" fill="none" stroke="#d1d5db" strokeWidth="3"/><path d="M45 215L550 45" stroke="#34d399" strokeWidth="2" strokeDasharray="7 5"/>{[23.6,38.2,50,61.8,78.6].map((v,i)=><g key={v}><path d={'M190 '+(45+i*34)+'H555'} stroke="#fbbf24" strokeDasharray="4 4" opacity=".75"/><text x="560" y={49+i*34} fill="#e5e7eb" fontSize="10">{v}%</text></g>)}<text x="45" y="260" fill="#9ca3af" fontSize="12">Illustrative swing low → swing high</text></svg>
  else if (guide.kind === 'timeframes') art = <svg viewBox="0 0 600 230" role="img" aria-label="Three-step top-down analysis workflow"><rect x="20" y="35" width="165" height="145" rx="12" fill="#29313b"/><rect x="218" y="35" width="165" height="145" rx="12" fill="#29313b"/><rect x="416" y="35" width="165" height="145" rx="12" fill="#29313b"/><g fill="#e5e7eb" textAnchor="middle"><text x="102" y="70" fontSize="16" fontWeight="bold">Higher TF</text><text x="102" y="105" fontSize="12">Direction</text><text x="102" y="125" fontSize="12">Major zones</text><text x="300" y="70" fontSize="16" fontWeight="bold">Setup TF</text><text x="300" y="105" fontSize="12">Pattern</text><text x="300" y="125" fontSize="12">Conditions</text><text x="498" y="70" fontSize="16" fontWeight="bold">Entry TF</text><text x="498" y="105" fontSize="12">Trigger</text><text x="498" y="125" fontSize="12">Execution</text></g><g stroke="#34d399" strokeWidth="2.5"><path d="M185 105H218M383 105H416"/></g></svg>
  else if (guide.kind === 'liquidity') art = <svg viewBox="0 0 600 260" role="img" aria-label="Comparison of smoother price changes and larger volatile price swings">{grid}<path d="M35 130L75 118L115 135L155 110L195 120L235 105L275 115L315 100L355 115L395 95L435 110L475 100L525 108L565 95" stroke="#34d399" fill="none" strokeWidth="3"/><path d="M35 215L75 155L115 225L155 75L195 205L235 115L275 230L315 55L355 190L395 85L435 235L475 100L525 210L565 65" stroke="#fb7185" fill="none" strokeWidth="2.5"/><g fill="#e5e7eb" fontSize="12"><text x="40" y="25">Smaller price changes</text><text x="40" y="248">Larger, faster price swings</text></g></svg>
  else if (guide.kind === 'testing') art = <svg viewBox="0 0 600 230" role="img" aria-label="Strategy testing sequence from rules to backtest, validation and demo test">{['Define rules','Backtest','Out-of-sample','Demo forward test'].map((label,i)=><g key={label}><rect x={12+i*148} y="60" width="132" height="92" rx="10" fill="#29313b"/><text x={78+i*148} y="112" textAnchor="middle" fill="#e5e7eb" fontSize="12">{label}</text>{i<3&&<path d={'M144 106H160'} stroke="#34d399" strokeWidth="2.5"/>}</g>)}</svg>
  else art = <svg viewBox="0 0 600 240" role="img" aria-label="Illustrative varying trade outcomes for expectancy">{grid}{[45,85,125,165,205,245,285,325,365,405,445,485,525].map((x,i)=><rect key={x} x={x} y={i%3===0?90:i%3===1?150:55} width="20" height={i%3===0?95:i%3===1?35:130} rx="2" fill={i%3===1?'#fb7185':'#34d399'} opacity=".85"/>) }<text x="40" y="25" fill="#e5e7eb" fontSize="12">Illustrative trade outcomes: wins and losses vary in size</text><text x="40" y="225" fill="#9ca3af" fontSize="11">Expectancy depends on win rate, average win, average loss and costs.</text></svg>
  return <section className="academy-visual-guide"><div className="academy-visual-heading"><BookOpen size={17}/><div><b>Visual learning guide</b><span>Learn with diagrams</span></div></div><h4>{guide.title}</h4><p>{guide.description}</p><div className="academy-visual-art">{art}</div><small>Educational illustration · Not live market data</small></section>
}



function AcademySectionDiagram({ lessonTitle, heading, body, index }) {
  const text = `${lessonTitle} ${heading} ${body}`.toLowerCase();
  let kind = 'workflow';
  if (/(candlestick|candle|ohlc|wick|doji|engulf|rejection)/.test(text)) kind = 'candles';
  else if (/(support|resistance|breakout|retest|price zone)/.test(text)) kind = 'levels';
  else if (/(trend|swing high|swing low|market structure|higher high|lower high|range)/.test(text)) kind = 'structure';
  else if (/(bid|ask|spread|order book|slippage|execution|market order|limit order|liquidity)/.test(text)) kind = 'execution';
  else if (/(currency pair|base currency|quote currency|forex|pip|lot|swap|leverage|margin)/.test(text)) kind = 'forex';
  else if (/(inflation|interest rate|central bank|gdp|employment|economic|macro|cpi|growth)/.test(text)) kind = 'macro';
  else if (/(risk|stop loss|position size|drawdown|reward|expectancy|loss limit)/.test(text)) kind = 'risk';
  else if (/(blockchain|crypto|token|wallet|stablecoin|private key|consensus|node)/.test(text)) kind = 'crypto';
  else if (/(broker|regulat|licen|verification|withdraw|custody|client fund)/.test(text)) kind = 'broker';
  else if (/(prop firm|challenge|funded|trailing|profit target|evaluation)/.test(text)) kind = 'prop';
  else if (/(platform|tradingview|metatrader|mt5|mt4|alert|chart)/.test(text)) kind = 'platform';
  else if (/(journal|review|performance|psychology|discipline|bias|routine)/.test(text)) kind = 'journal';
  else if (/(test|backtest|forward|sample|statistic)/.test(text)) kind = 'testing';

  const diagrams = {
    candles: <svg viewBox="0 0 720 210" role="img" aria-label="Candlestick anatomy diagram with open, high, low, close, body and wicks">
      <g stroke="#334155" opacity=".6"><path d="M25 35H695M25 85H695M25 135H695M25 185H695"/></g>
      <g stroke="#0f9f85" strokeWidth="4"><path d="M145 32V180M350 48V170M555 25V190"/></g>
      <rect x="126" y="90" width="38" height="62" rx="3" fill="#10b981"/><rect x="331" y="75" width="38" height="55" rx="3" fill="#10b981"/><rect x="536" y="66" width="38" height="82" rx="3" fill="#10b981"/>
      <g fill="#e2e8f0" fontSize="13"><text x="118" y="18">HIGH</text><text x="113" y="202">LOW</text><text x="300" y="30">OPEN</text><text x="300" y="151">CLOSE</text><text x="510" y="18">WICK</text><text x="510" y="166">BODY</text></g>
      <g stroke="#38bdf8" strokeWidth="1.5"><path d="M160 21L145 32M164 190L145 180M350 38V72M370 151L350 130M555 30L555 60M575 166L555 148"/></g>
      <text x="25" y="207" fill="#94a3b8" fontSize="10">Illustrative bullish candles · candle colours can be customised</text>
    </svg>,
    levels: <svg viewBox="0 0 720 210" role="img" aria-label="Price moving between support and resistance zones">
      <rect x="25" y="35" width="670" height="34" fill="#fb7185" opacity=".16"/><rect x="25" y="155" width="670" height="34" fill="#34d399" opacity=".16"/>
      <path d="M25 105L85 80L145 48L205 95L265 145L325 175L385 132L445 83L505 52L565 95L625 148L695 166" fill="none" stroke="#e2e8f0" strokeWidth="3" strokeLinejoin="round"/>
      <g fill="#e2e8f0" fontSize="13"><text x="35" y="25">RESISTANCE AREA</text><text x="35" y="205">SUPPORT AREA</text><text x="300" y="115" fill="#38bdf8">Price reactions happen around zones</text></g>
    </svg>,
    structure: <svg viewBox="0 0 720 210" role="img" aria-label="Market structure showing higher highs and higher lows">
      <path d="M35 175L115 125L175 145L255 85L315 112L395 48L455 78L535 28L600 58L690 18" fill="none" stroke="#34d399" strokeWidth="3.5" strokeLinejoin="round"/>
      <g fill="#e2e8f0" fontSize="12"><text x="30" y="18">UPTREND: HIGHER HIGHS + HIGHER LOWS</text><text x="100" y="196">HL</text><text x="250" y="75">HH</text><text x="390" y="38">HL</text><text x="530" y="18">HH</text></g>
      <g fill="#38bdf8"><circle cx="115" cy="125" r="5"/><circle cx="255" cy="85" r="5"/><circle cx="395" cy="48" r="5"/><circle cx="535" cy="28" r="5"/></g>
    </svg>,
    execution: <svg viewBox="0 0 720 210" role="img" aria-label="Bid and ask quotes showing the spread between them">
      <rect x="45" y="48" width="275" height="112" rx="12" fill="#0f766e" opacity=".3" stroke="#34d399"/><rect x="400" y="48" width="275" height="112" rx="12" fill="#1d4ed8" opacity=".25" stroke="#60a5fa"/>
      <g fill="#e2e8f0" textAnchor="middle"><text x="182" y="82" fontSize="15">BID</text><text x="182" y="121" fontSize="24" fontWeight="bold">BUYER PRICE</text><text x="537" y="82" fontSize="15">ASK</text><text x="537" y="121" fontSize="24" fontWeight="bold">SELLER PRICE</text><text x="360" y="35" fontSize="12">SPREAD = ASK − BID</text></g>
      <path d="M320 103H400M390 95L400 103L390 111" fill="none" stroke="#38bdf8" strokeWidth="2.5"/>
      <text x="360" y="187" textAnchor="middle" fill="#94a3b8" fontSize="11">Quotes can change; execution price is not guaranteed.</text>
    </svg>,
    forex: <svg viewBox="0 0 720 210" role="img" aria-label="Currency pair diagram showing base currency divided by quote currency">
      <rect x="90" y="45" width="220" height="100" rx="12" fill="#0f766e" opacity=".35" stroke="#34d399"/><rect x="410" y="45" width="220" height="100" rx="12" fill="#1d4ed8" opacity=".3" stroke="#60a5fa"/>
      <g fill="#e2e8f0" textAnchor="middle"><text x="200" y="78" fontSize="13">BASE CURRENCY</text><text x="200" y="116" fontSize="28" fontWeight="bold">EUR</text><text x="520" y="78" fontSize="13">QUOTE CURRENCY</text><text x="520" y="116" fontSize="28" fontWeight="bold">USD</text><text x="360" y="101" fontSize="28">/</text></g>
      <text x="360" y="174" textAnchor="middle" fill="#94a3b8" fontSize="12">EUR/USD = how many USD are quoted for 1 EUR</text>
    </svg>,
    macro: <svg viewBox="0 0 720 210" role="img" aria-label="Economic data affects policy expectations, yields, currency demand and prices">
      {['Inflation / jobs','Policy expectations','Yields & currency demand','Market repricing'].map((label,i)=><g key={label}><rect x={12+i*178} y="65" width="158" height="82" rx="10" fill="#1e293b" stroke="#64748b"/><text x={91+i*178} y="100" textAnchor="middle" fill="#e2e8f0" fontSize="12">{label}</text>{i<3&&<path d={`M${170+i*178} 106H${190+i*178}m-7 -7l7 7l-7 7`} stroke="#38bdf8" strokeWidth="2" fill="none"/>}</g>)}
      <text x="360" y="183" textAnchor="middle" fill="#94a3b8" fontSize="11">Markets react to surprises versus expectations, not data in isolation.</text>
    </svg>,
    risk: <svg viewBox="0 0 720 210" role="img" aria-label="Risk plan showing target, entry and stop-loss">
      <rect x="45" y="28" width="630" height="62" rx="7" fill="#34d399" opacity=".16"/><rect x="45" y="112" width="630" height="62" rx="7" fill="#fb7185" opacity=".16"/>
      <path d="M45 101H675" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="6 5"/><path d="M45 28H675M45 174H675" stroke="#64748b" strokeDasharray="4 4"/>
      <g fill="#e2e8f0" fontSize="13"><text x="60" y="20">TARGET · PLANNED REWARD</text><text x="60" y="96">ENTRY</text><text x="60" y="195">STOP · PLANNED RISK</text></g>
      <text x="490" y="66" fill="#34d399" fontSize="13">Potential reward</text><text x="490" y="151" fill="#fb7185" fontSize="13">Potential loss</text>
    </svg>,
    crypto: <svg viewBox="0 0 720 210" role="img" aria-label="Blockchain network diagram with connected blocks and validating nodes">
      <g stroke="#38bdf8" strokeWidth="2"><path d="M145 105H285M435 105H575M215 70L360 35L505 70M215 140L360 175L505 140"/></g>
      {[{x:75,t:'BLOCK 01'},{x:285,t:'BLOCK 02'},{x:495,t:'BLOCK 03'}].map(n=><g key={n.t}><rect x={n.x} y="70" width="150" height="70" rx="9" fill="#1e293b" stroke="#38bdf8"/><text x={n.x+75} y="110" textAnchor="middle" fill="#e2e8f0" fontSize="13">{n.t}</text></g>)}
      {[{x:360,y:35},{x:360,y:175}].map((n,i)=><circle key={i} cx={n.x} cy={n.y} r="10" fill="#34d399"/>)}
      <text x="360" y="202" textAnchor="middle" fill="#94a3b8" fontSize="10">Simplified network illustration · protocols differ</text>
    </svg>,
    broker: <svg viewBox="0 0 720 210" role="img" aria-label="Broker verification checklist showing legal entity, regulator register and contract review">
      {['Legal entity','Official register','Domain match','Client agreement'].map((label,i)=>(
        <g key={label}>
          <rect x={18+i*178} y="55" width="160" height="94" rx="10" fill="#1e293b" stroke="#38bdf8"/>
          <circle cx={98+i*178} cy="82" r="13" fill="#0f766e"/>
          <path d={'M'+(91+i*178)+' 82l5 5l10 -11'} fill="none" stroke="#ecfdf5" strokeWidth="2"/>
          <text x={98+i*178} y="119" textAnchor="middle" fill="#e2e8f0" fontSize="12">{label}</text>
          {i < 3 ? <path d={'M'+(178+i*178)+' 102H'+(196+i*178)} stroke="#38bdf8" strokeWidth="2"/> : null}
        </g>
      ))}
      <text x="360" y="183" textAnchor="middle" fill="#94a3b8" fontSize="11">Verify independently before depositing or sharing documents.</text>
    </svg>,
    prop: <svg viewBox="0 0 720 210" role="img" aria-label="Illustrative account equity curve and trailing drawdown threshold">
      <path d="M35 165L105 145L175 155L245 100L315 115L385 65L455 85L525 42L595 58L685 25" fill="none" stroke="#34d399" strokeWidth="3"/>
      <path d="M35 185H685" stroke="#fb7185" strokeWidth="2" strokeDasharray="7 5"/>
      <g fill="#e2e8f0" fontSize="12"><text x="40" y="18">ACCOUNT EQUITY (ILLUSTRATIVE)</text><text x="40" y="205" fill="#fb7185">Drawdown threshold · breaching rules may fail an evaluation</text></g>
    </svg>,
    platform: <svg viewBox="0 0 720 210" role="img" aria-label="Trading platform workflow from chart analysis to order ticket to trade review">
      <g><rect x="12" y="55" width="158" height="92" rx="10" fill="#1e293b" stroke="#64748b"/><text x="91" y="105" textAnchor="middle" fill="#e2e8f0" fontSize="12">Analyse chart</text></g>
      <g><rect x="190" y="55" width="158" height="92" rx="10" fill="#1e293b" stroke="#64748b"/><text x="269" y="105" textAnchor="middle" fill="#e2e8f0" fontSize="12">Calculate size</text></g>
      <g><rect x="368" y="55" width="158" height="92" rx="10" fill="#1e293b" stroke="#64748b"/><text x="447" y="105" textAnchor="middle" fill="#e2e8f0" fontSize="12">Place &amp; protect</text></g>
      <g><rect x="546" y="55" width="158" height="92" rx="10" fill="#1e293b" stroke="#64748b"/><text x="625" y="105" textAnchor="middle" fill="#e2e8f0" fontSize="12">Review history</text></g>
      <path d="M170 101H190 M348 101H368 M526 101H546" stroke="#38bdf8" strokeWidth="2"/>
    </svg>,
    journal: <svg viewBox="0 0 720 210" role="img" aria-label="Trading journal feedback loop from plan to trade to review and improvement">
      {['Plan','Execute','Record','Review','Improve'].map((label,i)=><g key={label}><rect x={15+i*142} y="68" width="126" height="70" rx="10" fill="#1e293b" stroke="#38bdf8"/><text x={78+i*142} y="109" textAnchor="middle" fill="#e2e8f0" fontSize="12">{label}</text>{i<4&&<path d={'M'+(141+i*142)+' 103H'+(157+i*142)} stroke="#38bdf8" strokeWidth="2"/>}</g>)}
      <text x="360" y="178" textAnchor="middle" fill="#94a3b8" fontSize="11">The review turns experience into a measurable next improvement.</text>
    </svg>,
    testing: <svg viewBox="0 0 720 210" role="img" aria-label="Testing workflow with development data, unseen validation data and forward demo test">
      {['Write fixed rules','Development sample','Unseen validation','Demo forward test'].map((label,i)=><g key={label}><rect x={12+i*178} y="55" width="158" height="92" rx="10" fill="#1e293b" stroke="#64748b"/><text x={91+i*178} y="96" textAnchor="middle" fill="#e2e8f0" fontSize="12">{label}</text>{i<3&&<path d={'M'+(170+i*178)+' 101H'+(190+i*178)} stroke="#38bdf8" strokeWidth="2"/>}</g>)}
    </svg>,
    workflow: <svg viewBox="0 0 720 210" role="img" aria-label="Learning workflow from concept to market context to safe practice">
      {['Understand the concept','Observe market context','Practise on examples','Review the result'].map((label,i)=><g key={label}><rect x={12+i*178} y="55" width="158" height="92" rx="10" fill="#1e293b" stroke="#64748b"/><text x={91+i*178} y="96" textAnchor="middle" fill="#e2e8f0" fontSize="12">{label}</text>{i<3&&<path d={'M'+(170+i*178)+' 101H'+(190+i*178)} stroke="#38bdf8" strokeWidth="2"/>}</g>)}
    </svg>
  };
  return <div className="academy-section-diagram">
    <div className="academy-section-diagram-title"><span>ILLUSTRATED CONCEPT {String(index + 1).padStart(2, '0')}</span><b>{heading}</b></div>
    <div className="academy-diagram-canvas">{diagrams[kind]}</div>
    <p>Concept diagram for this lesson. It is a learning illustration, not live market data or a trading signal.</p>
  </div>
}

const industryCourses = [
  { id: 'foundations', title: 'Trading Foundations', label: 'Start here', description: 'Discover what trading is, how charts tell a story, why people trade and how to approach markets responsibly.',
    lessons: [
      { id: 'welcome-to-trading', title: 'Welcome to trading: understand the chart and the opportunity', summary: 'An engaging first look at what trading means, what traders actually do, how a price chart works and why learning matters before risking money.', sections: [
        ['What is trading?', 'Trading is the process of buying and selling a financial instrument or contract with the aim of benefiting from a change in its price. Traders study price behaviour, make a plan, decide how much they can afford to risk and accept that the market can move against them. Trading is a skill to study and practise—not a shortcut to guaranteed income.'],
        ['What does a trader do?', 'A trader observes a market, asks whether price is trending or ranging, identifies an area of interest, waits for a defined condition, plans an entry and an exit, and reviews the result. A professional process includes many decisions not to trade.'],
        ['Your first look at a price chart', 'A chart is a visual record of how an instrument’s quoted price changed over time. The horizontal axis represents time and the vertical axis represents price. Candles summarise the open, high, low and close for each selected period. A sequence of candles helps you see movement rather than guess from a single price.'],
        ['Why do people trade?', 'People participate for different reasons: some manage business or investment risk, some provide liquidity, some invest over longer periods and others speculate on price changes. Retail traders should understand that speculation is competitive, costs money and can result in losses.'],
        ['The right way to begin', 'Start by learning chart basics, use a demo account, practise one simple method, keep a journal and understand risk before considering real money. Never use borrowed money or money needed for essentials.']
      ], takeaways: ['Trading is a decision-making process, not a guaranteed way to earn money.', 'A chart shows price over time; candles summarise each period.', 'Practise on demo and learn risk controls before using real funds.'], videos: [
        { title: 'How To Read Candlestick Charts (Trading For Beginners)', channel: 'Jason Graystone', id: 'F_NgSqUGY-4', note: 'A visual introduction to candles, chart reading and timeframes.' },
        { title: 'TradingView for Beginners (Complete Course)', channel: 'Michael Whitman', id: 'NEgq_RsJDaM', note: 'A platform walkthrough to help new learners become familiar with charts and tools.' }
      ] },
       { id: 'market-ecosystem', title: 'The market ecosystem: who does what?', summary: 'A market is a network of participants and venues, not one person secretly controlling every price.', sections: [
        ['What is a market?', 'A market is a system where buyers and sellers exchange assets or contracts. A quoted price is the level at which participants are currently willing to trade, not a promise that unlimited buying or selling is available there.'],
        ['Who participates?', 'Participants include central banks, commercial banks, investment funds, pension funds, companies, governments, market makers, brokers, exchanges, liquidity providers, professional traders and individuals. Their goals differ: payments, hedging, investing, market making or speculation.'],
        ['Who controls the market?', 'There is no single controller of the global forex or crypto market. Prices emerge from orders, quotes, liquidity and information across many venues. Large institutions can influence prices through the size of their activity, but influence is not the same as total control. Exchanges set and enforce venue rules; regulators supervise firms within their legal jurisdiction.'],
        ['Why does price move?', 'When aggressive buying consumes available sell orders, the traded price may rise; when aggressive selling consumes available buy orders, it may fall. News and expectations can change the prices participants are willing to quote. Thin liquidity can make moves larger.']
      ], takeaways: ['Markets are networks, not a single trading room.', 'Large participants can influence prices without controlling every market.', 'Price, liquidity and execution can differ across venues.'] },
      { id: 'money-flow', title: 'Where does trading money come from?', summary: 'Distinguish market profit and loss, ownership, leverage, fees and transfers of money.', sections: [
        ['When you buy an asset', 'In a spot purchase, a buyer pays a seller and receives the asset or a claim to it. In shares, the buyer obtains ownership rights defined by the share class. In spot crypto, the buyer receives the token in a wallet or custody account.'],
        ['When you trade a derivative', 'A CFD, future or other derivative is a contract whose value references an underlying market. You may not own the underlying currency, share or coin. Depending on the contract, gains and losses are settled between counterparties under its terms.'],
        ['Who pays a trader’s profit?', 'It depends on the product. In exchange-traded markets, a profitable position is generally offset by losses or changed valuations elsewhere in the market, with clearing and settlement rules. In an OTC derivative such as a CFD, the contractual counterparty owes or receives the net amount under the agreement. A broker may hedge exposure externally, internalise some flow, or use a combination.'],
        ['Costs and leverage', 'Spread, commission, financing, borrow fees, network fees and slippage can reduce results. Leverage lets a trader control a larger notional exposure with less margin, but magnifies losses and can cause liquidation or a negative balance depending on protections and product terms.']
      ], takeaways: ['A trading profit is not newly created free money.', 'Know whether you own an asset or hold a contract.', 'Understand who your counterparty is and how the product settles.'] },
      { id: 'orders-and-prices', title: 'Quotes, orders, liquidity and execution', summary: 'Learn bid, ask, spread, order books, market orders and why fills can differ from chart prices.', sections: [
        ['Bid and ask', 'The bid is the highest displayed buying price and the ask is the lowest displayed selling price at a venue or provider. The difference is the spread. Quotes can vary between providers and update quickly.'],
        ['Order book and liquidity', 'An order book displays available limit orders at different prices on a particular venue. Liquidity describes the ability to trade without moving price substantially. OTC forex does not have one single global consolidated order book.'],
        ['Order types', 'A market order seeks execution promptly at available prices; it does not guarantee a specific price. A limit order sets a maximum buying price or minimum selling price but may not fill. Stop orders trigger under specified conditions and can fill at a worse price during fast markets.'],
        ['Slippage and gaps', 'Slippage is the difference between expected and actual execution. It can be positive or negative. News, market openings, low liquidity, outages and volatility can widen spreads or create gaps.']
      ], takeaways: ['A chart price is not a guaranteed execution price.', 'Learn the order types supported by your platform.', 'Test order behaviour on demo and read execution terms.'] }
    ]
  },
  { id: 'forex', title: 'Forex Market', label: 'Currencies', description: 'Learn currency pairs, banks, central banks, sessions, swaps and how retail forex access works.',
    lessons: [
      { id: 'forex-market', title: 'How the foreign-exchange market works', summary: 'Understand currency pairs, base and quote currencies, spot FX and the decentralised market structure.', sections: [
        ['What is forex?', 'Foreign exchange (forex or FX) is the exchange of one currency for another. It supports international trade, travel, investment and risk management. It is a global over-the-counter market made up of many dealing relationships and venues rather than one central exchange.'],
        ['Currency pairs', 'In EUR/USD, EUR is the base currency and USD is the quote currency. A price of 1.0800 means one euro is quoted at 1.08 US dollars. If the pair rises, the euro has strengthened relative to the dollar at that quote.'],
        ['Major, minor and exotic pairs', 'Major pairs involve heavily traded currencies and usually include USD. Crosses omit USD, such as EUR/GBP. Exotic pairs combine a major currency with a less frequently traded one and may have wider spreads or lower liquidity. Definitions can vary between providers.'],
        ['Spot, forwards, futures and CFDs', 'Spot FX involves exchanging currencies for settlement, commonly on a short standard settlement cycle. Forwards and futures set exchange terms for a future date. Retail platforms often offer rolling spot or CFDs, which are leveraged contracts and may not deliver the currencies themselves.']
      ], takeaways: ['Forex is decentralised OTC trading, not one global exchange.', 'Read a pair from base to quote currency.', 'Confirm whether your product is spot, rolling FX, a CFD or a future.'] },
      { id: 'forex-banks', title: 'Banks, central banks and major FX participants', summary: 'Explore the role of central banks, commercial banks, funds, corporations and liquidity providers.', sections: [
        ['Central banks', 'Central banks set monetary policy, influence short-term interest rates, manage reserves and may intervene in currency markets under their mandates. Their statements and policy expectations can move exchange rates. They do not set every market price.'],
        ['Commercial and investment banks', 'Banks facilitate currency conversion, payments, hedging and trading for clients, and may quote prices to other institutions. Large dealer banks connect many participants and can provide substantial liquidity, but quotes and depth change with conditions.'],
        ['Funds and corporations', 'Asset managers and hedge funds trade for investment or hedging. Importers, exporters and multinational companies exchange currencies to pay suppliers, receive revenue or reduce currency risk.'],
        ['Retail traders and liquidity providers', 'Retail traders access products through providers such as brokers. A broker may source prices from liquidity providers, banks or other venues, internalise orders, or combine methods. The exact model must be checked in its execution policy.']
      ], takeaways: ['Central banks influence monetary conditions, not every tick.', 'Institutional FX serves real payment and hedging needs as well as speculation.', 'Ask your provider how it sources prices and handles orders.'] },
      { id: 'forex-practical', title: 'Pips, lots, sessions, swaps and leverage', summary: 'Understand the practical mechanics and costs of a retail forex trade.', sections: [
        ['Pips and position size', 'A pip is a conventional unit of price movement; its decimal place depends on the pair and quote convention. A lot is a standardised trade-size unit, but contract sizes can differ by provider. Calculate pip value using the pair, account currency and contract specification.'],
        ['Trading sessions', 'FX activity is often described by Asian, European and North American sessions. Activity overlaps at certain times, but the market is not equally liquid at every hour, and daylight-saving changes affect local session times.'],
        ['Swap and rollover', 'A position held overnight may incur or receive financing/rollover adjustments. These reflect interest-rate differentials, provider markups and product terms. Triple-day adjustments can apply on a provider’s schedule.'],
        ['Leverage and margin', 'Margin is collateral required to open or maintain a leveraged position. If equity falls below the provider’s margin threshold, positions may be reduced or closed. Maximum leverage, margin close-out and negative-balance rules vary by jurisdiction and product.']
      ], takeaways: ['Calculate risk in account currency before entering.', 'Check the contract size and swap schedule.', 'High leverage can rapidly magnify losses.'] }
    ]
  },
  { id: 'crypto', title: 'Cryptocurrency', label: 'Digital assets', description: 'Understand blockchains, coins, tokens, exchanges, wallets, stablecoins and crypto-specific risks.',
    lessons: [
      { id: 'crypto-basics', title: 'What cryptocurrency is and how it works', summary: 'Learn blockchains, transactions, nodes, consensus and the difference between coins and tokens.', sections: [
        ['Blockchain basics', 'A blockchain is a shared ledger maintained by a network of computers. Transactions are grouped and ordered into blocks or another data structure according to the protocol. Public networks allow participants to independently verify activity.'],
        ['Nodes and consensus', 'Nodes store, relay or validate network data. Consensus mechanisms help participants agree on the ledger state. Proof of Work and Proof of Stake are different approaches, each with trade-offs in security, participation and resource use.'],
        ['Coins and tokens', 'A coin is generally native to its own blockchain, while a token is issued using an existing network’s standards. Tokens may represent utility, governance, claims or other functions; their rights depend on the project and applicable law.'],
        ['Why prices change', 'Crypto prices respond to supply and demand, adoption, liquidity, regulation, technology, security events, leverage and sentiment. Trading is fragmented across exchanges, so prices and liquidity can differ between venues.']
      ], takeaways: ['A token is not automatically an ownership share.', 'Verify the network and token contract before transferring.', 'Crypto markets can be volatile and fragmented.'] },
      { id: 'crypto-exchanges-wallets', title: 'Exchanges, wallets and stablecoins', summary: 'Compare custodial exchanges, self-custody wallets, on-chain transfers and stablecoin risks.', sections: [
        ['Centralised exchanges', 'A centralised exchange operates an account-based platform and may custody customer assets, match orders and provide other services. Users face platform, custody, solvency, operational and regulatory risks.'],
        ['Decentralised exchanges', 'A decentralised exchange commonly uses smart contracts or liquidity pools to facilitate swaps on-chain. Users interact with wallets and bear risks such as smart-contract bugs, malicious tokens, front-running, slippage and network fees.'],
        ['Wallets and private keys', 'A wallet manages keys that authorise transactions; it does not literally store coins inside the phone. A seed phrase or private key can control assets. Anyone who obtains it may be able to transfer funds. Never share it or enter it into untrusted sites.'],
        ['Stablecoins', 'Stablecoins aim to track a reference value such as one US dollar. Stability depends on reserves, redemption rights, collateral, governance, market liquidity and issuer or protocol risk. A peg can fail.']
      ], takeaways: ['Custody means trusting a platform; self-custody means protecting your keys.', 'Test a small transfer and verify the network and address.', 'Stablecoins are not risk-free bank deposits.'] },
      { id: 'crypto-trading-risk', title: 'Crypto trading, fees and security', summary: 'Understand spot versus perpetual futures, funding, custody and common fraud patterns.', sections: [
        ['Spot versus derivatives', 'Spot trading exchanges cash or stablecoins for a token. Perpetual futures and other derivatives provide price exposure without necessarily owning the coin. Derivatives may use leverage and liquidation mechanisms.'],
        ['Funding and liquidation', 'Perpetual contracts often use periodic funding payments to help keep contract prices near the underlying reference. Funding can be paid by longs or shorts. If margin becomes insufficient, liquidation can close a position at a loss.'],
        ['Network and trading fees', 'Costs may include exchange trading fees, withdrawal fees, blockchain gas, spread and slippage. Congestion can increase transaction costs or delay confirmation.'],
        ['Security and scams', 'Common threats include phishing, fake support agents, impersonation, malicious approvals, rug pulls, pump-and-dump schemes and promises of guaranteed returns. Use unique passwords, multi-factor authentication and careful address verification.']
      ], takeaways: ['Leverage and liquidation can cause rapid losses.', 'Never share seed phrases or pay to unlock supposed profits.', 'Verify projects, contracts, exchanges and withdrawal rules independently.'] }
    ]
  },
  { id: 'stocks', title: 'Stock Market', label: 'Shares & indices', description: 'Learn companies, shares, exchanges, indices, dividends, investing and stock derivatives.',
    lessons: [
      { id: 'stocks-basics', title: 'How the stock market works', summary: 'Understand shares, public companies, exchanges, IPOs and the secondary market.', sections: [
        ['What is a share?', 'A share represents a unit of ownership in a company. Shareholder rights vary by share class and local law and may include voting and dividend rights. A share price can rise or fall; ownership does not guarantee a return.'],
        ['Primary and secondary markets', 'In a primary offering such as an IPO, a company may issue shares to raise capital. In the secondary market, investors trade existing shares with one another; the company does not usually receive the proceeds of each ordinary exchange trade.'],
        ['Stock exchanges', 'Exchanges such as the NYSE or Nasdaq operate regulated trading venues with listing and market rules. Brokers route customer orders to exchanges or other execution venues depending on the market and order type.'],
        ['Why share prices move', 'Prices respond to expectations about earnings, cash flows, interest rates, competition, management, economic conditions and investor demand. A good company is not automatically a good investment at every price.']
      ], takeaways: ['A share is ownership, unlike many leveraged price contracts.', 'Most secondary-market trades are between investors.', 'Valuation and risk matter as well as company quality.'] },
      { id: 'stocks-indices', title: 'Indices, ETFs, dividends and corporate actions', summary: 'Learn how baskets of shares are measured and how investors gain diversified exposure.', sections: [
        ['Stock indices', 'An index measures a defined basket of securities using a stated methodology. Weighting may be by market capitalisation, price or another rule. An index is a calculation, not necessarily an asset you can buy directly.'],
        ['ETFs and funds', 'An exchange-traded fund holds assets or uses a strategy to track an index or objective. Buying an ETF share gives exposure to the fund, not direct ownership of every underlying security in the same way as holding each share individually.'],
        ['Dividends', 'A company may distribute part of its earnings or reserves to shareholders. Dividends are not guaranteed and share prices can adjust around ex-dividend dates. Total return includes price changes and distributions, less costs and taxes.'],
        ['Corporate actions', 'Splits, reverse splits, rights issues, mergers and spin-offs can change share counts, entitlements or prices. Understand how your broker handles these events, especially if you hold derivatives.']
      ], takeaways: ['Know the index methodology and fund holdings.', 'Dividends can change and are not guaranteed.', 'Check corporate-action handling with your broker.'] },
      { id: 'stocks-trading-investing', title: 'Investing versus trading shares', summary: 'Compare long-term ownership, short-term speculation, research and risk.', sections: [
        ['Investing', 'Investing generally focuses on long-term ownership, business fundamentals, diversification, valuation and compounding. It still carries market, company, currency and liquidity risks.'],
        ['Trading', 'Trading generally focuses on shorter-term price movements and defined entry, exit and risk rules. Frequent trading can increase costs, taxes and behavioural mistakes.'],
        ['Research basics', 'Read company filings, financial statements, revenue and cash-flow trends, debt, competitive position, management disclosures and valuation assumptions. Avoid relying only on social-media tips.'],
        ['Stock CFDs and leverage', 'A stock CFD gives contractual price exposure rather than share ownership. It may involve leverage, financing costs and counterparty risk. Check voting, dividend adjustment and corporate-action terms.']
      ], takeaways: ['Decide whether you want ownership or price exposure.', 'Diversification reduces some risks but cannot eliminate losses.', 'Read company information and product terms before investing.'] }
    ]
  },
  { id: 'brokers', title: 'Brokers & Platforms', label: 'Access the markets', description: 'Learn what brokers do, how to assess reliability and how to open and connect an account safely.',
    lessons: [
      { id: 'broker-role', title: 'What is a broker and what do they do?', summary: 'Understand the broker’s role, execution models, custody, fees and the difference between a broker and an exchange.', sections: [
        ['What is a broker?', 'A broker is a firm that provides customers access to financial markets or products. Depending on the product and jurisdiction, it may execute or arrange orders, hold client money or assets, provide a trading platform, offer research and handle statements and support.'],
        ['Broker versus exchange', 'An exchange operates a trading venue with its own rules and matching system. A broker is the customer-facing intermediary that may route orders to an exchange, another venue, a liquidity provider or an affiliated entity. Some firms operate multiple roles.'],
        ['Agency, market maker and hybrid models', 'An agency broker routes customer orders externally. A market maker may quote prices and act as counterparty to customer trades. Some firms combine models or hedge some exposure. These labels alone do not prove quality; read the execution policy, conflicts disclosures and client agreement.'],
        ['How brokers earn revenue', 'Revenue can come from spreads, commissions, financing or swap charges, conversion fees, custody or other disclosed charges. A broker may also earn from other services. Understand the full fee schedule, not just the advertised spread.']
      ], takeaways: ['Identify the legal entity that holds your account.', 'Know who is your counterparty and where orders go.', 'Read fees, execution and conflicts disclosures.'], resources: [{type:'video',title:'What is a brokerage company?',source:'Understand Finance with Dr. Dicle',url:'https://www.youtube.com/watch?v=TZCkbi18JPM',videoId:'TZCkbi18JPM',note:'Visual introduction to brokerage firms, order execution, custody, fees and regulation. Examples focus mainly on the US securities market.'},{type:'reading',title:'The Players: Broker-Dealers and Investors',source:'Interactive Brokers Campus',url:'https://www.interactivebrokers.com/campus/trading-lessons/the-players-broker-dealers-and-investors/',note:'Beginner lesson about brokers, dealers and investors.'},{type:'official',title:'Brokers',source:'Investor.gov · US SEC',url:'https://www.investor.gov/introduction-investing/getting-started/working-investment-professional/brokers',note:'Official explanation of broker duties, fees and conflicts. US-specific rules.'}] },
      { id: 'broker-check', title: 'How to choose and verify a reliable broker', summary: 'Use a due-diligence checklist rather than advertising, rankings or social-media endorsements.', sections: [
        ['Verify regulation directly', 'Find the exact legal company name and licence number in the relevant regulator’s official register. Confirm the domain, permitted activities, status, address and whether the firm is authorised to serve customers in your country. A logo on a website is not proof.'],
        ['Check warnings and clone firms', 'Search the regulator’s warning list and verify contact details using the regulator’s own site. Scammers may copy the name, licence details or website of a legitimate firm. Contact the authorised firm using independently verified details.'],
        ['Client money and protections', 'Check whether client funds are segregated, what custody arrangements apply, whether compensation or dispute-resolution schemes exist and whether those protections cover your product and country. Protections vary and may not cover market losses.'],
        ['Compare practical quality', 'Compare total trading costs, spreads during volatile periods, commissions, swaps, withdrawal rules, execution policy, platform stability, customer support, available instruments and clear risk disclosures. Test service with a demo account before depositing.'],
        ['Red flags', 'Avoid guaranteed profits, pressure to deposit quickly, personal-account transfers, unexplained withdrawal fees, unsolicited account managers, remote-access requests and firms that will not identify their legal entity.']
      ], takeaways: ['Check the regulator register yourself, not through a broker link.', 'Regulation is important but does not remove trading risk.', 'Never deposit money you cannot afford to lose.'], resources: [{type:'official',title:'Capital Markets & Securities Regulation',source:'Reserve Bank of Malawi',url:'https://www.rbm.mw/FinancialSectorRegulation/CaptialMarketsRegulation/',note:'Malawi’s official information about securities-market participants, including brokers and dealers. Start here when checking Malawi-regulated securities firms.'},{type:'official',title:'Be Smart: Check Registration & Backgrounds Before You Trade',source:'US Commodity Futures Trading Commission',url:'https://www.cftc.gov/check',note:'Official registration and background-check guidance for products under CFTC oversight. US-specific; other countries have their own regulators.'},{type:'official',title:'Ask and Check',source:'Investor.gov · US SEC',url:'https://www.investor.gov/introduction-investing/researching-investments/ask-and-check',note:'How to verify investment professionals and research firms. US-specific tools and rules.'}] },
      { id: 'broker-connect', title: 'How to open and connect a broker account', summary: 'A safe step-by-step process for account setup, verification, platform connection and withdrawals.', sections: [
        ['Step 1: check eligibility', 'Confirm the broker legally accepts residents of your country, the available account type, product restrictions, minimum deposit and required documents. Do not use false residency or identity information.'],
        ['Step 2: apply through the verified site', 'Use the regulator-verified domain. Complete the application in your own name, provide accurate identity and address documents, and understand the privacy notice and account agreement. Never share one-time passwords.'],
        ['Step 3: choose the account and platform', 'Compare demo versus live, base currency, account type, execution mode, leverage limits and platform options. Download apps only from official app stores or the provider’s verified website.'],
        ['Step 4: connect and test', 'Sign in using the broker’s official server name and account credentials inside the supported platform. Start with demo trading; verify symbols, contract sizes, prices, order types and account currency. Never give login credentials to someone claiming to connect it for you.'],
        ['Step 5: fund and withdraw carefully', 'Use payment methods in your own name that the broker officially supports. Read deposit and withdrawal fees and test a small withdrawal before committing larger funds. Keep receipts and contact support through verified channels.']
      ], takeaways: ['Country eligibility must be confirmed before applying.', 'Use official links and never share passwords or OTPs.', 'Test both trading and withdrawals before scaling up.'], resources: [{type:'reading',title:'Beginner Trading Lessons',source:'Interactive Brokers Campus',url:'https://www.interactivebrokers.com/campus/traders-academy/beginner-trading/',note:'Free learning material covering order types and trading-platform basics. Platform-specific examples.'},{type:'reading',title:'Introduction to the Stock Market: how orders reach an exchange',source:'Interactive Brokers Campus',url:'https://www.interactivebrokers.com/campus/trading-lessons/lesson-intro-to-stocks-2/',note:'A beginner lesson explaining exchanges, brokers and how stock orders are routed. US market example.'}] }
    ]
  },
  { id: 'prop-firms', title: 'Prop Firms & Funding Challenges', label: 'Funded trading', description: 'Understand evaluation models, simulated accounts, rules, payouts and how to assess a prop firm.',
    lessons: [
      { id: 'prop-firm-basics', title: 'What is a prop firm?', summary: 'Understand proprietary trading, retail funding challenges and the difference between real capital and simulated evaluation.', sections: [
        ['Proprietary trading', 'In traditional proprietary trading, a firm trades its own capital to seek returns and bears the resulting risk. Traders may be employees or contractors under the firm’s structure.'],
        ['Retail funding challenges', 'Many online prop firms sell an evaluation or challenge. A trader pays a fee and must meet targets while respecting drawdown and other rules. Passing may lead to a simulated funded account or, depending on the firm, a live account or another contractual arrangement.'],
        ['Where the money comes from', 'Challenge fees, subscription or reset fees, firm capital and other business revenue may support a prop firm’s business model. Payouts depend on the contract and the firm’s policy. Do not assume every displayed funded balance is cash deposited in a live brokerage account for you to control.'],
        ['How traders are compensated', 'A firm may pay a stated share of eligible profits under its agreement. The agreement defines eligible trades, payout timing, limits, verification, prohibited strategies and circumstances where payment can be withheld. Read it before paying.']
      ], takeaways: ['A “funded account” may be simulated, not a personal cash account.', 'A challenge fee does not guarantee funding or a payout.', 'Read the legal agreement and payout rules in full.'] },
      { id: 'prop-rules', title: 'Evaluation rules, drawdown and passing a challenge', summary: 'Learn profit targets, daily loss limits, total drawdown, consistency rules and prohibited practices.', sections: [
        ['Profit target', 'A profit target is the gain required to pass an evaluation. It should be assessed alongside the maximum permitted loss, time limits, minimum trading days and trading conditions.'],
        ['Daily and overall drawdown', 'Daily loss limits may use balance, equity, closed trades, open floating loss or a reset-time calculation. Overall drawdown may be static or trailing. A trailing threshold can move as account equity or balance reaches new highs. Read the exact formula and timezone.'],
        ['Other rules', 'Firms may restrict news trading, weekend holding, copy trading, expert advisors, latency arbitrage, account sharing, position sizing or trading during certain events. Rules can differ between evaluation and funded stages.'],
        ['A realistic preparation plan', 'Practise the exact rules on demo, calculate risk per trade, define a daily stop, keep a trade journal and avoid increasing size to chase the target. A slower, rule-compliant approach is more useful than trying to pass quickly.']
      ], takeaways: ['Understand the drawdown calculation, not just the headline percentage.', 'Know all prohibited strategies before trading.', 'Never risk the challenge fee expecting a guaranteed payout.'] },
      { id: 'prop-firm-due-diligence', title: 'How to assess a prop firm before paying', summary: 'Check company identity, contract, payout evidence, dispute history and rule-change risk.', sections: [
        ['Verify the business', 'Identify the legal entity, registration jurisdiction, address, ownership and support contacts. Company registration is not the same as financial-services authorisation. Verify any claimed licence directly with the regulator.'],
        ['Read the contract and payout policy', 'Check whether accounts are simulated or live, what triggers termination, how profits are calculated, payout schedules, identity checks, dispute procedures, governing law and whether rules can change. Save a dated copy of the terms.'],
        ['Look for independent evidence', 'Search for a pattern of unresolved payout complaints, sudden rule changes, closure history and misleading marketing. Individual reviews can be fake or unrepresentative, so look for verifiable records and repeated patterns rather than one testimonial.'],
        ['Calculate the true cost', 'Include challenge fees, resets, subscriptions, platform/data charges, conversion costs and the chance of failing. Treat the fee as money you may lose entirely. Do not borrow to buy a challenge.']
      ], takeaways: ['A challenge provider is not automatically a regulated broker.', 'Testimonials and screenshots are not proof of reliable payouts.', 'Only pay if you understand and can afford the full cost.'] }
    ]
  }

  ,{id:'other-markets',title:'Commodities & Other Markets',label:'Beyond forex',description:'Explore gold, oil, agricultural commodities, bonds, futures and options, and understand what makes their prices move.',lessons:[
    {id:'commodities-basics',title:'Commodities: gold, oil and agriculture',summary:'Understand what a commodity is and why physical supply and demand matter.',sections:[
      ['What is a commodity?','A commodity is a basic good that can be traded, such as gold, crude oil, natural gas, wheat, maize or coffee. Some contracts represent physical delivery; others provide financial exposure to a reference price.'],
      ['Gold','Gold demand can come from jewellery, investment, central-bank reserves and industry. Its price may respond to real interest rates, the US dollar, inflation expectations, risk sentiment and central-bank purchases. These relationships are tendencies, not guaranteed signals.'],
      ['Oil and energy','Oil prices respond to global production, inventories, transport, refining demand, geopolitics, weather and decisions by producer groups. Different grades and delivery locations can have different prices.'],
      ['Agricultural commodities','Crops are affected by planting seasons, harvests, weather, pests, storage, transport, export restrictions and food demand. Local and global prices may diverge because of currency and logistics.']
    ],takeaways:['Know whether you are trading a physical product or a derivative.','Supply, demand, storage and transport can matter as much as chart patterns.','Commodity prices can be volatile and gap on news.']},
    {id:'bonds-futures-options',title:'Bonds, futures and options explained',summary:'Learn the contracts and instruments used by investors and traders.',sections:[
      ['Bonds','A bond is a debt instrument. An issuer borrows money and promises payments under defined terms. Bond prices generally move inversely to yields: when required yields rise, existing fixed-coupon bond prices usually fall. Credit risk and maturity also matter.'],
      ['Futures','A futures contract is a standardised agreement traded on an exchange to buy or sell an asset or financial reference at a future date. Contracts have expiry dates, margin requirements and daily settlement rules. Traders must understand contract size and delivery or cash-settlement terms.'],
      ['Options','An option gives its buyer a right, but not an obligation, to buy (call) or sell (put) an underlying at a specified strike under contract terms. Premium, expiry, volatility and time value affect its price. Options can expire worthless and complex strategies can create substantial risk.'],
      ['Leverage and expiry','Derivatives often require margin rather than full notional value. Losses can exceed the initial margin, depending on product and protections. Contracts may expire, roll or require delivery actions.']
    ],takeaways:['Bond yields and prices usually move in opposite directions.','Futures and options have contract-specific expiry and margin rules.','Understand worst-case loss before trading derivatives.']},
    {id:'commodity-trading-practice',title:'How commodity markets are traded',summary:'Compare spot exposure, exchange-traded contracts and broker derivatives.',sections:[
      ['Spot versus derivative exposure','Buying physical gold is different from trading a gold CFD or futures contract. A derivative can track a reference price without giving ownership of the physical commodity.'],
      ['Benchmarks and contract specifications','Check the benchmark, unit, contract size, tick value, trading hours, expiry, settlement method and currency. Two products labelled “oil” may reference different grades or contract months.'],
      ['What moves the market?','Use supply reports, inventory releases, producer announcements, weather, shipping and macroeconomic data as context. A headline does not guarantee a price direction; expectations may already be reflected in the price.'],
      ['Practical risk controls','Avoid oversized positions around reports, understand gaps and overnight financing, and calculate risk using the product’s actual tick or point value. Practise in a simulator before using real money.']
    ],takeaways:['Read the contract specification before placing an order.','Know the expiry and settlement method.','Do not assume every commodity product behaves like spot forex.']}
  ]},
  {id:'macro-economics',title:'Economic Education & Fundamentals',label:'Understand the economy',description:'Learn inflation, interest rates, GDP, employment reports, central banks and how economic information can affect markets.',lessons:[
    {id:'inflation-gdp-jobs',title:'Inflation, GDP and employment data',summary:'Understand the major economic indicators traders hear about in the news.',sections:[
      ['Inflation','Inflation is a broad rise in the prices of goods and services over time. Consumer-price indices estimate changes in a basket of prices. Markets watch the rate of change, the details and whether inflation is above or below expectations.'],
      ['GDP','Gross domestic product measures the value of final goods and services produced within an economy over a period. Growth, contraction, revisions and the composition of GDP can all matter. GDP is backward-looking and often revised.'],
      ['Employment','Employment reports may include payroll growth, unemployment, wages, participation and hours worked. Strong employment can support spending but may also influence expectations about inflation and interest rates.'],
      ['Actual versus forecast','Markets often react to the difference between reported data and expectations, not simply whether a number looks high or low. Revisions, methodology and other simultaneous releases can change the interpretation.']
    ],takeaways:['Know what each indicator measures and what it does not.','Compare results with forecasts and previous revisions.','One data release rarely determines a whole trend.']},
    {id:'interest-rates-central-banks',title:'Interest rates and central-bank decisions',summary:'See how monetary policy influences borrowing, spending, currencies and asset prices.',sections:[
      ['What is a policy rate?','A central bank sets or guides short-term interest rates to pursue its legal objectives, which may include price stability and employment or financial stability depending on the country.'],
      ['Why rates change','When inflation is too high, a central bank may raise rates or signal tighter policy. When economic activity is weak or inflation too low, it may lower rates or use other supportive tools. Decisions depend on the outlook and risks.'],
      ['How policy reaches the economy','Policy rates influence money-market rates, lending and deposit rates, asset valuations, exchange rates and spending decisions. The effects take time and are not identical in every country.'],
      ['Statements and guidance','Markets study the decision, vote, statement, forecasts, press conference and future guidance. A rate decision may already be priced in, so the surprise in the message can matter more than the headline.']
    ],takeaways:['Separate the decision from the guidance about future policy.','Understand that policy effects arrive with lags.','Never treat a central-bank meeting as a guaranteed trading signal.'],resources:[{type:'official',title:'Monetary Policy',source:'Federal Reserve Education',url:'https://www.federalreserveeducation.org/about-the-fed/structure-and-functions/monetary-policy',note:'Introductory explanation of monetary policy. US Federal Reserve example.'}]},
    {id:'economic-calendar-analysis',title:'Using the economic calendar',summary:'Prepare for data releases and central-bank events without gambling on headlines.',sections:[
      ['Calendar essentials','Check the release time and timezone, country, indicator, importance, previous value, consensus forecast and actual result. Confirm daylight-saving changes and the calendar provider’s update time.'],
      ['Before the release','Identify the markets likely to be sensitive, current expectations, nearby technical levels, liquidity conditions and your maximum acceptable risk. Decide whether to stay out during the event.'],
      ['After the release','Read the full report and revisions. Compare the actual result with expectations and assess the market response after spreads and volatility normalise. A first move can reverse.'],
      ['Build a repeatable process','Keep a record of the release, expectation, result, market reaction and whether your interpretation was correct. Avoid entering just because a calendar marks an event red.']
    ],takeaways:['Always verify release time and timezone.','Volatility can widen spreads and cause slippage.','A calendar is an information tool, not a signal service.']}
  ]},
  {id:'platforms-tools',title:'Trading Platforms & Technology',label:'Use the tools',description:'Learn charting, order entry, platform connections, account security and how to practise safely.',lessons:[
    {id:'platform-basics',title:'Trading platform basics',summary:'Understand charts, symbols, watchlists, orders and account panels.',sections:[
      ['What a platform does','A trading platform displays prices and charts, sends instructions to a broker or venue, shows account information and may provide analysis tools. The broker or venue determines which products and order types are available.'],
      ['Charts and symbols','Check the exact symbol, asset, contract and data source. Similar symbols may represent different exchanges, CFD contracts or currency pairs. Candles depend on timeframe and price feed.'],
      ['Order types','Market orders seek execution promptly but may fill at a different price. Limit orders specify a maximum buy or minimum sell price and may not fill. Stop orders trigger under defined conditions and can slip in fast markets.'],
      ['Account panels','Know balance, equity, used margin, free margin, open positions, pending orders, fees and transaction history. Learn how the platform calculates unrealised profit and loss.']
    ],takeaways:['Confirm symbol and product before trading.','Know how each order type behaves in fast markets.','Check account and margin information before placing orders.'],resources:[{type:'reading',title:'TradingView Help Center',source:'TradingView',url:'https://www.tradingview.com/support/',note:'Official platform documentation for charts, indicators, alerts and account features.'}]},
    {id:'mt4-mt5-tradingview',title:'MT4, MT5 and TradingView',summary:'Learn what each platform is designed to do and how broker connections work.',sections:[
      ['MetaTrader 4 and 5','MT4 and MT5 are trading terminals commonly offered by forex and CFD brokers. MT5 supports additional features and markets depending on the broker. The broker supplies the server and available instruments.'],
      ['TradingView','TradingView provides charting, analysis, screeners and supported broker integrations. Not every broker or instrument is available for direct trading through every region or account.'],
      ['Connecting an account','Use the official app or website, select the exact broker server, and sign in using credentials created with the broker. A platform login does not replace broker verification or prove the broker is regulated.'],
      ['Protect your account','Use unique passwords and two-factor authentication where available. Never share one-time codes, remote-access sessions or trading passwords with strangers.']
    ],takeaways:['Platform providers and brokers are different businesses.','Check supported brokers, server and symbols before connecting.','Download software from official sources only.'],resources:[{type:'official',title:'MetaTrader 5 Help',source:'MetaQuotes',url:'https://www.metatrader5.com/en/terminal/help',note:'Official user guide for charts, orders, accounts and platform features.'},{type:'official',title:'TradingView Help Center',source:'TradingView',url:'https://www.tradingview.com/support/',note:'Official support documentation for charting and broker integrations.'}]},
    {id:'platform-practice-security',title:'Platform practice and account security',summary:'Build confidence with demo accounts, alerts, data feeds and safe settings.',sections:[
      ['Start in demo','Use a demo account to practise opening, modifying and closing trades, placing stops and limits, reading contract sizes and reviewing history. Demo fills may differ from live execution.'],
      ['Data and alerts','Learn whether prices are real-time or delayed, which exchange or provider supplies them, and what alert conditions mean. Alerts can fail if devices are offline or permissions are disabled.'],
      ['Test the workflow','Practise a complete sequence: analyse, calculate size, submit an order, modify protection, close, export history and reconcile costs.'],
      ['Security checklist','Enable available security controls, keep devices updated, avoid public-device sessions and check account activity. Contact support using the official provider site if you suspect compromise.']
    ],takeaways:['Demo practice builds platform familiarity but cannot reproduce all live conditions.','Understand data delays and alert limitations.','Secure your login and review account activity.']}
  ]},
  {id:'broker-practice',title:'Practical Broker Training',label:'From theory to practice',description:'A guided, neutral walkthrough of broker research, account applications, verification, platform setup, deposits and withdrawals.',lessons:[
    {id:'broker-due-diligence-lab',title:'Broker due-diligence practical checklist',summary:'Work through a repeatable process to investigate a broker before opening an account.',sections:[
      ['Identify the legal entity','Record the full company name, registration or licence number, regulator, registered address and the exact website domain. A trading brand may use different legal entities in different countries.'],
      ['Verify independently','Open the regulator’s official register yourself. Match the entity, licence status, permitted activities, website, phone and address. Check warnings and clone-firm notices. If the information does not match, stop and ask the regulator.'],
      ['Read the contract','Review the customer agreement, product disclosure, execution policy, conflicts policy, fee schedule, margin rules, negative-balance terms where applicable, complaints route and withdrawal conditions.'],
      ['Compare and document','Compare two or more providers using the same checklist. Record evidence links and the date checked. Do not rely on influencer promotions, affiliate rankings or screenshots of licences.']
    ],takeaways:['Research the legal entity, not only the brand name.','Use official regulator records independently.','Keep a dated evidence trail and walk away from unexplained mismatches.']},
    {id:'broker-account-walkthrough',title:'Account opening and verification walkthrough',summary:'Understand the usual account-opening stages before you submit personal documents.',sections:[
      ['Country and product eligibility','Check whether the broker accepts residents of your country and whether the specific product is available. Rules and protections can differ by entity, country and product.'],
      ['Application and KYC','A regulated provider may request identity, address, tax-residency, source-of-funds or suitability information. Submit documents only through the verified official portal and read the privacy terms.'],
      ['Choose account settings','Understand account currency, leverage, product type, fees, execution model, platform and whether the account is demo or live. Do not select high leverage simply because it is offered.'],
      ['Before funding','Confirm the account is in your own name, check official payment methods and fees, and understand how to close the account or make a complaint. Never pay an individual or an unofficial agent.']
    ],takeaways:['Eligibility and KYC requirements vary by country.','Never falsify identity or residency information.','Do not fund an account until you understand the agreement.']},
    {id:'broker-funding-withdrawals',title:'Deposits, withdrawals and support',summary:'Learn how to test payment routes and spot withdrawal warning signs.',sections:[
      ['Payment method checks','Use only payment methods listed in the broker’s official portal and permitted in your country. Confirm the recipient name and whether third-party payments are prohibited.'],
      ['Understand fees and timing','Read minimums, maximums, processing windows, currency conversion charges, bank or mobile-money fees and any documented withdrawal conditions.'],
      ['Small test and records','If you decide to proceed, consider a small amount you can afford to lose and test the withdrawal route. Keep confirmations, statements and support reference numbers. A successful small withdrawal does not guarantee future safety.'],
      ['Warning signs','Requests for extra “tax”, release or verification payments to personal wallets, pressure to deposit more to unlock funds, remote-access demands and refusal to explain delays are serious red flags. Verify complaints routes independently.']
    ],takeaways:['A broker should explain payment terms clearly before funding.','Never send extra money to unlock a withdrawal.','Keep records and use verified support channels.']}
  ]},
  {id:'strategy-development',title:'Trading Strategies & Analysis',label:'Build a method',description:'Learn price action, support and resistance, trends, indicators, multi-timeframe analysis and how to test a strategy.',lessons:[
    {id:'price-action-levels',title:'Price action, support and resistance',summary:'Read price movement and important zones without treating chart patterns as certainty.',sections:[
      ['Price action','Price action is the study of price movement on a chart. Candles summarise open, high, low and close for a chosen period. A candle is not a complete record of all orders or market participants.'],
      ['Support and resistance','Support and resistance are areas where price has previously reacted or where traders may pay attention. They are zones, not guaranteed barriers. A level can break, fail or change role.'],
      ['Trend and range','An uptrend often forms higher swing highs and higher swing lows; a downtrend often forms lower highs and lower lows. A range has repeated reactions between boundaries. Markets can transition between conditions.'],
      ['Build a setup','Define the market condition, level or structure, entry trigger, invalidation point, stop, target and conditions for no trade. Use consistent rules so results can be evaluated.']
    ],takeaways:['Treat levels as zones and scenarios, not promises.','Identify market condition before choosing a setup.','Define invalidation before entry.']},
    {id:'indicators-confluence',title:'Indicators and multi-timeframe analysis',summary:'Use indicators as tools derived from price or volume, not as prediction machines.',sections:[
      ['Moving averages','Moving averages smooth past prices and can help describe direction or dynamic reference areas. They lag because they use historical data.'],
      ['RSI and MACD','RSI measures recent price momentum on a bounded scale. MACD compares moving averages. Neither indicator independently tells you when a market must reverse.'],
      ['Confluence','Confluence means several independent pieces of evidence support a scenario, such as structure, a level and a momentum condition. Adding many correlated indicators can create the illusion of confirmation.'],
      ['Timeframes','A higher timeframe can provide context while a lower timeframe helps define execution. The same instrument can look bullish on one timeframe and bearish on another.']
    ],takeaways:['Understand how an indicator is calculated.','Avoid stacking many indicators that say the same thing.','Write down which timeframe controls context and which controls entry.']},
    {id:'strategy-testing',title:'Create, backtest and improve a strategy',summary:'Turn an idea into rules that can be tested and reviewed.',sections:[
      ['Write objective rules','Specify instruments, sessions, timeframe, setup, entry, stop, exit, risk, filters and when not to trade. Rules should be clear enough that another person could follow them.'],
      ['Backtest carefully','Use historical data with realistic spread, commissions, swaps, slippage and trading hours. Avoid look-ahead bias and repeatedly changing rules to fit past data.'],
      ['Measure results','Review expectancy, average win and loss, win rate, maximum drawdown, number of trades, consecutive losses and performance across different market conditions. A small sample can be misleading.'],
      ['Forward test','Practise the unchanged rules in demo or with minimal risk. Record every qualifying setup, including missed and losing trades, then compare live-like results with the backtest.']
    ],takeaways:['A strategy needs written rules and enough observations.','Include costs and execution assumptions.','Past performance does not guarantee future results.']}
  ]},
  {id:'professional-growth',title:'Professional Development & Trading Career',label:'Grow professionally',description:'Build trading discipline, record keeping, realistic career expectations and a professional development plan.',lessons:[
    {id:'trading-psychology',title:'Psychology, discipline and decision-making',summary:'Understand common behavioural traps and create routines that protect decision quality.',sections:[
      ['Common biases','Fear of missing out, revenge trading, overconfidence, loss aversion and confirmation bias can distort decisions. Naming a bias does not remove it; rules and review help manage it.'],
      ['Process over outcome','A good decision can lose and a poor decision can win. Review whether you followed the plan, not only whether the trade made money.'],
      ['Trading routine','Prepare before the session, define risk limits, take planned breaks and stop when emotional or technical conditions invalidate your process.'],
      ['Personal boundaries','Do not trade borrowed money or funds needed for living costs. Set a maximum loss and respect it. Seek support if trading begins to harm sleep, relationships or finances.']
    ],takeaways:['Judge decisions by process as well as outcome.','Predefine stop conditions and daily risk limits.','Protect essential money and wellbeing.']},
    {id:'journaling-performance',title:'Journaling and professional performance review',summary:'Use evidence to understand strengths, weaknesses and whether a method has an edge.',sections:[
      ['What to record','Log date, instrument, session, setup, entry, stop, target, size, planned risk, result, costs, screenshots and notes about execution. Avoid recording only successful trades.'],
      ['Useful metrics','Track net profit and loss, average win/loss, win rate, expectancy, drawdown, risk per trade, rule adherence and results by setup or market condition.'],
      ['Review cycle','Review weekly for execution issues and monthly or quarterly for larger patterns. Keep sample sizes visible and avoid drawing conclusions from a handful of trades.'],
      ['Improvement plan','Choose one measurable behaviour to improve, define how it will be measured and review it after a fixed sample. Change one major variable at a time where possible.']
    ],takeaways:['Complete and honest records are more valuable than impressive screenshots.','Separate strategy performance from execution mistakes.','Use enough data before changing a system.']},
    {id:'trading-career-paths',title:'Trading careers and realistic pathways',summary:'Explore different roles around financial markets and the skills they require.',sections:[
      ['Different careers','Market-related careers include execution, research, risk, compliance, operations, sales, portfolio analysis, data and software engineering. Professional trading is only one path.'],
      ['Skills and qualifications','Roles may require mathematics, economics, programming, communication, licences or formal qualifications depending on employer and country. Build transferable skills and verify job requirements.'],
      ['Independent trading reality','Independent trading income is uncertain. Costs, taxes, capital, drawdowns and periods without profits must be planned for. Do not assume a course, signal group or funded challenge creates a stable salary.'],
      ['Build a development plan','Set learning goals, practise with simulated tools, keep a portfolio of research or projects, seek credible feedback and learn local legal and tax requirements before offering financial services.']
    ],takeaways:['There are many market careers beyond speculative trading.','Professional requirements vary by role and jurisdiction.','Treat independent trading income as uncertain, not guaranteed.']}
  ]},
  {id:'safety-regulation',title:'Safety, Regulation & Financial Protection',label:'Stay safe',description:'Learn fraud prevention, regulation, client protections, responsible risk, record keeping and the importance of local laws.',lessons:[
    {id:'scams-fraud-protection',title:'Trading scams and fraud prevention',summary:'Recognise common scams and learn how to verify claims before sending money.',sections:[
      ['Common scam patterns','Warning signs include guaranteed returns, pressure to act immediately, fake account managers, copied websites, fabricated licences, manipulated screenshots and requests to pay personal wallets.'],
      ['Impersonation and social engineering','Scammers may impersonate brokers, regulators, celebrities or support staff. They may ask for passwords, one-time codes, remote access or extra fees to release funds. Genuine support should not need your password or OTP.'],
      ['Verify before trusting','Check the exact legal entity and website with the regulator independently. Use official contact details, search warning lists and verify app publishers. Do not rely on links sent by promoters.'],
      ['If something goes wrong','Stop sending money, preserve messages and transaction records, contact your bank or payment provider promptly, notify the relevant regulator or law-enforcement body and secure compromised accounts. Recovery is not guaranteed.']
    ],takeaways:['Guaranteed returns are a major warning sign.','Never share passwords, OTPs or remote device access.','Act quickly and preserve evidence if you suspect fraud.']},
    {id:'regulation-client-protection',title:'Regulation, licensing and client protection',summary:'Understand what regulation can do, what it cannot do and why location matters.',sections:[
      ['What regulators do','Financial regulators may authorise firms, set conduct rules, supervise activities, investigate misconduct and issue warnings. Their powers and responsibilities are defined by local law.'],
      ['Authorisation is specific','A licence may cover a particular legal entity, activity, product and jurisdiction. A group’s licence in one country does not automatically authorise every affiliate or product everywhere.'],
      ['Client protections','Segregation, compensation schemes, negative-balance protections, ombudsman services and dispute routes vary. Some products or clients may be excluded. These protections do not prevent ordinary market losses.'],
      ['Check local rules','Before using a provider, verify the rules that apply where you live and the legal entity serving you. If uncertain, contact the regulator or a qualified local professional.']
    ],takeaways:['Regulation is jurisdiction- and product-specific.','A licence does not guarantee profits or remove market risk.','Verify the exact entity serving your account.'],resources:[{type:'official',title:'Capital Markets Regulation',source:'Reserve Bank of Malawi',url:'https://www.rbm.mw/FinancialSectorRegulation/CaptialMarketsRegulation/',note:'Malawi regulator information; check current official guidance and registers.'}]},
    {id:'risk-records-tax',title:'Responsible risk, records and tax awareness',summary:'Protect yourself by understanding risk limits, documentation and local tax responsibilities.',sections:[
      ['Risk is more than stop loss','Consider leverage, gaps, slippage, liquidity, counterparty failure, platform outages, currency conversion and the possibility of losing more than expected under some products.'],
      ['Responsible limits','Use position sizing based on a predefined risk amount, avoid concentration, understand margin close-out rules and never risk essential living money. A stop order may not guarantee the exact exit price.'],
      ['Keep records','Retain statements, deposits, withdrawals, fees, trade history, correspondence and tax documents. Accurate records help with disputes, budgeting and reporting.'],
      ['Tax and legal awareness','Tax treatment of trading, investments, foreign income and crypto differs by country and personal circumstances. This course is general education, not legal or tax advice; check current local rules with the relevant authority or a qualified adviser.']
    ],takeaways:['Understand product-specific loss and margin risks.','Keep complete financial records.','Check tax and legal obligations in your own jurisdiction.']}
  ]}

]

export default function Academy() {
  const [industryCourseId, setIndustryCourseId] = useState(null)
  const [industryLessonId, setIndustryLessonId] = useState(null)
  const [courseSearch, setCourseSearch] = useState('')
  const [completed, setCompleted] = useState(() => {
    try { return JSON.parse(localStorage.getItem('yujay-academy-completed-v1') || '[]') } catch { return [] }
  })

  const completionKey = (courseId, lessonId) => `${courseId}::${lessonId}`
  const isLessonComplete = (courseId, lessonId) =>
    completed.includes(completionKey(courseId, lessonId)) || completed.includes(lessonId)

  const industryCourse = industryCourses.find(item => item.id === industryCourseId)
  const courseLessons = industryCourse?.lessons || []
  const activeLesson = courseLessons.find(item => item.id === industryLessonId) || courseLessons[0] || null
  const activeLessonIndex = activeLesson ? courseLessons.findIndex(item => item.id === activeLesson.id) : -1
  const totalLessons = industryCourses.reduce((sum, item) => sum + item.lessons.length, 0)
  const completedTotal = industryCourses.reduce((sum, course) => sum + course.lessons.filter(lesson => isLessonComplete(course.id, lesson.id)).length, 0)
  const completionPercent = totalLessons ? Math.round((completedTotal / totalLessons) * 100) : 0
  const filteredCourses = industryCourses.filter(course => `${course.title} ${course.label} ${course.description}`.toLowerCase().includes(courseSearch.toLowerCase().trim()))
  const recentCompleted = industryCourses.flatMap(course => course.lessons.filter(lesson => isLessonComplete(course.id, lesson.id)).map(lesson => ({ course, lesson }))).slice(-4).reverse()
  const openCourse = course => {
    setIndustryCourseId(course.id)
    setIndustryLessonId(course.lessons[0]?.id || null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const changeLesson = nextId => setIndustryLessonId(nextId)
  const toggleComplete = lesson => {
    const key = completionKey(industryCourse.id, lesson.id)
    const alreadyComplete = isLessonComplete(industryCourse.id, lesson.id)
    const next = alreadyComplete
      ? completed.filter(id => id !== key && id !== lesson.id)
      : [...completed, key]
    setCompleted(next)
    try { localStorage.setItem('yujay-academy-completed-v1', JSON.stringify(next)) } catch { /* Progress remains available for this session. */ }
  }

  return <section className="panel academy-panel">
    {!industryCourse ? <div className="academy-dashboard">
      <header className="academy-dashboard-top"><div><span className="eyebrow">YUJAY NEXUS / LEARNING</span><h2>Nexus Academy</h2><p>Build your market knowledge. One focused lesson at a time.</p></div><div className="academy-dashboard-stat"><strong>{completedTotal}<small> / {totalLessons}</small></strong><span>lessons completed</span></div></header>
      <section className="academy-study-hero">
        <div className="academy-study-hero-copy"><span className="eyebrow">YOUR STUDY PARTNER, ALWAYS</span><h3>Learn the markets.<br/>Understand every move.</h3><p>Explore trading, global markets, economic forces and the skills behind responsible decision-making.</p>
          <label className="academy-course-search"><BookOpen size={17}/><input aria-label="Search learning subjects" placeholder="Search a subject or topic..." value={courseSearch} onChange={event=>setCourseSearch(event.target.value)}/><span>{filteredCourses.length}</span></label>
        </div><div className="academy-study-hero-art" aria-hidden="true"><div className="academy-hero-book"><span>YUJAY</span><b>MARKET<br/>STUDIES</b><small>LEARN · PRACTISE · GROW</small></div><div className="academy-hero-orbit"></div></div>
      </section>
      <div className="academy-dashboard-columns">
        <main className="academy-dashboard-main">
          <section className="academy-dashboard-section">
            <div className="academy-section-heading"><div><span className="eyebrow">START EXPLORING</span><h3>Popular subjects</h3><p>Choose a subject and continue into its full course.</p></div><span>{filteredCourses.length} subjects</span></div>
            <div className="academy-course-grid academy-subject-grid" aria-label="Market education courses">
              {filteredCourses.map((course,index)=><button key={course.id} type="button" onClick={()=>openCourse(course)} className={'academy-subject-card academy-subject-tone-'+(index%6)}><span className="academy-subject-symbol">{['◈','⌁','◉','◇','▤','◎'][index%6]}</span><b>{course.title}</b><small>{course.lessons.length} lessons <span>Explore subject <ChevronRight size={13}/></span></small></button>)}
            </div>
            {filteredCourses.length===0 && <div className="academy-no-results">No subjects match “{courseSearch}”. Try another search.</div>}
          </section>
          <section className="academy-dashboard-section academy-tools-section">
            <div className="academy-section-heading"><div><span className="eyebrow">YOUR LEARNING SPACE</span><h3>Study tools</h3><p>Everything in one place to help you learn consistently.</p></div></div>
            <div className="academy-study-tools">
              <button type="button" onClick={()=>industryCourses[0] && openCourse(industryCourses[0])}><span>01</span><b>Study notes</b><small>Read structured explanations and key points.</small><em>Open lessons <ChevronRight size={13}/></em></button>
              <button type="button" onClick={()=>industryCourses.find(course=>course.lessons.some(lesson=>lesson.videos?.length)) && openCourse(industryCourses.find(course=>course.lessons.some(lesson=>lesson.videos?.length)))}><span>02</span><b>Video learning</b><small>Watch topic-based lessons and practical walkthroughs.</small><em>Explore videos <ChevronRight size={13}/></em></button>
              <button type="button" onClick={()=>industryCourses.find(course=>course.lessons.some(lesson=>lesson.sections?.length)) && openCourse(industryCourses.find(course=>course.lessons.some(lesson=>lesson.sections?.length)))}><span>03</span><b>Visual guides</b><small>Understand market ideas through diagrams.</small><em>View diagrams <ChevronRight size={13}/></em></button>
            </div>
          </section>
          <section className="academy-dashboard-section">
            <div className="academy-section-heading"><div><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h3>Your subjects</h3><p>Progress across your learning library.</p></div></div>
            <div className="academy-your-subjects">{industryCourses.slice(0,4).map(course=>{const done=course.lessons.filter(lesson=>isLessonComplete(course.id,lesson.id)).length;const pct=course.lessons.length?Math.round(done/course.lessons.length*100):0;return <button type="button" key={course.id} onClick={()=>openCourse(course)}><span>{course.label}</span><b>{course.title}</b><small>{done} of {course.lessons.length} lessons</small><i><em style={{width:pct+'%'}}/></i></button>})}</div>
          </section>
          <section className="academy-dashboard-section academy-activity-section"><div className="academy-section-heading"><div><span className="eyebrow">KEEP BUILDING MOMENTUM</span><h3>Recent activity</h3></div></div>
            {recentCompleted.length ? recentCompleted.map(({course,lesson})=><button type="button" key={course.id+'-'+lesson.id} onClick={()=>{openCourse(course);setIndustryLessonId(lesson.id)}}><CheckCircle2 size={16}/><span><b>{lesson.title}</b><small>{course.title} · Completed</small></span><ChevronRight size={15}/></button>) : <p className="academy-activity-empty">Your completed lessons will appear here as you study.</p>}
          </section>
        </main>
        <aside className="academy-dashboard-aside">
          <section className="academy-focus-card"><span className="eyebrow">YOUR PROGRESS</span><h3>Learning journey</h3><div className="academy-progress-ring" style={{'--progress':completionPercent+'%'}}><div><strong>{completionPercent}%</strong><small>complete</small></div></div><p>{completedTotal} of {totalLessons} lessons completed across {industryCourses.length} courses.</p><div className="academy-focus-bar"><i style={{width:completionPercent+'%'}}/></div></section>
          <section className="academy-focus-card academy-quote-card"><span className="eyebrow">A NOTE TO REMEMBER</span><blockquote>Consistency today creates opportunities tomorrow.</blockquote><small>YUJAY NEXUS ACADEMY</small></section>
          <section className="academy-focus-card academy-continue-card"><span className="eyebrow">READY WHEN YOU ARE</span><h3>Make your next move</h3><p>Choose a subject, study a lesson and mark it complete when you're ready.</p><button type="button" onClick={()=>openCourse(industryCourses[0])}>Start learning <ChevronRight size={14}/></button></section>
        </aside>
      </div>
      <div className="academy-footer"><GraduationCap size={18}/><span>Your lesson progress is saved on this device. Learning content is educational and does not promise trading results.</span></div>
    </div> : <>
      <div className="academy-course-page-heading">
        <button type="button" className="academy-back-button" onClick={()=>{setIndustryCourseId(null);setIndustryLessonId(null)}}><ArrowLeft size={16}/> All courses</button>
        <span className="eyebrow">YUJAY / {industryCourse.label.toUpperCase()} COURSE</span>
        <h2>{industryCourse.title}</h2>
        <p>{industryCourse.description}</p>
      </div>

      <div className="academy-level-intro"><div><span className="eyebrow">YOUR LEARNING PATH</span><h3>Study each topic in order</h3><p>Move through the lessons at your own pace. Each explanation includes its own visual guide.</p></div><div className="academy-progress"><strong>{industryCourse.lessons.filter(item=>isLessonComplete(industryCourse.id,item.id)).length}/{industryCourse.lessons.length}</strong><span>course lessons completed</span></div></div>

      {activeLesson ? <>
        <div className="academy-book-layout">
          <aside className="academy-book-toc" aria-label="Course table of contents">
            <div className="academy-book-toc-heading">
              <span>CONTENTS</span>
              <strong>{industryCourse.title}</strong>
              <small>{courseLessons.length} lessons · {industryCourse.lessons.filter(item=>isLessonComplete(industryCourse.id,item.id)).length} completed</small>
            </div>
            <nav>
              {courseLessons.map((item,index)=><button key={item.id} type="button" className={item.id===activeLesson.id?'active':''} onClick={()=>changeLesson(item.id)}>
                <span>{String(index+1).padStart(2,'0')}</span>
                <b>{item.title}</b>
                {isLessonComplete(industryCourse.id,item.id) && <CheckCircle2 size={14}/>}
              </button>)}
            </nav>
            <div className="academy-book-toc-note">Read at your own pace. Your completed chapters are marked here.</div>
          </aside>
          <div className="academy-book-main">
        <div className="academy-topic-picker">
          <label htmlFor="academy-topic-select"><BookOpen size={16}/> Choose a lesson</label>
          <select id="academy-topic-select" value={activeLesson.id} onChange={event=>changeLesson(event.target.value)}>
            {courseLessons.map((item,index)=><option key={item.id} value={item.id}>Lesson {String(index+1).padStart(2,'0')} — {item.title}</option>)}
          </select>
          <small>{courseLessons.length} lessons in this course. Select any lesson to study it.</small>
        </div>

        <article className="academy-lesson academy-course-lesson" id="academy-industry-detail" key={activeLesson.id}>
          <div className="academy-book-running-head"><span>YUJAY NEXUS ACADEMY</span><span>CHAPTER {String(activeLessonIndex+1).padStart(2,'0')}</span></div>
          <div className="academy-lesson-top"><span className="eyebrow">LESSON {String(activeLessonIndex+1).padStart(2,'0')} / {industryCourse.title.toUpperCase()}</span><span className="academy-duration">Written lesson</span></div>
          <h3>{activeLesson.title}</h3>
          <p className="academy-summary">{activeLesson.summary}</p>
          <div className="academy-visual-guide academy-course-diagram">
            <div className="academy-visual-heading"><BookOpen size={17}/><div><b>How to approach this topic</b><span>A simple learning framework</span></div></div>
            <div className="academy-concept-flow"><div><b>Learn</b><small>Understand the idea</small></div><span>→</span><div><b>Connect</b><small>Relate it to the market</small></div><span>→</span><div><b>Apply</b><small>Practise and review risk</small></div></div>
            <small>Use this sequence as you work through the explanations below.</small>
          </div>
          <div className="academy-reading">{activeLesson.sections.map(([heading,body],index)=><details className="academy-explanation academy-topic-accordion" key={heading} open={index===0}><summary><span className="academy-topic-number">{String(index+1).padStart(2,'0')}</span><h4>{heading}</h4><ChevronRight size={17}/></summary><div className="academy-explanation-body"><p>{body}</p><AcademySectionDiagram lessonTitle={activeLesson.title} heading={heading} body={body} index={index}/></div></details>)}</div>
          <AcademyVisualGuide guide={visualGuides[activeLesson.id]}/>
          <div className="academy-video-searches">
            <div className="academy-resources-heading"><div><span className="eyebrow">WATCH & LEARN</span><h4>Two video lessons for this topic</h4><p>Open topic-matched YouTube results. Existing embedded videos and trusted resources are kept below.</p></div><span className="academy-resource-count">2 video searches</span></div>
            <div className="academy-video-search-grid">
              <a className="academy-video-search-card" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(industryCourse.title+' '+activeLesson.title+' explained tutorial')}`} target="_blank" rel="noreferrer"><PlayCircle size={22}/><span><b>Video 1 · Topic walkthrough</b><small>Find a clear explanation of {activeLesson.title} on YouTube.</small></span><ChevronRight size={16}/></a>
              <a className="academy-video-search-card" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(industryCourse.title+' '+activeLesson.title+' practical example chart lesson')}`} target="_blank" rel="noreferrer"><PlayCircle size={22}/><span><b>Video 2 · Practical example</b><small>Find a visual demonstration and practical example for this lesson.</small></span><ChevronRight size={16}/></a>
            </div>
          </div>
          {activeLesson.videos?.length>0 && <div className="academy-videos">{activeLesson.videos.map(video=><div className="academy-video-card" key={video.id}><div className="academy-video-heading"><PlayCircle size={18}/><div><b>{video.title}</b><small>{video.channel} · Embedded YouTube player</small></div></div><div className="academy-video-frame"><iframe src={'https://www.youtube-nocookie.com/embed/'+video.id+'?rel=0&playsinline=1&modestbranding=1'} title={video.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div><p>{video.note}</p></div>)}</div>}
          <div className="academy-book-page-number">YUJAY NEXUS ACADEMY · {String(activeLessonIndex+1).padStart(2,'0')}</div>
          <div className="academy-takeaways"><b>Key points to remember</b><ul>{activeLesson.takeaways.map(item=><li key={item}>{item}</li>)}</ul></div>
          {activeLesson.resources?.length>0 && <section className="academy-resources">
            <div className="academy-resources-heading"><div><span className="eyebrow">GO FURTHER</span><h4>Learning resources & references</h4><p>Explore trusted external materials to understand this topic in more depth.</p></div><span className="academy-resource-count">{activeLesson.resources.length} resources</span></div>
            {activeLesson.resources.map(resource=><div className="academy-resource-card" key={resource.title}>
              <div className="academy-resource-meta"><span>{resource.type==='video'?'VIDEO':resource.type==='official'?'OFFICIAL REFERENCE':'FURTHER READING'}</span><small>{resource.source}</small></div>
              <b>{resource.title}</b><p>{resource.note}</p>
              {resource.videoId && <div className="academy-resource-video"><iframe src={'https://www.youtube-nocookie.com/embed/'+resource.videoId+'?rel=0&playsinline=1'} title={resource.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/><a href={resource.url} target="_blank" rel="noreferrer">If the player does not load, watch on YouTube</a></div>}
              {!resource.videoId && <a className="academy-resource-link" href={resource.url} target="_blank" rel="noreferrer">Open learning resource ↗</a>}
            </div>)}
          </section>}
          <button type="button" className={'academy-complete-button '+(isLessonComplete(industryCourse.id,activeLesson.id)?'completed':'')} onClick={()=>toggleComplete(activeLesson)}>{isLessonComplete(industryCourse.id,activeLesson.id)?<><CheckCircle2 size={17}/> Mark lesson as not completed</>:<><CheckCircle2 size={17}/> Mark lesson as completed</>}</button>
        </article>
        <div className="academy-lesson-switcher">
          <button type="button" disabled={activeLessonIndex===0} onClick={()=>setIndustryLessonId(courseLessons[activeLessonIndex-1].id)}>Previous lesson</button>
          <button type="button" disabled={activeLessonIndex===courseLessons.length-1} onClick={()=>setIndustryLessonId(courseLessons[activeLessonIndex+1].id)}>Next lesson <ChevronRight size={14}/></button>
        </div>
          </div>
        </div>
      </> : <div className="academy-empty-phase"><BookOpen size={22}/><b>Lessons are being prepared</b><p>Please check back as this course is expanded.</p></div>}
      <div className="academy-footer"><GraduationCap size={18}/><span>Progress is saved in this browser on this device. Account-wide progress sync can be added separately.</span></div>
      <p className="disclaimer"><ShieldCheck size={16}/> Education only, not financial advice. No indicator, pattern or strategy guarantees a profitable outcome. Trading leveraged products involves substantial risk.</p>
    </>}
  </section>
}
