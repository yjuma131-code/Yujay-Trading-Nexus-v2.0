import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const BIQUOTE_URL = 'https://biquote.io/api';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));

// Keep normal app endpoints conservative; allow a modestly higher read limit for market data.
const requestCounts = new Map();
app.use('/api/', (req, res, next) => {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowRequests = (requestCounts.get(key) || []).filter(t => now - t.time < 60_000);
  const isMarketRead = req.method === 'GET' && req.path.startsWith('/market/');
  const maxRequests = isMarketRead ? 60 : 10;
  if (windowRequests.length >= maxRequests) {
    return res.status(429).json({ error: 'Too many requests. Please wait one minute.' });
  }
  windowRequests.push({ time: now });
  requestCounts.set(key, windowRequests);
  next();
});

const MARKET_INTERVALS = new Set(['1m', '5m', '15m', '30m', '1h', '4h', '1d']);
const SYMBOL_ALIASES = {
  'EUR/USD': 'EURUSD', 'GBP/USD': 'GBPUSD', 'USD/JPY': 'USDJPY',
  'AUD/USD': 'AUDUSD', 'USD/CHF': 'USDCHF', 'USD/CAD': 'USDCAD',
  'BTC/USDT': 'BTCUSD', 'ETH/USDT': 'ETHUSD', 'SOL/USDT': 'SOLUSD',
  'XAU/USD': 'XAUUSD', 'XAG/USD': 'XAGUSD'
};

function resolveProviderSymbol(value) {
  const raw = String(value || '').trim().toUpperCase();
  const aliased = SYMBOL_ALIASES[raw] || raw.replace(/[^A-Z0-9]/g, '');
  return /^[A-Z0-9]{3,20}$/.test(aliased) ? aliased : null;
}

async function getMarketCandles(symbol, interval = '1h', limit = 100) {
  const providerSymbol = resolveProviderSymbol(symbol);
  if (!providerSymbol) throw new Error('Unsupported market symbol.');
  if (!MARKET_INTERVALS.has(interval)) throw new Error('Unsupported candle interval.');
  const safeLimit = Math.min(500, Math.max(1, Number(limit) || 100));
  const url = new URL(`${BIQUOTE_URL}/${encodeURIComponent(providerSymbol)}/ohlc`);
  url.searchParams.set('interval', interval);
  url.searchParams.set('limit', String(safeLimit));
  const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12_000) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload?.message || payload?.error || 'Market data provider request failed.');
    error.status = response.status;
    throw error;
  }
  const bars = Array.isArray(payload?.bars) ? payload.bars : [];
  const candles = bars.map(bar => ({
    time: Math.floor(Date.parse(bar.openTime) / 1000),
    open: Number(bar.open),
    high: Number(bar.high),
    low: Number(bar.low),
    close: Number(bar.close),
    volume: Number(bar.volume || 0),
    isOpen: Boolean(bar.isOpen)
  })).filter(bar =>
    Number.isFinite(bar.time) && Number.isFinite(bar.open) &&
    Number.isFinite(bar.high) && Number.isFinite(bar.low) && Number.isFinite(bar.close)
  ).sort((a, b) => a.time - b.time);
  if (!candles.length) throw new Error('The provider returned no usable candles for this instrument.');
  return { symbol: payload.symbol || providerSymbol, interval, source: 'biquote', candles };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY), marketDataConfigured: true, marketDataProvider: 'biquote', model: MODEL });
});

app.get('/api/market/candles', async (req, res) => {
  const symbol = typeof req.query.symbol === 'string' ? req.query.symbol : 'EUR/USD';
  const interval = typeof req.query.interval === 'string' ? req.query.interval : '1h';
  const limit = Number(req.query.limit || 100);
  try {
    const data = await getMarketCandles(symbol, interval, limit);
    return res.json(data);
  } catch (error) {
    console.error('Market data request failed:', error.message || 'provider_error');
    return res.status(error.status === 404 ? 404 : error.message?.startsWith('Unsupported') ? 400 : 502)
      .json({ error: error.message || 'Market data is temporarily unavailable.' });
  }
});

app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'AI service is not configured on the server yet.' });

  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const instrument = typeof req.body?.instrument === 'string' ? req.body.instrument.slice(0, 30) : 'EUR/USD';
  const interval = typeof req.body?.interval === 'string' && MARKET_INTERVALS.has(req.body.interval) ? req.body.interval : '1h';
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

  if (!message) return res.status(400).json({ error: 'Please enter a question.' });
  if (message.length > 4000) return res.status(400).json({ error: 'Please keep each message under 4,000 characters.' });

  const safeHistory = history
    .filter(item => item && ['user', 'model'].includes(item.role) && typeof item.text === 'string')
    .map(item => ({ role: item.role, parts: [{ text: item.text.slice(0, 2000) }] }));

  let marketContext = 'Live market candles could not be retrieved for this instrument. Do not invent current prices or technical levels; explain the limitation.';
  try {
    const market = await getMarketCandles(instrument, interval, 80);
    const recent = market.candles.slice(-40).map(c => ({
      time: new Date(c.time * 1000).toISOString(),
      open: c.open, high: c.high, low: c.low, close: c.close, isOpen: c.isOpen
    }));
    marketContext = `Market data source: BiQuote. Instrument: ${market.symbol}. Timeframe: ${interval}. Retrieved at: ${new Date().toISOString()}. These are indicative mid-price candles, not guaranteed executable broker prices. Candle data (oldest to newest): ${JSON.stringify(recent)}`;
  } catch (error) {
    console.error('AI market context unavailable:', error.message || 'provider_error');
  }

  const body = {
    systemInstruction: {
      parts: [{ text: `You are YUJAY Trading Nexus AI, an educational trading assistant. The user's selected instrument is ${instrument} and the selected timeframe is ${interval}. Treat these selections as authoritative. If the user's message asks about a different instrument or timeframe, do not analyse the other market or silently substitute data; clearly state the mismatch and ask the user to change the selector. Use only the supplied market data for current-market analysis. ${marketContext} If market data is unavailable, explicitly say so and do not invent current prices, candles, news, indicators, support/resistance levels, or claim to see the user's chart. Always report the exact supplied instrument and timeframe; never claim the system is locked to another instrument. Analyse only what the supplied candles support; identify the timeframe and data limitations. Explain concepts clearly, distinguish facts from assumptions, discuss risk and invalidation, and never promise profits or guaranteed outcomes. Do not tell users to buy or sell as a certainty. Keep answers practical and concise. This is educational information, not personalised financial advice.` }]
    },
    contents: [...safeHistory, { role: 'user', parts: [{ text: message }] }],
    generationConfig: { temperature: 0.3, maxOutputTokens: 1200 }
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error('Gemini request failed:', response.status, data?.error?.status || 'provider_error');
      const message = response.status === 429
        ? 'The AI service has reached its current usage limit. Please try again later.'
        : response.status === 403
          ? 'Google has not allowed this API request. Check the project, model access and API quota in AI Studio.'
          : 'The AI provider could not complete the request. Please try again.';
      return res.status(response.status === 429 ? 429 : 502).json({ error: message });
    }
    const answer = data?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || '')
      .join('\n')
      .trim();
    if (!answer) return res.status(502).json({ error: 'The AI provider returned an empty response.' });
    return res.json({ answer, model: data.modelVersion || MODEL, marketDataSource: 'biquote' });
  } catch (error) {
    console.error('Gemini connection error:', error.name || 'network_error');
    return res.status(502).json({ error: 'Could not reach the AI provider. Please try again.' });
  }
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.use((_req, res) => res.sendFile(path.join(__dirname, 'dist', 'index.html')));
} else {
  const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
}

app.listen(PORT, HOST, () => {
  console.log(`YUJAY Trading Nexus running on http://${HOST}:${PORT}`);
});
