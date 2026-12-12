// Market coverage and provider policy for YUJAY Trading Nexus.
// BiQuote is used as an indicative analysis input; it is not an execution-price guarantee.
export const MARKET_GROUPS = {
  Forex: ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CHF', 'USD/CAD', 'NZD/USD', 'EUR/GBP', 'EUR/JPY', 'GBP/JPY', 'AUD/JPY', 'EUR/AUD', 'GBP/AUD', 'USD/SGD'],
  Crypto: ['BTC/USDT', 'ETH/USDT', 'SOL/USDT'],
  Metals: ['XAU/USD', 'XAG/USD'],
  Indices: ['US500', 'US100', 'US30', 'UK100', 'GER40'],
  Stocks: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'TSLA'],
};

export const PROVIDER_POLICY = {
  charting: {
    name: 'TradingView Advanced Chart Widget',
    status: 'ready',
    suppliesPrices: true,
    note: 'TradingView provides the visible embedded chart and its own displayed market data.',
  },
  feeds: {
    name: 'BiQuote',
    status: 'connected',
    authentication: 'none-required',
    publicDisplay: 'permitted-with-restrictions',
    suppliesPrices: true,
    note: 'Current provider terms permit displaying market prices in a product but prohibit reselling or proxying the raw feed as a separate data service. The app reads the provider feed directly. Quotes are indicative, can become stale, and are not execution-price guarantees.',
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
