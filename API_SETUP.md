# RAMAN market API setup

## Free feeds
- Crypto: CoinGecko public simple-price endpoint (rate limits may apply).
- Gold and Silver: gold-api.com public price endpoint (indicative global spot conversion; not a local jeweller quote).
- Stocks and indices: `/api/market` requests a quote from Twelve Data when `TWELVE_DATA_API_KEY` is configured, then falls back to Yahoo Finance unofficial chart data. The fallback may be delayed, rate-limited, blocked, or changed without notice; it is not an exchange-authorized real-time NSE/BSE feed.
- The dashboard now requests provider quotes for NIFTY 50, SENSEX, BANK NIFTY and the listed watchlist shares. If a quote is unavailable, the app shows a dash instead of a fabricated price. Refresh interval is about 60 seconds; this is polling, not exchange tick-by-tick streaming.

## Optional API keys
- TWELVE_DATA_API_KEY — optional provider key from https://twelvedata.com. If configured and successful, it is preferred; otherwise the API routes try the Yahoo Finance fallback. Check the plan and exchange coverage for each symbol before relying on it.
- GEMINI_API_KEY — required for AI analysis. Google AI Studio may offer a free tier subject to region, quota, model availability and policy: https://aistudio.google.com/app/apikey
- GEMINI_MODEL — optional; defaults to gemini-2.5-flash.

Keep all keys in Vercel Project → Settings → Environment Variables. Never put secrets in the Android app or public repository. Redeploy after changing environment variables.

## API routes
- GET /api/market?symbol=RELIANCE
- GET /api/history?symbol=RELIANCE&interval=1day
- POST /api/ai with JSON body {"prompt":"..."}.

## Data and trading disclaimer
Yahoo Finance fallback is unofficial. Provider availability and timestamps can vary. NIFTY/SENSEX and Indian stock feeds may be delayed or unavailable. The dashboard still contains demo/sample index cards; do not interpret those cards as live quotes. This app does not place broker orders or execute trades. NSE states that real-time feeds are offered by subscription and that commercial display/use is subject to its data agreements and usage policy. Twelve Data also distinguishes personal/internal plans from commercial display plans. Confirm the applicable exchange and provider permissions before displaying quotes to app users or distributing the app publicly. Sources: https://www.nse.in/static/market-data/real-time-data-subscription and https://twelvedata.com/pricing and https://twelvedata.com/pricing-business.
