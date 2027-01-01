import { applyOutcomeFeedback } from './src/lib/nexusFeedback.js';
import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { analyseMarket } from './src/lib/nexusIntelligence.js';
import { evaluateNexusSignalEligibility } from './src/lib/nexusSignalPolicy.js';
import { getNexusKnowledge, NEXUS_KNOWLEDGE_VERSION } from './src/lib/nexusKnowledge.js';
import { buildLearningSummary } from './src/lib/nexusLearning.js';
import { evaluateMt5SnapshotRisk } from './src/lib/mt5ServerRiskGate.js';
import { getNexusAgentInterval, toNexusProviderSymbol, validateNexusAgentConfig } from './src/lib/nexusAgentScheduler.js';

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
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
  res.setHeader('X-Frame-Options', 'DENY');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});
app.use(express.json({ limit: '100kb' }));

// Verify Supabase access tokens on every private API route. These are public client
// credentials; no service-role key is used by this server.
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://xcnidscyznnajbzuasye.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || 'sb_publishable_-q5l1v-w-hS83yKO4tBIrg_5D0mFZdH';
const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
});

// Public, cached weekly economic-events feed used by the in-app calendar.
let economicCalendarCache = { expiresAt: 0, events: [] };
app.get('/api/economic-calendar', async (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  if (economicCalendarCache.expiresAt > Date.now()) {
    return res.json({ events: economicCalendarCache.events, cached: true });
  }
  try {
    const upstream = await fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json', {
      headers: { Accept: 'application/json', 'User-Agent': 'Nexusel/2.0' },
      signal: AbortSignal.timeout(12000)
    });
    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok || !Array.isArray(payload)) {
      console.error('Economic calendar provider response:', upstream.status);
      return res.status(502).json({ error: 'The economic-events provider is temporarily unavailable.' });
    }
    const events = payload.filter(item => item && typeof item === 'object' && (item.date || item.datetime) && (item.title || item.event))
      .map(item => ({
        id: String(item.id || item.url || [item.date,item.country,item.title || item.event].join('|')),
        date: item.date || item.datetime,
        country: String(item.country || item.currency || 'GLOBAL'),
        title: String(item.title || item.event || 'Economic release'),
        impact: String(item.impact || 'Not rated'),
        previous: item.previous ?? null,
        forecast: item.forecast ?? item.estimate ?? null,
        actual: item.actual ?? null
      }));
    economicCalendarCache = { expiresAt: Date.now() + 30 * 60 * 1000, events };
    return res.json({ events, cached: false, updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error('Economic calendar fetch failed:', error.name || 'network_error');
    return res.status(502).json({ error: 'Could not retrieve economic events right now. Please try again shortly.' });
  }
});

app.use('/api/chat', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.use('/api/chat', async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'Please sign in to use Nexusel.' });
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

const MARKET_INTERVALS = new Set(['1m', '5m', '15m', '30m', '1h', '4h', '1d', '1w']);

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
  const match = text.match(/\b(1|5|15|30)\s*(?:-| )?min(?:ute)?s?\b|\b(1|4)\s*(?:-| )?hours?\b|\b(1)\s*(?:-| )?days?\b|\b(1)\s*(?:-| )?weeks?\b|\bweekly\b/);
  if (!match) return fallback;
  if (match[1]) return match[1] + 'm';
  if (match[2]) return match[2] + 'h';
  if (match[3]) return '1d';
  return '1w';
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

function getPipSpec(symbol) {
  const normalized = String(symbol || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^(EUR|GBP|AUD|NZD|USD|CAD|CHF|JPY){0,2}$/.test(normalized) && normalized.length === 6) {
    return normalized.endsWith('JPY') ? { size: 0.01, label: 'pips' } : { size: 0.0001, label: 'pips' };
  }
  if (normalized === 'XAUUSD') return { size: 0.01, label: 'pips' };
  if (normalized === 'XAGUSD') return { size: 0.001, label: 'pips' };
  if (normalized === 'BTCUSDT' || normalized === 'BTCUSD') return { size: 1, label: 'price points' };
  if (normalized === 'ETHUSDT' || normalized === 'ETHUSD') return { size: 0.1, label: 'price points' };
  if (normalized === 'SOLUSDT' || normalized === 'SOLUSD') return { size: 0.01, label: 'price points' };
  return { size: 1, label: 'points' };
}

function resolveProviderSymbol(value) {
  const raw = String(value || '').trim().toUpperCase();
  const aliased = SYMBOL_ALIASES[raw] || raw.replace(/[^A-Z0-9]/g, '');
  return /^[A-Z0-9]{3,20}$/.test(aliased) ? aliased : null;
}

async function getMarketCandles(symbol, interval = '1h', limit = 100) {
  const providerSymbol = resolveProviderSymbol(symbol);
  if (!providerSymbol) throw new Error('Unsupported market symbol.');
  if (!MARKET_INTERVALS.has(interval)) throw new Error('Unsupported candle interval.');
  // BiQuote's daily feed is aggregated into Monday-based UTC weekly bars here.
  // This avoids relying on an undocumented native weekly interval.
  const providerInterval = interval === '1w' ? '1d' : interval;
  const safeLimit = Math.min(500, Math.max(1, Number(limit) || 100));
  const url = new URL(`${BIQUOTE_URL}/${encodeURIComponent(providerSymbol)}/ohlc`);
  url.searchParams.set('interval', providerInterval);
  url.searchParams.set('limit', String(interval === '1w' ? 500 : safeLimit));
  const response = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12_000) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload?.message || payload?.error || 'Market data provider request failed.');
    error.status = response.status;
    throw error;
  }
  let candles = (Array.isArray(payload?.bars) ? payload.bars : []).map(bar => ({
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
  if (interval === '1w') {
    const weekly = new Map();
    for (const bar of candles) {
      const date = new Date(bar.time * 1000);
      const day = (date.getUTCDay() + 6) % 7;
      date.setUTCDate(date.getUTCDate() - day);
      date.setUTCHours(0, 0, 0, 0);
      const weekTime = Math.floor(date.getTime() / 1000);
      const current = weekly.get(weekTime);
      if (!current) weekly.set(weekTime, { ...bar, time: weekTime });
      else {
        current.high = Math.max(current.high, bar.high);
        current.low = Math.min(current.low, bar.low);
        current.close = bar.close;
        current.volume += bar.volume;
        current.isOpen = bar.isOpen;
      }
    }
    candles = Array.from(weekly.values()).slice(-safeLimit);
  }
  if (!candles.length) throw new Error('The provider returned no usable candles for this instrument.');
  return { symbol: payload.symbol || providerSymbol, interval, source: 'biquote', candles };
}


/*
 * MT5 bridge with persistent Supabase storage.
 * The secret key is server-only and is never sent to the browser or MT5 terminal.
 */
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
const mt5Admin = process.env.SUPABASE_SECRET_KEY
  ? createClient(SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    })
  : null;
const mt5Rate = new Map();
const sha256 = value => createHash('sha256').update(value).digest('hex');
function mt5Limit(key, max = 30) {
  const now = Date.now();
  const recent = (mt5Rate.get(key) || []).filter(t => now - t < 60_000);
  if (recent.length >= max) return false;
  recent.push(now); mt5Rate.set(key, recent);
  if (mt5Rate.size > 5000) {
    for (const [id, entries] of mt5Rate) {
      if (!entries.some(t => now - t < 60_000)) mt5Rate.delete(id);
    }
  }
  return true;
}
function requireMt5Store(res) {
  if (mt5Admin) return true;
  res.status(503).json({ error: 'Persistent MT5 storage is not configured on the server.' });
  return false;
}
function requireNexuselUser(req, res, next) {
  const match = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'Sign in to Nexusel first.' });
  authClient.auth.getUser(match[1]).then(({ data, error }) => {
    if (error || !data?.user) return res.status(401).json({ error: 'Your Nexusel session is invalid or expired.' });
    req.authUser = data.user;
    next();
  }).catch(() => res.status(401).json({ error: 'Could not verify your Nexusel session.' }));
}

app.post('/api/mt5/pairing/create', requireNexuselUser, async (req, res) => {
  if (!requireMt5Store(res)) return;
  if (!mt5Limit('pair-create:' + req.authUser.id, 5)) return res.status(429).json({ error: 'Too many pairing attempts. Wait one minute.' });
  const now = new Date();
  const code = randomBytes(5).toString('hex').toUpperCase();
  const { error } = await mt5Admin.from('mt5_pairings').insert({
    code_hash: sha256(code),
    user_id: req.authUser.id,
    expires_at: new Date(now.getTime() + 300_000).toISOString()
  });
  if (error) {
    console.error('MT5 pairing storage error:', error.code || 'database_error');
    return res.status(503).json({ error: 'Could not create a pairing code. Please try again.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ code, expiresInSeconds: 300, status: 'awaiting_mt5_claim' });
});

app.post('/api/mt5/pairing/claim', async (req, res) => {
  if (!requireMt5Store(res)) return;
  const ip = req.ip || 'unknown';
  if (!mt5Limit('pair-claim:' + ip, 10)) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
  const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
  const brokerServer = typeof req.body?.brokerServer === 'string' ? req.body.brokerServer.slice(0, 100) : '';
  const accountLogin = typeof req.body?.accountLogin === 'string' ? req.body.accountLogin.slice(0, 40) : '';
  if (!/^[A-F0-9]{10}$/.test(code)) return res.status(400).json({ error: 'Invalid pairing code.' });
  if (!brokerServer.trim() || !/^\d{1,40}$/.test(accountLogin)) {
    return res.status(400).json({ error: 'A valid broker server and MT5 account login are required for secure pairing.' });
  }

  const { data: pairing, error: pairingError } = await mt5Admin
    .from('mt5_pairings')
    .update({ used_at: new Date().toISOString() })
    .eq('code_hash', sha256(code))
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString())
    .select('user_id')
    .maybeSingle();

  if (pairingError) {
    console.error('MT5 claim storage error:', pairingError.code || 'database_error');
    return res.status(503).json({ error: 'Could not verify the pairing code. Please try again.' });
  }
  if (!pairing) return res.status(401).json({ error: 'Pairing code is invalid, expired, or already used.' });

  const token = randomBytes(32).toString('base64url');
  const { error: sessionError } = await mt5Admin.from('mt5_sessions').insert({
    token_hash: sha256(token),
    user_id: pairing.user_id,
    broker_server: brokerServer || null,
    account_login: accountLogin || null
  });
  if (sessionError) {
    console.error('MT5 session storage error:', sessionError.code || 'database_error');
    return res.status(503).json({ error: 'Pairing was verified but the terminal session could not be saved. Generate a new pairing code and try again.' });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.json({ token, tokenType: 'Bearer', status: 'paired', heartbeatSeconds: 30 });
});

app.post('/api/mt5/heartbeat', async (req, res) => {
  if (!requireMt5Store(res)) return;
  const match = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'MT5 device token required.' });
  const tokenHash = sha256(match[1]);
  if (!mt5Limit('heartbeat:' + tokenHash, 4)) return res.status(429).json({ error: 'Heartbeat rate too high.' });

  const account = req.body?.account && typeof req.body.account === 'object' ? req.body.account : {};
  const { data: boundSession, error: boundError } = await mt5Admin.from('mt5_sessions')
    .select('broker_server,account_login')
    .eq('token_hash', tokenHash)
    .is('revoked_at', null)
    .maybeSingle();
  if (boundError) {
    console.error('MT5 heartbeat identity lookup error:', boundError.code || 'database_error');
    return res.status(503).json({ error: 'Could not verify the paired MT5 account.' });
  }
  if (!boundSession) return res.status(401).json({ error: 'MT5 session is invalid. Pair this terminal again.' });

  const reportedServer = typeof account.brokerServer === 'string' ? account.brokerServer.trim().slice(0, 100) : '';
  const reportedLogin = String(account.login ?? '').trim().slice(0, 40);
  if (!reportedServer || !reportedLogin ||
      reportedServer !== String(boundSession.broker_server || '') ||
      reportedLogin !== String(boundSession.account_login || '')) {
    return res.status(409).json({ error: 'The connected MT5 account does not match the account originally paired. No execution is permitted.' });
  }

  const update = { last_seen_at: new Date().toISOString() };
  if (typeof account.demo === 'boolean') update.environment = account.demo ? 'demo' : 'live';

  // Accept only known, finite account metrics. Never trust arbitrary terminal payload fields.
  const numericFields = ['balance', 'equity', 'profit', 'margin', 'freeMargin', 'marginLevel', 'dailyDrawdownPct', 'maxRiskPerTradePct'];
  const snapshot = {};
  for (const field of numericFields) {
    const value = account[field];
    if (typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1e12) snapshot[field] = value;
  }
  for (const field of ['openPositions', 'pendingOrders']) {
    const value = account[field];
    if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 1000000) snapshot[field] = value;
  }
  if (typeof account.dailyRiskVerified === 'boolean') snapshot.dailyRiskVerified = account.dailyRiskVerified;
  if (typeof account.dailyRiskReason === 'string') snapshot.dailyRiskReason = account.dailyRiskReason.slice(0, 300);
  for (const field of ['currency', 'company', 'name', 'tradeMode']) {
    if (typeof account[field] === 'string') snapshot[field] = account[field].slice(0, 80);
  }
  if (typeof account.leverage === 'number' && Number.isInteger(account.leverage) && account.leverage >= 0 && account.leverage <= 1000000) {
    snapshot.leverage = account.leverage;
  }
  if (Object.keys(snapshot).length) update.account_snapshot = snapshot;

  const { data, error } = await mt5Admin.from('mt5_sessions')
    .update(update)
    .eq('token_hash', tokenHash)
    .is('revoked_at', null)
    .select('token_hash')
    .maybeSingle();

  if (error) {
    console.error('MT5 heartbeat storage error:', error.code || 'database_error');
    return res.status(503).json({ error: 'Could not update the terminal connection.' });
  }
  if (!data) return res.status(401).json({ error: 'MT5 session is invalid. Pair this terminal again.' });

  res.setHeader('Cache-Control', 'no-store');
  return res.json({ ok: true, paired: true, orderExecution: 'disabled', serverTime: new Date().toISOString() });
});

// Secure command-queue foundation. Queueing is separate from execution: the MT5
// terminal poll remains hard-disabled until its independent risk/execution layer is tested.
app.post('/api/mt5/commands/queue', requireNexuselUser, async (req, res) => {
  if (!requireMt5Store(res)) return;
  if (!mt5Limit('mt5-command-queue:' + req.authUser.id, 10)) {
    return res.status(429).json({ error: 'Too many command requests. Wait before trying again.' });
  }
  const { data: sessions, error: sessionError } = await mt5Admin.from('mt5_sessions')
    .select('user_id,broker_server,account_login,environment,last_seen_at,revoked_at,account_snapshot')
    .eq('user_id', req.authUser.id).is('revoked_at', null)
    .order('created_at', { ascending: false }).limit(10);
  if (sessionError) return res.status(503).json({ error: 'Could not verify the paired MT5 account.' });
  const session = (sessions || []).find(item => item.environment === 'demo' && item.last_seen_at && Date.now() - Date.parse(item.last_seen_at) < 90_000);
  if (!session) return res.status(409).json({ error: 'A recently connected demo MT5 account is required. Live accounts are not eligible.' });
  const serverRisk = evaluateMt5SnapshotRisk(session.account_snapshot);
  if (!serverRisk.allowed) {
    return res.status(409).json({ error: serverRisk.reason, executionEnabled: false });
  }

  const agent = typeof req.body?.agent === 'string' ? req.body.agent : '';
  const requestedSymbolRaw = typeof req.body?.symbol === 'string' ? req.body.symbol.trim() : '';
  const requestedSymbol = requestedSymbolRaw.toUpperCase();
  // Normalize Bitcoin aliases to Exness's exact Market Watch spelling while preserving other broker symbols.
  const isExness = /^EXNESS-/i.test(session.broker_server);
  const symbol = isExness && ['BTCUSDT', 'BTCUSD', 'BTCUSDM'].includes(requestedSymbol) ? 'BTCUSDm' : requestedSymbolRaw;
  const direction = typeof req.body?.direction === 'string' ? req.body.direction.toUpperCase() : '';
  const entry = Number(req.body?.entry);
  const stopLoss = Number(req.body?.stopLoss);
  const takeProfit = Number(req.body?.takeProfit);
  const idempotencyKey = typeof req.body?.idempotencyKey === 'string' ? req.body.idempotencyKey.trim() : '';
  if (!['scalper', 'day', 'swing'].includes(agent) || !/^[A-Za-z0-9._-]{3,30}$/.test(symbol) ||
      !['BUY', 'SELL'].includes(direction) || ![entry, stopLoss, takeProfit].every(Number.isFinite) ||
      entry <= 0 || stopLoss <= 0 || takeProfit <= 0 ||
      (direction === 'BUY' ? !(stopLoss < entry && takeProfit > entry) : !(stopLoss > entry && takeProfit < entry)) ||
      !/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) {
    return res.status(400).json({ error: 'Invalid signal. A valid agent, symbol, direction, entry, stop loss, take profit and idempotency key are required.' });
  }
  const { data: existing, error: existingError } = await mt5Admin.from('mt5_order_commands')
    .select('id,status,expires_at').eq('user_id', req.authUser.id).eq('idempotency_key', idempotencyKey).maybeSingle();
  if (existingError) return res.status(503).json({ error: 'Could not check command idempotency.' });
  if (existing) return res.json({ queued: true, duplicate: true, command: existing, executionEnabled: false });

  const { data: command, error } = await mt5Admin.from('mt5_order_commands').insert({
    user_id: req.authUser.id,
    broker_server: session.broker_server,
    account_login: session.account_login,
    environment: 'demo',
    agent,
    command_type: 'open_market',
    payload: { symbol, direction, entryReference: entry, stopLoss, takeProfit, riskPolicy: { maxRiskPct: 0.5, maxDailyLossPct: 2, maxOpenPositions: 1 } },
    idempotency_key: idempotencyKey,
    status: 'pending',
    expires_at: new Date(Date.now() + 5 * 60_000).toISOString()
  }).select('id,status,expires_at').single();
  if (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'This signal was already submitted. Use a new idempotency key for a new signal.' });
    console.error('MT5 command queue error:', error.code || 'database_error');
    return res.status(503).json({ error: 'Could not queue the demo command.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(201).json({ queued: true, command, executionEnabled: false, message: 'Stored for integration testing only. The MT5 terminal is not permitted to retrieve or execute commands yet.' });
});

// Deliberately locked: no terminal polling or order acknowledgement is enabled in this build.
app.get('/api/mt5/commands/next', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(423).json({ enabled: false, commands: [], executionEnabled: false, error: 'MT5 command delivery is locked pending terminal-side risk validation and demo execution tests.' });
});

app.post('/api/mt5/commands/ack', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(423).json({ accepted: false, executionEnabled: false, error: 'MT5 command acknowledgements are locked until terminal execution is implemented and tested.' });
});

// Preflight-only delivery channel. It may claim demo commands for terminal risk
// validation, but it never authorizes or records broker order execution.
app.get('/api/mt5/commands/preflight-next', async (req, res) => {
  if (!requireMt5Store(res)) return;
  const match = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'MT5 device token required.' });
  const tokenHash = sha256(match[1]);
  if (!mt5Limit('mt5-preflight-poll:' + tokenHash, 4)) {
    return res.status(429).json({ error: 'Preflight polling rate too high.' });
  }

  const { data: session, error: sessionError } = await mt5Admin.from('mt5_sessions')
    .select('user_id,broker_server,account_login,environment,last_seen_at,account_snapshot')
    .eq('token_hash', tokenHash).is('revoked_at', null).maybeSingle();
  if (sessionError) return res.status(503).json({ error: 'Could not verify the paired MT5 session.' });
  if (!session) return res.status(401).json({ error: 'MT5 session is invalid. Pair this terminal again.' });
  if (session.environment !== 'demo' || !session.last_seen_at ||
      Date.now() - Date.parse(session.last_seen_at) >= 90_000) {
    return res.status(423).json({ enabled: false, executionEnabled: false, error: 'A fresh demo heartbeat is required for preflight delivery.' });
  }
  const serverRisk = evaluateMt5SnapshotRisk(session.account_snapshot);
  if (!serverRisk.allowed) {
    return res.status(423).json({ enabled: false, deliveryMode: 'preflight_only', executionEnabled: false, error: serverRisk.reason });
  }

  const now = new Date().toISOString();
  await mt5Admin.from('mt5_order_commands')
    .update({ status: 'expired', completed_at: now, error_message: 'Command expired before terminal preflight.' })
    .eq('user_id', session.user_id).eq('broker_server', session.broker_server)
    .eq('account_login', session.account_login).eq('environment', 'demo')
    .in('status', ['pending', 'claimed']).lt('expires_at', now);

  // Recover a preview claim if the terminal disappeared before acknowledging it.
  const staleClaimCutoff = new Date(Date.now() - 60_000).toISOString();
  await mt5Admin.from('mt5_order_commands')
    .update({ status: 'pending', claimed_at: null })
    .eq('user_id', session.user_id).eq('broker_server', session.broker_server)
    .eq('account_login', session.account_login).eq('environment', 'demo')
    .eq('status', 'claimed').lt('claimed_at', staleClaimCutoff).gt('expires_at', now);

  const { data: pending, error: pendingError } = await mt5Admin.from('mt5_order_commands')
    .select('id,agent,command_type,payload,expires_at')
    .eq('user_id', session.user_id).eq('broker_server', session.broker_server)
    .eq('account_login', session.account_login).eq('environment', 'demo')
    .eq('command_type', 'open_market').eq('status', 'pending').gt('expires_at', now)
    .order('created_at', { ascending: true }).limit(5);
  if (pendingError) return res.status(503).json({ error: 'Could not load pending demo commands.' });

  for (const candidate of pending || []) {
    const { data: claimed, error: claimError } = await mt5Admin.from('mt5_order_commands')
      .update({ status: 'claimed', claimed_at: now })
      .eq('id', candidate.id).eq('user_id', session.user_id)
      .eq('broker_server', session.broker_server).eq('account_login', session.account_login)
      .eq('environment', 'demo').eq('command_type', 'open_market')
      .eq('status', 'pending').gt('expires_at', now)
      .select('id,agent,command_type,payload,expires_at').maybeSingle();
    if (claimError) {
      console.error('MT5 preflight claim error:', claimError.code || 'database_error');
      return res.status(503).json({ error: 'Could not claim the demo preflight command.' });
    }
    if (!claimed) continue;
    const payload = claimed.payload && typeof claimed.payload === 'object' ? claimed.payload : {};
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      enabled: true, deliveryMode: 'preflight_only', executionEnabled: false,
      command: {
        id: claimed.id, agent: claimed.agent, commandType: claimed.command_type,
        symbol: payload.symbol, direction: payload.direction,
        stopLoss: payload.stopLoss, takeProfit: payload.takeProfit,
        expiresAt: claimed.expires_at
      }
    });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.json({ enabled: true, deliveryMode: 'preflight_only', executionEnabled: false, command: null });
});

app.post('/api/mt5/commands/preflight-ack', async (req, res) => {
  if (!requireMt5Store(res)) return;
  const match = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'MT5 device token required.' });
  const tokenHash = sha256(match[1]);
  if (!mt5Limit('mt5-preflight-ack:' + tokenHash, 10)) {
    return res.status(429).json({ error: 'Preflight acknowledgement rate too high.' });
  }

  const { data: session, error: sessionError } = await mt5Admin.from('mt5_sessions')
    .select('user_id,broker_server,account_login,environment,last_seen_at')
    .eq('token_hash', tokenHash).is('revoked_at', null).maybeSingle();
  if (sessionError) return res.status(503).json({ error: 'Could not verify the paired MT5 session.' });
  if (!session) return res.status(401).json({ error: 'MT5 session is invalid. Pair this terminal again.' });
  if (session.environment !== 'demo' || !session.last_seen_at ||
      Date.now() - Date.parse(session.last_seen_at) >= 90_000) {
    return res.status(423).json({ accepted: false, executionEnabled: false, error: 'A fresh demo heartbeat is required.' });
  }

  const commandId = typeof req.body?.commandId === 'string' ? req.body.commandId : '';
  const preflightPassed = req.body?.preflightPassed === true;
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.slice(0, 500) : '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(commandId) || !reason) {
    return res.status(400).json({ accepted: false, executionEnabled: false, error: 'A valid command ID and preflight result are required.' });
  }

  const now = new Date().toISOString();
  const { data: command, error } = await mt5Admin.from('mt5_order_commands')
    .update({
      status: 'rejected',
      result: { stage: 'terminal_preflight_only', preflightPassed, executionEnabled: false, reason },
      error_message: preflightPassed ? 'Preflight passed; order submission remains locked.' : reason,
      completed_at: now
    })
    .eq('id', commandId).eq('user_id', session.user_id)
    .eq('broker_server', session.broker_server).eq('account_login', session.account_login)
    .eq('environment', 'demo').eq('status', 'claimed').gt('expires_at', now)
    .select('id,status,result,completed_at').maybeSingle();
  if (error) {
    console.error('MT5 preflight acknowledgement error:', error.code || 'database_error');
    return res.status(503).json({ accepted: false, executionEnabled: false, error: 'Could not save the preflight result.' });
  }
  if (!command) return res.status(409).json({ accepted: false, executionEnabled: false, error: 'Command is no longer claimable or does not belong to this terminal session.' });
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ accepted: true, command, deliveryMode: 'preflight_only', executionEnabled: false });
});

app.post('/api/mt5/deals/sync', async (req, res) => {
  if (!requireMt5Store(res)) return;
  const match = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: 'MT5 device token required.' });
  const tokenHash = sha256(match[1]);
  if (!mt5Limit('deals-sync:' + tokenHash, 6)) return res.status(429).json({ error: 'Trade history sync rate too high.' });

  const { data: session, error: sessionError } = await mt5Admin.from('mt5_sessions')
    .select('user_id,broker_server,account_login')
    .eq('token_hash', tokenHash)
    .is('revoked_at', null)
    .maybeSingle();
  if (sessionError) {
    console.error('MT5 deal session lookup error:', sessionError.code || 'database_error');
    return res.status(503).json({ error: 'Could not verify the MT5 session.' });
  }
  if (!session) return res.status(401).json({ error: 'MT5 session is invalid. Pair this terminal again.' });

  const incoming = Array.isArray(req.body?.deals) ? req.body.deals : null;
  if (!incoming || incoming.length > 100) return res.status(400).json({ error: 'Send between 1 and 100 closed deals per batch.' });
  const rows = [];
  for (const deal of incoming) {
    const ticket = String(deal?.ticket ?? '');
    const symbol = typeof deal?.symbol === 'string' ? deal.symbol.trim().slice(0, 40) : '';
    const dealTime = Number(deal?.time);
    const type = typeof deal?.type === 'string' ? deal.type.slice(0, 20) : '';
    const volume = Number(deal?.volume);
    const price = Number(deal?.price);
    const profit = Number(deal?.profit);
    const commission = Number(deal?.commission ?? 0);
    const swap = Number(deal?.swap ?? 0);
    const fee = Number(deal?.fee ?? 0);
    if (!/^\d{1,24}$/.test(ticket) || !symbol || !Number.isInteger(dealTime) || dealTime < 1 ||
        !type || [volume, price, profit, commission, swap, fee].some(v => !Number.isFinite(v) || Math.abs(v) > 1e12) ||
        volume < 0 || volume > 1e9) {
      return res.status(400).json({ error: 'A closed deal contains invalid fields.' });
    }
    rows.push({
      user_id: session.user_id,
      broker_server: session.broker_server || '',
      account_login: session.account_login || '',
      deal_ticket: ticket,
      position_id: String(deal?.positionId ?? '').slice(0, 24),
      symbol,
      deal_type: type,
      volume,
      close_price: price,
      profit,
      commission,
      swap,
      fee,
      net_pnl: Number((profit + commission + swap + fee).toFixed(8)),
      deal_time: new Date(dealTime * 1000).toISOString(),
      magic: String(deal?.magic ?? '').slice(0, 24),
      comment: typeof deal?.comment === 'string' ? deal.comment.slice(0, 120) : ''
    });
  }
  const { data, error } = await mt5Admin.from('mt5_closed_deals')
    .upsert(rows, { onConflict: 'user_id,broker_server,account_login,deal_ticket', ignoreDuplicates: true })
    .select('deal_ticket');
  if (error) {
    console.error('MT5 deal history storage error:', error.code || 'database_error');
    return res.status(503).json({ error: 'Could not save MT5 closed-deal history.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ ok: true, received: rows.length, inserted: data?.length ?? 0, orderExecution: 'disabled' });
});

app.get('/api/mt5/status', requireNexuselUser, async (req, res) => {
  if (!requireMt5Store(res)) return;
  const { data, error } = await mt5Admin.from('mt5_sessions')
    .select('token_hash,broker_server,account_login,environment,last_seen_at,account_snapshot,created_at')
    .eq('user_id', req.authUser.id)
    .is('revoked_at', null)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('MT5 status storage error:', error.code || 'database_error');
    return res.status(503).json({ error: 'Could not load MT5 connection status.' });
  }
  const sessions = (data || []).map(s => ({
    sessionRef: sha256(s.token_hash),
    createdAt: s.created_at || null,
    brokerServer: s.broker_server || null,
    accountLogin: s.account_login || null,
    environment: s.environment || 'unknown',
    connected: Boolean(s.last_seen_at && Date.now() - Date.parse(s.last_seen_at) < 90_000),
    lastSeenAt: s.last_seen_at || null,
    account: s.account_snapshot || null
  }));
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ sessions, orderExecution: 'disabled', persistence: 'supabase' });
});

app.post('/api/mt5/sessions/revoke', requireNexuselUser, async (req, res) => {
  if (!requireMt5Store(res)) return;
  const sessionRef = typeof req.body?.sessionRef === 'string' ? req.body.sessionRef.trim().toLowerCase() : '';
  if (!/^[a-f0-9]{64}$/.test(sessionRef)) {
    return res.status(400).json({ error: 'Choose a valid connection to disconnect.' });
  }

  const { data: sessions, error: lookupError } = await mt5Admin
    .from('mt5_sessions')
    .select('token_hash')
    .eq('user_id', req.authUser.id)
    .is('revoked_at', null);

  if (lookupError) {
    console.error('MT5 revoke lookup error:', lookupError.code || 'database_error');
    return res.status(503).json({ error: 'Could not locate that broker connection.' });
  }
  const match = (sessions || []).find(session => sha256(session.token_hash) === sessionRef);
  if (!match) return res.status(404).json({ error: 'That connection was not found or is already disconnected.' });

  const { data, error } = await mt5Admin.from('mt5_sessions')
    .update({ revoked_at: new Date().toISOString() })
    .eq('user_id', req.authUser.id)
    .eq('token_hash', match.token_hash)
    .is('revoked_at', null)
    .select('token_hash')
    .maybeSingle();

  if (error) {
    console.error('MT5 revoke update error:', error.code || 'database_error');
    return res.status(503).json({ error: 'Could not disconnect this broker account.' });
  }
  if (!data) return res.status(404).json({ error: 'That connection is already disconnected.' });
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ ok: true, disconnected: true, orderExecution: 'disabled' });
});


app.get('/api/nexus/agents/config', requireNexuselUser, async (req, res) => {
  if (!requireMt5Store(res)) return;
  const { data, error } = await mt5Admin.from('nexus_agent_configs')
    .select('agent,enabled,symbol,timeframe,next_run_at,last_run_at,last_status,last_error,updated_at')
    .eq('user_id', req.authUser.id);
  if (error) return res.status(503).json({ error: 'Could not load saved agent schedules.' });
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ configs: data || [], scheduling: 'server_side', executionEnabled: false });
});

app.post('/api/nexus/agents/config', requireNexuselUser, async (req, res) => {
  if (!requireMt5Store(res)) return;
  const config = {
    agent: typeof req.body?.agent === 'string' ? req.body.agent : '',
    symbol: typeof req.body?.symbol === 'string' ? req.body.symbol.trim() : '',
    timeframe: typeof req.body?.timeframe === 'string' ? req.body.timeframe : '',
    enabled: req.body?.enabled
  };
  const validation = validateNexusAgentConfig(config);
  if (!validation.valid) return res.status(400).json({ error: validation.errors.join(' ') });
  const now = new Date().toISOString();
  const interval = getNexusAgentInterval(config.agent);
  const { data, error } = await mt5Admin.from('nexus_agent_configs').upsert({
    user_id: req.authUser.id,
    agent: config.agent,
    enabled: config.enabled,
    symbol: config.symbol,
    timeframe: config.timeframe,
    next_run_at: config.enabled ? now : null,
    last_error: null,
    updated_at: now
  }, { onConflict: 'user_id,agent' })
    .select('agent,enabled,symbol,timeframe,next_run_at,last_run_at,last_status,last_error,updated_at')
    .single();
  if (error) {
    console.error('Nexus agent config save error:', error.code || 'database_error');
    return res.status(503).json({ error: 'Could not save the agent schedule.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ config: data, intervalSeconds: interval, scheduling: 'server_side', executionEnabled: false });
});

app.get('/api/nexus/agents/runs', requireNexuselUser, async (req, res) => {
  if (!requireMt5Store(res)) return;
  const { data, error } = await mt5Admin.from('nexus_agent_runs')
    .select('id,agent,symbol,timeframe,decision,confluence_score,run_status,analysis,data_source,error_message,created_at')
    .eq('user_id', req.authUser.id)
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) return res.status(503).json({ error: 'Could not load agent analysis history.' });
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ runs: data || [], executionEnabled: false });
});

async function monitorAllOpenPaperTrades() {
  // Outcome monitoring is cloud-side and independent of enabled agent schedules
  // or the paired MT5 terminal. Disabled agents' open paper trades remain monitored.
  const { data: pending, error } = await mt5Admin.from('nexus_learning_records')
    .select('id,user_id,agent,symbol,timeframe,direction,signal_price,entry_price,stop_loss,take_profit,created_at,market_context')
    .eq('status', 'pending')
    .limit(500);
  if (error) throw new Error('Open paper trades could not be loaded for monitoring.');

  const trades = (pending || []).filter(row => row.market_context?.paperTrade === true);
  const groups = new Map();
  for (const trade of trades) {
    const key = String(trade.symbol || '') + '|' + String(trade.timeframe || '');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(trade);
  }

  let checked = 0;
  let closed = 0;
  const failures = [];
  for (const rows of groups.values()) {
    const sample = rows[0];
    try {
      const market = await getMarketCandles(toNexusProviderSymbol(sample.symbol), sample.timeframe, 500);
      for (const trade of rows) {
        checked++;
        const openedAt = Date.parse(trade.created_at);
        if (!Number.isFinite(openedAt)) continue;
        let hit = null;
        for (const candle of market.candles) {
          if (candle.time * 1000 <= openedAt || candle.isOpen) continue;
          const stop = Number(trade.stop_loss);
          const target = Number(trade.take_profit);
          const isBuy = trade.direction === 'BUY';
          const hitStop = isBuy ? candle.low <= stop : candle.high >= stop;
          const hitTarget = isBuy ? candle.high >= target : candle.low <= target;
          if (hitStop || hitTarget) {
            hit = {
              status: hitStop ? 'loss' : 'win',
              price: hitStop ? stop : target,
              time: candle.time,
              reason: hitStop
                ? (hitTarget ? 'Both TP and SL were inside one candle; conservatively counted as SL.' : 'Stop loss touched.')
                : 'Take profit touched.'
            };
            break;
          }
        }
        if (!hit) continue;

        const entry = Number(trade.entry_price ?? trade.signal_price);
        const risk = Math.abs(entry - Number(trade.stop_loss));
        const reward = Math.abs(Number(trade.take_profit) - entry);
        const outcomeR = risk > 0 ? Number(((hit.status === 'win' ? reward : -risk) / risk).toFixed(4)) : null;
        const pipSpec = getPipSpec(market.symbol);
        const signedMove = trade.direction === 'SELL' ? entry - hit.price : hit.price - entry;
        const outcomePips = pipSpec.size > 0 ? Number((signedMove / pipSpec.size).toFixed(1)) : null;
        const { data: updated, error: updateError } = await mt5Admin.from('nexus_learning_records').update({
          status: hit.status,
          exit_price: hit.price,
          outcome_r: outcomeR,
          market_context: { ...(trade.market_context || {}), pipSize: pipSpec.size, pipUnit: pipSpec.label, outcomePips },
          outcome_notes: 'SIMULATED PAPER TRADE · Cloud-monitored BiQuote candle outcome. ' + hit.reason,
          closed_at: new Date(hit.time * 1000).toISOString()
        }).eq('id', trade.id).eq('user_id', trade.user_id).eq('status', 'pending')
          .select('id').maybeSingle();
        if (updateError) throw new Error('A paper-trade outcome could not be saved.');
        if (updated) closed++;
      }
    } catch (error) {
      failures.push({ symbol: sample.symbol, timeframe: sample.timeframe, error: String(error?.message || 'Market monitoring failed.').slice(0, 200) });
    }
  }
  return { checked, closed, groups: groups.size, failures };
}


async function getNexusSignalEligibility({ userId, agent, symbol }) {
  const { data: records, error } = await mt5Admin.from('nexus_learning_records')
    .select('id,status,direction,created_at,closed_at,outcome_r,market_context')
    .eq('user_id', userId)
    .eq('agent', agent)
    .eq('symbol', symbol)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw new Error('Signal frequency history could not be checked.');
  const eligibility = evaluateNexusSignalEligibility({
    agent,
    records: records || [],
    now: new Date(),
    timeZone: process.env.NEXUS_SIGNAL_TIME_ZONE || 'Africa/Blantyre'
  });
  return { ...eligibility, history: records || [] };
}

function enforceNexusSignalEligibility(analysis, { history, ...eligibility }) {
  applyOutcomeFeedback(analysis, history);
  analysis.signalEligibility = eligibility;
  if (!eligibility.allowed && ['BUY', 'SELL'].includes(String(analysis.decision || '').toUpperCase())) {
    analysis.decision = 'WAIT';
    analysis.side = null;
    analysis.status = 'no_setup';
    delete analysis.setup;
    analysis.reasons = [eligibility.reason];
  }
  return analysis;
}

// Called by Supabase Cron. This endpoint is not exposed to browser sessions.
app.post('/api/nexus/internal/agent-cycle', async (req, res) => {
  const expected = process.env.NEXUS_WORKER_SECRET || '';
  const supplied = String(req.headers['x-nexus-worker-secret'] || '');
  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(supplied);
  if (!expected || expectedBytes.length !== suppliedBytes.length ||
      !timingSafeEqual(expectedBytes, suppliedBytes)) {
    return res.status(401).json({ error: 'Internal scheduler authentication failed.' });
  }
  if (!requireMt5Store(res)) return;
  const now = new Date();
  const nowIso = now.toISOString();
  const { data: due, error: dueError } = await mt5Admin.from('nexus_agent_configs')
    .select('user_id,agent,symbol,timeframe,next_run_at')
    .eq('enabled', true)
    .lte('next_run_at', nowIso)
    .order('next_run_at', { ascending: true })
    .limit(20);
  if (dueError) return res.status(503).json({ error: 'Could not load due agent schedules.' });

  let paperMonitoring;
  try {
    paperMonitoring = await monitorAllOpenPaperTrades();
  } catch (error) {
    paperMonitoring = { checked: 0, closed: 0, groups: 0, failures: [{ error: String(error?.message || 'Paper-trade monitoring failed.').slice(0, 200) }] };
  }

  let processed = 0;
  let skipped = 0;
  const failures = [];
  for (const config of due || []) {
    const intervalSeconds = getNexusAgentInterval(config.agent);
    if (!intervalSeconds || !config.next_run_at) { skipped++; continue; }
    const nextRun = new Date(now.getTime() + intervalSeconds * 1000).toISOString();
    const { data: claim, error: claimError } = await mt5Admin.from('nexus_agent_configs')
      .update({ next_run_at: nextRun, last_status: 'running', last_error: null, updated_at: nowIso })
      .eq('user_id', config.user_id).eq('agent', config.agent)
      .eq('enabled', true).eq('next_run_at', config.next_run_at)
      .select('user_id')
      .maybeSingle();
    if (claimError || !claim) { skipped++; continue; }
    try {
      const providerSymbol = toNexusProviderSymbol(config.symbol);
      const market = await getMarketCandles(providerSymbol, config.timeframe, 180);
      const analysis = analyseMarket({
        candles: market.candles,
        agent: config.agent,
        symbol: config.symbol,
        timeframe: config.timeframe
      });
      const signalEligibility = await getNexusSignalEligibility({
        userId: config.user_id, agent: config.agent, symbol: market.symbol
      });
      enforceNexusSignalEligibility(analysis, signalEligibility);

      // Signal creation remains part of the agent cycle; outcome monitoring is separate.
      let paperTradeUpdate = null;
      if (['BUY', 'SELL'].includes(String(analysis.decision || '').toUpperCase()) &&
          Number(analysis.confluenceScore) >= 4 && analysis.setup) {
        const entry = Number(analysis.setup.entryReference);
        const stop = Number(analysis.setup.stopLoss);
        const target = Number(analysis.setup.takeProfit);
        const direction = String(analysis.decision).toUpperCase();
        if ([entry, stop, target].every(Number.isFinite) &&
            (direction === 'BUY' ? stop < entry && target > entry : stop > entry && target < entry)) {
          const closedBars = market.candles.filter(candle => !candle.isOpen);
          const signalBar = closedBars[closedBars.length - 1];
          const signalBarTime = signalBar?.time || Math.floor(Date.now() / 1000);
          const { data: duplicateRows, error: duplicateError } = await mt5Admin.from('nexus_learning_records')
            .select('id,market_context').eq('user_id', config.user_id).eq('agent', config.agent)
            .eq('symbol', market.symbol)
            .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()).limit(100);
          if (duplicateError) throw new Error('Paper-trade duplicate check failed.');
          const duplicate = (duplicateRows || []).some(row =>
            row.market_context?.paperTrade === true &&
            row.market_context?.signalBarTime === signalBarTime &&
            row.market_context?.direction === direction
          );
          if (!duplicate) {
            const pipSpec = getPipSpec(market.symbol);
            const { data: createdPaper, error: createPaperError } = await mt5Admin.from('nexus_learning_records').insert({
              user_id: config.user_id, agent: config.agent, strategy_version: 'paper-2.0',
              symbol: market.symbol, timeframe: config.timeframe, direction,
              signal_price: entry, entry_price: entry, stop_loss: stop, take_profit: target,
              confidence: Number(analysis.confluenceScore) * 20, status: 'pending',
              market_context: {
                paperTrade: true, direction, signalBarTime, source: 'BiQuote OHLC',
                priceType: 'indicative', pipSize: pipSpec.size, pipUnit: pipSpec.label,
                confluenceScore: analysis.confluenceScore, maxConfluenceScore: analysis.maxConfluenceScore
              },
              outcome_notes: 'SIMULATED PAPER TRADE · No broker order was placed.'
            }).select('id').single();
            if (createPaperError) throw new Error('Paper trade could not be recorded.');
            paperTradeUpdate = { opened: true, recordId: createdPaper.id };
          } else {
            paperTradeUpdate = { duplicate: true };
          }
        }
      }
      analysis.paperTrade = paperTradeUpdate;
      const { error: insertError } = await mt5Admin.from('nexus_agent_runs').insert({
        user_id: config.user_id,
        agent: config.agent,
        symbol: config.symbol,
        timeframe: config.timeframe,
        decision: analysis.decision || 'WAIT',
        confluence_score: Number.isInteger(analysis.confluenceScore) ? analysis.confluenceScore : 0,
        run_status: analysis.status === 'candidate' ? 'candidate' : 'no_setup',
        analysis,
        data_source: 'biquote'
      });
      if (insertError) throw new Error('Analysis could not be saved.');
      await mt5Admin.from('nexus_agent_configs').update({
        last_run_at: new Date().toISOString(),
        last_status: analysis.decision || 'WAIT',
        last_error: null
      }).eq('user_id', config.user_id).eq('agent', config.agent);
      processed++;
    } catch (error) {
      const message = String(error?.message || 'Market analysis failed.').slice(0, 300);
      await mt5Admin.from('nexus_agent_runs').insert({
        user_id: config.user_id,
        agent: config.agent,
        symbol: config.symbol,
        timeframe: config.timeframe,
        decision: 'WAIT',
        confluence_score: 0,
        run_status: 'error',
        analysis: {},
        data_source: 'biquote',
        error_message: message
      });
      await mt5Admin.from('nexus_agent_configs').update({
        last_run_at: new Date().toISOString(),
        last_status: 'error',
        last_error: message
      }).eq('user_id', config.user_id).eq('agent', config.agent);
      failures.push({ agent: config.agent, error: message });
    }
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ ok: true, due: due?.length || 0, processed, skipped, failures, paperMonitoring, executionEnabled: false });
});

app.post('/api/nexus/analyze', requireNexuselUser, async (req, res) => {
  const agent = typeof req.body?.agent === 'string' ? req.body.agent : 'day';
  const symbol = typeof req.body?.symbol === 'string' ? req.body.symbol.slice(0, 30) : 'XAU/USD';
  const timeframe = typeof req.body?.timeframe === 'string' && MARKET_INTERVALS.has(req.body.timeframe)
    ? req.body.timeframe : '15m';

  if (!['scalper', 'day', 'swing'].includes(agent)) {
    return res.status(400).json({ error: 'Choose a valid Nexus agent.' });
  }
  if (!mt5Limit('native-analysis:' + req.authUser.id, 12)) {
    return res.status(429).json({ error: 'Analysis limit reached. Please wait before requesting another analysis.' });
  }
  if (!requireMt5Store(res)) return;

  try {
    const market = await getMarketCandles(symbol, timeframe, 180);
    const analysis = analyseMarket({
      candles: market.candles,
      agent,
      symbol: market.symbol,
      timeframe
    });
    const signalEligibility = await getNexusSignalEligibility({
      userId: req.authUser.id, agent, symbol: market.symbol
    });
    enforceNexusSignalEligibility(analysis, signalEligibility);
    let paperTradeUpdate = null;
    // Paper-trade tracking runs during each agent's automatic monitoring requests.
    // It uses completed BiQuote candles and never sends orders to MT5.
    if (['scalper', 'day', 'swing'].includes(agent) && req.body?.recordLearning === false && mt5Admin) {
      const { data: openRows, error: openError } = await mt5Admin.from('nexus_learning_records')
        .select('id,direction,signal_price,entry_price,stop_loss,take_profit,created_at,market_context')
        .eq('user_id', req.authUser.id).eq('agent', agent).eq('symbol', market.symbol)
        .eq('status', 'pending').order('created_at', { ascending: true }).limit(100);
      if (openError) throw new Error('Paper-trade history could not be checked.');
      const openPaper = (openRows || []).filter(row => row.market_context?.paperTrade === true);
      if (openPaper.length) {
        const trade = openPaper[0];
        const entryTime = Date.parse(trade.created_at);
        let hit = null;
        for (const candle of market.candles) {
          if (!Number.isFinite(entryTime) || candle.time * 1000 <= entryTime) continue;
          const hitStop = trade.direction === 'BUY'
            ? candle.low <= Number(trade.stop_loss) : candle.high >= Number(trade.stop_loss);
          const hitTarget = trade.direction === 'BUY'
            ? candle.high >= Number(trade.take_profit) : candle.low <= Number(trade.take_profit);
          if (hitStop || hitTarget) {
            // If both levels fall inside one OHLC candle, assume the stop was hit first.
            hit = hitStop
              ? { status: 'loss', price: Number(trade.stop_loss), reason: hitTarget ? 'Both TP and SL were inside the same candle; conservatively counted as SL.' : 'Stop loss touched.' }
              : { status: 'win', price: Number(trade.take_profit), reason: 'Take profit touched.' };
            break;
          }
        }
        if (hit) {
          const risk = Math.abs(Number(trade.entry_price ?? trade.signal_price) - Number(trade.stop_loss));
          const reward = Math.abs(Number(trade.take_profit) - Number(trade.entry_price ?? trade.signal_price));
          const outcomeR = risk > 0 ? Number(((hit.status === 'win' ? reward : -risk) / risk).toFixed(4)) : null;
          const pipSpec = getPipSpec(trade.symbol);
          const entryPrice = Number(trade.entry_price ?? trade.signal_price);
          const signedMove = trade.direction === 'SELL' ? entryPrice - hit.price : hit.price - entryPrice;
          const outcomePips = pipSpec.size > 0 ? Number((signedMove / pipSpec.size).toFixed(1)) : null;
          const { error: closeError } = await mt5Admin.from('nexus_learning_records').update({
            status: hit.status, exit_price: hit.price, outcome_r: outcomeR,
            market_context: { ...(trade.market_context || {}), pipSize: pipSpec.size, pipUnit: pipSpec.label, outcomePips },
            outcome_notes: 'SIMULATED PAPER TRADE · BiQuote candle outcome. ' + hit.reason,
            closed_at: new Date().toISOString()
          }).eq('id', trade.id).eq('user_id', req.authUser.id).eq('status', 'pending');
          if (closeError) throw new Error('Paper-trade outcome could not be saved.');
          paperTradeUpdate = { closed: true, outcome: hit.status, exitPrice: hit.price, recordId: trade.id };
        } else {
          paperTradeUpdate = { open: true, recordId: trade.id };
        }
      } else {
        const direction = String(analysis.decision || '').toUpperCase();
        const entry = Number(analysis.setup?.entryReference);
        const stop = Number(analysis.setup?.stopLoss);
        const target = Number(analysis.setup?.takeProfit);
        if (['BUY', 'SELL'].includes(direction) && Number(analysis.confluenceScore) >= 4 &&
            [entry, stop, target].every(Number.isFinite) &&
            (direction === 'BUY' ? stop < entry && target > entry : stop > entry && target < entry)) {
          const closedBars = market.candles.filter(c => !c.isOpen);
          const signalBar = closedBars[closedBars.length - 1];
          const signalBarTime = signalBar?.time || Math.floor(Date.now() / 1000);
          const { data: duplicateRows, error: duplicateError } = await mt5Admin.from('nexus_learning_records')
            .select('id,market_context').eq('user_id', req.authUser.id).eq('agent', agent)
            .eq('symbol', market.symbol)
            .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()).limit(100);
          if (duplicateError) throw new Error('Paper-trade duplicate check failed.');
          const duplicate = (duplicateRows || []).some(row =>
            row.market_context?.paperTrade === true &&
            row.market_context?.signalBarTime === signalBarTime &&
            row.market_context?.direction === direction
          );
          if (!duplicate) {
            const { data: created, error: createError } = await mt5Admin.from('nexus_learning_records').insert({
              user_id: req.authUser.id, agent, strategy_version: 'paper-1.0',
              symbol: market.symbol, timeframe, direction, signal_price: entry,
              entry_price: entry, stop_loss: stop, take_profit: target,
              confidence: Number(analysis.confluenceScore) * 20, status: 'pending',
              market_context: {
                paperTrade: true, direction, signalBarTime, source: 'BiQuote OHLC',
                priceType: 'indicative', pipSize: getPipSpec(market.symbol).size,
                pipUnit: getPipSpec(market.symbol).label, confluenceScore: analysis.confluenceScore,
                maxConfluenceScore: analysis.maxConfluenceScore
              },
              outcome_notes: 'SIMULATED PAPER TRADE · No broker order was placed.'
            }).select('id').single();
            if (createError) throw new Error('Paper trade could not be recorded.');
            paperTradeUpdate = { opened: true, recordId: created.id };
          } else {
            paperTradeUpdate = { duplicate: true };
          }
        }
      }
    }
    let learningRecordId = null;
    let learningSaved = false;
    const recordLearning = req.body?.recordLearning !== false;
    if (mt5Admin && recordLearning) {
      const { data: saved, error: saveError } = await mt5Admin
        .from('nexus_learning_records')
        .insert({
          user_id: req.authUser.id,
          agent,
          strategy_version: '1.0.0',
          symbol: market.symbol,
          timeframe,
          direction: analysis.decision || 'WAIT',
          signal_price: analysis.setup?.entryReference ?? analysis.indicators?.lastClosedPrice ?? null,
          entry_price: analysis.setup?.entryReference ?? null,
          stop_loss: analysis.setup?.stopLoss ?? null,
          take_profit: analysis.setup?.takeProfit ?? null,
          confidence: Number.isInteger(analysis.confluenceScore) ? analysis.confluenceScore * 100 / (analysis.maxConfluenceScore || 1) : 0,
          status: 'pending',
          market_context: {
            engine: analysis.engine,
            paperTrade: ['BUY', 'SELL'].includes(String(analysis.decision || '').toUpperCase()) && !!analysis.setup,
            direction: analysis.decision || 'WAIT',
            source: 'BiQuote OHLC',
            priceType: 'indicative',
            signalBarTime: market.candles.filter(c => !c.isOpen).at(-1)?.time || null,
            confluenceScore: analysis.confluenceScore,
            maxConfluenceScore: analysis.maxConfluenceScore,
            indicators: analysis.indicators || {},
            reasons: (analysis.reasons || []).slice(0, 8)
          },
          outcome_notes: ['BUY', 'SELL'].includes(String(analysis.decision || '').toUpperCase()) && analysis.setup
            ? 'SIMULATED PAPER TRADE · Manual signal tracked with the same TP/SL lockout rules as automatic agents. No broker order was placed.'
            : 'Analysis record · No trade signal was issued.'
        })
        .select('id')
        .single();
      if (saveError) {
        console.error('Nexus learning record error:', saveError.code || 'database_error');
      } else {
        learningRecordId = saved.id;
        learningSaved = true;
      }
    }
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      analysis,
      learning: { saved: learningSaved, recordId: learningRecordId },
      paperTrade: paperTradeUpdate,
      market: {
        source: 'biquote',
        retrievedAt: new Date().toISOString(),
        priceType: 'indicative; verify against broker quotes',
        executionEnabled: false
      }
    });
  } catch (error) {
    console.error('Native Nexus analysis failed:', error.message || 'analysis_error');
    return res.status(502).json({ error: 'Market data or native analysis is temporarily unavailable. No signal was generated.' });
  }
});

app.post('/api/nexus/learning/close', requireNexuselUser, async (req, res) => {
  if (!requireMt5Store(res)) return;
  if (!mt5Limit('learning-close:' + req.authUser.id, 30)) {
    return res.status(429).json({ error: 'Learning update limit reached. Please wait before trying again.' });
  }
  const id = typeof req.body?.recordId === 'string' ? req.body.recordId : '';
  const status = typeof req.body?.status === 'string' ? req.body.status.toLowerCase() : '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return res.status(400).json({ error: 'A valid learning record ID is required.' });
  }
  if (!['win', 'loss', 'breakeven', 'expired'].includes(status)) {
    return res.status(400).json({ error: 'Outcome must be win, loss, breakeven or expired.' });
  }
  const numeric = (value) => value === undefined || value === null || value === '' ? null : Number(value);
  const entryPrice = numeric(req.body?.entryPrice);
  const exitPrice = numeric(req.body?.exitPrice);
  const pnlAmount = numeric(req.body?.pnlAmount);
  const riskAmount = numeric(req.body?.riskAmount);
  if ([entryPrice, exitPrice, pnlAmount, riskAmount].some(value => value !== null && (!Number.isFinite(value) || Math.abs(value) > 1e12))) {
    return res.status(400).json({ error: 'Outcome values must be finite numbers within the accepted range.' });
  }
  if (riskAmount !== null && riskAmount < 0) return res.status(400).json({ error: 'Risk amount cannot be negative.' });
  const outcomeR = pnlAmount !== null && riskAmount !== null && riskAmount > 0
    ? Number((pnlAmount / riskAmount).toFixed(4)) : null;
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.slice(0, 1000) : '';
  const { data, error } = await mt5Admin.from('nexus_learning_records')
    .update({
      status, entry_price: entryPrice, exit_price: exitPrice,
      pnl_amount: pnlAmount, risk_amount: riskAmount,
      outcome_r: outcomeR, outcome_notes: notes,
      closed_at: new Date().toISOString()
    })
    .eq('id', id)
    .eq('user_id', req.authUser.id)
    .eq('status', 'pending')
    .select('id,status,outcome_r')
    .maybeSingle();
  if (error) {
    console.error('Nexus learning close error:', error.code || 'database_error');
    return res.status(503).json({ error: 'Could not save this trade outcome.' });
  }
  if (!data) return res.status(404).json({ error: 'Pending learning record not found for this account.' });
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ saved: true, record: data, executionEnabled: false });
});

app.get('/api/nexus/learning/summary', requireNexuselUser, async (req, res) => {
  if (!requireMt5Store(res)) return;
  if (!mt5Limit('learning-summary:' + req.authUser.id, 30)) {
    return res.status(429).json({ error: 'Learning summary limit reached. Please wait before trying again.' });
  }
  const { data, error } = await mt5Admin.from('nexus_learning_records')
    .select('id,agent,symbol,timeframe,direction,status,signal_price,entry_price,exit_price,stop_loss,take_profit,pnl_amount,risk_amount,outcome_r,created_at,closed_at,market_context,outcome_notes')
    .eq('user_id', req.authUser.id)
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) {
    console.error('Nexus learning summary error:', error.code || 'database_error');
    return res.status(503).json({ error: 'Could not load the learning summary.' });
  }
  const { data: mt5Deals, error: dealsError } = await mt5Admin.from('mt5_closed_deals')
    .select('deal_ticket,symbol,deal_type,volume,close_price,net_pnl,deal_time,broker_server,account_login')
    .eq('user_id', req.authUser.id)
    .order('deal_time', { ascending: false })
    .limit(1000);
  if (dealsError) {
    console.error('MT5 closed-deal history error:', dealsError.code || 'database_error');
    return res.status(503).json({ error: 'Could not load MT5 closed-deal history.' });
  }
  const actualDeals = mt5Deals || [];
  const actualWins = actualDeals.filter(deal => Number(deal.net_pnl) > 0).length;
  const actualLosses = actualDeals.filter(deal => Number(deal.net_pnl) < 0).length;
  const actualNetPnl = actualDeals.reduce((sum, deal) => sum + Number(deal.net_pnl || 0), 0);
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    ...buildLearningSummary(data || []),
    history: (data || []).filter(row => row.closed_at && ['win', 'loss', 'breakeven'].includes(row.status)).map(row => ({ agent: row.agent, status: row.status, closed_at: row.closed_at })),
    actualTradeHistory: {
      source: 'MT5 terminal deal history',
      totalClosedDeals: actualDeals.length,
      wins: actualWins,
      losses: actualLosses,
      breakeven: actualDeals.length - actualWins - actualLosses,
      winRatePct: actualDeals.length ? Number((actualWins / actualDeals.length * 100).toFixed(2)) : null,
      netPnl: Number(actualNetPnl.toFixed(2)),
      recentDeals: actualDeals.slice(0, 25)
    },
    recentRecords: (data || []).slice(0, 25),
    paperTradeHistory: {
      total: (data || []).filter(record => record.market_context?.paperTrade === true).length,
      records: (data || []).filter(record => record.market_context?.paperTrade === true).slice(0, 1000)
    },
    sampleLimit: 1000,
    note: 'Performance statistics describe recorded outcomes only. They are not proof of future performance and do not change trading rules automatically.',
    executionEnabled: false
  });
});

app.delete('/api/nexus/learning/paper-trades', requireNexuselUser, async (req, res) => {
  if (!requireMt5Store(res)) return;
  if (!mt5Limit('learning-clear-paper-trades:' + req.authUser.id, 3)) {
    return res.status(429).json({ error: 'Trade-history clearing limit reached. Please wait before trying again.' });
  }
  // Only remove this user's simulated AI paper trades. Preserve ordinary learning
  // records and verified MT5 broker deals.
  const { data, error } = await mt5Admin.from('nexus_learning_records')
    .delete()
    .eq('user_id', req.authUser.id)
    .contains('market_context', { paperTrade: true })
    .select('id');
  if (error) {
    console.error('Nexus paper-trade history clear error:', error.code || 'database_error');
    return res.status(503).json({ error: 'Could not clear the simulated trade history.' });
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ cleared: (data || []).length, executionEnabled: false });
});

app.get('/api/nexus/knowledge', requireNexuselUser, (req, res) => {
  const agent = typeof req.query.agent === 'string' ? req.query.agent : 'day';
  const knowledge = getNexusKnowledge(agent);
  if (!knowledge) return res.status(400).json({ error: 'Choose a valid Nexus agent.' });
  res.setHeader('Cache-Control', 'no-store');
  return res.json(knowledge);
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    nativeIntelligenceConfigured: true,
    knowledgeBaseVersion: NEXUS_KNOWLEDGE_VERSION,
    externalAssistantConfigured: Boolean(process.env.GEMINI_API_KEY),
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    marketDataConfigured: true,
    marketDataProvider: 'biquote',
    executionEnabled: false
  });
});

const voiceTokenRequests = new Map();

app.post('/api/voice/token', requireNexuselUser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'Live voice is not configured on the server.' });

  const now = Date.now();
  const userKey = req.authUser.id;
  const recent = (voiceTokenRequests.get(userKey) || []).filter(timestamp => now - timestamp < 60_000);
  if (recent.length >= 5) return res.status(429).json({ error: 'Too many voice session attempts. Please wait one minute.' });
  recent.push(now);
  voiceTokenRequests.set(userKey, recent);
  if (voiceTokenRequests.size > 5000) {
    for (const [id, entries] of voiceTokenRequests) {
      if (!entries.some(timestamp => now - timestamp < 60_000)) voiceTokenRequests.delete(id);
    }
  }

  const selectedInstrument = typeof req.body?.instrument === 'string' ? req.body.instrument.slice(0, 30) : 'XAU/USD';
  const selectedInterval = typeof req.body?.interval === 'string' && MARKET_INTERVALS.has(req.body.interval) ? req.body.interval : '1h';
  const instrument = resolveRequestedMarket('', selectedInstrument);
  const interval = selectedInterval;
  let marketContext = 'No verified current candle data is available. Do not invent prices, support/resistance levels, or live trade setups.';
  try {
    const market = await getMarketCandles(instrument, interval, 40);
    const candles = market.candles.slice(-20).map(c => ({
      time: new Date(c.time * 1000).toISOString(),
      open: c.open, high: c.high, low: c.low, close: c.close
    }));
    marketContext = 'Initial indicative BiQuote candle snapshot for ' + market.symbol + ' on ' + interval + ', retrieved ' + new Date().toISOString() + '. These are not guaranteed executable broker prices: ' + JSON.stringify(candles);
  } catch (error) {
    console.error('Live voice market context unavailable:', error.message || 'provider_error');
  }

  const systemInstruction = [
    'You are Nexusel, a warm, confident, natural-sounding voice conversation partner and trading educator.',
    'Speak like a thoughtful human coach: friendly, calm, clear, expressive, concise, and never robotic or overly formal. Use natural pauses and conversational phrasing. Avoid reading markdown, symbols, or long lists aloud.',
    'The active instrument is ' + instrument + ' and timeframe is ' + interval + '.',
    marketContext,
    'The candle snapshot is only an initial context and becomes stale. Never claim it is a continuously refreshed live feed. If asked for current prices or a fresh setup, explain that typed Nexus Intelligence retrieves fresh candles.',
    'Explain trading concepts and risk management responsibly. Never promise profits, encourage reckless risk, or present uncertain analysis as a guaranteed signal.',
    'Keep spoken answers concise and conversational. Ask a short follow-up only when essential.'
  ].join(' ');

  try {
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const newSessionExpiresAt = new Date(Date.now() + 60 * 1000).toISOString();
    const response = await fetch('https://generativelanguage.googleapis.com/v1alpha/auth_tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        uses: 1,
        expireTime: expiresAt,
        newSessionExpireTime: newSessionExpiresAt
      })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.name) {
      console.error('Gemini live token creation failed:', response.status, payload.error?.status || 'provider_error', payload.error?.message || 'no_provider_message');
      return res.status(502).json({ error: 'Google could not create a live voice session. Check Gemini Live API access and project limits.' });
    }
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ token: payload.name, systemInstruction });
  } catch (error) {
    console.error('Gemini live token request failed:', error.message || 'provider_error');
    return res.status(502).json({ error: 'Could not reach the live voice service. Please try again.' });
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
  const isAcademyMode = req.body?.mode === 'academy';

  if (!message) return res.status(400).json({ error: 'Please enter a question.' });
  if (message.length > 4000) return res.status(400).json({ error: 'Please keep each message under 4,000 characters.' });

  const safeHistory = history
    .filter(item => item && ['user', 'model'].includes(item.role) && typeof item.text === 'string')
    .map(item => ({ role: item.role, parts: [{ text: item.text.slice(0, 2000) }] }));

  let marketContext = 'Live market candles were not requested for this Academy lesson.';
  if (!isAcademyMode) {
    marketContext = 'Live market candles could not be retrieved for this instrument. Do not invent current prices or technical levels; explain the limitation.';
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
  }

  const body = {
    systemInstruction: {
      parts: [{ text: isAcademyMode
        ? 'You are the NEXUSEL Trading Academy Coach. Teach the student using the current lesson and section context included in their message. Explain concepts in clear, simple language, build understanding step by step, and use practical hypothetical examples when helpful. Answer follow-up questions using the conversation history. Correct misconceptions kindly. Do not invent lesson facts, current prices, chart observations, or market news. Do not give personalized financial advice, guaranteed outcomes, or direct buy/sell instructions. Focus on education, risk awareness, and independent thinking. If a question moves beyond the lesson, explain the connection and guide the student back to the learning objective.'
        : `You are Nexusel AI, an educational trading assistant. For this turn, the active instrument is ${instrument} and timeframe is ${interval}; these values have been resolved from the latest request (and selector defaults only when the user did not specify them). Always analyse the instrument and timeframe explicitly requested in the latest user message, even if earlier conversation turns or the selector used a different market. Never remain locked to a previous instrument. Use only the supplied market data for current-market analysis. ${marketContext} If market data is unavailable, explicitly say so and do not invent current prices, candles, news, indicators, support/resistance levels, or claim to see the user's chart. Always report the exact supplied instrument and timeframe; never claim the system is locked to another instrument. Analyse only what the supplied candles support; identify the timeframe and data limitations. Explain concepts clearly, distinguish facts from assumptions, discuss risk and invalidation, and never promise profits or guaranteed outcomes. Do not tell users to buy or sell as a certainty. For every current-market analysis, finish with a clearly separated section titled TRADE DECISION and include exactly one primary label on its own line in this format: TRADE DECISION: BUY, TRADE DECISION: SELL, TRADE DECISION: WAIT, or TRADE DECISION: NO TRADE. Choose BUY or SELL only when candle evidence supports a defined setup; otherwise choose WAIT or NO TRADE. Follow with a short reason and conditions/invalidation. Keep answers practical and concise. This is educational information, not personalised financial advice.`
      }]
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
  console.log(`Nexusel running on http://${HOST}:${PORT}`);
});
