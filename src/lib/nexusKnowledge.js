/**
 * YUJAY Nexus Trading Knowledge Base
 *
 * Versioned, auditable strategy knowledge. These are working rules to test,
 * not guarantees of profitability and not a substitute for broker-side checks.
 * The engine intentionally uses price-action concepts and does not depend on ICT.
 */

export const NEXUS_KNOWLEDGE_VERSION = '1.0.0';

export const NEXUS_TRADING_PRINCIPLES = Object.freeze([
  {
    id: 'capital-first',
    title: 'Protect capital first',
    rules: [
      'No setup is more important than preserving account equity.',
      'Never increase risk to recover a loss or chase a missed move.',
      'No trade is a valid decision when evidence is incomplete or conflicting.',
      'Every candidate must have a defined invalidation point before any order is considered.'
    ]
  },
  {
    id: 'multi-timeframe-context',
    title: 'Multi-timeframe market context',
    rules: [
      'Establish the broader structure on a higher timeframe before evaluating an entry timeframe.',
      'Prefer entries aligned with the higher-timeframe trend; countertrend setups require separate explicit testing.',
      'Do not assume a trend from one candle or one indicator.'
    ]
  },
  {
    id: 'market-structure',
    title: 'Market structure',
    rules: [
      'An uptrend is characterised by successive higher swing highs and higher swing lows.',
      'A downtrend is characterised by successive lower swing highs and lower swing lows.',
      'A structure break requires a candle close beyond a meaningful, previously identified swing level; a wick alone is not sufficient confirmation.',
      'If swing points are ambiguous or price is ranging, classify structure as unclear rather than forcing a directional bias.'
    ]
  },
  {
    id: 'support-resistance',
    title: 'Support and resistance',
    rules: [
      'Mark areas where price previously reacted meaningfully; treat them as zones, not exact guaranteed prices.',
      'Give more weight to clear repeated reactions and levels visible on higher timeframes.',
      'A level may weaken after repeated tests; do not assume every retest will hold.',
      'Wait for price action confirmation near a zone instead of entering solely because price touched it.'
    ]
  },
  {
    id: 'trendlines',
    title: 'Trendlines',
    rules: [
      'Draw trendlines through meaningful swing points, not arbitrary candle bodies.',
      'Two points create a tentative line; a later independent reaction provides stronger validation.',
      'A wick through a trendline is not automatically a confirmed break; assess candle close and surrounding structure.',
      'Do not redraw a line after the fact to make a losing signal appear valid.'
    ]
  },
  {
    id: 'supply-demand',
    title: 'Supply and demand zones',
    rules: [
      'Identify a compact pause or base followed by a clear impulsive departure.',
      'Define the zone from the base that preceded the displacement and record the exact method used.',
      'Prefer fresh zones that have not been repeatedly revisited.',
      'A zone is a location of interest, not an automatic entry; require confirmation and define invalidation.'
    ]
  },
  {
    id: 'fair-value-gap',
    title: 'Fair Value Gaps (FVG)',
    rules: [
      'For a three-candle bullish imbalance, candle three low is above candle one high.',
      'For a three-candle bearish imbalance, candle three high is below candle one low.',
      'Record the gap boundaries, timeframe, creation time and whether price has revisited it.',
      'An FVG alone is not a trade signal; assess trend, nearby structure, location and confirmation.',
      'Do not label every small candle gap as a meaningful imbalance.'
    ]
  },
  {
    id: 'candlestick-confirmation',
    title: 'Candlestick confirmation',
    rules: [
      'Use closed candles for confirmation; never treat a still-forming candle as final.',
      'Interpret engulfing candles, rejection wicks and strong closes in context of a pre-marked area.',
      'A candle pattern in the middle of an unstructured range has limited meaning.',
      'Do not infer order flow or institutional intent from candle shape alone.'
    ]
  },
  {
    id: 'risk-management',
    title: 'Risk and trade management',
    rules: [
      'Calculate position size from the entry-to-stop distance, instrument contract specification and the approved cash risk.',
      'The stop must sit beyond a logical invalidation area, not at an arbitrary distance.',
      'Set the target before entry and record the planned reward-to-risk ratio.',
      'Account for spread, commission, slippage, swaps, minimum lot and margin requirements.',
      'The central risk manager has veto authority over every agent.',
      'If broker data, account state or execution status is stale, block new orders.'
    ]
  },
  {
    id: 'no-trade-conditions',
    title: 'No-trade conditions',
    rules: [
      'Wait when higher- and lower-timeframe evidence conflicts.',
      'Wait when price is choppy, spreads are abnormal, candles are missing or market data is stale.',
      'Wait when the stop-loss cannot be placed at a logical invalidation point.',
      'Wait when daily loss, drawdown, exposure or open-position limits have been reached.',
      'Never fabricate a price, level, news event or signal when data is unavailable.'
    ]
  }
]);

export const NEXUS_AGENT_KNOWLEDGE = Object.freeze({
  scalper: {
    name: 'YUJAY Scalper',
    objective: 'Evaluate short-duration setups with strict execution-cost awareness.',
    focus: ['near-term structure', 'tight but logical invalidation', 'spread and slippage', 'closed-candle confirmation'],
    caution: 'Do not trade if spread and expected execution costs consume too much of the planned reward.'
  },
  day: {
    name: 'YUJAY Day Trader',
    objective: 'Evaluate intraday opportunities while respecting session context and daily risk limits.',
    focus: ['intraday trend', 'higher-timeframe alignment', 'support and resistance', 'supply and demand', 'planned reward-to-risk'],
    caution: 'Do not force trades outside the configured trading session or after the daily loss limit.'
  },
  swing: {
    name: 'YUJAY Swing Trader',
    objective: 'Evaluate multi-session moves using higher-timeframe structure and wider invalidation.',
    focus: ['higher-timeframe market structure', 'major support and resistance', 'fresh supply and demand zones', 'multi-timeframe confirmation'],
    caution: 'Include overnight, weekend, swap and gap risk in any future execution review.'
  }
});

export function getNexusKnowledge(agent) {
  const profile = NEXUS_AGENT_KNOWLEDGE[agent];
  if (!profile) return null;
  return {
    version: NEXUS_KNOWLEDGE_VERSION,
    philosophy: 'Price-action-led, evidence-based trading. No ICT dependency. Capital preservation before opportunity.',
    agent,
    profile,
    principles: NEXUS_TRADING_PRINCIPLES
  };
}
