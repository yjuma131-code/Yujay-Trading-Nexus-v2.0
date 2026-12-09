# YUJAY Trading Nexus 2.0

A responsive web workspace for disciplined manual trading, with Forex and Gold as the initial focus and room to expand to indices and crypto.

## Current MVP
- Responsive dashboard and navigation.
- Risk calculator: planned monetary risk, simplified position-size arithmetic and R-multiple target.
- Trading journal with browser-local persistence.
- Manual market-analysis worksheet.
- Demo-labelled market watch layout.
- AI assistant placeholder, intentionally inactive until a secure provider integration exists.
- Starter trading academy content.

## Run locally
```bash
npm install
npm run dev
```
Vite serves the app on the local development URL and exposes it to the Codespace network.

## Important calculation limitation
The risk calculator currently calculates:
- Planned risk amount = account balance × risk percentage ÷ 100.
- Simplified size = planned risk amount ÷ stop distance.
- Target amount = planned risk amount × R multiple.

The simplified size is **not a broker-ready Forex lot size**. Correct lot sizing requires instrument contract specifications, tick/pip value, quote currency and account currency. Broker-specific calculation must be added and validated before live trading use.

## Data and security
- Market values are placeholders, not live prices.
- The journal is stored in the current browser's local storage; it is not synced across devices or accounts.
- AI responses are disabled until a server-side provider integration is configured.
- Never put API keys, passwords or provider secrets in frontend code or commit them to this repository.
- Paper trading and manual confirmation must precede any live execution integration.

## Roadmap
1. Foundation and responsive workspace — in progress.
2. Persistent user accounts, database and permissions.
3. Complete calculators and verified broker/instrument specifications.
4. Market data provider, charts, watchlists and economic calendar.
5. Secure AI analysis service with transparent source and risk controls.
6. Paper-trading ledger and simulated execution.
7. Broker connector architecture and demo-account testing.
8. Security, accessibility, automated tests, deployment and legal review.

Features must be tested before being described as production-ready.


## Multi-asset market workspace (foundation)
- Market categories: Forex, Crypto, Gold, Indices and Stocks.
- Chart renderer: TradingView Lightweight Charts, Apache 2.0 licensed. It is a renderer only and does not provide prices.
- OHLC normalization utility and provider-policy registry are in `src/marketData.js`.
- The market workspace intentionally shows an unconnected-feed state. It does not invent prices or display unlicensed demo quotes.
- A provider must be approved for the intended public/commercial display and redistribution before its API key or feed is enabled. Free personal-use API plans are not assumed to grant public redistribution rights.
- Provider credentials must be stored server-side; never put secret keys in Vite client variables or commit them.

## Data-source policy
Potential providers must be checked individually for market coverage, quota, latency, attribution, commercial use, redistribution, caching and display rules. A free API key alone is not proof of permission to serve market data to registered users.


## Secure Gemini AI assistant (development)

The AI assistant uses a server-side endpoint. The Gemini API key must never be placed in frontend source code or committed to Git.

1. Install dependencies with `npm install`.
2. Create a private `.env` file in the repository root (copy `.env.example`).
3. Set `GEMINI_API_KEY` to the key from Google AI Studio. Keep this file private; `.gitignore` excludes it.
4. Start the combined Vite + Express development server with `npm run dev`.
5. Open the forwarded port 3000 in Codespaces. The server exposes `/api/health` and `/api/chat`.

The default model is `gemini-3.5-flash-lite`; it can be changed with `GEMINI_MODEL` after checking model availability and quotas in Google AI Studio. The current assistant is educational only and does not have live chart candles or a market-price feed. The in-memory request limiter is a development safeguard, not sufficient protection for a public multi-user production service. Add durable authentication, persistent rate limiting, monitoring, and abuse controls before public launch.
