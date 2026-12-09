// Market coverage and provider policy for YUJAY Trading Nexus.
// Do not mark a feed as production-ready until its provider terms explicitly
// permit the intended public display/redistribution and the plan covers it.
export const MARKET_GROUPS = {
  Forex: ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CHF', 'USD/CAD'],
  Crypto: ['BTC/USDT', 'ETH/USDT', 'SOL/USDT'],
  Gold: ['XAU/USD'],
  Indices: ['US500', 'US100', 'US30', 'UK100', 'GER40'],
  Stocks: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'TSLA'],
};

export const PROVIDER_POLICY = {
  charting: {
    name: 'TradingView Lightweight Charts',
    status: 'ready',
    license: 'Apache-2.0',
    suppliesPrices: false,
    note: 'Chart renderer only; YUJAY must supply properly licensed OHLC data.',
  },
  feeds: {
    status: 'not-configured',
    note: 'No external market feed is enabled for public display until commercial/public redistribution rights are confirmed.',
  },
};

export function getMarketSymbols(group) {
  return MARKET_GROUPS[group] || [];
}

// Common OHLC shape used by provider adapters. Values must be real provider
// responses; never fill missing candles with invented/sample values.
export function normalizeCandles(rows, map = row => row) {
  if (!Array.isArray(rows)) return [];
  return rows.map(map).filter(c =>
    Number.isFinite(c.time) &&
    Number.isFinite(c.open) &&
    Number.isFinite(c.high) &&
    Number.isFinite(c.low) &&
    Number.isFinite(c.close)
  ).sort((a, b) => a.time - b.time);
}
