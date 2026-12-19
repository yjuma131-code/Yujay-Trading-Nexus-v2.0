import { analysePriceAction } from './nexusPriceAction.js';
/**
 * YUJAY Nexus native trading intelligence.
 *
 * This is an auditable, deterministic decision engine. It does not call an
 * external language-model API and it never sends orders. It analyses supplied
 * OHLC candles and returns a structured setup for the separate risk gate.
 *
 * Important: confidence is a confluence score, NOT a probability of profit.
 */

const AGENT_RULES = Object.freeze({
  scalper: { fast: 9, slow: 21, trend: 50, rsiBuy: [51, 68], rsiSell: [32, 49], minScore: 5, stopAtr: 1.25, rewardRisk: 1.5 },
  day:     { fast: 9, slow: 21, trend: 50, rsiBuy: [52, 69], rsiSell: [31, 48], minScore: 5, stopAtr: 1.6, rewardRisk: 2.0 },
  swing:   { fast: 21, slow: 50, trend: 100, rsiBuy: [52, 68], rsiSell: [32, 48], minScore: 5, stopAtr: 2.0, rewardRisk: 2.5 }
});

const finite = value => Number.isFinite(Number(value));
const mean = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

function ema(values, period) {
  if (values.length < period) return null;
  const alpha = 2 / (period + 1);
  let current = mean(values.slice(0, period));
  for (let i = period; i < values.length; i += 1) current = values[i] * alpha + current * (1 - alpha);
  return current;
}

function rsi(values, period = 14) {
  if (values.length <= period) return null;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i += 1) {
    const change = values[i] - values[i - 1];
    if (change > 0) gains += change;
    else losses -= change;
  }
  let averageGain = gains / period;
  let averageLoss = losses / period;
  for (let i = period + 1; i < values.length; i += 1) {
    const change = values[i] - values[i - 1];
    averageGain = (averageGain * (period - 1) + Math.max(change, 0)) / period;
    averageLoss = (averageLoss * (period - 1) + Math.max(-change, 0)) / period;
  }
  if (averageLoss === 0) return 100;
  return 100 - 100 / (1 + averageGain / averageLoss);
}

function atr(candles, period = 14) {
  if (candles.length <= period) return null;
  const ranges = [];
  for (let i = 1; i < candles.length; i += 1) {
    const bar = candles[i];
    const previousClose = candles[i - 1].close;
    ranges.push(Math.max(bar.high - bar.low, Math.abs(bar.high - previousClose), Math.abs(bar.low - previousClose)));
  }
  return mean(ranges.slice(-period));
}

function reject(reason, details = {}) {
  return {
    engine: 'YUJAY-NATIVE-1',
    status: 'no_setup',
    decision: 'WAIT',
    side: null,
    confluenceScore: 0,
    confidenceMeaning: 'Confluence score only; not a win probability.',
    reasons: [reason],
    ...details
  };
}

export function analyseMarket({ candles, agent = 'day', symbol = 'UNKNOWN', timeframe = 'UNKNOWN' } = {}) {
  const rules = AGENT_RULES[agent];
  if (!rules) return reject('Unknown agent profile.');
  if (!Array.isArray(candles)) return reject('Market candles were not supplied.');

  // Never make a decision from a still-forming candle.
  const closed = candles
    .filter(bar => bar && bar.isOpen !== true && ['open', 'high', 'low', 'close'].every(key => finite(bar[key])))
    .map(bar => ({ open: Number(bar.open), high: Number(bar.high), low: Number(bar.low), close: Number(bar.close), time: bar.time }))
    .filter(bar => bar.high >= Math.max(bar.open, bar.close) && bar.low <= Math.min(bar.open, bar.close));

  const required = Math.max(rules.trend + 5, 60);
  if (closed.length < required) return reject(`Insufficient closed candles: need at least ${required}, received ${closed.length}.`, { symbol, timeframe, candlesUsed: closed.length });

  const closes = closed.map(bar => bar.close);
  const last = closed[closed.length - 1];
  const previous = closed[closed.length - 2];
  const fast = ema(closes, rules.fast);
  const slow = ema(closes, rules.slow);
  const trend = ema(closes, rules.trend);
  const momentum = rsi(closes, 14);
  const volatility = atr(closed, 14);

  if (![fast, slow, trend, momentum, volatility].every(Number.isFinite) || volatility <= 0) {
    return reject('Indicators could not be calculated reliably.', { symbol, timeframe });
  }

  const lookback = closed.slice(-30, -1);
  const support = Math.min(...lookback.map(bar => bar.low));
  const resistance = Math.max(...lookback.map(bar => bar.high));
  const upTrend = fast > slow && slow > trend && last.close > trend;
  const downTrend = fast < slow && slow < trend && last.close < trend;
  const bullishCandle = last.close > last.open && last.close > previous.close;
  const bearishCandle = last.close < last.open && last.close < previous.close;
  const rsiBuy = momentum >= rules.rsiBuy[0] && momentum <= rules.rsiBuy[1];
  const rsiSell = momentum >= rules.rsiSell[0] && momentum <= rules.rsiSell[1];
  const priceAction = analysePriceAction(closed, volatility, fast, slow);

  const buyChecks = [
    [upTrend, 'Moving averages show an aligned bullish trend.'],
    [last.close > fast, 'Price closed above the fast moving average.'],
    [bullishCandle, 'Latest closed candle confirms bullish momentum.'],
    [rsiBuy, 'RSI is inside the configured bullish momentum band.'],
    [last.close > previous.high, 'Price closed above the previous candle high.'],
    [priceAction.bullishStructure, 'Swing structure confirms higher highs and higher lows.'],
    [priceAction.liquiditySweepLow, 'Price swept a prior swing low and reclaimed it on the close.'],
    [priceAction.bullishFvgContext, 'Price is interacting with a recent bullish imbalance zone.'],
    [!priceAction.compressed, 'Market is not in a compressed range.']
  ];
  const sellChecks = [
    [downTrend, 'Moving averages show an aligned bearish trend.'],
    [last.close < fast, 'Price closed below the fast moving average.'],
    [bearishCandle, 'Latest closed candle confirms bearish momentum.'],
    [rsiSell, 'RSI is inside the configured bearish momentum band.'],
    [last.close < previous.low, 'Price closed below the previous candle low.'],
    [priceAction.bearishStructure, 'Swing structure confirms lower highs and lower lows.'],
    [priceAction.liquiditySweepHigh, 'Price swept a prior swing high and rejected it on the close.'],
    [priceAction.bearishFvgContext, 'Price is interacting with a recent bearish imbalance zone.'],
    [!priceAction.compressed, 'Market is not in a compressed range.']
  ];

  const buyScore = buyChecks.filter(([passed]) => passed).length;
  const sellScore = sellChecks.filter(([passed]) => passed).length;
  const side = !priceAction.compressed && buyScore >= rules.minScore && buyScore > sellScore ? 'BUY'
    : !priceAction.compressed && sellScore >= rules.minScore && sellScore > buyScore ? 'SELL' : null;

  const base = {
    engine: 'YUJAY-NATIVE-1',
    status: side ? 'candidate' : 'no_setup',
    decision: side || 'WAIT',
    side,
    symbol,
    timeframe,
    agent,
    analysedAt: new Date().toISOString(),
    candlesUsed: closed.length,
    indicators: {
      emaFast: round(fast), emaSlow: round(slow), emaTrend: round(trend),
      rsi14: round(momentum), atr14: round(volatility),
      recentSupport: round(support), recentResistance: round(resistance),
      lastClosedPrice: round(last.close),
      priceAction
    },
    confluenceScore: side ? (side === 'BUY' ? buyScore : sellScore) : Math.max(buyScore, sellScore),
    maxConfluenceScore: 9,
    confidenceMeaning: 'Confluence score only; not a win probability.',
    reasons: side
      ? (side === 'BUY' ? buyChecks : sellChecks).filter(([passed]) => passed).map(([, reason]) => reason)
      : [priceAction.compressed ? 'Market is compressed; wait for expansion and a confirmed break before considering a trade.' : 'No direction met the minimum confluence rules. Wait for a clearer setup.'],
    limitations: [
      'Market structure, liquidity sweeps and imbalance zones are OHLC-derived approximations, not verified institutional orders or full order flow.',
      'Uses indicative supplied candles; verify prices against the connected broker.',
      'Does not include spread, commission, slippage, news or execution latency.',
      'A candidate is not permission to trade; the central risk gate must approve it.'
    ]
  };

  if (!side) return base;
  const stopDistance = volatility * rules.stopAtr;
  const entry = last.close;
  const stopLoss = side === 'BUY' ? entry - stopDistance : entry + stopDistance;
  const takeProfit = side === 'BUY'
    ? entry + stopDistance * rules.rewardRisk
    : entry - stopDistance * rules.rewardRisk;

  return {
    ...base,
    setup: {
      entryReference: round(entry),
      stopLoss: round(stopLoss),
      takeProfit: round(takeProfit),
      stopDistance: round(stopDistance),
      plannedRewardRisk: rules.rewardRisk,
      invalidation: side === 'BUY'
        ? 'Reject the setup if price closes below the proposed stop or bullish trend alignment fails.'
        : 'Reject the setup if price closes above the proposed stop or bearish trend alignment fails.'
    }
  };
}

function round(value) {
  return Number(Number(value).toPrecision(8));
}

/**
 * Central portfolio safety gate. All values must be supplied from trusted,
 * authenticated account/terminal data; never trust browser-entered figures
 * for live execution approval.
 */
export function evaluateRiskGate({
  setup,
  account,
  openPositions = 0,
  dailyLossAmount = 0,
  limits = {}
} = {}) {
  const policy = {
    riskPerTradePct: Number(limits.riskPerTradePct ?? 0.5),
    maxDailyLossPct: Number(limits.maxDailyLossPct ?? 2),
    maxOpenPositions: Number(limits.maxOpenPositions ?? 3),
    maxRiskPerTradePct: Number(limits.maxRiskPerTradePct ?? 1)
  };
  const balance = Number(account?.balance);
  const equity = Number(account?.equity ?? balance);
  const riskAmount = Number(limits.riskAmount);
  const reasons = [];

  if (!setup || setup.status !== 'candidate' || !['BUY', 'SELL'].includes(setup.side)) reasons.push('There is no valid candidate setup.');
  if (!Number.isFinite(balance) || balance <= 0 || !Number.isFinite(equity) || equity <= 0) reasons.push('Verified positive account balance and equity are required.');
  if (!Number.isInteger(openPositions) || openPositions < 0) reasons.push('Open-position count is invalid.');
  if (openPositions >= policy.maxOpenPositions) reasons.push('Maximum open-position limit has been reached.');
  if (!Number.isFinite(dailyLossAmount) || dailyLossAmount < 0) reasons.push('Daily loss figure is invalid.');
  if (Number.isFinite(balance) && balance > 0 && dailyLossAmount / balance * 100 >= policy.maxDailyLossPct) reasons.push('Daily loss limit has been reached.');
  if (!Number.isFinite(riskAmount) || riskAmount <= 0) reasons.push('A positive, explicitly configured cash risk amount is required.');
  if (Number.isFinite(balance) && balance > 0 && Number.isFinite(riskAmount) && riskAmount > 0) {
    const riskPct = riskAmount / balance * 100;
    if (riskPct > policy.maxRiskPerTradePct) reasons.push('Configured trade risk exceeds the central per-trade risk cap.');
  }

  return {
    engine: 'YUJAY-RISK-1',
    approved: reasons.length === 0,
    executionEnabled: false,
    reasons: reasons.length ? reasons : ['Risk checks passed for review only. Execution remains disabled until broker-side contract, margin, spread and order safeguards are implemented.'],
    riskAmount: Number.isFinite(riskAmount) && riskAmount > 0 ? riskAmount : null,
    riskPercent: Number.isFinite(balance) && balance > 0 && Number.isFinite(riskAmount) ? round(riskAmount / balance * 100) : null,
    policy
  };
}

export const NEXUS_AGENT_PROFILES = Object.freeze(Object.keys(AGENT_RULES));
