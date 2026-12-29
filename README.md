# RAMAN AI TRADE

A responsive, mobile-first trading dashboard starter built with React and Vite.

## Included
- Dark navy + royal gold RAMAN branding
- Market overview cards for NIFTY 50, SENSEX and BANK NIFTY
- Intraday sample chart
- Stock table with search and watchlist toggles
- AI analyzer demo screen
- Crypto market sample screen
- Responsive mobile navigation

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Important data and trading notice
This repository currently contains a **UI demo only**. Prices, chart points, market scores and crypto quotes are illustrative placeholders, not live market data. The AI analyzer does not provide genuine signals and there is no broker connection or order execution. Do not use this demo to make financial decisions.

Before production:
1. Connect a licensed/authorized market-data provider through a backend service.
2. Keep provider API keys and secrets on the server; never place secrets in frontend code.
3. Add authentication, secure session handling, rate limits, audit logs and user consent.
4. Validate data timestamps, exchange holidays, delays and licensing terms.
5. If adding order placement, integrate only with a regulated broker API after security and compliance review. Keep manual confirmation enabled; do not enable unattended auto-trading by default.
6. Have qualified legal/compliance and security reviewers assess the product for applicable Indian regulations.

## Tech
React 18 · Vite · Recharts · Lucide React


## Android APK build
The GitHub Actions workflow `.github/workflows/android-apk.yml` runs on pushes to `main`. Open the repository Actions tab to follow the build and download the `RAMAN-AI-TRADE-debug-apk` artifact after a successful run.
