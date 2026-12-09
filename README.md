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
