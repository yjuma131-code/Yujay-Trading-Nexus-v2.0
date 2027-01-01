// Extracted educational curriculum data preserved from the original Academy.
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

export const curriculum = [
  { id:'foundations', title:'Trading foundations', level:'FOUNDATION', lessons:[
    ['How financial markets work','Understand participants, instruments, exchanges, brokers and why prices change.'],
    ['Forex market essentials','Currency pairs, base and quote currencies, pips, lots, spreads and sessions.'],
    ['Understanding orders','Market, limit, stop, stop-loss and take-profit orders, plus execution risks.'],
    ['Reading a price chart','Price, time, scale, candles, volume and the difference between observation and prediction.']
  ]},
  { id:'candles', title:'Candlestick mastery', level:'FOUNDATION', lessons:[
    ['Anatomy of a candlestick','Open, high, low, close, real body, upper wick and lower wick.'],
    ['Single-candle formations','Doji, spinning top, hammer, hanging man, shooting star and inverted hammer.'],
    ['Two-candle formations','Bullish and bearish engulfing, harami, piercing line and dark cloud cover.'],
    ['Three-candle formations','Morning star, evening star, three white soldiers and three black crows.'],
    ['Context and confirmation','Location, trend, timeframe, candle close, invalidation and false signals.']
  ]},
  { id:'structure', title:'Market structure & price action', level:'CORE', lessons:[
    ['Trends, swings and ranges','Higher highs, higher lows, lower highs, lower lows and consolidation.'],
    ['Support and resistance','Zones, repeated reactions, role reversal, breakouts and retests.'],
    ['Trendlines and channels','Consistent swing selection, channel boundaries and failed breaks.'],
    ['Supply, demand and imbalance','Areas of strong movement, revisit behaviour and limits of interpretation.'],
    ['Liquidity concepts','Equal highs and lows, stop clusters, sweeps and the risk of hindsight bias.']
  ]},
  { id:'patterns', title:'Chart patterns', level:'CORE', lessons:[
    ['Double tops and bottoms','Structure, neckline, confirmation and measured-move limitations.'],
    ['Head and shoulders','Shoulders, head, neckline, inverse formation and failure cases.'],
    ['Triangles and wedges','Ascending, descending, symmetrical triangles, rising and falling wedges.'],
    ['Flags, pennants and rectangles','Consolidation structures, continuation hypotheses and invalidation.']
  ]},
  { id:'indicators', title:'Indicators & tools', level:'CORE', lessons:[
    ['Moving averages','SMA, EMA, trend context, lag and whipsaw conditions.'],
    ['RSI and momentum','Calculation intuition, divergence, extreme readings and trend context.'],
    ['MACD and volatility tools','Signal lines, histogram, ATR and Bollinger Bands.'],
    ['Fibonacci tools','Swing selection, retracement, extension and subjectivity.']
  ]},
  { id:'fundamentals', title:'Fundamental & macro analysis', level:'ADVANCED', lessons:[
    ['Interest rates and central banks','Policy rates, expectations, statements and repricing.'],
    ['Inflation, employment and growth','CPI, PCE, labour data, GDP and market expectations.'],
    ['Economic calendar and news risk','Event impact, spread expansion, slippage and no-trade windows.'],
    ['Crypto market structure','Blockchain basics, token supply, exchanges, custody and market cycles.'],
    ['Stocks, indices and commodities','Company fundamentals, index construction, gold and macro drivers.']
  ]},
  { id:'risk', title:'Risk & money management', level:'ESSENTIAL', lessons:[
    ['Risk before entry','Define invalidation, maximum loss and conditions to stand aside.'],
    ['Position sizing','Calculate size from account risk, stop distance and contract specifications.'],
    ['Risk-to-reward and expectancy','Win rate, average win/loss, costs, expectancy and sample size.'],
    ['Drawdown and capital protection','Losing streaks, exposure, correlation and recovery mathematics.']
  ]},
  { id:'psychology', title:'Trading psychology & process', level:'ADVANCED', lessons:[
    ['Decision-making under uncertainty','Probabilities, patience, loss acceptance and avoiding prediction traps.'],
    ['Common behavioural traps','FOMO, revenge trading, overconfidence and confirmation bias.'],
    ['Build a written trading plan','Setups, filters, entry rules, invalidation, sizing and review cadence.'],
    ['Journal and performance review','Process adherence, screenshots, statistics and meaningful samples.']
  ]},
  { id:'strategy', title:'Strategy development & testing', level:'PRO', lessons:[
    ['Turn an idea into testable rules','Define conditions precisely enough for another person to reproduce.'],
    ['Backtesting responsibly','Look-ahead bias, survivorship bias, overfitting and transaction costs.'],
    ['Forward testing and demo practice','Out-of-sample validation, execution logs and rule discipline.'],
    ['Build a complete playbook','Setup library, risk limits, review process and stop conditions.']
  ]}
]

curriculum.push(...extraCurriculum)
