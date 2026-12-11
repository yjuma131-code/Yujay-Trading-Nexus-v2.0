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
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-Frame-Options', 'DENY');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});
app.use(express.json({ limit: '20kb' }));

// Verify Supabase access tokens on every private API route. These are public client
// credentials; no service-role key is used by this server.
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://xcnidscyznnajbzuasye.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || 'sb_publishable_-q5l1v-w-hS83yKO4tBIrg_5D0mFZdH';
const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
});

app.use('/api/chat', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.use('/api/chat', async (req, res, next) => {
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
app.use('/api/chat', (req, res, next) => {
  const now = Date.now();
  const key = req.authUser?.id;
  if (!key) return res.status(401).json({ error: 'Authentication required.' });
  const windowRequests = (requestCounts.get(key) || []).filter(t => now - t.time < 60_000);
  const maxRequests = 8;
  if (windowRequests.length >= maxRequests) {
    return res.status(429).json({ error: 'AI usage limit reached. Please wait a minute before trying again.' });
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


/*
 * MT5 bridge bootstrap. Pairing/session state is temporary in-memory storage
 * for connectivity testing only; persist hashed credentials before unattended trading.
 */
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
const mt5Pairings = new Map();
const mt5Sessions = new Map();
const mt5Rate = new Map();
const sha256 = value => createHash('sha256').update(value).digest('hex');
function mt5Limit(key, max = 30) {
  const now = Date.now();
  const recent = (mt5Rate.get(key) || []).filter(t => now - t < 60_000);
  if (recent.length >= max) return false;
  recent.push(now); mt5Rate.set(key, recent); return true;
}
function requireYujayUser(req, res, next) {
  const match = String(req.headers.authorization || '').match(/^Bearer\\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'Sign in to YUJAY first.' });
  authClient.auth.getUser(match[1]).then(({ data, error }) => {
    if (error || !data?.user) return res.status(401).json({ error: 'Your YUJAY session is invalid or expired.' });
    req.authUser = data.user; next();
  }).catch(() => res.status(401).json({ error: 'Could not verify your YUJAY session.' }));
}
app.post('/api/mt5/pairing/create', requireYujayUser, (req, res) => {
  if (!mt5Limit('pair-create:' + req.authUser.id, 5)) return res.status(429).json({ error: 'Too many pairing attempts. Wait one minute.' });
  const now = Date.now();
  for (const [key, value] of mt5Pairings) if (value.expiresAt <= now || value.used) mt5Pairings.delete(key);
  const code = randomBytes(5).toString('hex').toUpperCase();
  mt5Pairings.set(sha256(code), { userId: req.authUser.id, expiresAt: now + 300_000, used: false });
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ code, expiresInSeconds: 300, status: 'awaiting_mt5_claim' });
});
app.post('/api/mt5/pairing/claim', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!mt5Limit('pair-claim:' + ip, 10)) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const brokerServer = typeof req.body?.brokerServer === 'string' ? req.body.brokerServer.slice(0, 100) : '';
  const accountLogin = typeof req.body?.accountLogin === 'string' ? req.body.accountLogin.slice(0, 40) : '';
  if (!/^[A-F0-9]{10}$/.test(code)) return res.status(400).json({ error: 'Invalid pairing code.' });
  const key = sha256(code), pairing = mt5Pairings.get(key);
  if (!pairing || pairing.used || pairing.expiresAt <= Date.now()) return res.status(401).json({ error: 'Pairing code is invalid, expired, or already used.' });
  pairing.used = true;
  const token = randomBytes(32).toString('base64url');
  mt5Sessions.set(sha256(token), { userId: pairing.userId, brokerServer, accountLogin, createdAt: Date.now(), lastSeenAt: null });
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ token, tokenType: 'Bearer', status: 'paired', heartbeatSeconds: 30 });
});
app.post('/api/mt5/heartbeat', (req, res) => {
  const match = String(req.headers.authorization || '').match(/^Bearer\\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'MT5 device token required.' });
  const tokenHash = sha256(match[1]), session = mt5Sessions.get(tokenHash);
  if (!session) return res.status(401).json({ error: 'MT5 session is invalid. Pair this terminal again.' });
  if (!mt5Limit('heartbeat:' + tokenHash, 4)) return res.status(429).json({ error: 'Heartbeat rate too high.' });
  const account = req.body?.account && typeof req.body.account === 'object' ? req.body.account : {};
  session.lastSeenAt = Date.now();
  if (typeof account.brokerServer === 'string') session.brokerServer = account.brokerServer.slice(0, 100);
  if (typeof account.login === 'string' || typeof account.login === 'number') session.accountLogin = String(account.login).slice(0, 40);
  session.environment = account.demo === true ? 'demo' : account.demo === false ? 'live' : 'unknown';
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ ok: true, paired: true, orderExecution: 'disabled', serverTime: new Date().toISOString() });
});
app.get('/api/mt5/status', requireYujayUser, (req, res) => {
  const sessions = [...mt5Sessions.values()].filter(s => s.userId === req.authUser.id).map(s => ({
    brokerServer: s.brokerServer || null, accountLogin: s.accountLogin || null,
    environment: s.environment || 'unknown',
    connected: Boolean(s.lastSeenAt && Date.now() - s.lastSeenAt < 90_000),
    lastSeenAt: s.lastSeenAt ? new Date(s.lastSeenAt).toISOString() : null
  }));
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ sessions, orderExecution: 'disabled', persistence: 'temporary-bootstrap' });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY), marketDataConfigured: true, marketDataProvider: 'biquote', model: MODEL });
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
  app.use(express.static(path.join(__dirname, 'dist'), {
    index: false,
    setHeaders(res, filePath) {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=3600');
      }
    }
  }));
  app.use((_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
} else {
  const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
}

app.listen(PORT, HOST, () => {
  console.log(`YUJAY Trading Nexus running on http://${HOST}:${PORT}`);
});
