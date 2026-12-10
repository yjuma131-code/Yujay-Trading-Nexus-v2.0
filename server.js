import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const BIQUOTE_URL = 'https://biquote.io/api';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));

// Verify Supabase access tokens on every private API route. These are public client
// credentials; no service-role key is used by this server.
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://xcnidscyznnajbzuasye.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || 'sb_publishable_-q5l1v-w-hS83yKO4tBIrg_5D0mFZdH';
const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
});

app.use(['/api/chat', '/api/market'], async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'Please sign in to use YUJAY Trading Nexus.' });
  try {
    const { data, error } = await authClient.auth.getUser(match[1]);
    if (error || !data?.user) return res.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' });
    req.authUser = data.user;
    next();
  } catch {
    return res.status(401).json({ error: 'Unable to verify your session. Please sign in again.' });
  }
});

// Apply per-account limits after authentication so users cannot bypass them by changing IPs.
const requestCounts = new Map();
app.use(['/api/chat', '/api/market'], (req, res, next) => {
  const now = Date.now();
  const key = req.authUser?.id;
  if (!key) return res.status(401).json({ error: 'Authentication required.' });
  const windowRequests = (requestCounts.get(key) || []).filter(t => now - t.time < 60_000);
  const isChat = req.baseUrl === '/api/chat';
  const maxRequests = isChat ? 8 : 60;
  if (windowRequests.length >= maxRequests) {
    return res.status(429).json({ error: isChat ? 'AI usage limit reached. Please wait a minute before trying again.' : 'Market data request limit reached. Please wait a minute.' });
  }
  windowRequests.push({ time: now });
  requestCounts.set(key, windowRequests);
  if (requestCounts.size > 5000) {
    for (const [id, entries] of requestCounts) {
      if (!entries.some(entry => now - entry.time < 60_000)) requestCounts.delete(id);
    }
  }
  next();
});

const MARKET_INTERVALS = new Set(['1m', '5m', '15m', '30m', '1h', '4h', '1d']);

const MARKET_NAME_PATTERNS = [
  [/\b(?:gold|xau\s*[/_-]?\s*usd|xauusd)\b/i, 'XAU/USD'],
  [/\b(?:silver|xag\s*[/_-]?\s*usd|xagusd)\b/i, 'XAG/USD'],
  [/\b(?:eur\s*[/_-]?\s*usd|eurusd|euro\s*(?:dollar|usd))\b/i, 'EUR/USD'],
  [/\b(?:gbp\s*[/_-]?\s*usd|gbpusd|cable)\b/i, 'GBP/USD'],
  [/\b(?:usd\s*[/_-]?\s*jpy|usdjpy)\b/i, 'USD/JPY'],
  [/\b(?:aud\s*[/_-]?\s*usd|audusd)\b/i, 'AUD/USD'],
  [/\b(?:usd\s*[/_-]?\s*chf|usdchf)\b/i, 'USD/CHF'],
  [/\b(?:usd\s*[/_-]?\s*cad|usdcad)\b/i, 'USD/CAD'],
  [/\b(?:nzd\s*[/_-]?\s*usd|nzdusd)\b/i, 'NZD/USD'],
  [/\b(?:eur\s*[/_-]?\s*gbp|eurgbp)\b/i, 'EUR/GBP'],
  [/\b(?:eur\s*[/_-]?\s*jpy|eurjpy)\b/i, 'EUR/JPY'],
  [/\b(?:gbp\s*[/_-]?\s*jpy|gbpjpy)\b/i, 'GBP/JPY'],
  [/\b(?:aud\s*[/_-]?\s*jpy|audjpy)\b/i, 'AUD/JPY'],
  [/\b(?:eur\s*[/_-]?\s*aud|euraud)\b/i, 'EUR/AUD'],
  [/\b(?:gbp\s*[/_-]?\s*aud|gbpaud)\b/i, 'GBP/AUD'],
  [/\b(?:usd\s*[/_-]?\s*sgd|usdsgd)\b/i, 'USD/SGD'],
  [/\b(?:us500|spx500|s\s*&?\s*p\s*500)\b/i, 'US500'],
  [/\b(?:us100|nas100|nasdaq\s*100)\b/i, 'US100'],
  [/\b(?:us30|dow\s*jones)\b/i, 'US30'],
  [/\b(?:uk100|ftse\s*100)\b/i, 'UK100'],
  [/\b(?:ger40|dax\s*40)\b/i, 'GER40'],
  [/\b(?:aapl|apple\s*(?:stock|shares)?)\b/i, 'AAPL'],
  [/\b(?:msft|microsoft\s*(?:stock|shares)?)\b/i, 'MSFT'],
  [/\b(?:nvda|nvidia\s*(?:stock|shares)?)\b/i, 'NVDA'],
  [/\b(?:amzn|amazon\s*(?:stock|shares)?)\b/i, 'AMZN'],
  [/\b(?:tsla|tesla\s*(?:stock|shares)?)\b/i, 'TSLA'],
  [/\b(?:btc\s*[/_-]?\s*(?:usd|usdt)|bitcoin)\b/i, 'BTC/USDT'],
  [/\b(?:eth\s*[/_-]?\s*(?:usd|usdt)|ethereum)\b/i, 'ETH/USDT'],
  [/\b(?:sol\s*[/_-]?\s*(?:usd|usdt)|solana)\b/i, 'SOL/USDT']
];
function resolveRequestedMarket(message, fallback) {
  for (const [pattern, symbol] of MARKET_NAME_PATTERNS) if (pattern.test(message)) return symbol;
  return fallback;
}
function resolveRequestedInterval(message, fallback) {
  const text = message.toLowerCase();
  const match = text.match(/\b(1|5|15|30)\s*(?:-| )?min(?:ute)?s?\b|\b(1|4)\s*(?:-| )?hours?\b|\b(1)\s*(?:-| )?day\b/);
  if (!match) return fallback;
  if (match[1]) return match[1] + 'm';
  if (match[2]) return match[2] + 'h';
  return '1d';
}

const SYMBOL_ALIASES = {
  'EUR/USD': 'EURUSD', 'GBP/USD': 'GBPUSD', 'USD/JPY': 'USDJPY',
  'AUD/USD': 'AUDUSD', 'USD/CHF': 'USDCHF', 'USD/CAD': 'USDCAD',
  'NZD/USD': 'NZDUSD', 'EUR/GBP': 'EURGBP', 'EUR/JPY': 'EURJPY',
  'GBP/JPY': 'GBPJPY', 'AUD/JPY': 'AUDJPY', 'EUR/AUD': 'EURAUD',
  'GBP/AUD': 'GBPAUD', 'USD/SGD': 'USDSGD',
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


app.get('/api/market/watchlist', async (req, res) => {
  const requested = typeof req.query.symbols === 'string'
    ? req.query.symbols.split(',').map(value => value.trim()).filter(Boolean).slice(0, 30)
    : ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CHF', 'USD/CAD', 'NZD/USD', 'EUR/GBP', 'EUR/JPY', 'GBP/JPY', 'XAU/USD', 'XAG/USD', 'BTC/USDT', 'ETH/USDT', 'SOL/USDT'];
  const providerSymbols = requested.map(symbol => ({ symbol, providerSymbol: resolveProviderSymbol(symbol) }));
  const url = new URL(`${BIQUOTE_URL}/latest`);
  providerSymbols.forEach(item => { if (item.providerSymbol) url.searchParams.append('symbols', item.providerSymbol); });
  try {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12_000) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return res.status(response.status).json({ error: payload?.message || payload?.error || 'Live quote service unavailable.' });
    const markets = providerSymbols.map(({ symbol, providerSymbol }) => {
      const tick = providerSymbol ? (Array.isArray(payload) ? payload.find(item => item?.symbol === providerSymbol) : payload?.[providerSymbol] || payload?.items?.find(item => item?.symbol === providerSymbol)) : null;
      const mid = tick?.mid != null && Number.isFinite(Number(tick.mid))
        ? Number(tick.mid)
        : tick?.bid != null && tick?.ask != null && Number.isFinite(Number(tick.bid)) && Number.isFinite(Number(tick.ask))
          ? (Number(tick.bid) + Number(tick.ask)) / 2
          : null;
      if (mid == null) return { symbol, status: 'unavailable' };
      const closed = String(tick.marketState || '').toLowerCase() === 'closed';
      const stale = Boolean(tick.stale) || Number(tick.quoteAgeSeconds) > 300;
      return {
        symbol,
        price: mid,
        changePct: closed || stale || tick.dayDiffPercent == null ? null : Number.isFinite(Number(tick.dayDiffPercent)) ? Number(tick.dayDiffPercent) : null,
        timestamp: tick.timestamp || tick.lastQuoteAt || null,
        quoteAgeSeconds: Number(tick.quoteAgeSeconds || 0),
        marketState: tick.marketState || 'unknown',
        stale,
        source: tick.source || 'BiQuote',
        status: closed ? 'closed' : stale ? 'stale' : 'live'
      };
    });
    return res.json({ source: 'BiQuote', refreshedAt: new Date().toISOString(), markets });
  } catch (error) {
    console.error('Live watchlist request failed:', error.name || 'network_error');
    return res.status(502).json({ error: 'Could not retrieve live market quotes.' });
  }
});

app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'AI service is not configured on the server yet.' });

  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const selectedInstrument = typeof req.body?.instrument === 'string' ? req.body.instrument.slice(0, 30) : 'EUR/USD';
  const selectedInterval = typeof req.body?.interval === 'string' && MARKET_INTERVALS.has(req.body.interval) ? req.body.interval : '1h';
  const instrument = resolveRequestedMarket(message, selectedInstrument);
  const interval = resolveRequestedInterval(message, selectedInterval);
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
      parts: [{ text: `You are YUJAY Trading Nexus AI, an educational trading assistant. For this turn, the active instrument is ${instrument} and timeframe is ${interval}; these values have been resolved from the latest request (and selector defaults only when the user did not specify them). Always analyse the instrument and timeframe explicitly requested in the latest user message, even if earlier conversation turns or the selector used a different market. Never remain locked to a previous instrument. Use only the supplied market data for current-market analysis. ${marketContext} If market data is unavailable, explicitly say so and do not invent current prices, candles, news, indicators, support/resistance levels, or claim to see the user's chart. Always report the exact supplied instrument and timeframe; never claim the system is locked to another instrument. Analyse only what the supplied candles support; identify the timeframe and data limitations. Explain concepts clearly, distinguish facts from assumptions, discuss risk and invalidation, and never promise profits or guaranteed outcomes. Do not tell users to buy or sell as a certainty. For every current-market analysis, finish with a clearly separated section titled TRADE DECISION and include exactly one primary label on its own line in this format: TRADE DECISION: BUY, TRADE DECISION: SELL, TRADE DECISION: WAIT, or TRADE DECISION: NO TRADE. Choose BUY or SELL only when candle evidence supports a defined setup; otherwise choose WAIT or NO TRADE. Follow with a short reason and conditions/invalidation. Keep answers practical and concise. This is educational information, not personalised financial advice.` }]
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
