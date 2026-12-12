# YUJAY Trading Nexus 2.0

YUJAY Trading Nexus is a public-facing, responsive trading education and journaling workspace. It supports manual analysis and does not place live trades.

## Current features

- Email/password and Google sign-in through Supabase Auth.
- Per-user trading journal stored in Supabase with row-level security.
- Trading risk calculator with an explicit warning that its simplified size is not a broker-ready lot calculation.
- Market watchlist using BiQuote quotes, live SignalR tick streaming, and a 30-second REST fallback.
- TradingView Advanced Chart embeds for the visible charting experience.
- YUJAY AI assistant through a server-side Gemini integration. It requires a signed-in Supabase user and applies a per-account request limit.
- Trading education content and a manual analysis worksheet.

## Market-data limitations

BiQuote quotes and candles are indicative third-party data. They may be delayed, stale, incomplete or unavailable, and they can differ from a user's broker. They are not guaranteed executable prices, exchange-licensed benchmarks, or a substitute for broker quotes. Unsupported or unquoted instruments are shown as unavailable; the app must not invent prices. TradingView supplies its own embedded chart data independently.

BiQuote documentation: https://biquote.io/docs/  
BiQuote terms: https://api.biquote.io/terms.html

## Run locally

Requirements: Node.js 22 or newer.

```bash
npm install
cp .env.example .env
npm run dev
```

Open the local development server on port 3000. Keep `.env` private and never commit API keys.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | For AI | Private Google AI Studio key; server-side only |
| `GEMINI_MODEL` | No | Gemini model name; defaults in `server.js` |
| `SUPABASE_URL` | No | Supabase project URL; current project fallback is configured |
| `SUPABASE_PUBLISHABLE_KEY` | No | Supabase publishable key; client-safe, never use service-role key |
| `PORT` | No | Server port; hosting platform normally supplies it |
| `NODE_ENV` | Production | Set to `production` so Express serves the built `dist` directory |

## Deploy as a full-stack web service

The Express server serves the Vite build and the protected AI API, so deploy it as a Node web service (not a static-only site).

A `render.yaml` Blueprint is included for the initial free deployment. You can create the service from the Blueprint in Render after connecting your GitHub account. The Blueprint preconfigures the public Supabase project settings and asks you to provide the private Gemini API key in Render's environment settings. Do not paste the Gemini key into GitHub.\n\nSuggested Render settings:

- Repository: `yjuma131-code/Yujay-Trading-Nexus-v2.0`
- Branch: `assistant-foundation`
- Runtime: Node
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment: `NODE_ENV=production`, `GEMINI_API_KEY`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY`

Render's Free web service is suitable for an initial public preview, not dependable production uptime: it can spin down after 15 minutes without inbound traffic and may take about a minute to wake. A paid instance avoids idle spin-down. Free custom-domain support still requires you to own or register the domain.\n\nAfter the hosting provider creates the public HTTPS URL:

1. Set the Supabase Auth Site URL to the deployed app URL.
2. Add the deployed app URL to Supabase Auth's allowed redirect URLs.
3. In Google Cloud OAuth settings, keep the Supabase callback URL shown by Supabase as an authorised redirect URI. Add the deployed app domain as an authorised JavaScript origin if the Google configuration requests it.
4. Confirm the Google provider is enabled in Supabase and email confirmation/reset links point back to the deployed app.
5. Check `/api/health`, then perform the grouped sign-in, journal, AI, market-stream and mobile-layout tests.

Do not publish until environment secrets are entered in the hosting dashboard. Never place the Gemini key or a Supabase service-role key in frontend code or a public repository.

## Security and production caveats

- Supabase RLS is enabled and forced on `public.journal_entries`; user policies restrict access to rows owned by `auth.uid()`.
- The AI endpoint validates the Supabase access token and limits each account to 8 requests per minute.
- The current AI rate limiter is in-memory. It is suitable as a basic single-instance safeguard, not a durable distributed abuse-control system. Add a shared rate-limit store and monitoring before scaling to multiple instances.
- Supabase's leaked-password protection is currently disabled on this project. Enable it in Supabase Auth settings if the current plan permits; otherwise this remains an outstanding security limitation.
- TradingView and BiQuote services are external dependencies and can be unavailable independently of this application.
- This application is educational. It does not provide personalised investment advice, guaranteed trading signals, or live trade execution.

## Build

```bash
npm run build
```

A GitHub Actions workflow runs this build on pushes and pull requests to `assistant-foundation`.
