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
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));

// Basic per-process protection. Add persistent rate limiting before public launch.
const requestCounts = new Map();
app.use('/api/', (req, res, next) => {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (requestCounts.get(key) || []).filter(t => now - t < 60_000);
  if (recent.length >= 10) return res.status(429).json({ error: 'Too many requests. Please wait one minute.' });
  recent.push(now);
  requestCounts.set(key, recent);
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY), model: MODEL });
});

app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'AI service is not configured on the server yet.' });

  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const instrument = typeof req.body?.instrument === 'string' ? req.body.instrument.slice(0, 30) : 'Not specified';
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

  if (!message) return res.status(400).json({ error: 'Please enter a question.' });
  if (message.length > 4000) return res.status(400).json({ error: 'Please keep each message under 4,000 characters.' });

  const safeHistory = history
    .filter(item => item && ['user', 'model'].includes(item.role) && typeof item.text === 'string')
    .map(item => ({ role: item.role, parts: [{ text: item.text.slice(0, 2000) }] }));

  const body = {
    systemInstruction: {
      parts: [{ text: `You are YUJAY Trading Nexus AI, an educational trading assistant. Current selected instrument: ${instrument}. No live market-data feed or chart candles are connected unless explicitly supplied in the conversation. Never invent current prices, candles, news, indicators, support/resistance levels, or claim to see the user's chart. If asked for live analysis, clearly explain that live data is not connected and ask the user to provide a chart or verified prices. Explain concepts clearly, distinguish facts from assumptions, discuss risk and invalidation, and never promise profits or guaranteed outcomes. Do not tell users to buy or sell as a certainty. Keep answers practical and concise. This is educational information, not personalised financial advice.` }]
    },
    contents: [...safeHistory, { role: 'user', parts: [{ text: message }] }],
    generationConfig: { temperature: 0.4, maxOutputTokens: 900 }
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
    return res.json({ answer, model: data.modelVersion || MODEL });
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
