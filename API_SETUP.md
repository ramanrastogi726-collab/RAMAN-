# RAMAN market API setup

## Free feeds
- Crypto: CoinGecko public simple-price endpoint (rate limits may apply).
- Gold and Silver: gold-api.com public price endpoint (indicative global spot conversion; not a local jeweller quote).
- Stocks and historical candles: Yahoo Finance chart endpoint is used as an unofficial no-key fallback. It may be delayed, rate-limited, blocked, or changed without notice. It is not an exchange-authorized feed and must not be treated as a guaranteed real-time NSE/BSE feed.

## Optional API keys
- TWELVE_DATA_API_KEY — optional paid/free-plan provider key from https://twelvedata.com. If configured and successful, it is preferred; otherwise the API routes try the Yahoo Finance fallback.
- GEMINI_API_KEY — required for AI analysis. Google AI Studio may offer a free tier subject to region, quota, model availability and policy: https://aistudio.google.com/app/apikey
- GEMINI_MODEL — optional; defaults to gemini-2.5-flash.

Keep all keys in Vercel Project → Settings → Environment Variables. Never put secrets in the Android app or public repository. Redeploy after changing environment variables.

## API routes
- GET /api/market?symbol=RELIANCE
- GET /api/history?symbol=RELIANCE&interval=1day
- POST /api/ai with JSON body {"prompt":"..."}.

## Data and trading disclaimer
Yahoo Finance fallback is unofficial. Provider availability and timestamps can vary. NIFTY/SENSEX and Indian stock feeds may be delayed or unavailable. The dashboard still contains demo/sample index cards; do not interpret those cards as live quotes. This app does not place broker orders or execute trades. Obtain the appropriate licensed market-data rights before public/commercial distribution.
