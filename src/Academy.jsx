import { useMemo, useState } from 'react'
import { BookOpen, CheckCircle2, ChevronRight, GraduationCap, PlayCircle, ShieldCheck } from 'lucide-react'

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

export default function Academy() {
  const [levelId, setLevelId] = useState('beginner')
  const [lessonId, setLessonId] = useState('candlesticks')
  const level = levels.find(item => item.id === levelId) || levels[0]
  const lesson = useMemo(() => level.lessons.find(item => item.id === lessonId) || level.lessons[0], [level, lessonId])
  const [completed, setCompleted] = useState(() => {
    try { return JSON.parse(localStorage.getItem('yujay-academy-completed-v1') || '[]') } catch { return [] }
  })
  const chooseLevel = next => { setLevelId(next.id); setLessonId(next.lessons[0].id) }
  const chooseLesson = id => {
    setLessonId(id)
    requestAnimationFrame(() => document.getElementById('academy-lesson-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const toggleComplete = () => {
    const next = completed.includes(lesson.id) ? completed.filter(id => id !== lesson.id) : [...completed, lesson.id]
    setCompleted(next)
    try { localStorage.setItem('yujay-academy-completed-v1', JSON.stringify(next)) } catch { /* Progress remains available for this session. */ }
  }
  return <section className="panel academy-panel">
    <span className="eyebrow">YUJAY LEARNING / TRADING EDUCATION</span>
    <h2>Nexus Academy</h2>
    <p className="muted">A structured learning path from market basics to strategy testing, execution and performance review. Learn at your own pace.</p>
    <div className="academy-level-tabs" role="tablist" aria-label="Academy learning levels">
      {levels.map(item => <button key={item.id} type="button" role="tab" aria-selected={levelId === item.id} className={levelId === item.id ? 'active' : ''} onClick={() => chooseLevel(item)}><span>{item.label}</span><small>{item.lessons.length} lessons</small></button>)}
    </div>
    <div className="academy-level-intro"><div><span className="eyebrow">{level.label.toUpperCase()} LEVEL</span><h3>{level.subtitle}</h3><p>{level.description}</p></div><div className="academy-progress"><strong>{level.lessons.filter(item => completed.includes(item.id)).length}/{level.lessons.length}</strong><span>lessons completed</span></div></div>
    <div className="academy-layout">
      <nav className="academy-topic-nav" aria-label={level.label + ' topics'}>
        <div className="academy-nav-title"><BookOpen size={16} /> Course topics</div>
        {level.lessons.map((item, index) => <button key={item.id} type="button" className={lesson.id === item.id ? 'selected' : ''} onClick={() => chooseLesson(item.id)}><span className="academy-topic-number">{String(index + 1).padStart(2, '0')}</span><span className="academy-topic-name">{item.title}</span>{completed.includes(item.id) ? <CheckCircle2 size={16} className="academy-done-icon" /> : <ChevronRight size={15} />}</button>)}
      </nav>
      <article className="academy-lesson" id="academy-lesson-detail" key={lesson.id}>
        <div className="academy-lesson-top"><span className="eyebrow">{level.label.toUpperCase()} / LESSON {String(level.lessons.findIndex(item => item.id === lesson.id) + 1).padStart(2, '0')}</span><span className="academy-duration">{lesson.duration}</span></div>
        <h3>{lesson.title}</h3><p className="academy-summary">{lesson.summary}</p>
        <AcademyVisualGuide guide={visualGuides[lesson.id]} />
        {lesson.videos.length > 0 && <div className="academy-videos">{lesson.videos.map(video => <div className="academy-video-card" key={video.id}><div className="academy-video-heading"><PlayCircle size={18} /><div><b>{video.title}</b><small>{video.channel} · Embedded YouTube player</small></div></div><div className="academy-video-frame"><iframe src={'https://www.youtube-nocookie.com/embed/' + video.id + '?rel=0&playsinline=1&modestbranding=1'} title={video.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div><p>{video.note}</p></div>)}</div>}
        <div className="academy-reading">{lesson.sections.map(([heading, body], index) => <section key={heading}><h4>{index + 1}. {heading}</h4><p>{body}</p></section>)}</div>
        <div className="academy-takeaways"><b>Key points to remember</b><ul>{lesson.takeaways.map(item => <li key={item}>{item}</li>)}</ul></div>
        <button type="button" className={'academy-complete-button ' + (completed.includes(lesson.id) ? 'completed' : '')} onClick={toggleComplete}>{completed.includes(lesson.id) ? <><CheckCircle2 size={17} /> Mark as not completed</> : <><CheckCircle2 size={17} /> Mark lesson as completed</>}</button>
      </article>
    </div>
    <div className="academy-footer"><GraduationCap size={18} /><span>Your progress is saved in this browser on this device. Account-wide progress sync can be added separately.</span></div>
    <p className="disclaimer"><ShieldCheck size={16} /> Education only, not financial advice. No indicator, pattern or strategy guarantees a profitable outcome. Trading leveraged products involves substantial risk. Video playback is provided by YouTube’s embedded player; some videos may be unavailable if the creator or YouTube restricts embedding.</p>
  </section>
}
