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


const industryCourses = [
  { id: 'foundations', title: 'Markets & Money', label: 'Start here', description: 'Understand what a market is, where prices and money come from, and who participates.',
    lessons: [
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
]

export default function Academy() {
  const [industryCourseId, setIndustryCourseId] = useState('foundations')
  const [industryLessonId, setIndustryLessonId] = useState('market-ecosystem')
  const industryCourse = industryCourses.find(item => item.id === industryCourseId) || industryCourses[0]
  const industryLesson = industryCourse.lessons.find(item => item.id === industryLessonId) || industryCourse.lessons[0]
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
    <section className="academy-curriculum">
      <div className="academy-curriculum-heading"><div><span className="eyebrow">COMPLETE MARKET EDUCATION</span><h3>Explore the trading industry</h3><p>Choose a course to understand the markets, the institutions behind them and how traders access them.</p></div><span className="academy-course-count">{industryCourses.length} courses · {industryCourses.reduce((sum,item)=>sum+item.lessons.length,0)} lessons</span></div>
      <div className="academy-course-grid" role="tablist" aria-label="Market education courses">
        {industryCourses.map(course=><button key={course.id} type="button" role="tab" aria-selected={industryCourseId===course.id} className={industryCourseId===course.id?'active':''} onClick={()=>{setIndustryCourseId(course.id);setIndustryLessonId(course.lessons[0].id)}}><span>{course.label}</span><b>{course.title}</b><small>{course.lessons.length} lessons</small></button>)}
      </div>
      <div className="academy-course-description"><div><span className="eyebrow">{industryCourse.title.toUpperCase()}</span><p>{industryCourse.description}</p></div></div>
      <div className="academy-layout academy-industry-layout">
        <nav className="academy-topic-nav" aria-label={industryCourse.title + ' lessons'}>
          <div className="academy-nav-title"><BookOpen size={16}/> Course lessons</div>
          {industryCourse.lessons.map((item,index)=><button key={item.id} type="button" className={industryLesson.id===item.id?'selected':''} onClick={()=>{setIndustryLessonId(item.id);requestAnimationFrame(()=>document.getElementById('academy-industry-detail')?.scrollIntoView({behavior:'smooth',block:'start'}))}}><span className="academy-topic-number">{String(index+1).padStart(2,'0')}</span><span className="academy-topic-name">{item.title}</span><ChevronRight size={15}/></button>)}
        </nav>
        <article className="academy-lesson" id="academy-industry-detail" key={industryLesson.id}>
          <div className="academy-lesson-top"><span className="eyebrow">MARKET EDUCATION / LESSON {String(industryCourse.lessons.findIndex(item=>item.id===industryLesson.id)+1).padStart(2,'0')}</span><span className="academy-duration">Written course</span></div>
          <h3>{industryLesson.title}</h3><p className="academy-summary">{industryLesson.summary}</p>
          <div className="academy-reading">{industryLesson.sections.map(([heading,body],index)=><section key={heading}><h4>{index+1}. {heading}</h4><p>{body}</p></section>)}</div>
          <div className="academy-takeaways"><b>Key points to remember</b><ul>{industryLesson.takeaways.map(item=><li key={item}>{item}</li>)}</ul></div>
          {industryLesson.resources?.length > 0 && <section className="academy-resources">
            <div className="academy-resources-heading"><div><span className="eyebrow">GO FURTHER</span><h4>Learning resources & references</h4><p>Explore trusted external materials to understand this topic in more depth.</p></div><span className="academy-resource-count">{industryLesson.resources.length} resources</span></div>
            {industryLesson.resources.map(resource=><div className="academy-resource-card" key={resource.title}>
              <div className="academy-resource-meta"><span>{resource.type==='video'?'VIDEO':resource.type==='official'?'OFFICIAL REFERENCE':'FURTHER READING'}</span><small>{resource.source}</small></div>
              <b>{resource.title}</b><p>{resource.note}</p>
              {resource.videoId && <div className="academy-resource-video"><iframe src={'https://www.youtube-nocookie.com/embed/'+resource.videoId+'?rel=0&playsinline=1'} title={resource.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/><a href={resource.url} target="_blank" rel="noreferrer">If the player does not load, watch on YouTube</a></div>}
              {!resource.videoId && <a className="academy-resource-link" href={resource.url} target="_blank" rel="noreferrer">Open learning resource ↗</a>}
            </div>)}
          </section>}

        </article>
      </div>
    </section>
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
